"""Equipment validation and switching timings."""
from .config import W, KNIFE

def valid_kit(k, vest = 0, free=False):
    return isinstance(k, list) and 1 <= len(k) <= 2 and all(type(i) is int and 0 <= i < len(W) and i != KNIFE for i in k) and len(set(k)) == len(k) and type(vest) is int and vest in (0, 1, 2) and (free or sum(W[i]['cost'] for i in k)+vest <= 8)

def draw(i):
    return {'knife': .20, 'pistol': .19, 'smg': .22, 'shotgun': .27, 'sniper': .30, 'lmg': .34, 'launcher': .34, 'rifle': .24}[W[i]['kind']]
