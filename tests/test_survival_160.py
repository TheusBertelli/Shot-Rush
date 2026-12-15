import unittest
from server.match import Match, W, KNIFE, equip_armor, regenerate, elimination_ammo, DT
from server.rooms import settings

class Survival160(unittest.TestCase):
    def test_regen_and_death(self):
        for vest in range(3):
            a={'hp':40};equip_armor(a,vest);a['armor']=0
            regenerate(a,5.75);self.assertEqual(a['hp'],40)
            regenerate(a,.5);self.assertEqual((a['hp'],a['armor']),(41,vest*.25))
            regenerate(a,100);self.assertEqual((a['hp'],a['armor']),(100,25*vest))
            a.update(hp=0,armor=0);regenerate(a,100);self.assertEqual((a['hp'],a['armor']),(0,0))
    def test_reward_all_weapons(self):
        import math
        for i,w in enumerate(W):
            if not w['mag']:continue
            j=1 if i==0 else 0
            a=dict(hp=50,kit=[i,j],weapon=i,slots=[dict(ammo=0,reserve=0,cooldown=.4) for _ in W],reloadLeft=2,reloadTotal=3)
            elimination_ammo(a);self.assertEqual(a['slots'][i]['ammo'],math.ceil(w['mag']*.5));self.assertEqual(a['slots'][i]['reserve'],min(w['mag'],w['reserve']));self.assertEqual(a['slots'][j]['ammo'],0);self.assertEqual(a['reloadLeft'],0)
            for _ in range(30):elimination_ammo(a)
            for k,s in enumerate(a['slots']):
                self.assertLessEqual(s['ammo'],W[k]['mag']);self.assertLessEqual(s['reserve'],W[k]['reserve']);self.assertEqual(s['cooldown'],.4)
                if k not in (i,j):self.assertEqual(s,dict(ammo=0,reserve=0,cooldown=.4))
    def test_shot_and_dead_reward(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A',kit=[0,1])]);a=m.actors['a'];a.update(drawLeft=0,quiet=7)
        m.combat(a,{'press':True});self.assertEqual(a['shots'],1);self.assertEqual(a['quiet'],0)
        a['slots'][0].update(ammo=0,reserve=0,cooldown=0);a['quiet']=7;m.combat(a,{'press':True});self.assertEqual(a['shots'],1);self.assertEqual(a['quiet'],7)
        a['hp']=0;elimination_ammo(a);self.assertEqual(a['slots'][0]['ammo'],0);self.assertEqual(a['slots'][0]['reserve'],0)
        a.update(hp=50,weapon=KNIFE);elimination_ammo(a);self.assertEqual(a['slots'][0]['ammo'],0);self.assertEqual(a['slots'][0]['reserve'],30)
