"""Tests using an already-running local server; standard library + websockets."""
import asyncio
import json
import os
import unittest
from pathlib import Path
from urllib.request import urlopen
import server
from websockets.asyncio.client import connect
PORT = os.getenv('PORT','3000')
BASE = f'http://127.0.0.1:{PORT}'
class ServerTest(unittest.IsolatedAsyncioTestCase):
    def test_http(self):
        with urlopen(BASE + '/api/status') as response:
            status=json.load(response)
        self.assertEqual(status['protocol'],1)
        self.assertEqual(status['phase'],5)
        self.assertEqual(status['version'],'1.0.0')
        version = json.loads((Path(__file__).resolve().parents[1] / 'package.json').read_text(encoding='utf-8'))['version']
        self.assertEqual(status['buildVersion'], version)
        self.assertIn('coalescedSnapshots',status['network'])
        with urlopen(BASE + '/api/map') as response:
            self.assertEqual(json.load(response)['id'],'foundry')
        with urlopen(BASE + '/') as response:
            self.assertIn(b'Arena Afterglow',response.read())
    def test_persistent_audio_host_and_internal_views(self):
        for route in ('/', '/?view=solo', '/lan.html'):
            with urlopen(BASE+route) as r:
                self.assertIn(b'player-shell.js',r.read())
        for route,marker in (('/?view=solo&frame=1',b'id="nav-solo"'),('/lan.html?frame=1',b'id="room-browser"')):
            with urlopen(BASE+route) as r:
                data=r.read();self.assertIn(marker,data);self.assertNotIn(b'player-shell.js',data)
    async def test_handshake_and_ping(self):
        async with connect(f'ws://127.0.0.1:{PORT}/ws') as ws:
            await ws.send('{"t":"ping","n":1}')
            self.assertEqual(json.loads(await ws.recv())['code'],'HELLO_REQUIRED')
            await ws.send('{"t":"hello","v":1}')
            self.assertEqual(json.loads(await ws.recv())['t'],'welcome')
            await ws.send('{"t":"ping","n":7}')
            self.assertEqual(json.loads(await ws.recv())['n'],7)
            await ws.send('not json')
            self.assertEqual(json.loads(await ws.recv())['code'],'BAD_JSON')
    async def test_close_room_socket_remains_usable(self):
        async with connect(f'ws://127.0.0.1:{PORT}/ws') as ws:
            await ws.send(json.dumps(dict(t='hello',v=1)));await ws.recv()
            await ws.send(json.dumps(dict(t='room.create',settings=dict(mode='ffa',bots=1))))
            async def packet(kind):
                while True:
                    data=json.loads(await asyncio.wait_for(ws.recv(),3))
                    if data['t']==kind:return data
            await packet('session');await packet('room.state');await ws.send('{"t":"room.close"}');self.assertEqual((await packet('room.left'))['reason'],'HOST_CLOSED');await ws.send('{"t":"ping","n":22}');self.assertEqual((await packet('pong'))['n'],22)
if __name__=='__main__':unittest.main()
