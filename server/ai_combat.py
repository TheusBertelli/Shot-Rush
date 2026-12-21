"""Policy mirror for the fictional game's bots; no changes to player combat."""
import math
from .ai_foundation import AI
C = AI['combat']
def role_for(n):
    return C['roleNames'][n%len(C['roleNames'])]
def profile(w):
    return C['weapons'].get(w['id'], C['weapons'][w['kind']])
def role_profile(role):
    return C['roles'].get(role, C['roles']['adaptive'])
def ideal_distance(w, role):
    return profile(w)[0]*(1 if w['kind'] == 'knife' else role_profile(role)['distance'])
def angle_delta(a, b):
    return math.atan2(math.sin(b-a), math.cos(b-a))
def aim_step(a, b, rate, dt):
    return a+max(-rate*dt, min(rate*dt, angle_delta(a, b)))
def new_combat():
    return dict(weapon = None, remaining = 0, window = 0, rest = 0, settle = 0, biasYaw = 0, biasPitch = 0, kick = 0, phase = 'ACQUIRE')
def reset_combat(c):
    c.update(remaining = 0, window = 0, rest = 0, settle = 0, biasYaw = 0, biasPitch = 0, kick = 0, phase = 'ACQUIRE')
def update_combat(c, w, role, error, dt, ready, aligned, rng, rules = None, distance=0):
    p = profile(w)
    r = role_profile(role)
    if c['weapon'] != w['id']:
        reset_combat(c)
        c['weapon'] = w['id']
    c['kick'] *= math.exp(-7*dt)
    c['rest'] = max(0, c['rest']-dt)
    c['window'] = max(0, c['window']-dt)
    if not ready:
        c.update(remaining = 0, settle = 0, phase = 'ACQUIRE')
        return False
    if c['remaining'] > 0 and c['window'] <= 0:
        c['remaining'] = 0
        c['rest'] = max(c['rest'], p[3]*r['pause'])
    c['settle'] = c['settle']+dt if aligned else 0
    if c['rest'] > 0:
        c['phase'] = 'RECOVER'
        return False
    if c['settle'] < (rules or {}).get('settle', C['settleSeconds']):
        c['phase'] = 'SETTLE'
        return False
    if not c['remaining']:
        c['remaining'] = max(1, math.floor(p[1]*r['burst']*(rules or {}).get('burstScale', 1)*(.8+rng()*.4)+.5))
        if w.get('auto') and distance > max(14, p[0] * 1.1):
            c['remaining'] = min(c['remaining'], 2 if distance >= 26 else 3)
        c['window'] = max(p[2], w['interval']*c['remaining']+.12)
        c['biasYaw'] = (rng()*2-1)*error
        c['biasPitch'] = (rng()*2-1)*error*.65
    c['phase'] = 'BURST'
    return True
def record_shot(c, w, role, pause):
    c['kick'] = min(.12, c['kick']+w.get('kick', 0)*.45)
    c['remaining'] -= 1
    if c['remaining'] <= 0:
        c.update(remaining = 0, rest = max(profile(w)[3], pause)*role_profile(role)['pause'], phase = 'RECOVER')
def shot_pitch(c):
    return c['biasPitch']+c['kick']
def radio_point(p):
    g = C['radioGrid']
    return dict(x = math.floor(p['x']/g)*g+g/2, y = p['y'], z = math.floor(p['z']/g)*g+g/2)
def radio_destination(b, p):
    off = role_profile(b['role'])['offset']
    dx = p['x']-b['x']
    dz = p['z']-b['z']
    n = math.hypot(dx, dz) or 1
    return dict(x = p['x']-dz/n*off, y = p['y'], z = p['z']+dx/n*off)
def accept_radio(b, p, sender, duration = C['radioMemory']):
    if not b['team'] or b['team'] != sender['team'] or b is sender or b['hp'] <= 0 or b['seen'] or b['memory'] > duration or b['stimulus'] == 'radio' and b['memory'] > duration*.5 or math.hypot(b['x']-sender['x'], b['z']-sender['z']) > C['radioRange']:
        return False
    point = radio_point(p)
    b.update(lastKnown = point, radioGoal = radio_destination(b, point), memory = duration, memoryTotal = duration, stimulus = 'radio', arrived = False)
    return True


def track_visible(observer, target, continuous):
    """Mirror the Solo estimate using only the two latest visible positions."""
    last, elapsed = observer['observed'], observer.get('trackAge', 0)
    dx = target['x'] - last['x'] if continuous and last else 0
    dz = target['z'] - last['z'] if continuous and last else 0
    scale = 1 / elapsed if .025 <= elapsed <= .25 and math.hypot(dx, dz) <= 9 * elapsed else 0
    observer.update(trackX=dx * scale, trackZ=dz * scale, trackAge=0)


def track_time(age, reaction, kind):
    if kind == 'knife' or age > .18:
        return 0
    return min(.12, age + (.065 if kind == 'launcher' else 0)) * max(.22, 1 - reaction)
