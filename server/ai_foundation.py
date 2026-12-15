"""Shared AI policy, independent of physics and network serialization."""
import json, math
from pathlib import Path
AI = json.loads((Path(__file__).parent/'data'/'ai-foundation.json').read_text(encoding = 'utf-8'))
ACTIONS = ('ENGAGE', 'COVER', 'RETREAT', 'RELOAD', 'INVESTIGATE', 'SEARCH', 'PATROL')
def clamp01(n):
    return max(0, min(1, n))
def confidence(remaining, total):
    return clamp01(remaining/total) if total > 0 else 0
def in_view(yaw, dx, dz, fov):
    d = math.atan2(-dx, -dz)-yaw
    return abs(math.atan2(math.sin(d), math.cos(d))) <= fov/2
def hearing_range(kind, profile, occluded = False, strength = 1):
    return AI['soundRanges'].get(kind, 0)*profile['hearing']*(AI['occludedHearing'] if occluded else 1)*clamp01(strength)
def sound_position(origin):
    g = AI['soundGrid']
    return dict(x = math.floor(origin[0]/g)*g+g/2, y = max(0, origin[1]), z = math.floor(origin[2]/g)*g+g/2)
def score_actions(s):
    hp = clamp01(s['hp']/100)
    armor = clamp01(s.get('armor', 0)/50)
    ammo = clamp01(s['ammo'])
    risk = clamp01((s['threats']-1)/2)
    seen = s['visible']
    can_reload = s['reserve'] > 0 and ammo < 1
    role = AI.get('combat', {}).get('roles', {}).get(s.get('role'), {})
    awareness = s.get('riskAwareness', 1)
    adapt = s.get('adaptCover', 0)
    return [72+16*hp+8*ammo+4*armor-18*risk*awareness+role.get('attackBias', 0) if seen and s['usable'] and not s['reloading'] else 0,
            115 if seen and (s['reloading'] or not s['usable'] and can_reload) else 76+20*(1-hp)+role.get('coverBias', 0)+adapt if seen and hp < role.get('coverHealth', .38)*awareness else 0,
            105+12*risk if seen and hp < .24 and s['retreatReady'] else 0,
            98 if not seen and can_reload and (ammo < .28 or s['reloading']) else 0,
            55+35*s['memory'] if not seen and s['memory'] > 0 and not s['arrived'] else 0,
            70 if not seen and s['memory'] > 0 and s['arrived'] else 0, 42 if not seen else 0]
def choose_action(s, previous = 'PATROL', held = 0):
    scores = score_actions(s)
    best = max(range(len(scores)), key = scores.__getitem__)
    if previous in ACTIONS:
        old = ACTIONS.index(previous)
        if scores[old] > 0 and scores[best] < 110 and (held < AI['commitSeconds'] or scores[best]-scores[old] < AI['switchMargin']):
            return previous
    return ACTIONS[best]
