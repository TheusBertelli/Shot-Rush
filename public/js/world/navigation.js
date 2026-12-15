import { nearbyBlocks, nearbyRamps } from './spatial-index.js';
import { RULES, blocked, rampSupport } from '../engine/physics.js';
const R = RULES.radius + .07;
const overlap = (x, z, b) => Math.abs(x - b.x) < b.w / 2 + R && Math.abs(z - b.z) < b.d / 2 + R;
// Multiple walkable elevations at the same (x,z), including the ground under decks.
export function navSurfaces(map, x, z) {
    if (Math.abs(x) > map.width / 2 - .5 - R || Math.abs(z) > map.depth / 2 - .5 - R)
        return [];
    const heights = [0];
    for (const b of nearbyBlocks(map, x, z))
        if (!b.overhead && (b.walkable || b.y + b.h <= 2.5) && Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2)
            heights.push(b.y + b.h);
    for (const r of nearbyRamps(map, x, z))
        if (Math.abs(x - r.x) <= r.w / 2 - R) {
            const h = rampSupport(r, x, z);
            if (h !== null)
                heights.push(h);
        }
    return [...new Set(heights)].sort((a, b) => a - b).filter(y => !blocked(map, x, z, y, RULES.height) && !nearbyBlocks(map, x, z).some(b => overlap(x, z, b) && y < b.y + b.h - .015 && y + RULES.height > b.y + .015));
}
export function navSurface(map, x, z, reference = Infinity) {
    const hs = navSurfaces(map, x, z);
    if (!hs.length)
        return null;
    return Number.isFinite(reference) ? hs.reduce((a, b) => Math.abs(b - reference) < Math.abs(a - reference) ? b : a) : hs.at(-1);
}
export function traversable(map, a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / .18));
    let prev = a.y;
    for (let i = 1; i <= n; i++) {
        const t = i / n, y = navSurface(map, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, prev);
        if (y === null || Math.abs(y - prev) > RULES.step + .001)
            return false;
        prev = y;
    }
    return Math.abs(prev - b.y) < .08;
}
class Heap {
    constructor() {
        this.a = [];
    }
    push(v) {
        let i = this.a.length;
        this.a.push(v);
        while (i) {
            const p = (i - 1) >> 1;
            if (this.a[p][0] <= v[0])
                break;
            this.a[i] = this.a[p];
            i = p;
        }
        this.a[i] = v;
    }
    pop() {
        const first = this.a[0], v = this.a.pop();
        if (this.a.length) {
            let i = 0;
            while (i * 2 + 1 < this.a.length) {
                let c = i * 2 + 1;
                if (c + 1 < this.a.length && this.a[c + 1][0] < this.a[c][0])
                    c++;
                if (this.a[c][0] >= v[0])
                    break;
                this.a[i] = this.a[c];
                i = c;
            }
            this.a[i] = v;
        }
        return first;
    }
    get length() {
        return this.a.length;
    }
}
const cache = new WeakMap();
export function navigationFor(map) {
    if (!cache.has(map))
        cache.set(map, new Navigation(map));
    return cache.get(map);
}
export class Navigation {
    constructor(map) {
        this.map = map;
        this.nodes = [];
        const lookup = new Map(), key = (x, z) => `${x},${z}`;
        for (let z = Math.ceil(-map.depth / 2); z <= map.depth / 2; z++)
            for (let x = Math.ceil(-map.width / 2); x <= map.width / 2; x++) {
                const levels = navSurfaces(map, x, z);
                for (const y of levels) {
                    const node = { x, y, z, id: this.nodes.length, edges: [] };
                    this.nodes.push(node);
                    const k = key(x, z);
                    if (!lookup.has(k))
                        lookup.set(k, []);
                    lookup.get(k).push(node);
                }
            }
        for (const a of this.nodes)
            for (const [dx, dz] of [[1, 0], [0, 1], [1, 1], [1, -1]])
                for (const b of lookup.get(key(a.x + dx, a.z + dz)) || []) {
                    if (Math.abs(a.y - b.y) > 1.1)
                        continue;
                    if (traversable(map, a, b) && traversable(map, b, a)) {
                        const cost = Math.hypot(dx, dz, b.y - a.y);
                        a.edges.push([b.id, cost]);
                        b.edges.push([a.id, cost]);
                    }
                }
        // Exclude disconnected islands on top of crates from patrol and goal selection.
        const start = this.nearest(map.spawns[0], false), seen = new Set(start ? [start.id] : []), queue = start ? [start] : [];
        for (let i = 0; i < queue.length; i++)
            for (const [id] of queue[i].edges)
                if (!seen.has(id)) {
                    seen.add(id);
                    queue.push(this.nodes[id]);
                }
        this.walkable = queue;
    }
    nearest(p, connected = true) {
        let best = null, dist = Infinity;
        for (const n of connected ? this.walkable : this.nodes) {
            const d = (p.x - n.x) ** 2 + (p.z - n.z) ** 2 + 4 * (p.y - n.y) ** 2;
            if (d < dist) {
                dist = d;
                best = n;
            }
        }
        return best;
    }
    path(a, b) {
        const start = this.nearest(a), end = this.nearest(b);
        if (!start || !end)
            return [];
        if (start === end)
            return [end];
        const scores = new Float64Array(this.nodes.length).fill(Infinity), prev = new Int32Array(this.nodes.length).fill(-1), heap = new Heap();
        const h = n => Math.hypot(n.x - end.x, n.z - end.z, n.y - end.y);
        scores[start.id] = 0;
        heap.push([h(start), start.id, 0]);
        while (heap.length) {
            const [, id, g] = heap.pop();
            if (g !== scores[id])
                continue;
            if (id === end.id) {
                const path = [];
                for (let k = id; k !== -1; k = prev[k])
                    path.push(this.nodes[k]);
                return path.reverse();
            }
            for (const [j, cost] of this.nodes[id].edges) {
                const v = g + cost;
                if (v < scores[j]) {
                    scores[j] = v;
                    prev[j] = id;
                    heap.push([v + h(this.nodes[j]), j, v]);
                }
            }
        }
        return [];
    }
}
