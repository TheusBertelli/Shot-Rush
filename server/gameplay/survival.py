"""Survival and ammunition state transitions."""
import math
from .config import W, SURVIVAL

def equip_armor(a, vest):
    a.update(vest = vest, armorMax = 25*vest, armor = 25*vest, quiet = 0)

def regenerate(a, dt):
    if a['hp'] <= 0:
        return
    a['quiet'] += dt
    t = min(dt, max(0, a['quiet']-SURVIVAL['regenDelay']))
    a['hp'] = min(100, a['hp']+SURVIVAL['healthPerSecond']*t)
    a['armor'] = min(a['armorMax'], a['armor']+a['armorMax']*SURVIVAL['armorFractionPerSecond']*t)

def elimination_ammo(a):
    if a['hp'] <= 0:
        return
    for i in a['kit']:
        w = W[i]
        s = a['slots'][i]
        if not w['mag']:
            continue
        s['reserve'] = min(w['reserve'], s['reserve']+math.ceil(w['mag']*SURVIVAL['killReserveMagazines']))
        if i == a['weapon']:
            before = s['ammo']
            s['ammo'] = min(w['mag'], before+math.ceil(w['mag']*SURVIVAL['killMagazineFraction']))
            if s['ammo'] != before:
                a.update(reloadLeft = 0, reloadTotal = 0)

def knock(a, point, n, w):
    if a['hp'] <= 0 or n <= 0:
        return
    dx, dz = a['x']-point[0], a['z']-point[2]
    d = math.hypot(dx, dz)
    f = min(1, n/(w['damage']*w['splashScale']))
    a['vx'] += (dx/d if d else 0)*w['knockback']*f
    a['vz'] += (dz/d if d else 0)*w['knockback']*f
    a['vy'] = max(a['vy'], w['knockup']*f)
    a['grounded'] = False
    a['coyote'] = 0
