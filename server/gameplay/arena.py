"""Arena loading, navigation caches and traversability."""
import json, math
from functools import lru_cache
from .config import DATA, R, EPS, MAPS, LEGACY_MAPS
from .common import dist
from .duel import ARENAS
from .movement import ramp_support, blocked, floor
from .geometry import boxplanes
from ..spatial import index_static_map, nearby
from ..tactical_navigation import TacticalNavigation

def map_key(id, mode):
    return id+'-ffa' if mode == 'ffa' and id in MAPS else id

@lru_cache(maxsize = 24)
def world(id):
    m = json.loads((DATA.parent.parent/'public/data/maps'/ ((id if id in ARENAS or id.endswith('-ffa') and id[: -4] in MAPS else MAPS.get(id) or LEGACY_MAPS[id])+'.json')).read_text(encoding = 'utf-8'))
    m['solids'] = [boxplanes(b['x'], b['y']+b['h']/2, b['z'], b['w'], b['h'], b['d']) for b in m['blocks']]
    for r in m['ramps']:
        sl = (r['h1']-r['h0'])/(r['z1']-r['z0'])
        m['solids'].append([([1, 0, 0], r['x']+r['w']/2), ([-1, 0, 0], -r['x']+r['w']/2), ([0, 0, 1], r['z1']), ([0, 0, -1], -r['z0']), ([0, -1, 0], 0), ([0, 1, -sl], r['h0']-sl*r['z0'])])
    m['solidBounds'] = [(b['x']-b['w']/2, b['x']+b['w']/2, b['y'], b['y']+b['h'], b['z']-b['d']/2, b['z']+b['d']/2) for b in m['blocks']]+[(r['x']-r['w']/2, r['x']+r['w']/2, 0, max(r['h0'], r['h1']), r['z0'], r['z1']) for r in m['ramps']]
    return index_static_map(m)

@lru_cache(maxsize = 16)
def navigation(id):
    return json.loads((DATA/'navigation'/(id+'.json')).read_text(encoding = 'utf-8'))

def nav_surface(m, x, z, reference):
    radius = R['radius']+.07
    if abs(x) > m['width']/2-.5-radius or abs(z) > m['depth']/2-.5-radius:
        return None
    heights = [0]
    blocks = nearby(m, 'blocks', x, z)
    for b in blocks:
        if not b.get('overhead') and (b.get('walkable') or b['y']+b['h'] <= 2.5) and abs(x-b['x']) <= b['w']/2 and abs(z-b['z']) <= b['d']/2:
            heights.append(b['y']+b['h'])
    for r in nearby(m, 'ramps', x, z):
        if abs(x-r['x']) <= r['w']/2-radius and (h := ramp_support(r, x, z)) is not None:
            heights.append(h)
    best = None
    delta = math.inf
    for y in sorted(set(heights)):
        if blocked(m, x, z, y, R['height']) or any(abs(x-b['x']) < b['w']/2+radius and abs(z-b['z']) < b['d']/2+radius and y < b['y']+b['h']-.015 and y+R['height'] > b['y']+.015 for b in blocks):
            continue
        if abs(y-reference) < delta:
            best = y
            delta = abs(y-reference)
    return best

def nav_traversable(m, a, b):
    n = max(1, math.ceil(dist(a, b)/.18))
    prev = a['y']
    for i in range(1, n+1):
        t = i/n
        y = nav_surface(m, a['x']+(b['x']-a['x'])*t, a['z']+(b['z']-a['z'])*t, prev)
        if y is None or abs(y-prev) > R['step']+.001:
            return False
        prev = y
    return abs(prev-b['y']) < .08

def physical_connector(m, a, b):
    if a.get('grounded') is False or dist(a, b) > 3 or blocked(m, a['x'], a['z'], a['y'], R['height']):
        return False
    n = max(1, math.ceil(dist(a, b)/.12))
    y = a['y']
    for i in range(1, n+1):
        t = i/n
        x = a['x']+(b['x']-a['x'])*t
        z = a['z']+(b['z']-a['z'])*t
        fl = floor(m, x, z, y+R['step'])
        if abs(fl-y) > R['step']+EPS or blocked(m, x, z, fl, R['height']):
            return False
        y = fl
    return abs(y-b['y']) < .08

@lru_cache(maxsize = 16)
def tactical_navigation(id):
    m = world(id)
    return TacticalNavigation(navigation(id), lambda a, b: nav_traversable(m, a, b), lambda a, b: physical_connector(m, a, b))

def floor_kind(m, x, z):
    for b in m.get('floorZones', []):
        if abs(x-b['x']) <= b['w']/2 and abs(z-b['z']) <= b['d']/2:
            return b['material']
    return m.get('floorMaterial', {'desert': 'sand', 'arctic': 'snow', 'neon': 'asphalt', 'modern': 'stone'}.get(m.get('theme'), 'floor'))
