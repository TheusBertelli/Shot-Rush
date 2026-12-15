import unittest, math
from server.match import MAPS,Match,W,R,blocked
from server.rooms import settings
class FiveArenas(unittest.TestCase):
    def test_fixed_bases(self):
        for name in MAPS:
            m=Match(settings(dict(mode='tdm',map=name,bots=5)),[dict(id='p',nick='P',team='blue')]);self.assertEqual(len(m.actors),6)
            for a in m.actors.values():
                for _ in range(4):
                    m.spawn(a);self.assertTrue(any(a['x']==s['x'] and a['z']==s['z'] and a['team']==s['team'] for s in m.map['tdmSpawns']));self.assertFalse(blocked(m.map,a['x'],a['z'],a['y'],R['height']));self.assertEqual(math.copysign(1,-math.cos(a['yaw'])),-math.copysign(1,a['z']))
    def test_shotgun_aggregated(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A',kit=[5]),dict(id='b',nick='B',vest=2)]);a,b=m.actors.values();m.map={'solids':[]};a.update(x=0,y=0,z=0,yaw=0,pitch=math.atan2(-.52,2),drawLeft=0,protect=0,grounded=True);b.update(x=0,y=0,z=-2,protect=0);m.combat(a,{'press':True});e=next(e for e in m.events if e['type']=='shot');self.assertEqual(len(e['pelletHits']),9);self.assertEqual(a['shots'],1);self.assertEqual(a['hits'],1);self.assertEqual(len([e for e in m.events if e['type']=='damage.direction']),1);self.assertEqual(e['damage'],a['damageDone']);self.assertLessEqual(a['hits'],a['shots'])

class NineArenasIntegration(unittest.TestCase):
    def test_native_files_and_lan_data(self):
        import json,os
        from pathlib import Path
        from urllib.request import urlopen
        from server.match import world,navigation,cast,floor_kind
        from tools.maps.architecture import architecture
        self.assertEqual(len(MAPS),9)
        root=Path(__file__).resolve().parents[3]/'public/data/maps'
        for name in MAPS:
            with self.subTest(map=name):
                source=json.loads((root/(name+'.json')).read_text(encoding='utf-8'));architecture(source)
                with urlopen('http://127.0.0.1:'+os.getenv('PORT','3000')+'/data/maps/'+name+'.json') as r:self.assertEqual(json.load(r),source)
                m=world(name);self.assertEqual(m['blocks'],source['blocks']);self.assertEqual(m['ramps'],source['ramps']);self.assertEqual(len(m['solids']),len(source['blocks'])+len(source['ramps']))
                nav=navigation(name);self.assertGreater(len(nav['walkable']),1000)
                for s in m['tdmSpawns']:
                    self.assertTrue(cast(m,[],[s['x'],1.6,s['z']],[0,0,-math.copysign(1,s['z'])],6)['world'])
                for i in nav['walkable']:
                    n=nav['nodes'][i];self.assertFalse(blocked(m,n['x'],n['z'],n['y'],R['height']))
        self.assertEqual(floor_kind(world('outpost'),-16,0),'floor');self.assertEqual(floor_kind(world('outpost'),3,0),'snow')

class NineArenasNetwork(unittest.IsolatedAsyncioTestCase):
    async def test_four_new_arenas_start_on_two_clients(self):
        import asyncio,json,os
        from websockets.asyncio.client import connect
        url='ws://127.0.0.1:'+os.getenv('PORT','3000')+'/ws'
        async def read(ws,kind,pred=lambda x:True):
            async def loop():
                while True:
                    d=json.loads(await ws.recv())
                    if d['t']==kind and pred(d):return d
            return await asyncio.wait_for(loop(),5)
        async def send(ws,t,**data):await ws.send(json.dumps(dict(t=t,**data)))
        for name in ('industrial-zone','maze','compound','resoforge'):
            async with connect(url) as a,connect(url) as b:
                for ws in (a,b):await send(ws,'hello',v=1);await read(ws,'welcome')
                await send(a,'room.create',nick='Alpha',settings=dict(mode='tdm',map=name));r=await read(a,'room.state');self.assertEqual(r['settings']['map'],name)
                await send(b,'room.join',roomId=r['roomId'],nick='Beta');await read(b,'room.state');await read(a,'room.state',lambda r:len(r['players'])==2)
                await send(a,'room.start');sa,sb=await asyncio.gather(read(a,'room.start'),read(b,'room.start'));self.assertEqual(sa['settings']['map'],name);self.assertEqual(sa,sb)
                s1,s2=await asyncio.gather(read(a,'snapshot'),read(b,'snapshot'));self.assertEqual(s1['matchId'],s2['matchId']);self.assertEqual(len(s1['players']),6)
                await send(a,'room.stop');await read(b,'room.state',lambda r:r['phase']=='lobby');await send(a,'room.leave');await send(b,'room.leave')
