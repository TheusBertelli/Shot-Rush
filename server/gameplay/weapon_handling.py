"""Weapon state and movement-dependent handling calculations."""
import math, random
from .config import R
from .common import clamp

def mobility(w, ads, vest):
    return (R['lmgAdsSpeed'] if w['kind'] == 'lmg' and ads else w['speed'])*(R['heavyArmorSpeed'] if vest == 2 else 1)

def interval(w, held, ads):
    return 1/(11 if ads else 8.5+2.5*min(1, held/1.8)) if w['kind'] == 'lmg' else w['interval']

def steady(w, held):
    return 1-.25*min(1, held/2.5) if w['kind'] == 'lmg' else 1

def handling(w):
    return R['weaponHandling'][w['id']]

def decay_bloom(w, bloom, dt):
    return max(0, bloom-handling(w)['recovery']*max(0, dt))

def add_bloom(w, bloom):
    h = handling(w)
    return min(h['cap'], bloom+w['kick']*h['gain'])

def expire_chain(w, chain, age):
    return 0 if age+1e-9 >= handling(w)['reset'] else chain

def movement_penalty(w, p, ads):
    maximum = R['sprint']*mobility(w, ads, p.get('vest', 0))
    ratio = math.hypot(p.get('vx', 0), p.get('vz', 0))/maximum
    mode = p.get('moveMode', 'run')
    threshold = R['accuracyThreshold']
    if mode == 'walk':
        threshold = R['slow']/R['sprint']
    elif mode == 'crouch':
        threshold = R['crouch']/R['sprint']
    amount = clamp((ratio-threshold)/(1-threshold), 0, 1)
    return w['move']*amount+(0 if p['grounded'] else w['air'])

def crouch_ratio(p):
    return clamp((R['height']-p.get('height', R['height']))/(R['height']-R['crouchHeight']), 0, 1)

def dispersion(w, p, ads, bloom = 0):
    return ((w['spread']*R['adsAccuracy'].get(w['kind'], R['adsAccuracy']['default']) if ads else w['spread'])+movement_penalty(w, p, ads)+bloom)*(1-(1-R['crouchAccuracy'])*crouch_ratio(p))

def direction(y, p, spread = 0):
    a = random.random()*math.tau
    r = math.sqrt(random.random())*spread
    y += math.cos(a)*r
    p += math.sin(a)*r
    return [-math.sin(y)*math.cos(p), math.sin(p), -math.cos(y)*math.cos(p)]


def pattern_index(profile, chain):
    count = len(profile['spray'])
    if chain < count:
        return chain
    start = profile.get('sprayLoop')
    return count - 1 if start is None else start + (chain - start) % (count - start)


def resume_chain(w, chain, age):
    """Apply recovery once when a shot is accepted, as in handling.js."""
    profile = handling(w)
    if not chain or age + 1e-9 >= profile['reset']:
        return 0
    if 'spray' not in profile or age <= profile['sprayHold']:
        return chain
    t = (age - profile['sprayHold']) / (profile['reset'] - profile['sprayHold'])
    remaining = 1 - t * t * (3 - 2 * t)
    return math.floor(pattern_index(profile, chain) * remaining + .5 + 1e-9)


def spray_angles(yaw, pitch, w, actor, ads, chain=None):
    """Apply the ballistic offset without writing to the player's view."""
    profile = handling(w)
    pattern = profile.get('spray')
    if chain is None:
        chain = actor['chain']
    if not pattern or not chain:
        return yaw, pitch
    index = pattern_index(profile, chain)
    x, y = pattern[index]
    stance = 1 - (1 - R['crouchRecoil']) * crouch_ratio(actor)
    scale = .001 * stance * (profile['sprayADS'] if ads else 1)
    return yaw + x * scale, clamp(pitch + y * scale, -1.48, 1.48)
