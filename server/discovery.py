"""Optional LAN-only UDP discovery; the TCP game server remains authoritative."""
import asyncio
import ipaddress
import re
import socket
import os
import time

DISCOVERY_PORT = 3006
REQUEST = re.compile(rb'AFTERGLOW_DISCOVER/1 ([0-9a-f]{24})')
NETWORKS = tuple(ipaddress.IPv4Network(n) for n in ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'))


def private_ipv4(value):
    try:
        address = ipaddress.IPv4Address(value)
        return any(address in network for network in NETWORKS)
    except ValueError:
        return False


class Discovery(asyncio.DatagramProtocol):
    def __init__(self, game_port, *, allowed = private_ipv4):
        self.game_port = game_port
        self.allowed = allowed
        self.transport = None
        self.window = 0
        self.count = 0

    def connection_made(self, transport):
        self.transport = transport

    def datagram_received(self, data, address):
        match = REQUEST.fullmatch(data) if len(data) == 45 else None
        if not match or not self.allowed(address[0]):
            return
        now = time.monotonic()
        if now - self.window >= 1:
            self.window, self.count = now, 0
        if self.count >= 32:
            return
        self.count += 1
        self.transport.sendto(b'AFTERGLOW_HOST/1 ' + match[1] + b' ' + str(self.game_port).encode('ascii'), address)


async def start_discovery(game_port, *, port = DISCOVERY_PORT, bind = '0.0.0.0', allowed = private_ipv4):
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        if os.name == 'nt':
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        sock.bind((bind, port))
        sock.setblocking(False)
        transport, _ = await asyncio.get_running_loop().create_datagram_endpoint(
            lambda: Discovery(game_port, allowed = allowed), sock = sock)
        return transport
    except BaseException:
        sock.close()
        raise
