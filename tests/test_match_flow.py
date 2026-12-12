import unittest
from server.match import Match,W,knock,TICK
from server.rooms import settings
class MatchFlow(unittest.TestCase):
    def test_authoritative_preparation(self):
        m=Match(settings(dict(mode='ffa',bots=1)),[dict(id='a',nick='A')],prepare=3)
        a=m.actors['a'];initial=m.left;pos=(a['x'],a['z']);ammo=a['slots'][0]['ammo']
        a['queue'].append(dict(seq=1,yaw=0,pitch=0,forward=True,fire=True,press=True))
        for _ in range(90):m.step()
        self.assertEqual(m.prepare,0);self.assertEqual(m.left,initial);self.assertEqual((a['x'],a['z']),pos);self.assertEqual(a['slots'][0]['ammo'],ammo);self.assertEqual(a['ack'],1);self.assertFalse(a['queue']);self.assertEqual(m.snapshot('a')['prepare'],0)
        m.step();self.assertLess(m.left,initial)
    def test_knockback(self):
        a=dict(x=1,z=0,vx=0,vy=0,vz=0,hp=100);w=W[4];knock(a,[0,0,0],w['damage']*w['splashScale'],w);self.assertEqual((a['vx'],a['vy']),(12,6));self.assertAlmostEqual(w['projectileSpeed'],24*1.18)
