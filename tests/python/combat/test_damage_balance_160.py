"""Shared synthetic arena-game damage and inventory regression."""
import json, unittest
from pathlib import Path
from server.match import W, shot_damage, valid_kit, KNIFE
ROOT=Path(__file__).resolve().parents[2]/'fixtures'/'combat'
class DamageBalance160(unittest.TestCase):
    def test_client_server_damage_samples(self):
        fixture=json.loads((ROOT/'damage-balance-fixture.json').read_text(encoding='utf-8'))
        by={w['id']:w for w in W}
        for s in fixture['samples']:
            with self.subTest(weapon=s['id'],distance=s['distance'],mult=s['mult'],factor=s['factor']):
                hit=dict(distance=s['distance'],part=dict(mult=s['mult']),penetrationFactor=s['factor'])
                self.assertEqual(shot_damage(by[s['id']],hit),s['after'])
    def test_only_intended_changes_and_budget(self):
        baseline=json.loads((ROOT/'damage-balance-baseline.json').read_text(encoding='utf-8'))
        changes={'comet': {'damage': 150, 'splashScale': .846}, 'smg': {'spread': 0.0058, 'description': 'Leve e ágil. Spray curto, com pouca subida.', 'falloff': 0.4}, 'pistol': {'spread': 0.0039}, 'atlas': {'cost': 4, 'spread': 0.009, 'description': 'Fogo contínuo. A mira estabiliza o spray prolongado.'}, 'ak': {'cost': 5, 'description': 'Rajadas precisas. Puxe para baixo e compense o arco lateral.', 'falloffStart': 16, 'falloff': 0.6}, 'laser': {'cost': 4, 'damage': 38}}
        self.assertEqual([(w['id'],w['damage'],w['mag'],w['cost']) for w in W[len(baseline):]],
                         [('m4a1',34,30,5),('revolver',56,6,2)])
        self.assertEqual(W[:len(baseline)],[dict(w,**changes.get(w['id'],{})) for w in baseline])
        for a in range(len(W)):
            for b in range(len(W)):
                for vest in range(3):
                    self.assertEqual(valid_kit([a,b],vest),a!=KNIFE and b!=KNIFE and a!=b and W[a]['cost']+W[b]['cost']+vest<=8)
