import asyncio,json,os,unittest
import server  # initialize bundled WebSocket dependency for standalone discovery
from websockets.asyncio.client import connect
URL=f"ws://127.0.0.1:{os.getenv('PORT','3000')}/ws"
class ChatTest(unittest.IsolatedAsyncioTestCase):
    async def send(self,ws,t,**kw):await ws.send(json.dumps(dict(t=t,**kw)))
    async def get(self,ws,t):
        async def read():
            while True:
                m=json.loads(await ws.recv())
                if m['t']==t:return m
        return await asyncio.wait_for(read(),4)
    async def hello(self,ws):await self.send(ws,'hello',v=1);return (await self.get(ws,'welcome'))['id']
    async def create(self,ws,nick):
        await self.hello(ws);await self.send(ws,'room.create',nick=nick,name='Chat',settings={'bots':1});session=await self.get(ws,'session');state=await self.get(ws,'room.state');await self.get(ws,'chat.history');return session,state
    async def test_chat_isolated_room_history_resume_rate_limit_and_match(self):
        async with connect(URL) as a,connect(URL) as b,connect(URL) as outsider:
            session,room=await self.create(a,'Ana');await self.hello(b);await self.create(outsider,'Outro')
            await self.send(a,'chat.send',text='Olá! <b>texto</b>',nick='Falso');msg=await self.get(a,'chat.message');self.assertEqual(msg['message']['nick'],'Ana');self.assertEqual(msg['message']['text'],'Olá! <b>texto</b>')
            await self.send(b,'room.join',nick='Beto',roomId=room['roomId']);bs=await self.get(b,'session');await self.get(b,'room.state');history=await self.get(b,'chat.history');self.assertEqual(history['messages'],[msg['message']]);await self.get(a,'room.state')
            await self.send(b,'chat.send',text='Bora');self.assertEqual((await self.get(a,'chat.message'))['message']['nick'],'Beto');await self.get(b,'chat.message')
            with self.assertRaises(TimeoutError):await asyncio.wait_for(outsider.recv(),.2)
            await self.send(a,'chat.send',text=' '*10);self.assertEqual((await self.get(a,'error'))['code'],'CHAT_INVALID')
            await self.send(a,'chat.send',text='x'*241);self.assertEqual((await self.get(a,'error'))['code'],'CHAT_INVALID')
            for i in range(3):await self.send(a,'chat.send',text=str(i));await self.get(a,'chat.message')
            await self.send(a,'chat.send',text='limite');self.assertEqual((await self.get(a,'error'))['code'],'CHAT_RATE')
            await self.send(a,'room.start');await self.get(a,'room.start');await self.get(b,'room.start');await self.send(b,'chat.send',text='Partida!');self.assertEqual((await self.get(a,'chat.message'))['message']['text'],'Partida!')
            async with connect(URL) as resumed:
                await self.hello(resumed);await self.send(resumed,'resume',token=bs['token']);await self.get(resumed,'session');await self.get(resumed,'room.state');history=await self.get(resumed,'chat.history');self.assertEqual(history['messages'][-1]['text'],'Partida!');await self.get(resumed,'room.start');await self.send(resumed,'room.leave');await self.get(resumed,'room.left')
            await self.send(a,'room.leave');await self.get(a,'room.left');await self.send(outsider,'room.leave');await self.get(outsider,'room.left')
    async def test_unjoined_cannot_send_chat(self):
        async with connect(URL) as a:
            await self.hello(a);await self.send(a,'chat.send',text='hello');self.assertEqual((await self.get(a,'error'))['code'],'ROOM_REQUIRED')
