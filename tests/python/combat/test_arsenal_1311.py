import unittest
from server.match import Match,W,DT,valid_kit
from server.rooms import settings
class Arsenal1311Test(unittest.TestCase):
    def setup_match(self,ammo):
        m=Match(settings(dict(mode='ffa',bots=0,limit=100)),[dict(id='a',nick='A'),dict(id='b',nick='B')]);a=m.actors['a'];a.update(kit=[5,1],weapon=5,drawLeft=0,auto=False);a['slots'][5].update(ammo=ammo,reserve=30);return m,a
    def test_shell_counts_and_duration(self):
        for missing in (1,2,6):
            m,a=self.setup_match(W[5]['mag']-missing);m.combat(a,{'reload':True});elapsed=0
            while a['reloadLeft']>0 and elapsed<600:
                old=a['slots'][5]['ammo'];m.combat(a,{});self.assertLessEqual(a['slots'][5]['ammo']-old,1);elapsed+=1
            self.assertEqual(a['slots'][5]['ammo'],W[5]['mag']);self.assertEqual(a['slots'][5]['reserve'],30-missing);self.assertAlmostEqual(elapsed*DT,.36+.46*missing+.4,delta=.02)
    def test_shell_cancel(self):
        for mode in ('fire','switch'):
            m,a=self.setup_match(0);m.combat(a,{'reload':True})
            for _ in range(100):m.combat(a,{})
            self.assertEqual(a['slots'][5]['ammo'],1)
            if mode=='switch':m.select(a,1);self.assertEqual(a['slots'][5]['ammo'],1);self.assertEqual(a['reloadLeft'],0)
            else:
                m.combat(a,{'press':True})
                for _ in range(60):m.combat(a,{})
                self.assertEqual(a['shots'],1);self.assertEqual(a['slots'][5]['ammo'],0)
    def test_laser_authority(self):
        self.assertEqual(W[8]['id'],'laser');self.assertTrue(valid_kit([8,1]));self.assertFalse(valid_kit([8,2]));m,a=self.setup_match(0);b=m.actors['b'];a.update(kit=[8],weapon=8,drawLeft=0,auto=False);m.combat(a,{'press':True});self.assertEqual(a['slots'][8]['ammo'],13);m.combat(a,{'reload':True})
        for _ in range(300):m.combat(a,{})
        self.assertEqual(a['slots'][8]['ammo'],14);b['protect']=0;m.hurt(a,b,100,W[8]);self.assertEqual(a['kills'],1);self.assertEqual(b['hp'],0)
