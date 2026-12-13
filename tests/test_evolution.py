import unittest
from server.match import Match, W, valid_kit, equip_armor, regenerate, interval, steady, mobility, world, blocked, R, DT
from server.rooms import settings
class Evolution(unittest.TestCase):
    def match(self):return Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A',kit=[3,1],vest=1),dict(id='b',nick='B',kit=[0,1],vest=2)])
    def test_budget(self):
        for i in range(len(W)):
            for j in range(len(W)):
                for v in range(3):self.assertEqual(valid_kit([i,j],v),i!=j and W[i]['kind']!='knife' and W[j]['kind']!='knife' and W[i]['cost']+W[j]['cost']+v<=8)
        self.assertFalse(valid_kit([0],True));self.assertFalse(valid_kit([0],3))
    def test_damage_rewards_regen(self):
        m=self.match();a,b=m.actors.values();b['protect']=0;a.update(hp=42,armor=0,reloadLeft=2);a['slots'][3].update(ammo=2,reserve=3,cooldown=.8);m.hurt(a,b,60,W[3]);self.assertEqual((b['hp'],b['armor']),(90,0));regenerate(b,5);self.assertEqual(b['hp'],90);regenerate(b,1);self.assertEqual((b['hp'],b['armor']),(96,3));m.hurt(a,b,200,W[3]);self.assertEqual((a['hp'],a['armor'],a['kills']),(42,0,1));self.assertEqual(a['slots'][3]['cooldown'],.8);self.assertEqual((a['slots'][3]['ammo'],a['slots'][3]['reserve']),(100,200))
    def test_cadence(self):
        m=self.match();a,b=m.actors.values();a.update(drawLeft=0,protect=0);b['hp']=0
        for i in range(600):m.combat(a,{'fire':True,'ads':True})
        self.assertIn(a['shots'],range(54,57));self.assertAlmostEqual(interval(W[3],0,False),1/8.5);self.assertAlmostEqual(interval(W[3],1.8,False),1/11);self.assertAlmostEqual(steady(W[3],2.5),.75);self.assertAlmostEqual(mobility(W[3],True,0),.76)
    def test_spawns(self):
        for name in ['foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge']:
            m=world(name);self.assertEqual(len(m['spawns']),16);self.assertTrue(all(not blocked(m,s['x'],s['z'],s['y'],R['height']) for s in m['spawns']))
    def test_assists(self):
        m=Match(settings(dict(mode='tdm',bots=0)),[dict(id='a',nick='A',team='blue'),dict(id='b',nick='B',team='red'),dict(id='c',nick='C',team='blue')]);a,b,c=(m.actors[i] for i in 'abc');b['protect']=0;m.hurt(c,b,30,W[0]);m.hurt(a,b,100,W[2]);self.assertEqual(c['assists'],1);self.assertEqual(a['kills'],1);self.assertEqual(a['bestStreak'],1)
