import unittest
from server.ai_adaptation import *
from server.match import Match, W, DIFF
from server.rooms import settings
class AdaptationTests(unittest.TestCase):
    def test_damage_parity(self):
        for name in DIFF:
            m=Match(settings(dict(map='foundry',mode='ffa',bots=1,maxPlayers=2,difficulty=name)),[dict(id='p',nick='P',team=None)])
            b=m.actors['bot-0'];p=m.actors['p'];p.update(hp=100,armor=0,protect=0);b.update(hp=100,armor=0,protect=0)
            self.assertEqual(m.hurt(b,p,30,W[0]),30);self.assertEqual(p['hp'],70)
            self.assertEqual(m.hurt(p,b,30,W[0]),30);self.assertEqual(b['hp'],70)
            self.assertEqual(DIFF[name][2:],(1,1))
    def test_bounded_and_reset(self):
        s=new_adaptation();p=AI['difficulty']['insane']
        for _ in range(5):observe_encounter(s,3,3)
        self.assertEqual(adaptation_bias(s,p),(1,0));observe_encounter(s,3,3)
        self.assertGreater(adaptation_bias(s,p)[0],1)
        for _ in range(50):observe_encounter(s,3,3)
        self.assertLessEqual(adaptation_bias(s,p)[0],1.18);self.assertLessEqual(adaptation_bias(s,p)[1],8)
        s['confidence']=0;self.assertEqual(adaptation_bias(s,p),(1,0))
    def test_real_lan_observation_gate(self):
        m=Match(settings(dict(map='foundry',mode='ffa',bots=1,maxPlayers=2,difficulty='insane')),[dict(id='p',nick='P',team=None)]);b=m.actors['bot-0'];p=m.actors['p'];m.map=dict(blocks=[],ramps=[],solids=[],width=60,depth=60)
        b.update(x=0,y=0,z=0,yaw=0,protect=0,scan=0,think=999);p.update(x=0,y=0,z=-7,protect=0)
        m.hear('shot',[0,1,-7],p);self.assertEqual(b['adaptation']['samples'],0)
        m.ai(b);self.assertEqual(b['adaptation']['samples'],0);b.update(scan=0,yaw=0);m.ai(b);self.assertEqual(b['adaptation']['samples'],1)
        p['z']=7;b.update(scan=0,yaw=0,adaptWait=0);m.ai(b);self.assertEqual(b['adaptation']['samples'],1)
