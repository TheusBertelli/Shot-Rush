"""Conservative broad phase for static map geometry; original order preserved."""
import math
CELL = 4
PADDING = 1


def _grid(items, bounds):
    cells = {}
    for item in items:
        x, X, z, Z = bounds(item)
        for ix in range(math.floor((x-PADDING)/CELL), math.floor((X+PADDING)/CELL)+1):
            for iz in range(math.floor((z-PADDING)/CELL), math.floor((Z+PADDING)/CELL)+1):
                cells.setdefault((ix, iz), []).append(item)
    return cells


def index_static_map(m):
    m['_spatial'] = {
        'blocks': _grid(m['blocks'], lambda b: (b['x']-b['w']/2, b['x']+b['w']/2, b['z']-b['d']/2, b['z']+b['d']/2)),
        'ramps': _grid(m['ramps'], lambda r: (r['x']-r['w']/2, r['x']+r['w']/2, r['z0'], r['z1']))
    }
    return m


def nearby(m, kind, x, z):
    index = m.get('_spatial')
    if index is None or not math.isfinite(x) or not math.isfinite(z):
        return m[kind]
    return index[kind].get((math.floor(x/CELL), math.floor(z/CELL)), ())
