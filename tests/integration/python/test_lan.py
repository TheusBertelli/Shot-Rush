import unittest, random, math, json, asyncio, os
from pathlib import Path
from server.match import Match, world, move, cast, splash, W, valid_kit, R, DT, dispersion, apply_tag, movement_state
from server.rooms import settings, Room, Hub
from websockets.asyncio.client import connect
PORT=os.getenv('PORT','3000');URL=f'ws://127.0.0.1:{PORT}/ws'
class SimTest(unittest.TestCase):
    def match(self,mode='ffa',bots=0,**kw):return Match(settings(dict(mode=mode,bots=bots,limit=100,**kw)),[dict(id='a',nick='A',team='blue' if mode=='tdm' else None),dict(id='b',nick='B',team='red' if mode=='tdm' else None)])
    def test_settings_and_kit(self):
        self.assertEqual(settings(dict(mode='tdm',maxPlayers=9))['maxPlayers'],6);self.assertEqual(settings(dict(map=[],difficulty={} ))['map'],'foundry');self.assertFalse(valid_kit([2,3]));self.assertFalse(valid_kit([True]));self.assertTrue(valid_kit([0,2]))
    def test_authoritative_damage_and_spawn(self):
        m=self.match();a,b=m.actors.values();b['protect']=0;m.hurt(a,b,100,W[2]);self.assertEqual((b['hp'],a['kills'],b['deaths']),(0,1,1));m.hurt(a,b,100,W[2]);self.assertEqual(a['kills'],1);b['nextKit']=[2,0];old=b['gen'];m.spawn(b);self.assertEqual((b['hp'],b['kit'],b['gen']),(100,[2,0],old+1));self.assertEqual(b['deaths'],1)
    def test_friendly_damage_and_team_points(self):
        m=self.match('tdm',bots=4);a=m.actors['a'];friend=next(p for p in m.actors.values() if p['bot'] and p['team']=='blue');enemy=m.actors['b'];friend['protect']=enemy['protect']=0;self.assertEqual(m.hurt(a,friend,100,W[4]),0);m.hurt(a,enemy,100,W[2]);self.assertEqual(m.scores['blue'],1)
    def test_floor_blast(self):
        m=self.match();a,b=m.actors.values();p=m.map['spawns'][0];a.update(x=p['x'],y=0,z=p['z'],yaw=0,height=1.72);b.update(x=p['x']+.7,y=0,z=p['z'],yaw=0,height=1.72);h=cast(m.map,[],[p['x'],2,p['z']],[0,-1,0],5);self.assertTrue(h['world']);self.assertGreater(splash(m.map,h,b,W[4]),0)
    def test_weapon_budget_ammo_and_reload(self):
        m=self.match();a=m.actors['a'];a['drawLeft']=0;a['protect']=0;a['slots'][0]['ammo']=1;m.combat(a,{'fire':True,'press':True});self.assertEqual(a['slots'][0]['ammo'],0);self.assertEqual(a['weapon'],0);m.select(a,4);self.assertEqual(a['weapon'],0)
        for _ in range(240):m.combat(a,{})
        self.assertEqual(a['slots'][0]['ammo'],W[0]['mag']);self.assertEqual(a['slots'][0]['reserve'],W[0]['reserve']-W[0]['mag'])
    def test_movement_and_queue(self):
        m=self.match();a=m.actors['a'];x,z=a['x'],a['z'];a['queue'].append(dict(seq=1,yaw=0,pitch=0,forward=True));m.step();self.assertEqual(a['ack'],1);self.assertNotEqual((a['x'],a['z']),(x,z))
    def test_finish_and_restart_clock(self):
        m=self.match();m.left=.01;m.step();self.assertTrue(m.ended);self.assertEqual(set(m.winner),{'a','b'});m.step();self.assertLess(m.restart,12)
    def test_physics_matches_javascript_reference_all_maps(self):
        for case in json.loads((Path(__file__).resolve().parents[2]/'fixtures'/'physics'/'physics-lan-fixture.json').read_text(encoding='utf-8')):
            p=dict(case['start']);m=world(case['mapId']);checkpoints={c['index']:c for c in case['checkpoints']}
            for i,cmd in enumerate(case['actions']):
                p['yaw']=cmd['yaw']
                if 'tagWeapon' in cmd:apply_tag(p,W[cmd['tagWeapon']])
                move(p,cmd,m,W[case['weapon']]['speed'])
                if i in checkpoints:
                    point=checkpoints[i]
                    for k,v in point['state'].items():
                        if isinstance(v,(str,bool)):self.assertEqual(p[k],v,msg=f"{case['map']}:{i}:{k}")
                        else:self.assertAlmostEqual(p[k],v,places=6,msg=f"{case['map']}:{i}:{k}")
                    self.assertAlmostEqual(dispersion(W[case['weapon']],p,False),point['spread'],places=8)
    def test_silent_walk_and_tag_snapshot(self):
        m=Match(settings(dict(mode='ffa',bots=0,limit=100)),[dict(id='a',nick='A'),dict(id='b',nick='B')]);a,b=m.actors.values();m.map={'blocks':[],'ramps':[],'solids':[]};a.update(x=0,y=0,z=0,protect=0);b.update(x=0,y=0,z=10,protect=0)
        for inverted in (False,True):
            m.events=[]
            for i in range(40):
                a['queue'].append(dict(seq=i+1,yaw=0,pitch=0,forward=True,shift=not inverted,sprint=inverted));m.step()
            self.assertFalse(any(e['type']=='step' and e['actor']=='a' for e in m.events))
            m.events=[]
            for i in range(40):
                a['queue'].append(dict(seq=i+41,yaw=0,pitch=0,forward=True,shift=inverted,sprint=inverted));m.step()
            self.assertTrue(any(e['type']=='step' and e['actor']=='a' for e in m.events))
        m.hurt(b,a,10,W[6]);snap=next(p for p in m.snapshot('a')['players'] if p['id']=='a');self.assertEqual(snap['tagLeft'],R['tagTime']);self.assertEqual(snap['tagStrength'],R['tagStrength']['rifle'])
    def test_step_distance_and_landing_exclusion(self):
        m=Match(settings(dict(mode='ffa',bots=0,limit=100)),[dict(id='a',nick='A')]);a=m.actors['a'];m.map={'blocks':[],'ramps':[],'solids':[]};a.update(x=0,y=0,z=0,vx=0,vy=0,vz=0,grounded=True)
        steps=[];lands=[]
        for i in range(90):
            m.events=[];a['queue'].append(dict(seq=i+1,yaw=0,pitch=0,forward=True,jump=i==30));m.step()
            kinds={e['type'] for e in m.events if e.get('actor')=='a'}
            if 'step' in kinds:steps.append(i);self.assertTrue(a['grounded']);self.assertNotIn('land',kinds)
            if 'land' in kinds:lands.append(i)
        self.assertGreater(len(steps),2);self.assertEqual(len(lands),1)
        self.assertTrue(all(b-a>=6 for a,b in zip(steps,steps[1:])))
        self.assertTrue(all(i-lands[0]>=5 for i in steps if i>lands[0]))
    def test_real_network_ticks_match_client_prediction_with_switches_and_tags(self):
        f=json.loads((Path(__file__).resolve().parents[2]/'fixtures'/'physics'/'movement-network-fixture.json').read_text(encoding='utf-8'));m=Match(settings(dict(mode='ffa',map=f['map'],bots=0,limit=100)),[dict(id='a',nick='A',kit=f['start']['kit'],vest=f['start']['vest'])]);a=m.actors['a'];a.update(f['start'])
        for cmd,expected in zip(f['actions'],f['states']):
            if 'tagWeapon' in cmd:apply_tag(a,W[cmd['tagWeapon']])
            a['queue'].append(cmd);m.step();snap=m.snapshot('a');self.assertEqual(snap['ack'],cmd['seq']);p=snap['players'][0]
            for k,v in expected.items():
                if isinstance(v,(str,bool)):self.assertEqual(p[k],v,msg=f"tick {cmd['seq']} {k}")
                else:self.assertAlmostEqual(p[k],v,places=6,msg=f"tick {cmd['seq']} {k}")
    def test_all_maps_bot_teams_score(self):
        for mode in ('ffa','tdm'):
            for map in ('foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge'):
                with self.subTest(mode=mode,map=map):
                    random.seed(42);m=Match(settings(dict(mode=mode,map=map,bots=5,limit=100)),[dict(id='p',nick='P',team='blue' if mode=='tdm' else None)])
                    # The longer arenas take more time to reach contact, and the human is idle.
                    for _ in range(2250):m.step();m.events=[]
                    self.assertGreater(sum(a['kills'] for a in m.actors.values()),0);self.assertTrue(all(math.isfinite(a['x']) and abs(a['x'])<=m.map['width']/2 for a in m.actors.values()));
                    if mode=='tdm':self.assertEqual(sum(a['team']=='blue' for a in m.actors.values()),3);self.assertGreater(m.scores['blue'],0);self.assertGreater(m.scores['red'],0)
    def test_bot_capacity_preparation_combat_and_respawn(self):
        for mode in ('ffa','tdm'):
            with self.subTest(mode=mode):
                random.seed(77)
                m=Match(settings(dict(mode=mode,maxPlayers=4,bots=3,limit=100)),[dict(id='human',nick='H',team='blue' if mode=='tdm' else None)],prepare=3)
                bots=[a for a in m.actors.values() if a['bot']];self.assertEqual(len(bots),3)
                if mode=='tdm':self.assertEqual(sum(a['team']=='blue' for a in m.actors.values()),2)
                pos=[(a['x'],a['z']) for a in bots]
                for _ in range(90):m.step()
                self.assertEqual(pos,[(a['x'],a['z']) for a in bots]);self.assertFalse(m.events)
                for _ in range(180):m.step()
                self.assertNotEqual(pos,[(a['x'],a['z']) for a in bots])
                a=next(b for b in bots if mode=='ffa' or b['team']=='red');h=m.actors['human'];h.update(protect=0,armor=0);a.update(protect=0,armor=0)
                m.hurt(a,h,1000,W[0]);self.assertEqual(h['hp'],0);self.assertGreaterEqual(a['kills'],1)
                m.spawn(h);a['protect']=0;m.hurt(h,a,1000,W[0]);self.assertEqual(a['hp'],0);old=a['gen'];m.spawn(a);self.assertEqual(a['gen'],old+1)
                snap=m.snapshot('human');self.assertEqual(sum(p['bot'] for p in snap['players']),3);self.assertTrue(any(p['bot'] and p['kills']>=1 for p in snap['players']));self.assertTrue(any(e['type']=='kill' for e in snap['events']))
    def test_room_capacity_reservations_and_zero_bots(self):
        r=Room('r','a',{'settings':dict(mode='ffa',maxPlayers=2,bots=8)});r.members['a']={'id':'a','team':None,'connected':True};self.assertEqual(r.bot_count(),1);self.assertTrue(r.can_start());r.members['b']={'id':'b','team':None,'connected':False};self.assertEqual(r.bot_count(),0);self.assertFalse(r.can_start())
        r.settings=settings(dict(mode='tdm',bots=0));r.members['a']['team']='blue';r.members['b'].update(team='red',connected=True);self.assertTrue(r.can_start());self.assertEqual(r.bot_count(),0)

class RestartTest(unittest.IsolatedAsyncioTestCase):
    async def test_restart_preserves_bots_and_resets_scores(self):
        class Socket:
            def __init__(self):self.messages=[]
            async def send(self,raw):self.messages.append(json.loads(raw))
        hub=Hub();ws=Socket();hub.sockets['a']=ws
        for mode in ('ffa','tdm'):
            await hub.handle('a',ws,dict(t='room.create',settings=dict(mode=mode,bots=3)))
            r=hub.locate('a');await hub.handle('a',ws,dict(t='room.start'));first=r.match_id;old=r.match
            old.actors['a']['kills']=3;old.actors['a']['hp']=1;old.ended=True
            await hub.handle('a',ws,dict(t='room.restart'));self.assertNotEqual(r.match_id,first);self.assertEqual(r.settings['bots'],3);self.assertEqual(sum(a['bot'] for a in r.match.actors.values()),3);self.assertEqual(r.match.actors['a']['kills'],0);self.assertEqual(r.match.actors['a']['hp'],100);self.assertEqual(r.match.prepare,3)
            await hub.handle('a',ws,dict(t='room.close'));self.assertIsNone(hub.locate('a'));await asyncio.wait_for(hub.outboxes[ws].idle.wait(),1);self.assertEqual(ws.messages[-1]['reason'],'HOST_CLOSED')
        hub.retire(ws)

class NetworkTest(unittest.IsolatedAsyncioTestCase):
    async def get(self,ws,t,pred=lambda m:True):
        async def read():
            while True:
                m=json.loads(await ws.recv())
                if m['t']==t and pred(m):return m
        return await asyncio.wait_for(read(),5)
    async def send(self,ws,t,**kw):await ws.send(json.dumps(dict(t=t,**kw)))
    async def hello(self,ws):await self.send(ws,'hello',v=1);return (await self.get(ws,'welcome'))['id']
    async def test_carbine_and_revolver_on_both_clients(self):
        async with connect(URL) as host, connect(URL) as guest:
            first, second = await self.hello(host), await self.hello(guest)
            await self.send(host, 'room.create', nick='One', name='Armory', kit=[9, 10], vest=1,
                            settings=dict(mode='ffa', bots=0))
            room = await self.get(host, 'room.state')
            await self.send(guest, 'room.join', nick='Two', roomId=room['roomId'], kit=[10, 9], vest=1)
            await self.get(host, 'room.state', lambda s: len(s['players']) == 2)
            await self.send(host, 'room.start')
            match_id = (await self.get(host, 'room.start'))['matchId']

            def player(snapshot, identity):
                return next(a for a in snapshot['players'] if a['id'] == identity)

            async def ready(ws, identity):
                snap = await self.get(ws, 'snapshot', lambda s: s['prepareSecond'] == 0)
                self.assertEqual(player(snap, first)['kit'], [9, 10])
                self.assertEqual(player(snap, second)['kit'], [10, 9])
                await self.send(ws, 'match.enter', matchId=match_id, gen=player(snap, identity)['gen'])
                await self.get(ws, 'snapshot', lambda s: not player(s, identity)['awaitingEntry']
                               and not player(s, identity)['drawLeft'])

            await asyncio.gather(ready(host, first), ready(guest, second))
            for ws in (host, guest):
                await self.send(ws, 'input', matchId=match_id, seq=1, press=True, fire=True)
                await self.send(ws, 'input', matchId=match_id, seq=2, fire=False)
            for ws, selected, remaining in ((host, 9, 29), (guest, 10, 5)):
                snap = await self.get(ws, 'snapshot', lambda s: s['ack'] >= 2 and
                                      all(player(s, uid)['shots'] for uid in (first, second)))
                self.assertEqual(snap['slots'][selected]['ammo'], remaining)
                self.assertEqual(player(snap, first)['weapon'], 9)
                self.assertEqual(player(snap, second)['weapon'], 10)

    async def test_two_clients_room_snapshot_reconnect_and_host_permissions(self):
        async with connect(URL) as a,connect(URL) as b:
            ida=await self.hello(a);idb=await self.hello(b);await self.send(a,'room.create',nick='Alpha',name='Test',settings=dict(mode='tdm',bots=4));sa=await self.get(a,'session');r=await self.get(a,'room.state');rid=r['roomId'];await self.send(b,'room.list');self.assertTrue(any(x['id']==rid for x in (await self.get(b,'room.list'))['rooms']));await self.send(b,'room.join',roomId=rid,nick='Beta');sb=await self.get(b,'session');await self.get(b,'room.state');await self.get(a,'room.state',lambda m:len(m['players'])==2);await self.send(b,'room.start');self.assertEqual((await self.get(b,'error'))['code'],'HOST_ONLY');await self.send(a,'room.start');start=await self.get(a,'room.start');mid=start['matchId'];await self.get(b,'room.start');
            async def countdown(ws):
                numbers=[]
                while True:
                    snap=await self.get(ws,'snapshot');n=snap['prepareSecond']
                    if not numbers or numbers[-1]!=n:numbers.append(n)
                    if n==0:return numbers,snap
            (nums_a,s),(nums_b,first_b)=await asyncio.gather(countdown(a),countdown(b));self.assertEqual(nums_a,[3,2,1,0]);self.assertEqual(nums_b,nums_a);self.assertEqual(s['tick'],first_b['tick']);self.assertEqual(len(s['players']),6);self.assertEqual(sum(p['team']=='blue' for p in s['players']),3);self.assertEqual(sum(p['team']=='red' for p in s['players']),3);p=next(p for p in s['players'] if p['id']==ida)
            self.assertTrue(p['awaitingEntry'])
            await self.send(a,'input',matchId=mid,seq=1,fire=True,press=True,right=True)
            staged=await self.get(a,'snapshot',lambda m:m['ack']>=1)
            idle=next(item for item in staged['players'] if item['id']==ida)
            self.assertEqual((idle['x'],idle['z'],idle['shots']),(p['x'],p['z'],0))
            await self.send(a,'match.enter',matchId=mid,gen=p['gen'])
            await self.send(a,'input',matchId=mid,seq=2,yaw=0,pitch=0,right=True,x=10000,hp=999,weapon=4);s=await self.get(a,'snapshot',lambda m:m['ack']>=2);q=next(p for p in s['players'] if p['id']==ida);self.assertNotEqual(q['x'],10000);self.assertLessEqual(q['hp'],100);self.assertEqual(q['weapon'],0);self.assertNotEqual((q['x'],q['z']),(p['x'],p['z']));s2=await self.get(b,'snapshot',lambda m:m['tick']>=s['tick']);self.assertEqual(s2['matchId'],mid);await b.close();await self.get(a,'room.state',lambda m:not next(p for p in m['players'] if p['id']==idb)['connected']);
            async with connect(URL) as c:
                await self.hello(c);await self.send(c,'resume',token=sb['token']);self.assertEqual((await self.get(c,'session'))['id'],idb);await self.get(c,'room.start');snap=await self.get(c,'snapshot',lambda m: any(p['id']==idb and p['connected'] for p in m['players']));self.assertEqual(snap['matchId'],mid);await self.send(a,'room.stop');await self.get(c,'room.state',lambda m:m['phase']=='lobby');await self.send(a,'room.leave');await self.get(c,'room.state',lambda m:m['hostId']==idb);await self.send(c,'room.leave');await self.get(c,'room.left')
    async def test_configure_bots_ffa_tdm_snapshots_and_close(self):
        async with connect(URL) as a,connect(URL) as b:
            await self.hello(a);await self.hello(b)
            await self.send(a,'room.create',nick='Host',settings=dict(mode='ffa',maxPlayers=4,bots=3));session=await self.get(a,'session');r=await self.get(a,'room.state');self.assertEqual(r['botsEffective'],3)
            await self.send(b,'room.join',roomId=r['roomId'],nick='Guest');await self.get(b,'session');await self.get(b,'room.state');r=await self.get(a,'room.state',lambda m:len(m['players'])==2);self.assertEqual(r['botsEffective'],2);self.assertEqual(r['settings']['bots'],3)
            for mode,bots,expected in [('ffa',1,1),('tdm',3,3),('tdm',0,0)]:
                cfg=dict(mode=mode,maxPlayers=4,bots=bots,map='oasis',difficulty='hard',limit=30,seconds=180)
                await self.send(a,'room.configure',settings=cfg)
                states=await asyncio.gather(self.get(a,'room.state',lambda m:m['settings']['bots']==bots),self.get(b,'room.state',lambda m:m['settings']['bots']==bots));self.assertEqual(states[0]['settings'],states[1]['settings']);self.assertEqual(states[0]['botsEffective'],expected)
                await self.send(a,'room.start');start=await self.get(a,'room.start');await self.get(b,'room.start');self.assertEqual(start['settings']['bots'],expected)
                snaps=await asyncio.gather(self.get(a,'snapshot'),self.get(b,'snapshot'));self.assertEqual(sum(p['bot'] for p in snaps[0]['players']),expected);self.assertEqual([p['id'] for p in snaps[0]['players']],[p['id'] for p in snaps[1]['players']]);self.assertEqual(len(snaps[0]['players']),expected+2)
                if expected and mode=='tdm':self.assertLessEqual(abs(sum(p['team']=='blue' for p in snaps[0]['players'])-sum(p['team']=='red' for p in snaps[0]['players'])),1)
                await self.send(a,'room.stop');await self.get(a,'room.state',lambda m:m['phase']=='lobby');await self.get(b,'room.state',lambda m:m['phase']=='lobby')
            await self.send(b,'room.close');self.assertEqual((await self.get(b,'error'))['code'],'HOST_ONLY');await self.send(a,'room.close');self.assertEqual((await self.get(a,'room.left'))['reason'],'HOST_CLOSED');self.assertEqual((await self.get(b,'room.left'))['reason'],'HOST_CLOSED');await self.send(b,'room.list');self.assertFalse(any(x['id']==r['roomId'] for x in (await self.get(b,'room.list'))['rooms']));await self.send(a,'resume',token=session['token']);self.assertEqual((await self.get(a,'error'))['code'],'RESUME_EXPIRED')
    async def test_one_human_tdm_with_bots_and_no_opponent_rejection(self):
        async with connect(URL) as a:
            await self.hello(a);await self.send(a,'room.create',settings=dict(mode='tdm',bots=0));await self.get(a,'session');r=await self.get(a,'room.state');self.assertFalse(r['canStart']);await self.send(a,'room.start');self.assertEqual((await self.get(a,'error'))['code'],'NEED_PARTICIPANTS');await self.send(a,'room.configure',settings=dict(mode='tdm',bots=5));r=await self.get(a,'room.state');self.assertTrue(r['canStart']);await self.send(a,'room.start');await self.get(a,'room.start');s=await self.get(a,'snapshot');self.assertEqual(sum(p['bot'] for p in s['players']),5);self.assertEqual(sum(p['team']=='blue' for p in s['players']),3);await self.send(a,'room.close');await self.get(a,'room.left')
    async def test_resume_replaces_stale_socket_and_accepts_new_input(self):
        async with connect(URL) as a,connect(URL) as b:
            old=await self.hello(a);await self.hello(b)
            await self.send(a,'room.create',nick='Alpha',settings=dict(mode='ffa',bots=0))
            session=await self.get(a,'session');r=await self.get(a,'room.state')
            await self.send(b,'room.join',roomId=r['roomId'],nick='Beta');await self.get(b,'session');await self.get(b,'room.state');await self.get(a,'room.state',lambda m:len(m['players'])==2)
            await self.send(a,'room.start');mid=(await self.get(a,'room.start'))['matchId'];await self.get(b,'room.start');await self.get(a,'snapshot')
            await self.send(a,'input',matchId=mid,seq=42,yaw=0,pitch=0,right=True);await self.get(a,'snapshot',lambda m:m['ack']==42)
            async with connect(URL) as c:
                await self.hello(c);await self.send(c,'resume',token=session['token']);self.assertEqual((await self.get(c,'session'))['id'],old)
                await self.get(c,'room.start');snap=await self.get(c,'snapshot');self.assertEqual(snap['ack'],42);self.assertEqual(snap['matchId'],mid)
                await asyncio.wait_for(a.wait_closed(),3);self.assertEqual(a.close_code,4001)
                await self.send(c,'input',matchId=mid,seq=43,yaw=0,pitch=0,left=True);await self.get(c,'snapshot',lambda m:m['ack']==43)
                await self.send(c,'room.stop');await self.get(c,'room.state',lambda m:m['phase']=='lobby');await self.send(c,'room.leave');await self.get(c,'room.left');await self.send(b,'room.leave');await self.get(b,'room.left')
    async def test_resume_lobby_preserves_membership(self):
        async with connect(URL) as a:
            old=await self.hello(a);await self.send(a,'room.create',nick='Lobby');session=await self.get(a,'session');r=await self.get(a,'room.state')
        async with connect(URL) as b:
            await self.hello(b);await self.send(b,'resume',token=session['token']);self.assertEqual((await self.get(b,'session'))['id'],old);rr=await self.get(b,'room.state');self.assertEqual(rr['roomId'],r['roomId']);self.assertEqual(rr['phase'],'lobby');await self.send(b,'room.leave');await self.get(b,'room.left')
    async def test_malformed_messages_do_not_crash_server(self):
        async with connect(URL) as a:
            await self.hello(a);await self.send(a,'room.join',roomId=[]);self.assertEqual((await self.get(a,'error'))['code'],'ROOM_UNAVAILABLE');await self.send(a,'room.create',settings={'map':[],'difficulty':{}},nick='Safe');await self.get(a,'session');r=await self.get(a,'room.state');self.assertEqual(r['settings']['map'],'foundry');await self.send(a,'room.loadout',kit=[4,2]);self.assertEqual((await self.get(a,'error'))['code'],'INVALID_LOADOUT');await self.send(a,'room.leave');await self.get(a,'room.left')
if __name__=='__main__':unittest.main()
