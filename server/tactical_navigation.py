"""Bounded tactical planning on the existing immutable multi-level navigation graph."""
import math, heapq
from .ai_foundation import AI
C = AI['navigation']
def planar(a, b):
    return math.hypot(a['x']-b['x'], a['z']-b['z'])
def metric(a, b):
    return (a['x']-b['x'])**2+(a['z']-b['z'])**2+4*(a['y']-b['y'])**2
def reached(a, b):
    return planar(a, b) <= C['arrivalDistance'] and abs(a['y']-b['y']) <= C['arrivalHeight']
class TacticalNavigation:
    def __init__(self, nav, connector, egress = None):
        self.nav = nav
        self.nodes = nav['nodes']
        self.connector = connector
        self.egress = egress
        self.cells = {}
        self.expansions = 0
        for i in nav['walkable']:
            n = self.nodes[i]
            self.cells.setdefault((math.floor(n['x']/C['cell']), math.floor(n['z']/C['cell'])), []).append(n)
    def near(self, p, r):
        for x in range(math.floor((p['x']-r)/C['cell']), math.floor((p['x']+r)/C['cell'])+1):
            for z in range(math.floor((p['z']-r)/C['cell']), math.floor((p['z']+r)/C['cell'])+1):
                for n in self.cells.get((x, z), ()):
                    if planar(p, n) <= r:
                        yield n
    def nearest(self, p, connect = False):
        best = None
        d = math.inf
        for n in self.near(p, 3):
            q = metric(p, n)
            if q < d and (not connect or self.connector(p, n)):
                best = n
                d = q
        if best is not None and d <= 9:
            return best
        if connect:
            if best is not None:
                return best
            if self.egress:
                for n in self.near(p, 3):
                    q = metric(p, n)
                    if q < d and self.egress(p, n):
                        best = n
                        d = q
            return best
        return min((self.nodes[i] for i in self.nav['walkable']), key = lambda n: metric(p, n), default = None)
    def route(self, a, b, actors = (), threat = None, avoid = None):
        self.expansions = 0
        start, end = self.nearest(a, True), self.nearest(b)
        if start is None or end is None:
            return []
        if start is end:
            return [end]
        penalty = {}
        def add(p, r, weight):
            if p is None:
                return
            for n in self.near(p, r):
                if abs(n['y']-p['y']) > 1.1:
                    continue
                f = 1-planar(n, p)/r
                if f > 0:
                    penalty[n['id']] = penalty.get(n['id'], 0)+weight*f
        for o in actors:
            if o is not a and o['hp'] > 0:
                add(o, C['congestionRadius'], C['congestionWeight'])
        add(threat, C['dangerRadius'], C['dangerWeight'])
        add(avoid, C['recoveryRadius'], C['recoveryWeight'])
        goal = end
        def h(n):
            return math.hypot(n['x']-goal['x'], n['y']-goal['y'], n['z']-goal['z'])
        start, end = start['id'], end['id']
        cost = {start: 0}
        prev = {}
        heap = [(h(self.nodes[start]), start, 0)]
        while heap and self.expansions < C['maxExpansions']:
            _, i, g = heapq.heappop(heap)
            if g != cost[i]:
                continue
            self.expansions += 1
            if i == end:
                out = [self.nodes[i]]
                while i in prev:
                    i = prev[i]
                    out.append(self.nodes[i])
                return out[:: -1]
            for j, d in self.nodes[i]['edges']:
                v = g+d*(1+penalty.get(j, 0))
                if v < cost.get(j, math.inf):
                    cost[j] = v
                    prev[j] = i
                    heapq.heappush(heap, (v+h(self.nodes[j]), j, v))
        return []
    def cover(self, a, threat, actors, occluded, retreat = False, avoid = None):
        if threat is None:
            return None
        weight = C['retreatThreatWeight'] if retreat else C['coverThreatWeight']
        choices = []
        for n in self.near(a, C['coverRadius']):
            d = planar(a, n)
            if d < C['coverMin'] or abs(n['y']-a['y']) > 1.5:
                continue
            score = d+abs(n['y']-a['y'])*2-weight*planar(n, threat)
            for o in actors:
                if o is not a and o['hp'] > 0 and abs(o['y']-n['y']) < 1.1 and planar(o, n) < C['congestionRadius']:
                    score += 5
            if avoid and abs(n['y']-avoid['y']) < 1.1 and planar(n, avoid) < C['recoveryRadius']:
                score += 10
            choices.append((score, n))
        choices.sort(key = lambda p: (p[0], p[1]['id']))
        tested = set()
        checks = 0
        for _, n in choices:
            key = (math.floor(n['x']/2), math.floor(n['z']/2), math.floor(n['y']+.5))
            if key in tested:
                continue
            tested.add(key)
            checks += 1
            if occluded(n, threat):
                return n, True
            if checks >= C['coverChecks']:
                break
        best = max((n for _, n in choices), key = lambda n: planar(n, threat)-planar(a, n)*.5, default = None)
        return (best, False) if best and planar(best, threat) > planar(a, threat)+1 else None
    def patrol(self, a, actors, recent, rng):
        nodes = self.nav['walkable']
        best = None
        score = -math.inf
        for _ in range(C['patrolSamples']):
            n = self.nodes[nodes[min(len(nodes)-1, int(rng()*len(nodes)))]]
            d = planar(a, n)
            if d < C['patrolMin'] or d > C['patrolMax']:
                continue
            v = 10-abs(d-14)*.3
            for old in recent:
                if planar(n, old) < 5:
                    v -= 7
            for o in actors:
                if o is not a and o['hp'] > 0 and planar(o, n) < 4:
                    v -= 4
            if v > score:
                score = v
                best = n
        return best if best else next((n for n in self.near(a, C['patrolMax']) if planar(a, n) >= C['patrolMin']), None)
def track_progress(s, a, node, dt, moving):
    if not moving or node is None:
        s.update(id = -1, elapsed = 0)
        return False
    d = math.hypot(a['x']-node['x'], a['y']-node['y'], a['z']-node['z'])
    if s['id'] != node['id'] or s['best']-d >= C['progressDistance']:
        s.update(id = node['id'], best = d, elapsed = 0)
        return False
    s['elapsed'] += dt
    if s['elapsed'] < C['progressSeconds']:
        return False
    s.update(id = -1, elapsed = 0)
    return True
