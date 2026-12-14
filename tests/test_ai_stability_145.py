import random, unittest
from server.match import Match, world, MAPS, visible, ai_visible, TICK, AI
from server.rooms import settings
class AIStability(unittest.TestCase):
    def fixture(self):
        m=Match(settings(dict(bots=1,mode='ffa',maxPlayers=2)),[dict(id='p',nick='P')]);p=m.actors['p'];b=m.actors['bot-0'];m.map=dict(blocks=[],ramps=[],solids=[],width=60,depth=60)
        b.update(x=0,y=0,z=0,yaw=0,protect=0,scan=0,think=999);p.update(x=0,y=0,z=-6,protect=0)
        return m,b,p
    def test_boolean_visibility_equivalent_to_original_on_all_maps(self):
        rng=random.Random(145);count=0
        for name in MAPS:
            m=world(name)
            for _ in range(240):
                a=[rng.uniform(-m['width']/2,m['width']/2),rng.uniform(0,5),rng.uniform(-m['depth']/2,m['depth']/2)]
                b=[rng.uniform(-m['width']/2,m['width']/2),rng.uniform(0,5),rng.uniform(-m['depth']/2,m['depth']/2)]
                self.assertEqual(ai_visible(m,a,b),visible(m,a,b),(name,a,b));count+=1
        self.assertEqual(count,len(MAPS)*240)
    def test_generation_requires_fresh_confirmation(self):
        m,b,p=self.fixture()
        def scan():
            m.aiScans=3;b.update(scan=0,yaw=0);m.ai(b)
        scan();scan();self.assertEqual(b['target'],'p');p['gen']+=1;b['combatState']['remaining']=3;scan();self.assertIsNone(b['target']);self.assertIsNone(b['observed']);self.assertEqual(b['combatState']['remaining'],0);scan();self.assertEqual(b['target'],'p');self.assertEqual(b['observedGen'],p['gen']);self.assertGreater(b['reaction'],0)
    def test_adaptation_decay_with_no_decision_budget(self):
        m,b,p=self.fixture();p['z']=6;b.update(scan=999,think=999);m.aiPlans=0;b['adaptation']['confidence']=1
        for _ in range(30):m.ai(b)
        self.assertAlmostEqual(b['adaptation']['confidence'],1-1/AI['adaptation']['decaySeconds'])
