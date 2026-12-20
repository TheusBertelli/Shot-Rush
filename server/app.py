"""HTTP and WebSocket server with authoritative LAN room simulation."""
from pathlib import Path
import json
import os
import socket
import time
import uuid
import asyncio
import mimetypes
from http import HTTPStatus
from urllib.parse import urlsplit, unquote, parse_qs
from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed
from websockets.datastructures import Headers
from websockets.http11 import Response
from .rooms import Hub
from .discovery import start_discovery
hub = Hub()
ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
VERSION = '1.0.0'
PROTOCOL = 1


def local_addresses():
    addresses = set()
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if not ip.startswith('127.') and not ip.startswith('169.254.'):
                addresses.add(ip)
    except OSError:
        pass
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('192.0.2.1', 9))
            ip = s.getsockname()[0]
            if not ip.startswith('127.'):
                addresses.add(ip)
    except OSError:
        pass
    return sorted(addresses)

def status():
    port = int(os.getenv('PORT', '3000'))
    return {'version': VERSION, 'buildVersion': '1.6.2-hotfix.1p', 'protocol': PROTOCOL, 'phase': 5, 'mode': 'lan',
            'lanUrls': [f'http://{ip}:{port}' for ip in local_addresses()] if os.getenv('HOST', '127.0.0.1') == '0.0.0.0' else [],
            'threeReady': (PUBLIC / 'vendor' / 'three.module.js').is_file(),
            'network': dict(hub.network_stats, activeWriters = len(hub.outboxes))}

def map_data():
    return json.loads((PUBLIC / 'data' / 'maps' / 'foundry.json').read_text(encoding = 'utf8'))

async def websocket(ws):
    session = uuid.uuid4().hex[: 12]
    greeted = False
    window = time.monotonic()
    count = 0
    try:
        while True:
            raw = await ws.recv()
            if greeted and hub.sockets.get(session) is not ws:
                return
            if not isinstance(raw, str):
                await ws.close(code = 1003)
                return
            if len(raw) > 4096:
                await ws.close(code = 1009)
                return
            now = time.monotonic()
            if now - window >= 1:
                count = 0
                window = now
            count += 1
            if count > 60:
                await ws.close(code = 1008)
                return
            try:
                msg = json.loads(raw)
            except ValueError:
                await (hub.send if greeted else send_json)(ws, {'t': 'error', 'code': 'BAD_JSON'})
                continue
            if not isinstance(msg, dict):
                await (hub.send if greeted else send_json)(ws, {'t': 'error', 'code': 'BAD_MESSAGE'})
                continue
            if msg.get('t') == 'hello' and not greeted:
                if msg.get('v') != PROTOCOL:
                    await send_json(ws, {'t': 'error', 'code': 'PROTOCOL_MISMATCH', 'v': PROTOCOL})
                    await ws.close(code = 1008)
                    return
                greeted = True
                hub.sockets[session] = ws
                await hub.send(ws, {'t': 'welcome', 'v': PROTOCOL, 'id': session, 'phase': 5, 'tickRate': 30})
            elif not greeted:
                await send_json(ws, {'t': 'error', 'code': 'HELLO_REQUIRED'})
            elif msg.get('t') == 'ping' and isinstance(msg.get('n'), int):
                await hub.send(ws, {'t': 'pong', 'n': msg['n'], 'serverTime': int(time.time()*1000)})
            else:
                session = await hub.handle(session, ws, msg)
    except ConnectionClosed:
        pass
    finally:
        await hub.disconnect(session, ws)

async def send_json(ws, payload):
    await ws.send(json.dumps(payload, separators = (',', ':')))


def response(code, data, mime = 'text/plain; charset=utf-8', cache = 'no-cache'):
    headers = Headers([('Content-Type', mime), ('Content-Length', str(len(data))),
                       ('Connection', 'close'), ('Cache-Control', cache),
                       ('X-Content-Type-Options', 'nosniff')])
    return Response(code, HTTPStatus(code).phrase, headers, data)


async def process_request(connection, request):
    path = unquote(urlsplit(request.path).path)
    if path == '/ws':
        # Reject cross-origin browser connections; local native clients may omit Origin.
        origins = request.headers.get_all('Origin')
        hosts = request.headers.get_all('Host')
        if origins and (len(origins) != 1 or len(hosts) != 1 or origins[0] != 'http://' + hosts[0]):
            return response(403, b'Origin not allowed')
        return None
    if path in ('/api/status', '/api/map'):
        payload = status() if path == '/api/status' else map_data()
        return response(200, json.dumps(payload).encode(), 'application/json; charset=utf-8')
    # Compatibility for previously published map and laboratory URLs.
    if path.startswith('/js/world/') and path.count('/') == 3 and path.endswith('.json'):
        path = '/data/maps/' + path.rsplit('/', 1)[1]
    elif path in ('/ai-preview.html', '/animation-preview.html', '/audio-preview.html', '/graphics-preview.html', '/materials-preview.html', '/props-preview.html', '/session-preview.html', '/tactical-preview.html', '/vanguard-preview.html'):
        path = '/labs' + path
    try:
        # The public entry points host the persistent audio session. The trusted
        # same-origin iframe requests the actual Solo/LAN document explicitly.
        framed = (parse_qs(urlsplit(request.path).query).get('frame') == ['1'] or
                  request.headers.get('Sec-Fetch-Dest') == 'iframe')
        entry = path in ('/', '/index.html', '/lan.html')
        file = (PUBLIC / ('player-shell.html' if entry and not framed else (path.lstrip('/') or 'index.html'))).resolve()
        if not file.is_relative_to(PUBLIC.resolve()) or not file.is_file():
            return response(404, b'Not found')
        mime = {'.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg'}.get(file.suffix, mimetypes.guess_type(file.name)[0] or 'application/octet-stream')
        return response(200, await asyncio.to_thread(file.read_bytes) if file.suffix in ('.wav', '.ogg', '.mp3') else file.read_bytes(), mime, 'public, max-age=86400' if file.suffix in ('.wav', '.ogg', '.mp3') else 'no-cache')
    except (ValueError, OSError):
        return response(404, b'Not found')


async def main(*, listen_socket = None):
    port = int(os.getenv('PORT', '3000'))
    host = os.getenv('HOST', '127.0.0.1')
    if not (PUBLIC / 'vendor' / 'three.module.js').is_file():
        print('Three.js ausente. Consulte INSTALACAO.md para copiar a biblioteca.')
    endpoint = {"sock": listen_socket} if listen_socket is not None else {"host": host, "port": port}
    async with serve(websocket, process_request = process_request, **endpoint,
                     max_size = 4096, compression = None, ping_interval = 5, ping_timeout = 15):
        print(f'Local: http://127.0.0.1:{port}', flush = True)
        if host == '0.0.0.0':
            for ip in local_addresses():
                print(f'LAN:   http://{ip}:{port}', flush = True)
        discovery = None
        try:
            if host == '0.0.0.0':
                try:
                    discovery = await start_discovery(port)
                except OSError as exc:
                    print(f'Descoberta LAN indisponível (conexão manual continua ativa): {exc}', flush = True)
            await hub.loop()
        finally:
            if discovery is not None:
                discovery.close()

if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
