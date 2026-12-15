import unittest
from server.match import cast, boxplanes, ROCKET_RADIUS, W, splash, Match
from server.rooms import settings

def actor(x,z):return dict(x=x,y=0,z=z,yaw=0,height=1.72,hp=100)
class NightfallTests(unittest.TestCase):
    def test_sweep_thin_wall_and_ground(self):
        m={'solids':[boxplanes(0,1.5,-.47,4,3,.02)],'solidBounds':[(-2,2,0,3,-.48,-.46)]}
        h=cast(m,[],[0,1,0],[0,0,-1],1,ROCKET_RADIUS);self.assertTrue(h['world']);self.assertAlmostEqual(h['distance'],.46-ROCKET_RADIUS);self.assertAlmostEqual(h['point'][2],-.46)
        h=cast({'solids':[]},[],[0,.5,0],[0,-1,0],1,ROCKET_RADIUS);self.assertAlmostEqual(h['point'][1],0)
    def test_grazing_target(self):
        a=actor(0,-3);m={'solids':[]};self.assertIsNone(cast(m,[a],[.2,1.57,0],[0,0,-1],4)['target']);self.assertIs(cast(m,[a],[.2,1.57,0],[0,0,-1],4,ROCKET_RADIUS)['target'],a)
    def test_splash_low_step_and_full_wall(self):
        a=actor(0,-2);h=dict(point=[0,.15,0],normal=[0,1,0],target=None)
        self.assertGreater(splash({'solids':[boxplanes(0,.125,-1,4,.25,.2)]},h,a,W[4]),0)
        self.assertEqual(splash({'solids':[boxplanes(0,1.5,-1,4,3,.2)]},h,a,W[4]),0)
    def test_authoritative_rocket_exact_aim_and_no_self_collision(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='Alpha',kit=[4]),dict(id='b',nick='Bravo')]);a,b=m.actors['a'],m.actors['b'];m.map={'solids':[]};a.update(x=0,y=0,z=0,yaw=0,pitch=0,vx=0,drawLeft=0,protect=0,grounded=True);b.update(x=0,y=0,z=-10,protect=0)
        m.combat(a,{'press':True});self.assertEqual(len(m.rockets),1);self.assertEqual(m.rockets[0]['d'],[0,0,-1]);m.projectiles();self.assertEqual(a['hp'],100);self.assertEqual(len(m.rockets),1)
        for _ in range(20):m.projectiles()
        self.assertLess(b['hp'],100);self.assertEqual(a['hits'],1);self.assertEqual(len(m.rockets),0)
