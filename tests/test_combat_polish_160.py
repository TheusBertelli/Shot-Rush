import unittest
from server.match import Match, W
from server.rooms import settings

class CombatPolishTest(unittest.TestCase):
    def test_hurt_and_direction_keep_generation_at_emission(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A'),dict(id='b',nick='B')])
        a,b=m.actors['a'],m.actors['b'];b['protect']=0
        generation=b['gen'];self.assertGreater(m.hurt(a,b,10,W[0]),0)
        relevant=[e for e in m.events if e['type'] in ('hurt','damage.direction')]
        self.assertEqual(len(relevant),2)
        b['gen']+=1
        for e in relevant:
            self.assertEqual(e['targetGen'],generation)
            self.assertEqual(e['actorGen'],a['gen'])
    def test_emit_preserves_explicit_generation_and_adds_metadata_to_reload(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A')]);a=m.actors['a']
        m.emit('equip',actor='a',weapon=W[0]['id']);self.assertEqual(m.events[-1]['actorGen'],a['gen'])
        m.emit('shot',actor='a',actorGen=0,weapon=W[0]['id']);self.assertEqual(m.events[-1]['actorGen'],0)
