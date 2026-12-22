import unittest
from server.match import Match,W
from server.rooms import settings
from server.ffa_performance import new_ffa,ffa_death,ffa_standing,ffa_stats

class FFAEvolution(unittest.TestCase):
    def make(self,mode='ffa'):
        match = Match(settings(dict(mode=mode,bots=0,spawnProtection=False,seconds=60,limit=50)),[dict(id=i,nick=i,team='red' if i=='b' else 'blue') for i in 'abc'])
        for a in match.actors.values(): a["protect"] = 0
        return match
    def test_actual_damage_assist_and_snapshot(self):
        m=self.make();a,b,c=m.actors.values();m.hurt(c,b,25,W[2]);m.hurt(a,b,200,W[2]);m.hurt(a,b,200,W[2]);self.assertEqual((a['kills'],a['ffa']['points'],c['assists'],c['ffa']['points']),(1,100,1,50));self.assertEqual(b['deaths'],1);snap=m.snapshot_shared();self.assertEqual(snap['players'][0]['ffa'],dict(points=100,streak=1,bestStreak=1));self.assertNotIn('duels',snap['players'][0]['ffa']);m.spawn(b);b['protect']=0;self.assertEqual(b['ffa']['lastKiller'],'a');m.hurt(b,a,200,W[2]);self.assertIn('revenge',m.events[-1]['ffaEvents']);self.assertEqual(a['ffa']['streak'],0)
    def test_milestones_and_interrupt(self):
        m=self.make();a,b,c=m.actors.values()
        for i in range(1,16):
            m.hurt(a,b,200,W[2]);e=m.events[-1]['ffaEvents'];self.assertEqual('domination' in e,i==3);self.assertEqual(f'streak-{i}' in e,i in (3,5,7,10,15));m.spawn(b);b['protect']=0
        self.assertEqual(ffa_stats(a),dict(points=1500,streak=15,bestStreak=15));m.hurt(b,a,200,W[2]);self.assertEqual(b['ffa']['points'],125);self.assertIn('interruption',m.events[-1]['ffaEvents']);self.assertEqual(a['ffa']['duels'],{})
    def test_expiry_and_isolation(self):
        m=self.make();a,b,c=m.actors.values();m.hurt(c,b,25,W[2]);m.tick+=241;m.hurt(a,b,200,W[2]);self.assertEqual(c['assists'],0);m.spawn(b);b['protect']=0;m.hurt(a,a,200,W[2],selfhit=True);self.assertEqual(a['ffa']['points'],100);self.assertEqual(a['ffa']['streak'],0);t=self.make('tdm');self.assertTrue(all('ffa' not in a for a in t.actors.values()));a,b,c=t.actors.values();t.hurt(c,b,25,W[2]);t.hurt(a,b,200,W[2]);self.assertEqual(c['assists'],1)
    def test_lead_comeback_and_posthumous(self):
        m=self.make();a,b,c=m.actors.values();a['kills']=1;b['kills']=3;c['kills']=2;self.assertEqual(ffa_standing(m.actors.values(),b),['leader']);self.assertEqual(ffa_standing(m.actors.values(),b),[]);a['kills']=2;self.assertEqual(ffa_standing(m.actors.values(),a),['comeback']);a['hp']=0;ffa_death(a,b,{},m.actors,0);self.assertEqual(a['ffa']['streak'],0);self.assertEqual(a['ffa']['points'],100)
