"""Convex geometry and impact-independent queries."""
import math
from .config import R
from .common import clamp

def clip(o, d, planes, limit, radius = 0, span = False):
    lo, hi, norm, exitnorm = 0, limit, None, None
    for n, c in planes:
        q = c+(radius*math.hypot(*n) if radius else 0)-(n[0]*o[0]+n[1]*o[1]+n[2]*o[2])
        v = n[0]*d[0]+n[1]*d[1]+n[2]*d[2]
        if abs(v) < 1e-10:
            if q < -1e-8:
                return None
            continue
        t = q/v
        if v > 0:
            if t < hi:
                hi = t
                exitnorm = n
        elif t >= lo-1e-8:
            lo = max(lo, t)
            norm = n
        if lo > hi+1e-8:
            return None
    if lo > limit+1e-8 or hi < 0:
        return None
    n = norm or [-v for v in d]
    l = math.hypot(*n) or 1
    return (min(lo, limit), [v/l for v in n], hi, [v/(math.hypot(*exitnorm) or 1) for v in exitnorm] if exitnorm else list(d)) if span else (min(lo, limit), [v/l for v in n])

def boxplanes(x, y, z, w, h, d):
    return [([1, 0, 0], x+w/2), ([-1, 0, 0], -x+w/2), ([0, 1, 0], y+h/2), ([0, -1, 0], -y+h/2), ([0, 0, 1], z+d/2), ([0, 0, -1], -z+d/2)]

def part_pose(p, height):
    c = clamp((R['height']-height)/(R['height']-R['crouchHeight']), 0, 1)
    scale = 1-(R['height']-R['crouchHeight'])/R['height']*c
    if p['zone'] == 'head':
        return p['y']-(R['height']-R['crouchHeight'])*c, p['h']
    if p['zone'] in ('torso', 'arm'):
        return p['y']-(R['height']-R['crouchHeight'])*(.56/.60)*c, p['h']
    return p['y']*scale, p['h']*scale

def ai_visible(m, o, p):
    """AI-only boolean query; same convex tests, no impact/material construction."""
    dx, dy, dz = p[0]-o[0], p[1]-o[1], p[2]-o[2]
    length = math.hypot(dx, dy, dz)
    if length < .001:
        return True
    d = (dx/length, dy/length, dz/length)
    limit = max(0, length-.002)
    if d[1] < -1e-10 and max(0, -o[1]/d[1]) <= limit:
        return False
    ex, ey, ez = o[0]+d[0]*limit, o[1]+d[1]*limit, o[2]+d[2]*limit
    x, X = min(o[0], ex), max(o[0], ex)
    y, Y = min(o[1], ey), max(o[1], ey)
    z, Z = min(o[2], ez), max(o[2], ez)
    bounds = m.get('solidBounds')
    eps = 1e-7
    for j, planes in enumerate(m['solids']):
        if bounds:
            l, h, b, t, f, k = bounds[j]
            if Y < b-eps or y > t+eps or X < l-eps or x > h+eps or Z < f-eps or z > k+eps:
                continue
        if clip(o, d, planes, limit):
            return False
    return True
