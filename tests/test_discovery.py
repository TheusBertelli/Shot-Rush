import asyncio
import socket
import unittest
from server.discovery import Discovery, private_ipv4, start_discovery

NONCE = b'a'*24
REQUEST = b'AFTERGLOW_DISCOVER/1 ' + NONCE

class DiscoveryTest(unittest.IsolatedAsyncioTestCase):
    async def test_udp_roundtrip_and_close(self):
        transport = await start_discovery(3005, bind='127.0.0.1', port=0, allowed=lambda ip: ip=='127.0.0.1')
        sock = socket.socket(socket.AF_INET,socket.SOCK_DGRAM)
        sock.setblocking(False)
        loop = asyncio.get_running_loop()
        try:
            addr = transport.get_extra_info('sockname')
            await loop.sock_sendto(sock,REQUEST,addr)
            data, source = await asyncio.wait_for(loop.sock_recvfrom(sock,128),1)
            self.assertEqual(data,b'AFTERGLOW_HOST/1 '+NONCE+b' 3005')
            self.assertEqual(source,addr)
            await loop.sock_sendto(sock,b'wrong request',addr)
            with self.assertRaises(asyncio.TimeoutError):
                await asyncio.wait_for(loop.sock_recvfrom(sock,128),.1)
        finally:
            transport.close()
            sock.close()
            await asyncio.sleep(0)

    def test_private_sources_and_rate_limit(self):
        for address in ['10.1.2.3','172.31.2.3','192.168.1.3']:
            self.assertTrue(private_ipv4(address))
        for address in ['8.8.8.8','127.0.0.1','172.32.0.1','26.24.49.66','invalid']:
            self.assertFalse(private_ipv4(address))
        class Fake:
            def __init__(self): self.sent=[]
            def sendto(self,*args): self.sent.append(args)
        protocol=Discovery(3001);transport=Fake();protocol.connection_made(transport)
        protocol.datagram_received(REQUEST,('8.8.8.8',4000))
        protocol.datagram_received(REQUEST+b'extra',('192.168.1.3',4000))
        self.assertEqual(transport.sent,[])
        for _ in range(40): protocol.datagram_received(REQUEST,('192.168.1.3',4000))
        self.assertEqual(len(transport.sent),32)
        self.assertEqual(transport.sent[0],(b'AFTERGLOW_HOST/1 '+NONCE+b' 3001',('192.168.1.3',4000)))
