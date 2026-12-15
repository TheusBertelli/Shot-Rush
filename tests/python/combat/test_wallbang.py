import json,math,unittest
from pathlib import Path
from server.match import W,R,MAPS,world,boxplanes,cast_shot,shot_damage,Match
from server.rooms import settings
ROOT=Path(__file__).resolve().parents[2]/'fixtures'/'combat'

def solids(m):
    m={**m};m['solids']=[boxplanes(b['x'],b['y']+b['h']/2,b['z'],b['w'],b['h'],b['d']) for b in m['blocks']]
    for r in m['ramps']:
        s=(r['h1']-r['h0'])/(r['z1']-r['z0']);m['solids'].append([([1,0,0],r['x']+r['w']/2),([-1,0,0],-r['x']+r['w']/2),([0,0,1],r['z1']),([0,0,-1],-r['z0']),([0,-1,0],0),([0,1,-s],r['h0']-s*r['z0'])])
    return m
class Wallbang(unittest.TestCase):
    def test_js_parity_fixture(self):
        for c in json.loads((ROOT/'wallbang-fixture.json').read_text(encoding='utf-8')):
            with self.subTest(c=c['name']):
                w=next(w for w in W if w['id']==c['weapon']);h=cast_shot(solids(c['map']),[c['target']],c['origin'],c['dir'],w)
                self.assertEqual(bool(h['target']),c['hit']);self.assertEqual(len(h.get('penetrations',[])),c['count']);self.assertAlmostEqual(h.get('penetrationFactor',1),c['factor'],places=8);self.assertAlmostEqual(h['distance'],c['distance'],places=8);self.assertEqual(shot_damage(w,h) if h['target'] else 0,c['damage'])
    def test_crate_dimensions_and_protected_perimeter(self):
        low=high=0
        for id in MAPS:
            for b in world(id)['blocks']:
                if b['material']=='crate' and b.get('crateStyle','classic')!='classic':
                    self.assertIn(b['crateStyle'],('market','freight','reinforced'))
                    self.assertTrue(1.2<=b['w']<=5 and 1.2<=b['d']<=5 and 1.2<=b['h']<=2.4)
                elif b['material']=='crate':
                    self.assertEqual(b['w'],b['d'])
                    if b['h']<1.5:low+=1;self.assertTrue(1.1<=b['h']<=1.25 and 1.15<=b['w']<=1.3)
                    else:high+=1;self.assertTrue(1.75<=b['h']<=1.95 and 1.35<=b['w']<=1.6)
                if b['id'] in ('north','south','east','west') or b['id'].startswith('base_'):self.assertTrue(b['penetrationBlocked'])
        self.assertGreater(low,0);self.assertGreater(high,0)
    def test_authoritative_shotgun_wallbang_kill_and_aggregation(self):
        m=Match(settings(dict(mode='ffa',bots=0)),[dict(id='a',nick='A',kit=[5]),dict(id='b',nick='B')]);a,b=m.actors.values();m.map=solids(dict(blocks=[dict(id='thin',x=0,z=-1,y=0,w=4,d=.1,h=3,material='wood')],ramps=[]));a.update(x=0,y=0,z=0,yaw=0,pitch=math.atan2(-.52,2),drawLeft=0,protect=0,grounded=True);b.update(x=0,y=0,z=-2,protect=0,hp=8,armor=0);m.combat(a,{'press':True});shot=next(e for e in m.events if e['type']=='shot');kill=next(e for e in m.events if e['type']=='kill');self.assertTrue(kill['wallbang']);self.assertTrue(shot['wallbangKill']);self.assertEqual(a['shots'],1);self.assertEqual(a['hits'],1);self.assertEqual(len(shot['pelletHits']),9);self.assertEqual(len([e for e in m.events if e['type']=='hurt']),1)
