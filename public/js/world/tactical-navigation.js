import { AI } from '../entities/ai-config.js';
import { traversable } from './navigation.js';
import { nearbyBlocks, nearbyRamps } from './spatial-index.js';
import { RULES, blocked, rampSupport } from '../engine/physics.js';
const C = AI.navigation;
const planar = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const metric = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 + 4 * (a.y - b.y) ** 2;
const reached = (a, b) => planar(a, b) <= C.arrivalDistance && Math.abs(a.y - b.y) <= C.arrivalHeight;
export { reached };
// Local egress may start inside the graph's extra safety margin, but never inside solids.
export function physicalConnector(map, a, b) {
    if (a.grounded === false || planar(a, b) > 3 || blocked(map, a.x, a.z, a.y, RULES.height))
        return false;
    const n = Math.max(1, Math.ceil(planar(a, b) / .12));
    let y = a.y;
    for (let i = 1; i <= n; i++) {
        const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        let floor = 0;
        for (const q of nearbyBlocks(map, x, z))
            if (Math.abs(x - q.x) < q.w / 2 + RULES.radius - RULES.collisionEpsilon && Math.abs(z - q.z) < q.d / 2 + RULES.radius - RULES.collisionEpsilon && q.y + q.h <= y + RULES.step + RULES.collisionEpsilon)
                floor = Math.max(floor, q.y + q.h);
        for (const r of nearbyRamps(map, x, z)) {
            const h = rampSupport(r, x, z);
            if (h !== null && h <= y + RULES.step + RULES.collisionEpsilon)
                floor = Math.max(floor, h);
        }
        if (Math.abs(floor - y) > RULES.step + RULES.collisionEpsilon || blocked(map, x, z, floor, RULES.height))
            return false;
        y = floor;
    }
    return Math.abs(y - b.y) < .08;
}
class Heap {
    constructor() {
        this.a = [];
    }
    push(e) {
        let i = this.a.length;
        this.a.push(e);
        while (i) {
            let p = (i - 1) >> 1;
            if (this.a[p][0] < e[0] || this.a[p][0] === e[0] && this.a[p][1] <= e[1])
                break;
            this.a[i] = this.a[p];
            i = p;
        }
        this.a[i] = e;
    }
    pop() {
        const a = this.a, first = a[0], v = a.pop();
        if (a.length) {
            let i = 0;
            while (i * 2 + 1 < a.length) {
                let c = i * 2 + 1;
                if (c + 1 < a.length && (a[c + 1][0] < a[c][0] || a[c + 1][0] === a[c][0] && a[c + 1][1] < a[c][1]))
                    c++;
                if (a[c][0] > v[0] || a[c][0] === v[0] && a[c][1] >= v[1])
                    break;
                a[i] = a[c];
                i = c;
            }
            a[i] = v;
        }
        return first;
    }
}
const cache = new WeakMap();
export function tacticalFor(nav) {
    if (!cache.has(nav))
        cache.set(nav, new TacticalNavigation(nav));
    return cache.get(nav);
}
// Static graph stays immutable; dynamic costs are local to each bounded planning request.
export class TacticalNavigation {
    constructor(nav) {
        this.nav = nav;
        this.nodes = nav.nodes;
        this.cells = new Map();
        this.scores = new Float64Array(this.nodes.length);
        this.prev = new Int32Array(this.nodes.length);
        this.penalty = new Float64Array(this.nodes.length);
        this.touched = [];
        this.heap = new Heap();
        this.expansions = 0;
        for (const n of nav.walkable) {
            const x = Math.floor(n.x / C.cell), z = Math.floor(n.z / C.cell);
            let row = this.cells.get(x);
            if (!row)
                this.cells.set(x, row = new Map());
            let bucket = row.get(z);
            if (!bucket)
                row.set(z, bucket = []);
            bucket.push(n);
        }
    }
    *near(p, r) {
        for (let x = Math.floor((p.x - r) / C.cell); x <= Math.floor((p.x + r) / C.cell); x++)
            for (let z = Math.floor((p.z - r) / C.cell); z <= Math.floor((p.z + r) / C.cell); z++)
                for (const n of this.cells.get(x)?.get(z) ?? [])
                    if (planar(p, n) <= r)
                        yield n;
    }
    nearest(p, connect = false) {
        let best = null, d = Infinity;
        for (const n of this.near(p, 3)) {
            const q = metric(p, n);
            if (q < d && (!connect || traversable(this.nav.map, p, n))) {
                best = n;
                d = q;
            }
        }
        if (best && d <= 9)
            return best;
        if (connect) {
            if (best)
                return best;
            for (const n of this.near(p, 3)) {
                const q = metric(p, n);
                if (q < d && physicalConnector(this.nav.map, p, n)) {
                    best = n;
                    d = q;
                }
            }
            return best;
        }
        return this.nav.nearest(p);
    }
    addPenalty(p, r, weight) {
        if (!p)
            return;
        for (const n of this.near(p, r)) {
            if (Math.abs(n.y - p.y) > 1.1)
                continue;
            const f = 1 - planar(n, p) / r;
            if (f <= 0)
                continue;
            if (!this.penalty[n.id])
                this.touched.push(n.id);
            this.penalty[n.id] += weight * f;
        }
    }
    route(a, b, { actors = [], threat = null, avoid = null } = {}) {
        this.expansions = 0;
        const start = this.nearest(a, true), end = this.nearest(b);
        if (!start || !end)
            return [];
        if (start === end)
            return [end];
        for (const id of this.touched)
            this.penalty[id] = 0;
        this.touched.length = 0;
        for (const other of actors)
            if (other !== a && other.hp > 0)
                this.addPenalty(other, C.congestionRadius, C.congestionWeight);
        this.addPenalty(threat, C.dangerRadius, C.dangerWeight);
        this.addPenalty(avoid, C.recoveryRadius, C.recoveryWeight);
        const scores = this.scores, prev = this.prev, heap = this.heap;
        scores.fill(Infinity);
        prev.fill(-1);
        heap.a.length = 0;
        const h = n => Math.hypot(n.x - end.x, n.z - end.z, n.y - end.y);
        scores[start.id] = 0;
        heap.push([h(start), start.id, 0]);
        while (heap.a.length && this.expansions < C.maxExpansions) {
            const [, id, g] = heap.pop();
            if (g !== scores[id])
                continue;
            this.expansions++;
            if (id === end.id) {
                const route = [];
                for (let k = id; k !== -1; k = prev[k])
                    route.push(this.nodes[k]);
                return route.reverse();
            }
            for (const [j, cost] of this.nodes[id].edges) {
                const v = g + cost * (1 + this.penalty[j]);
                if (v < scores[j]) {
                    scores[j] = v;
                    prev[j] = id;
                    heap.push([v + h(this.nodes[j]), j, v]);
                }
            }
        }
        return [];
    }
    // Rank local, connected positions before spending visibility checks. Threat is a recorded observation, not a live hidden actor.
    cover(a, threat, actors, occluded, retreat = false, avoid = null) {
        if (!threat)
            return null;
        const choices = [];
        const weight = retreat ? C.retreatThreatWeight : C.coverThreatWeight;
        for (const n of this.near(a, C.coverRadius)) {
            const d = planar(a, n);
            if (d < C.coverMin || Math.abs(n.y - a.y) > 1.5)
                continue;
            let score = d + Math.abs(n.y - a.y) * 2 - weight * planar(n, threat);
            for (const o of actors)
                if (o !== a && o.hp > 0 && Math.abs(o.y - n.y) < 1.1 && planar(o, n) < C.congestionRadius)
                    score += 5;
            if (avoid && Math.abs(n.y - avoid.y) < 1.1 && planar(n, avoid) < C.recoveryRadius)
                score += 10;
            choices.push([score, n]);
        }
        choices.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
        const tested = new Set();
        let checks = 0;
        for (const [, n] of choices) {
            const key = `${Math.floor(n.x / 2)},${Math.floor(n.z / 2)},${Math.round(n.y)}`;
            if (tested.has(key))
                continue;
            tested.add(key);
            checks++;
            if (occluded(n, threat))
                return { node: n, covered: true };
            if (checks >= C.coverChecks)
                break;
        }
        // No verified cover: retreat away from the known threat, never patrol randomly under fire.
        let best = null, value = -Infinity;
        for (const [, n] of choices) {
            const v = planar(n, threat) - planar(a, n) * .5;
            if (v > value) {
                value = v;
                best = n;
            }
        }
        return best && planar(best, threat) > planar(a, threat) + 1 ? { node: best, covered: false } : null;
    }
    patrol(a, actors, recent, rng) {
        const nodes = this.nav.walkable;
        let best = null, score = -Infinity;
        for (let i = 0; i < C.patrolSamples; i++) {
            const n = nodes[Math.min(nodes.length - 1, Math.floor(rng() * nodes.length))];
            if (!n)
                continue;
            const d = planar(a, n);
            if (d < C.patrolMin || d > C.patrolMax)
                continue;
            let v = 10 - Math.abs(d - 14) * .3;
            for (const old of recent)
                if (planar(n, old) < 5)
                    v -= 7;
            for (const o of actors)
                if (o !== a && o.hp > 0 && planar(o, n) < 4)
                    v -= 4;
            if (v > score) {
                score = v;
                best = n;
            }
        }
        if (best)
            return best;
        for (const n of this.near(a, C.patrolMax))
            if (planar(a, n) >= C.patrolMin)
                return n;
        return null;
    }
}
// Called only when a path-following command was issued; deliberate firing/idle is not a stall.
export function trackProgress(s, a, node, dt, moving) {
    if (!moving || !node) {
        s.id = -1;
        s.elapsed = 0;
        return false;
    }
    const d = Math.hypot(a.x - node.x, a.y - node.y, a.z - node.z);
    if (s.id !== node.id || s.best - d >= C.progressDistance) {
        s.id = node.id;
        s.best = d;
        s.elapsed = 0;
        return false;
    }
    s.elapsed += dt;
    if (s.elapsed < C.progressSeconds)
        return false;
    s.id = -1;
    s.elapsed = 0;
    return true;
}
