import math, unittest
from server.match import Match, W, interval, steady, blocked, R
from server.rooms import settings
class Rebalance(unittest.TestCase):
    def test_weapon_balance(self):
        self.assertLess(W[0]['damage']/W[0]['interval'],34/.085*.8)
        self.assertLess(W[3]['damage']/interval(W[3],3,True),29*13*.8)
        self.assertEqual(steady(W[3],3),.75)
        self.assertGreater(W[4]['damage']*W[4]['splashScale'],97.5)
    def test_death_and_respawn_distance(self):
        for name in ['foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge']:
            with self.subTest(map=name):
                m=Match(settings(dict(mode='ffa',bots=0,map=name)),[dict(id='a',nick='A'),dict(id='b',nick='B')]);a,b=m.actors.values();b['protect']=0;a.update(m.map['spawns'][0]);m.hurt(a,b,999,W[2]);self.assertEqual(b['respawn'],1.5);gen=b['gen']
                for _ in range(44):m.step()
                self.assertEqual(b['hp'],0);self.assertEqual(b['gen'],gen)
                for _ in range(1):m.step()
                self.assertEqual(b['hp'],100);self.assertEqual(b['gen'],gen+1);self.assertGreaterEqual(math.hypot(a['x']-b['x'],a['z']-b['z']),12);self.assertFalse(blocked(m.map,b['x'],b['z'],b['y'],R['height']))
