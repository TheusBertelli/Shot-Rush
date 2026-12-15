import json, unittest
from pathlib import Path
from server.ai_foundation import AI, choose_action, confidence, in_view, hearing_range, sound_position
from server.match import Match, W
from server.rooms import settings
class AIFoundation(unittest.TestCase):
    def test_shared_cases(self):
        for f in json.loads((Path(__file__).resolve().parents[2]/'fixtures'/'ai'/'ai-foundation.json').read_text(encoding='utf-8')):
            with self.subTest(f=f['name']):self.assertEqual(choose_action(f['state'],'PATROL',10),f['expected'])
    def test_perception(self):
        self.assertTrue(in_view(0,0,-3,2.5));self.assertFalse(in_view(0,0,3,2.5));self.assertEqual(confidence(2.5,5),.5);self.assertEqual(sound_position([1,0,-1]),dict(x=1.5,y=0,z=-1.5));self.assertLess(hearing_range('step',AI['difficulty']['medium'],True),12)
    def test_live_authoritative_hearing_and_damage(self):
        m=Match(settings(dict(bots=1,mode='ffa',maxPlayers=2)),[dict(id='p',nick='P')]);p=m.actors['p'];b=m.actors['bot-0'];b.update(x=0,y=0,z=0,yaw=0,protect=0,seen=False);p.update(x=0,y=0,z=4,protect=0);m.map=dict(blocks=[],ramps=[],solids=[],width=60,depth=60);m.hear('step',[0,0,4],p);self.assertGreater(b['memory'],0);self.assertNotEqual(b['lastKnown']['z'],p['z']);old=dict(b['lastKnown']);p['z']=8;self.assertEqual(b['lastKnown'],old);m.hurt(p,b,1,W[2]);self.assertEqual(b['lastKnown'],old)
    def test_two_scans_and_memory_after_loss(self):
        m=Match(settings(dict(bots=1,mode='ffa',maxPlayers=2)),[dict(id='p',nick='P')]);p=m.actors['p'];b=m.actors['bot-0'];b.update(x=0,y=0,z=0,yaw=0,protect=0,scan=0,think=999);p.update(x=0,y=0,z=-6,protect=0);m.map=dict(blocks=[],ramps=[],solids=[],width=60,depth=60)
        m.ai(b);self.assertIsNone(b['target']);b['scan']=0;m.ai(b);self.assertEqual(b['target'],'p');old=dict(b['lastKnown']);p['z']=6;b['scan']=0;m.ai(b);self.assertIsNone(b['target']);self.assertEqual(b['lastKnown'],old);b['memory']=.001;b['scan']=0;m.ai(b);self.assertIsNone(b['lastKnown'])
