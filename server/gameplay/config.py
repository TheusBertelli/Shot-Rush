"""Shared rules and constants for the authoritative simulation."""
import json
from pathlib import Path
from ..ai_foundation import AI

DATA = Path(__file__).parent.parent/'data'
CONFIG = json.loads((DATA/'rules.json').read_text(encoding = 'utf-8'))
W = CONFIG['weapons']
R = CONFIG['physics']
PARTS = CONFIG['parts']
PEN = CONFIG['penetration']
KNIFE = next(i for i, w in enumerate(W) if w['kind'] == 'knife')
SURVIVAL = R['survival']
DT = 1/R['fixedHz']
TICK = 1/R['netHz']
EPS = R['collisionEpsilon']
MAPS = {k: k for k in ('foundry', 'oasis', 'metro', 'outpost', 'courtyard', 'industrial-zone', 'maze', 'compound', 'resoforge')}
LEGACY_MAPS = {'legacy-foundry': 'arena', 'switchyard': 'switchyard', 'cistern': 'cistern'}
KITS = [[0, 1], [5, 1], [2, 0], [3, 0], [4, 1], [5, 0], [1, 2], [3, 1], [6, 1], [6, 0], [4], [8, 0], [9, 10], [10, 5]]
DIFF = {name: tuple(p[k] for k in ('reaction', 'error', 'speed', 'damage')) for name, p in AI['difficulty'].items()}
