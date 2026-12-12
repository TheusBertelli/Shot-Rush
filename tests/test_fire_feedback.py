import unittest
from server.match import Match, W
from server.rooms import settings

class FireFeedbackTest(unittest.TestCase):
    def test_authoritative_events_identify_command_and_generation(self):
        for i in (0,4):
            m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A',kit=[i]),dict(id='b',nick='B')]);a=m.actors['a'];a.update(drawLeft=0,protect=0);a['queue'].append(dict(seq=17,yaw=0,pitch=0,forward=True,fire=True,press=True));m.step()
            e=next(e for e in m.events if e['type'] in ('shot','launch'))
            self.assertEqual((e['inputSeq'],e['actorGen'],e['weapon']),(17,a['gen'],W[i]['id']))
            self.assertEqual(m.snapshot('a')['ack'],17);self.assertEqual(a['slots'][i]['ammo'],W[i]['mag']-1)
