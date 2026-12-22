import unittest
from server.match_rules import match_options,match_decision
from server.rooms import settings
from server.match import Match, W

class MatchFoundationTest(unittest.TestCase):
    def match(self,mode='ffa',**opts):
        cfg=settings(dict(mode=mode,bots=0,seconds=60,limit=50,**opts))
        return Match(cfg,[dict(id='a',nick='A',team='blue'),dict(id='b',nick='B',team='red')])
    def test_settings(self):
        cfg=settings(dict(seconds=1800,limit=200,respawnSeconds=5,spawnProtection=False,overtime=True))
        self.assertEqual((cfg['seconds'],cfg['limit'],cfg['respawnSeconds'],cfg['spawnProtection'],cfg['overtime']),(1800,200,1.5,8,True))
        self.assertEqual(match_options(dict(respawnSeconds=999))['respawnSeconds'],1.5)
    def test_overtime_ffa(self):
        m=self.match(overtime=True);a,b=m.actors.values();a.update(kills=4,deaths=1);b.update(kills=4,deaths=3);m.left=0;m.step();self.assertTrue(m.extra);self.assertEqual(m.left,60);self.assertTrue(m.snapshot_shared()['overtime']);b['kills']=5;m.step();self.assertEqual(m.winner,['b']);self.assertEqual(m.reason,'MORTE SÚBITA')
    def test_overtime_tdm_draw(self):
        m=self.match('tdm',overtime=True);m.scores.update(blue=4,red=4);m.left=0;m.step();self.assertTrue(m.extra);m.left=0;m.step();self.assertTrue(m.ended);self.assertEqual(set(m.winner),{'blue','red'})
    def test_respawn_settings(self):
        m=self.match(respawnSeconds=5,spawnProtection=False);a,b=m.actors.values();self.assertEqual(b['protect'],8);b['protect']=0;m.hurt(a,b,200,W[2]);self.assertEqual(b['respawn'],1.5);m.spawn(b);self.assertEqual(b['protect'],8)
