import math, unittest
from server.match import Match, MAPS, W, cast, blocked, R
from server.rooms import settings

class ImpactArchitecture(unittest.TestCase):
    def duel(self, weapon=5, mode='ffa'):
        m=Match(settings(dict(mode=mode,bots=0)),[dict(id='a',nick='Alpha',kit=[weapon],team='blue'),dict(id='b',nick='Bravo',vest=2,team='red')]);a,b=m.actors['a'],m.actors['b'];m.map={'solids':[]};a.update(x=0,y=0,z=0,yaw=0,pitch=math.atan2(-.52,2),drawLeft=0,protect=0,grounded=True);b.update(x=0,y=0,z=-2,yaw=0,protect=0);return m,a,b
    def test_grouped_kill_confirmation(self):
        m,a,b=self.duel();m.combat(a,{'press':True});shot=next(e for e in m.events if e['type']=='shot');kill=next(e for e in m.events if e['type']=='kill');self.assertEqual(shot['confirmedKind'],'kill');self.assertEqual(shot['eliminated'],['Bravo']);self.assertEqual(len(shot['confirmedImpacts']),1);self.assertLess(kill['eventId'],shot['eventId']);self.assertEqual(a['hits'],1)
    def test_protected_target_has_no_feedback(self):
        m,a,b=self.duel();b['protect']=2;m.combat(a,{'press':True});e=next(e for e in m.events if e['type']=='shot');self.assertEqual(e['damage'],0);self.assertIsNone(e['confirmedKind']);self.assertEqual(e['confirmedImpacts'],[])
    def test_roofs_are_authoritative_solids(self):
        for name in MAPS:
            m=Match(settings(dict(map=name,mode='tdm',bots=0)),[dict(id='p',nick='P',team='blue')]);extra=[b for b in m.map['blocks'] if b['id'].startswith('arch059_') and b.get('overhead')];self.assertGreater(len(extra),1)
            for b in extra:self.assertTrue(blocked(m.map,b['x'],b['z'],b['y']+.01,.1))
            for s in m.map['spawns']+m.map['tdmSpawns']:self.assertFalse(blocked(m.map,s['x'],s['z'],s['y'],R['height']))
