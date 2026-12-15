import unittest, math
from server.match import Match, world, nav_traversable, physical_connector, navigation, tactical_navigation, move, R, DT, blocked
from server.rooms import settings
from server.tactical_navigation import TacticalNavigation, track_progress, reached, C
class TacticalNavigationTests(unittest.TestCase):
    def test_all_maps_route_edges_and_connector(self):
        for name in ('foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge'):
            with self.subTest(name=name):
                m=world(name);nav=tactical_navigation(name);a=m['spawns'][0];b=m['spawns'][-1];path=nav.route(a,b)
                self.assertTrue(path);self.assertTrue(nav_traversable(m,a,path[0]));self.assertLessEqual(nav.expansions,C['maxExpansions'])
                for x,y in zip(path,path[1:]):self.assertTrue(nav_traversable(m,x,y))
    def test_progress_and_height(self):
        a=dict(x=0,y=0,z=0);n=dict(x=1,y=0,z=0,id=1);s=dict(id=-1,elapsed=0,best=math.inf)
        self.assertFalse(any(track_progress(s,a,n,.1,False) for _ in range(30)))
        self.assertTrue(any(track_progress(s,a,n,.1,True) for _ in range(30)))
        self.assertFalse(reached(dict(x=1,y=3,z=0),n))
    def test_lan_route_to_mezzanine_and_no_teleport(self):
        m=Match(settings(dict(map='foundry',mode='ffa',bots=1,maxPlayers=2)),[]);b=m.actors['bot-0'];start=m.map['spawns'][0];b.update(x=start['x'],y=start['y'],z=start['z'],vx=0,vy=0,vz=0,brain='PATROL',think=999,scan=999);self.assertTrue(m.plan(b,dict(x=0,y=3.5,z=0)))
        for _ in range(30*50):
            cmd,speed=m.ai(b)
            for _ in range(4):move(b,cmd,m.map,speed)
            self.assertFalse(blocked(m.map,b['x'],b['z'],b['y'],R['height']))
            if not b['path']:break
        self.assertGreater(b['y'],3.2);self.assertLess(math.hypot(b['x'],b['z']),1.5)
        old=(b['x'],b['y'],b['z']);m.recover_route(b,m.nav['nodes'][0]);self.assertEqual(old,(b['x'],b['y'],b['z']));self.assertEqual(b['navRecoveries'],1)
    def test_shot_does_not_bypass_coarse_hearing(self):
        m=Match(settings(dict(map='foundry',mode='ffa',bots=1,maxPlayers=2)),[dict(id='p',nick='P')]);a=m.actors['p'];b=m.actors['bot-0'];a.update(x=1,y=0,z=4,yaw=0,drawLeft=0,protect=0);b.update(x=1,y=0,z=7,seen=False,protect=0,brain='PATROL',memory=0,lastKnown=None);m.map=dict(blocks=[],ramps=[],solids=[],width=60,depth=60);m.combat(a,dict(fire=True,press=True));self.assertIsNotNone(b['lastKnown']);self.assertNotEqual(b['lastKnown']['z'],a['z']);self.assertEqual(b['stimulus'],'shot')

    def test_physical_egress_wall_margin(self):
        m=dict(width=20,depth=20,blocks=[dict(x=0,y=0,z=0,w=2,d=4,h=3)],ramps=[]);a=dict(x=1.32,y=0,z=0,grounded=True);goal=dict(x=1.4,y=0,z=1)
        self.assertFalse(nav_traversable(m,a,goal));self.assertTrue(physical_connector(m,a,goal));self.assertFalse(physical_connector(m,a,dict(x=-1.4,y=0,z=0)));self.assertFalse(physical_connector(m,a,dict(x=2,y=3,z=0)))
