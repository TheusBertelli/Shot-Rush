"""Fixed-step authoritative character movement and collision."""
import math
from .config import R, DT, EPS
from .common import clamp, approach
from ..spatial import nearby

def eye(a):
    return [a['x'], a['y']+a['height']-R['eyeOffset'], a['z']]

def ramp(r, z):
    return r['h0']+(r['h1']-r['h0'])*clamp((z-r['z0'])/(r['z1']-r['z0']), 0, 1)

def overlap(x, z, b):
    return abs(x-b['x']) < b['w']/2+R['radius']-EPS and abs(z-b['z']) < b['d']/2+R['radius']-EPS

def ramp_support(r, x, z):
    radius = R['radius']
    eps = EPS
    if x+radius <= r['x']-r['w']/2+eps or x-radius >= r['x']+r['w']/2-eps or z+radius <= r['z0']+eps or z-radius >= r['z1']-eps:
        return None
    return ramp(r, clamp(z+(radius if r['h1'] >= r['h0'] else -radius), r['z0'], r['z1']))

def surfaces(m, x, z):
    return [0]+[b['y']+b['h'] for b in nearby(m, 'blocks', x, z) if overlap(x, z, b)]+[h for r in nearby(m, 'ramps', x, z) if (h := ramp_support(r, x, z)) is not None]

def floor(m, x, z, maxy):
    return max(h for h in surfaces(m, x, z) if h <= maxy+EPS)

def inside_bounds(m, x, z):
    return abs(x) <= m.get('width', math.inf)/2-R['radius']+EPS and abs(z) <= m.get('depth', math.inf)/2-R['radius']+EPS

def blocked(m, x, z, y, h):
    if not inside_bounds(m, x, z):
        return True
    if any(overlap(x, z, b) and y < b['y']+b['h']-EPS and y+h > b['y']+EPS for b in nearby(m, 'blocks', x, z)):
        return True
    return any(y < top-EPS and y+h > 0 for r in nearby(m, 'ramps', x, z) if (top := ramp_support(r, x, z)) is not None)

def obstructed(p, m, x, z):
    fl = floor(m, x, z, p['y']+R['step'])
    y = fl if fl >= p['y']-R['step'] else p['y']
    return blocked(m, x, z, y, p['height'])

def recover(p, m):
    finite = all(math.isfinite(p[k]) for k in ('x', 'y', 'z', 'vx', 'vy', 'vz', 'height'))
    if finite and p['y'] >= -EPS and inside_bounds(m, p['x'], p['z']) and not blocked(m, p['x'], p['z'], p['y'], p['height']):
        return
    if finite and inside_bounds(m, p['x'], p['z']):
        y = max(surfaces(m, p['x'], p['z']))
        if -EPS <= y-p['y'] <= R['step']+EPS and not blocked(m, p['x'], p['z'], y, p['height']):
            p.update(y = y, vy = 0, grounded = True)
            return
    pool = [s for s in m.get('tdmSpawns', []) if s['team'] == p.get('team')] if p.get('team') and m.get('tdmSpawns') else m.get('spawns', [])
    spawn = next((s for s in pool if not blocked(m, s['x'], s['z'], s['y'], R['height'])), None)
    if spawn:
        if p.get('team'):
            p['yaw'] = spawn.get('yaw', p.get('yaw', 0))
        p.update(x = spawn['x'], y = spawn['y'], z = spawn['z'], vx = 0, vy = 0, vz = 0, height = R['height'], grounded = True, coyote = 0, **movement_state())

def movement_state():
    return dict(crouchFatigue = 0, crouchHeld = False, airTuck = 0, jumpStamina = 1, landLeft = 0, landStrength = 0, tagLeft = 0, tagStrength = 0, moveMode = 'run', moveMax = R['sprint'])

def is_walking(a):
    return bool(a.get('shift')) != bool(a.get('sprint'))

def tag_factor(p):
    return max(R['tagMin'], 1-p.get('tagStrength', 0)*p.get('tagLeft', 0)/R['tagTime'])

def apply_tag(p, w):
    strength = R['tagStrength'].get(w['kind'], 0)
    if strength:
        p.update(tagStrength = max(strength, p.get('tagStrength', 0)*p.get('tagLeft', 0)/R['tagTime']), tagLeft = R['tagTime'])

def move(p, a, m, speed):
    for k, v in movement_state().items():
        p.setdefault(k, v)
    recover(p, m)
    p['tagLeft'] = max(0, p['tagLeft']-DT)
    p['landLeft'] = max(0, p['landLeft']-DT)
    p['crouchFatigue'] = max(0, p['crouchFatigue']-DT*R['crouchRecovery'])
    crouching = bool(a.get('crouch'))
    if crouching and not p['crouchHeld']:
        p['crouchFatigue'] = min(1, p['crouchFatigue']+R['crouchFatigueAdd'])
    fatigue_factor = max(R['crouchFatigueFloor'], 1-max(0, p['crouchFatigue']-R['crouchFatigueAdd']))
    p['crouchHeld'] = crouching
    h = approach(p['height'], R['crouchHeight'] if crouching else R['height'], DT*R['crouchRate']*fatigue_factor)
    if p['grounded']:
        p['airTuck'] = 0
    if not p['grounded']:
        tuck = R['crouchTuck']*clamp((R['height']-h)/(R['height']-R['crouchHeight']), 0, 1)
        y = p['y']+tuck-p['airTuck']
        if y >= 0 and not blocked(m, p['x'], p['z'], y, h):
            p.update(y = y, height = h, airTuck = tuck)
    elif h <= p['height'] or not blocked(m, p['x'], p['z'], p['y'], h):
        p['height'] = h
    f = int(bool(a.get('forward')))-int(bool(a.get('back')))
    s = int(bool(a.get('right')))-int(bool(a.get('left')))
    length = math.hypot(f, s)
    if length:
        f /= length
        s /= length
    walking = is_walking(a)
    p['moveMode'] = 'crouch' if crouching else 'walk' if walking else 'run'
    maximum = R['sprint']*clamp(speed, R['minMobility'], R['maxMobility'])
    p['moveMax'] = maximum
    landing = 1-(1-R['landingMin'])*p['landStrength']*p['landLeft']/R['landingTime']
    speed = maximum*(R['crouch']/R['sprint'] if crouching else R['slow']/R['sprint'] if walking else 1)*tag_factor(p)*landing
    sn, cs = math.sin(p['yaw']), math.cos(p['yaw'])
    dx, dz = s*cs-f*sn, -f*cs-s*sn
    vel = math.hypot(p['vx'], p['vz'])
    if p['grounded']:
        p['jumpStamina'] = min(1, p['jumpStamina']+DT*R['jumpStaminaRecovery'])
        alignment = (p['vx']*dx+p['vz']*dz)/vel if length and vel > EPS else 1
        reversing = alignment < R['counterDot']
        drop = R['friction']*max(vel, R['stopSpeed'])*DT
        ratio = max(0, vel-drop)/vel if vel else 0
        p['vx'] *= ratio
        p['vz'] *= ratio
        vel = math.hypot(p['vx'], p['vz'])
        if length:
            if reversing:
                if vel > EPS:
                    brake = min(vel, R['counterAccel']*DT)
                    p['vx'] *= 1-brake/vel
                    p['vz'] *= 1-brake/vel
                else:
                    p['vx'] = p['vz'] = 0
            else:
                # Keep the requested tangent along cover and brake before reversing.
                budget = (R['accel']+R['turnAccel']*max(0, 1-abs(alignment)))*DT
                tx, tz = dx*speed, dz*speed
                if abs(tx) > EPS and abs(tz) > EPS:
                    if abs(p['vx']) <= budget and obstructed(p, m, p['x']+tx*DT, p['z']):
                        tx = 0
                    if abs(p['vz']) <= budget and obstructed(p, m, p['x'], p['z']+tz*DT):
                        tz = 0
                ex, ez = tx-p['vx'], tz-p['vz']
                n = math.hypot(ex, ez)
                gain = min(1, budget/n) if n else 0
                p['vx'] += ex*gain
                p['vz'] += ez*gain
        vel = math.hypot(p['vx'], p['vz'])
        if length and vel > speed and speed > 0:
            cap = max(speed, vel-R['accel']*DT)
            p['vx'] *= cap/vel
            p['vz'] *= cap/vel
    else:
        if p['tagLeft'] > 0 and vel > maximum*tag_factor(p) and vel <= maximum*R['airSpeedCap']:
            cap = max(maximum*tag_factor(p), vel-R['tagAirBrake']*DT)
            p['vx'] *= cap/vel
            p['vz'] *= cap/vel
            vel = cap
        if length:
            dot = p['vx']*dx+p['vz']*dz
            add = min(max(0, maximum*R['airWishCap']-dot), (abs(s)*R['airAccel']+abs(f)*R['airForwardAccel'])*DT)
            cap = max(vel, maximum*R['airSpeedCap']*tag_factor(p))
            p['vx'] += dx*add
            p['vz'] += dz*add
            n = math.hypot(p['vx'], p['vz'])
            if n > cap:
                p['vx'] *= cap/n
                p['vz'] *= cap/n
    p['coyote'] = R['coyote'] if p['grounded'] else max(0, p['coyote']-DT)
    if a.get('jump') and p['coyote'] > 0:
        p.update(vy = R['jump']*(R['jumpMin']+(1-R['jumpMin'])*p['jumpStamina']), grounded = False, coyote = 0)
        p['jumpStamina'] = max(0, p['jumpStamina']-R['jumpStaminaCost'])
    # Match the client's swept slope test. Do not climb a ramp's vertical side.
    rise = max(0, (p['vy'] - R['gravity'] * DT) * DT)
    for axis in ('x', 'z'):
        x = p['x']+(p['vx']*DT if axis == 'x' else 0)
        z = p['z']+(p['vz']*DT if axis == 'z' else 0)
        y = p['y']
        if p['grounded']:
            fl = floor(m, x, z, y+R['step'])
            if fl >= y-R['step']:
                y = fl
        probe = y
        if not p['grounded'] and axis == 'z' and z != p['z']:
            for slope in nearby(m, 'ramps', x, z):
                top = ramp_support(slope, x, z)
                if top is None or top <= probe + EPS:
                    continue
                before = ramp_support(slope, p['x'], p['z'])
                if before is None or before > p['y'] + EPS:
                    continue
                if top - p['y'] > R['step'] or (rise > 0 and top > p['y'] + rise + EPS):
                    continue
                probe = top
                if not rise:
                    y = top
        if not blocked(m, x, z, probe, p['height']):
            p.update(x = x, z = z, y = y)
        else:
            p['v'+axis] = 0
    old = p['y']
    was_grounded = p['grounded']
    p['vy'] -= R['gravity']*DT
    nxt = old+p['vy']*DT
    p['grounded'] = False
    if p['vy'] <= 0:
        fl = floor(m, p['x'], p['z'], old+R['groundProbe'])
        if nxt <= fl+EPS:
            nxt = fl
            if not was_grounded and -p['vy'] > R['landingSoundMin']:
                p['landStrength'] = clamp(-p['vy']/R['jump'], .15, 1)
                p['landLeft'] = R['landingTime']
                gain = 1-(1-R['landingMin'])*p['landStrength']
                p['vx'] *= gain
                p['vz'] *= gain
            p.update(vy = 0, grounded = True, airTuck = 0)
    else:
        for b in nearby(m, 'blocks', p['x'], p['z']):
            if overlap(p['x'], p['z'], b) and old+p['height'] <= b['y']+EPS and nxt+p['height'] >= b['y']:
                nxt = min(nxt, b['y']-p['height'])
                p['vy'] = 0
    p['y'] = max(0, nxt)
    recover(p, m)
