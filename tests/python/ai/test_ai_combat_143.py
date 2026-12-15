import unittest
from server.ai_combat import *
from server.match import W, Match, TICK
from server.rooms import settings
class CombatTeamTests(unittest.TestCase):
    def test_profile_and_burst(self):
        for w in W:self.assertEqual(len(profile(w)),6)
        w=next(w for w in W if w['id']=='ak');c=new_combat();self.assertFalse(update_combat(c,w,'adaptive',.075,.2,False,True,lambda:.5));self.assertTrue(update_combat(c,w,'adaptive',.075,.1,True,True,lambda:.5));self.assertEqual(c['remaining'],4)
        for _ in range(4):record_shot(c,w,'adaptive',.43)
        self.assertGreater(c['rest'],0);self.assertGreater(c['kick'],0)
    def test_radio_is_coarse_and_team_only(self):
        sender=dict(team='blue',x=0,z=0);b=dict(team='blue',x=1,y=0,z=0,hp=100,seen=False,memory=0,stimulus=None,role='flanker');p=dict(x=1,y=0,z=7)
        self.assertTrue(accept_radio(b,p,sender));self.assertNotEqual(b['lastKnown']['z'],p['z']);old=b['lastKnown'].copy();p['z']=15;self.assertEqual(b['lastKnown'],old);self.assertNotEqual(b['radioGoal'],old)
        b.update(team='red',memory=0);self.assertFalse(accept_radio(b,p,sender));b.update(team=None);self.assertFalse(accept_radio(b,p,sender))
    def test_actual_lan_shot_does_not_mutate_aim_and_blocks_ally(self):
        m=Match(settings(dict(map='foundry',mode='tdm',bots=2,maxPlayers=6)),[dict(id='p',nick='P',team='red')]);b=m.actors['bot-0'];ally=m.actors['bot-1'];p=m.actors['p'];m.map=dict(blocks=[],ramps=[],solids=[],width=60,depth=60)
        b.update(x=0,y=0,z=0,yaw=0,pitch=0,team='blue',drawLeft=0,protect=0);ally.update(x=0,y=0,z=-2,team='blue',protect=0);p.update(x=0,y=0,z=-8,protect=0);b['combatState']['remaining']=3
        cmd=dict(fire=True,press=True,ads=True,aiYaw=0,aiPitch=-.15,aiDistance=8,aiPause=.43);before=b['shots'];m.combat(b,cmd);self.assertEqual(b['shots'],before);self.assertEqual(b['combatState']['remaining'],3)
        ally['x']=4;m.combat(b,cmd);self.assertEqual(b['shots'],before+1);self.assertEqual(b['combatState']['remaining'],2);self.assertEqual((b['yaw'],b['pitch']),(0,0))
    def test_radio_from_real_scans(self):
        m=Match(settings(dict(map='foundry',mode='tdm',bots=2,maxPlayers=6)),[dict(id='p',nick='P',team='red')]);b=m.actors['bot-0'];ally=m.actors['bot-1'];p=m.actors['p'];m.map=dict(blocks=[],ramps=[],solids=[],width=60,depth=60)
        b.update(x=0,y=0,z=0,yaw=0,team='blue',scan=0,protect=0,think=999);ally.update(x=2,y=0,z=0,team='blue',seen=False,memory=0,target=None);p.update(x=0,y=0,z=-7,team='red',protect=0)
        m.ai(b);b.update(scan=0,yaw=0);m.ai(b);self.assertEqual(b['target'],'p');self.assertEqual(ally['stimulus'],'radio');self.assertIsNone(ally['target']);self.assertEqual(ally['radioReceived'],1)
