"""Deterministic backpressure tests; no reliance on OS TCP buffer size."""
import asyncio
import json
import unittest
from server.rooms import Hub
from server.outbox import Outbox, MAX_MESSAGES, MAX_EVENTS


class Socket:
    latency = 0
    def __init__(self):
        self.messages = []
        self.gate = asyncio.Event(); self.gate.set()
        self.entered = asyncio.Event()
        self.closed = None
    async def send(self, raw):
        self.entered.set()
        await self.gate.wait()
        self.messages.append(json.loads(raw))
    async def close(self, code, reason=''):
        self.closed = code


def snap(tick, events=None, match='m', slots=None):
    return dict(t='snapshot', tick=tick, matchId=match, events=events or [], slots=slots or [])


class DeliveryTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.hub = Hub()
    async def asyncTearDown(self):
        tasks = [box.task for box in self.hub.outboxes.values()]
        for ws in list(self.hub.outboxes): self.hub.retire(ws)
        await asyncio.gather(*tasks, return_exceptions=True)
    async def send(self, ws, msg):
        await self.hub.send(ws,msg)
    async def drain(self, ws):
        await asyncio.wait_for(self.hub.outboxes[ws].idle.wait(), 1)
    async def test_merge_events_and_freeze_mutable_fields(self):
        ws=Socket(); ws.gate.clear()
        await self.send(ws,snap(1,[{'eventId':1}]))
        await asyncio.wait_for(ws.entered.wait(),1)
        slots=[{'ammo':9}]
        await self.send(ws,snap(2,[{'eventId':2}]))
        await self.send(ws,snap(3,[{'eventId':3}],slots=slots))
        slots[0]['ammo']=0
        ws.gate.set(); await self.drain(ws)
        self.assertEqual([m['tick'] for m in ws.messages],[1,3])
        self.assertEqual([e['eventId'] for m in ws.messages for e in m['events']],[1,2,3])
        self.assertEqual(ws.messages[-1]['slots'][0]['ammo'],9)
        self.assertEqual(self.hub.network_stats['coalescedSnapshots'],1)
    async def test_control_barrier_match_boundary(self):
        ws=Socket()
        for msg in [dict(t='session'),dict(t='room.start'),snap(1),snap(2),dict(t='chat.message'),snap(3),dict(t='room.state',phase='lobby'),dict(t='room.start'),snap(1,match='new')]:
            await self.send(ws,msg)
        await self.drain(ws)
        self.assertEqual([m['t'] for m in ws.messages],['session','room.start','snapshot','chat.message','snapshot','room.state','room.start','snapshot'])
        self.assertEqual([m['tick'] for m in ws.messages if m['t']=='snapshot'],[2,3,1])
        self.assertEqual(ws.messages[-1]['matchId'],'new')
    async def test_control_overflow_closes_only_slow_socket(self):
        ws=Socket(); good=Socket()
        for i in range(MAX_MESSAGES+1): await self.send(ws,dict(t='chat.message',i=i))
        await self.send(good,dict(t='pong',n=1)); await self.drain(good); await self.drain(ws)
        self.assertEqual(ws.closed,1013); self.assertEqual(good.messages,[dict(t='pong',n=1)])
        self.assertEqual(self.hub.network_stats['slowDisconnects'],1)
        self.assertEqual(self.hub.outboxes[ws].bytes,0)
    async def test_event_overflow_closes_instead_of_silent_loss(self):
        ws=Socket()
        await self.send(ws,snap(1,[{'eventId':i} for i in range(MAX_EVENTS)]))
        await self.send(ws,snap(2,[{'eventId':MAX_EVENTS}]))
        await self.drain(ws)
        self.assertEqual(ws.closed,1013)
    async def test_slow_client_does_not_block_room_or_other_room(self):
        a,b,c=Socket(),Socket(),Socket()
        self.hub.sockets.update(a=a,b=b,c=c)
        await self.hub.handle('a',a,dict(t='room.create',settings=dict(bots=0)))
        r=self.hub.locate('a')
        await self.hub.handle('b',b,dict(t='room.join',roomId=r.id))
        await self.hub.handle('c',c,dict(t='room.create',settings=dict(bots=1)))
        other=self.hub.locate('c')
        await self.hub.start(r); await self.hub.start(other)
        for ws in (a,b,c): await self.drain(ws)
        b.gate.clear(); b.entered.clear()
        task=asyncio.create_task(self.hub.loop())
        try:
            # Slow writer is blocked for 300 ms, but both matches keep ticking.
            await asyncio.wait_for(b.entered.wait(),1)
            await asyncio.sleep(.21)
            self.assertGreaterEqual(r.match.tick,4)
            self.assertGreaterEqual(other.match.tick,4)
            self.assertGreaterEqual(sum(m['t']=='snapshot' for m in a.messages),4)
            self.assertGreaterEqual(sum(m['t']=='snapshot' for m in c.messages),4)
            await asyncio.wait_for(self.hub.outboxes[b].task,1)
            self.assertEqual(b.closed,1013)
            self.assertGreater(self.hub.network_stats['coalescedSnapshots'],0)
            await self.hub.disconnect('b',b)
            self.assertFalse(r.members['b']['connected'])
            self.assertNotIn(b,self.hub.outboxes)
            new=Socket(); self.hub.sockets['new']=new
            old=await self.hub.handle('new',new,dict(t='resume',token=self.hub.sessions['b']))
            self.assertEqual(old,'b'); await self.drain(new)
            types=[m['t'] for m in new.messages]
            self.assertEqual(types[:4],['session','room.state','chat.history','room.start'])
            self.assertTrue(r.members['b']['connected'])
        finally:
            task.cancel(); await asyncio.gather(task,return_exceptions=True)
    async def test_stale_socket_retirement_does_not_disconnect_replacement(self):
        old,new=Socket(),Socket();self.hub.sockets['a']=old
        await self.hub.handle('a',old,dict(t='room.create',settings=dict(bots=1)))
        self.hub.sockets['new']=new
        await self.hub.handle('new',new,dict(t='resume',token=self.hub.sessions['a']))
        await self.hub.disconnect('a',old)
        self.assertNotIn(old,self.hub.outboxes)
        self.assertIs(self.hub.sockets['a'],new)
        self.assertTrue(self.hub.locate('a').members['a']['connected'])
