import unittest
from server.match import Match, MAPS, world, navigation, blocked, R
from server.rooms import settings
class ModeLayouts(unittest.TestCase):
    def test_authoritative_selection_and_neutral_teams(self):
        for id in MAPS:
            for mode in ('tdm','ffa'):
                m=Match(settings(dict(map=id,mode=mode,bots=0)),[dict(id='p',nick='Player',team='blue')]);key=id+('-ffa' if mode=='ffa' else '')
                self.assertIs(m.map,world(key));self.assertIs(m.nav,navigation(key));self.assertEqual(m.map['layoutMode'],mode);a=m.actors['p'];self.assertEqual(a['team'],None if mode=='ffa' else 'blue');self.assertFalse(blocked(m.map,a['x'],a['z'],a['y'],R['height']))
                for b in m.map['blocks']:
                    if b.get('overhead'):self.assertTrue(blocked(m.map,b['x'],b['z'],b['y']+.01,.1))
