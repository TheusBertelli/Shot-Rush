import unittest
from server.match import world, blocked, surfaces, move, R, Match, MAPS
from server.rooms import settings

class PerformanceUpdateTest(unittest.TestCase):
    def test_spatial_equivalence_all_arenas(self):
        for name in MAPS:
            with self.subTest(name=name):
                indexed=world(name);linear={k:v for k,v in indexed.items() if k!='_spatial'}
                for b in indexed['blocks']:
                    for x in (b['x']-b['w']/2-.31,b['x'],b['x']+b['w']/2+.31):
                        for z in (b['z']-b['d']/2-.31,b['z'],b['z']+b['d']/2+.31):
                            self.assertEqual(surfaces(indexed,x,z),surfaces(linear,x,z))
                            for y in (0,b['y'],b['y']+b['h']):
                                self.assertEqual(blocked(indexed,x,z,y,R['height']),blocked(linear,x,z,y,R['height']))
                match=Match(settings(dict(map=name,mode='ffa',bots=0)),[dict(id='p',nick='P')]);a=dict(match.actors['p']);b=dict(a)
                for i in range(600):
                    cmd=dict(forward=i%160<100,back=i%160>=100,left=i%90<40,shift=i%200<30,crouch=i%180<30,jump=i%120==0)
                    move(a,cmd,indexed,1);move(b,cmd,linear,1);self.assertEqual(a,b)
    def test_shared_snapshot_preserves_personal_ack_and_slots(self):
        match=Match(settings(dict(mode='ffa',bots=1)),[dict(id='a',nick='A'),dict(id='b',nick='B')]);match.actors['a']['ack']=7;match.actors['b']['ack']=14
        shared=match.snapshot_shared();self.assertNotIn('ack',shared);self.assertNotIn('slots',shared)
        for id in ('a','b'):
            snapshot=match.snapshot(id,shared);self.assertEqual(snapshot,match.snapshot(id));self.assertEqual(snapshot['ack'],match.actors[id]['ack']);self.assertEqual(snapshot['slots'],match.actors[id]['slots'])
        self.assertIs(match.snapshot('a',shared)['players'],match.snapshot('b',shared)['players'])
