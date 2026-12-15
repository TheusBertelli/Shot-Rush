// CPU-only mesh description. Each exposed rectangular surface is emitted exactly once.
const EPS = 1e-7;
const bounds = b => [[b.x - b.w / 2, b.x + b.w / 2], [b.y, b.y + b.h], [b.z - b.d / 2, b.z + b.d / 2]];
function subtract(r, q) {
    const [a, b, c, d] = r, [e, f, g, h] = q;
    const x = Math.max(a, e), X = Math.min(b, f), y = Math.max(c, g), Y = Math.min(d, h);
    if (X - x < EPS || Y - y < EPS)
        return [r];
    return [[a, x, c, d], [X, b, c, d], [x, X, c, y], [x, X, Y, d]].filter(s => s[1] - s[0] > EPS && s[3] - s[2] > EPS);
}
export function exposedFaces(blocks) {
    const bb = blocks.map(bounds), out = [];
    for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i], B = bb[i];
        for (let axis = 0; axis < 3; axis++)
            for (const sign of [-1, 1]) {
                const plane = B[axis][sign === 1 ? 1 : 0];
                if (axis === 1 && sign === -1 && plane <= EPS)
                    continue;
                const u = (axis + 1) % 3, v = (axis + 2) % 3;
                const base = [...B[u], ...B[v]];
                let rects = [base];
                for (let j = 0; j < bb.length; j++) {
                    if (i === j)
                        continue;
                    const C = bb[j], near = C[axis][sign === 1 ? 0 : 1], far = C[axis][sign === 1 ? 1 : 0];
                    const coversOutside = sign * (near - plane) <= EPS && sign * (far - plane) > EPS;
                    const duplicate = j < i && Math.abs(far - plane) < EPS;
                    if (coversOutside || duplicate)
                        rects = rects.flatMap(r => subtract(r, [...C[u], ...C[v]]));
                }
                for (const rect of rects)
                    out.push({ id: b.id, material: b.material, axis, sign, plane, u, v, rect, base });
            }
    }
    return out;
}
export function faceVertices(f) {
    const [a, b, c, d] = f.rect;
    const make = (x, y) => {
        const p = [0, 0, 0];
        p[f.axis] = f.plane;
        p[f.u] = x;
        p[f.v] = y;
        return p;
    };
    const vertices = [make(a, c), make(b, c), make(b, d), make(a, d)];
    return f.sign === 1 ? vertices : [vertices[0], vertices[3], vertices[2], vertices[1]];
}
export function rampFaces(r, blocks) {
    const l = r.x - r.w / 2, h = r.x + r.w / 2, a = r.z0, b = r.z1;
    const p = [[l, 0, a], [h, 0, a], [h, 0, b], [l, 0, b], [l, r.h0, a], [h, r.h0, a], [h, r.h1, b], [l, r.h1, b]];
    const material = r.material && r.material !== 'metal' ? r.material : 'metal', deck = r.material && r.material !== 'metal' ? r.material : 'deck';
    const faces = [{ kind: deck, surface: 'deck', points: [4, 7, 6, 5].map(i => p[i]) }, { kind: material, points: [0, 3, 7, 4].map(i => p[i]) }, { kind: material, points: [1, 5, 6, 2].map(i => p[i]) }];
    // Subtract only the portions of the ramp end joined to the platform. A
    // suspended deck covers the upper strip, not the entire triangular solid.
    for (const [z, height, sign] of [[a, r.h0, -1], [b, r.h1, 1]]) {
        if (height <= EPS)
            continue;
        let rects = [[l, h, 0, height]];
        for (const B of blocks) {
            if (Math.abs(B.z - sign * B.d / 2 - z) > EPS)
                continue;
            rects = rects.flatMap(rect => subtract(rect, [B.x - B.w / 2, B.x + B.w / 2, B.y, B.y + B.h]));
        }
        for (const [x, X, y, Y] of rects) {
            const pts = [[x, y, z], [x, Y, z], [X, Y, z], [X, y, z]];
            faces.push({ kind: material, points: sign < 0 ? pts : pts.reverse() });
        }
    }
    return faces;
}
// Acoustic material lookup uses the same map geometry as collision/rendering.
export function acousticMaterial(material) {
    return ({ metal: 'metal', deck: 'metal', orange: 'metal', lampWarm: 'metal', lampCyan: 'metal', wood: 'wood', crate: 'wood', sand: 'sand', snow: 'snow', ice: 'snow', green: 'sand' })[material] || 'stone';
}
export function floorKind(map, x = 0, z = 0) {
    return map?.floorZones?.find(b => Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2)?.material ?? map?.floorMaterial ?? ({ desert: 'sand', arctic: 'snow', neon: 'asphalt', modern: 'stone' })[map?.theme] ?? 'floor';
}
export function groundMaterial(map, x = 0, z = 0) {
    return acousticMaterial(floorKind(map, x, z));
}
export function footMaterial(map, p) {
    if (!map)
        return 'stone';
    let best = .18, kind = groundMaterial(map, p.x, p.z);
    for (const b of map.blocks) {
        const delta = Math.abs(p.y - b.y - b.h);
        if (delta < best && Math.abs(p.x - b.x) <= b.w / 2 + .31 && Math.abs(p.z - b.z) <= b.d / 2 + .31) {
            best = delta;
            kind = acousticMaterial(b.material);
        }
    }
    for (const r of map.ramps) {
        if (Math.abs(p.x - r.x) > r.w / 2 + .31 || p.z < r.z0 - .31 || p.z > r.z1 + .31)
            continue;
        const z = Math.max(r.z0, Math.min(r.z1, p.z + (r.h1 >= r.h0 ? .30 : -.31))), h = r.h0 + (r.h1 - r.h0) * (z - r.z0) / (r.z1 - r.z0), delta = Math.abs(p.y - h);
        if (delta < best) {
            best = delta;
            kind = acousticMaterial(r.material || 'metal');
        }
    }
    return kind;
}
export function impactMaterial(map, hit) {
    if (hit?.material)
        return acousticMaterial(hit.material);
    if (!map || !hit?.point)
        return 'stone';
    const p = hit.point, n = hit.normal || [0, 0, 0];
    let best = .13, kind = groundMaterial(map, p[0], p[2]);
    for (const b of map.blocks) {
        const bb = bounds(b);
        for (let axis = 0; axis < 3; axis++) {
            if (Math.abs(n[axis]) < .5)
                continue;
            const d = Math.abs(p[axis] - bb[axis][n[axis] > 0 ? 1 : 0]);
            if (d < best && bb.every(([lo, hi], i) => i === axis || p[i] >= lo - .08 && p[i] <= hi + .08)) {
                best = d;
                kind = acousticMaterial(b.material);
            }
        }
    }
    if (best === .13 && p[1] > .06 && map.ramps.some(r => Math.abs(p[0] - r.x) <= r.w / 2 + .08 && p[2] >= r.z0 - .08 && p[2] <= r.z1 + .08))
        kind = acousticMaterial(map.ramps.find(r => Math.abs(p[0] - r.x) <= r.w / 2 + .08 && p[2] >= r.z0 - .08 && p[2] <= r.z1 + .08)?.material || 'metal');
    return kind;
}
// Abstract gameplay costs, not measurements of real materials. Shared with LAN rules.
export const PENETRATION_MATERIALS = Object.freeze({ crate: 1, wood: 1, sand: 1.6, snow: 1.6, ice: 2, plaster: 1.8, green: 1.6, metal: 3.5, deck: 3.5, orange: 3.5, lampWarm: 3.5, lampCyan: 3.5, concrete: 5, stone: 5, sandstone: 5, brick: 5, redbrick: 5, floor: 5, asphalt: 5, red: 5, blue: 5 });
export const PENETRATION_RULES = Object.freeze({ entry: .25, minFactor: .15, maxSurfaces: 2, defaultResistance: 5 });
export const penetrationBlocked = b => b.penetrationBlocked === true || ['north', 'south', 'west', 'east'].includes(b.id);
