import { RULES } from '../engine/movement-rules.js';
import { PENETRATION_CLASSES } from './config.js';
import { floorKind, PENETRATION_MATERIALS, PENETRATION_RULES, penetrationBlocked } from '../world/surfaces.js';
// Pure math shared by the game and tests; distances are in arena units.
export function rayBox(o, d, min, max, limit = Infinity) {
    let lo = 0, hi = limit;
    for (let i = 0; i < 3; i++) {
        if (Math.abs(d[i]) < 1e-9) {
            if (o[i] < min[i] || o[i] > max[i])
                return Infinity;
            continue;
        }
        let a = (min[i] - o[i]) / d[i], b = (max[i] - o[i]) / d[i];
        if (a > b)
            [a, b] = [b, a];
        lo = Math.max(lo, a);
        hi = Math.min(hi, b);
        if (lo > hi)
            return Infinity;
    }
    return lo;
}
// A convex solid returns the entering surface normal as well as distance.
function clipSolid(o, d, planes, limit) {
    let lo = 0, hi = limit, normal = null, exitNormal = null;
    for (const [n, c] of planes) {
        const q = c - n.reduce((s, v, i) => s + v * o[i], 0), v = n.reduce((s, k, i) => s + k * d[i], 0);
        if (Math.abs(v) < 1e-10) {
            if (q < -1e-8)
                return null;
            continue;
        }
        const t = q / v;
        if (v > 0) {
            if (t < hi) {
                hi = t;
                exitNormal = n;
            }
        }
        else if (t >= lo - 1e-8) {
            lo = Math.max(lo, t);
            normal = n;
        }
        if (lo > hi + 1e-8)
            return null;
    }
    if (lo > limit + 1e-8 || hi < 0)
        return null;
    const n = normal || d.map(v => -v), len = Math.hypot(...n) || 1;
    return { distance: Math.min(limit, lo), normal: n.map(v => v / len), exitDistance: hi, exitNormal: exitNormal?.map(v => v / (Math.hypot(...exitNormal) || 1)) };
}
function rayRamp(o, d, r, limit, radius = 0) {
    const slope = (r.h1 - r.h0) / (r.z1 - r.z0);
    return clipSolid(o, d, [[[1, 0, 0], r.x + r.w / 2], [[-1, 0, 0], -r.x + r.w / 2], [[0, 0, 1], r.z1], [[0, 0, -1], -r.z0], [[0, -1, 0], 0], [[0, 1, -slope], r.h0 - slope * r.z0]].map(([n, c]) => [n, c + radius * Math.hypot(...n)]), limit);
}
function boxSurface(o, d, b, limit, radius = 0) {
    const min = [b.x - b.w / 2 - radius, b.y - radius, b.z - b.d / 2 - radius], max = [b.x + b.w / 2 + radius, b.y + b.h + radius, b.z + b.d / 2 + radius];
    let lo = 0, hi = limit, axis = -1, sign = 0;
    for (let i = 0; i < 3; i++) {
        if (Math.abs(d[i]) < 1e-10) {
            if (o[i] < min[i] - 1e-8 || o[i] > max[i] + 1e-8)
                return null;
            continue;
        }
        let a = (min[i] - o[i]) / d[i], z = (max[i] - o[i]) / d[i];
        if (a > z)
            [a, z] = [z, a];
        if (a >= lo - 1e-8) {
            lo = Math.max(0, a);
            axis = i;
            sign = -Math.sign(d[i]);
        }
        hi = Math.min(hi, z);
        if (lo > hi + 1e-8)
            return null;
    }
    if (hi < 0 || lo > limit + 1e-8)
        return null;
    const normal = axis < 0 ? d.map(v => -v) : [0, 0, 0];
    if (axis >= 0)
        normal[axis] = sign;
    return { distance: Math.min(lo, limit), normal };
}
export const PARTS = Object.freeze([
    { zone: 'head', x: 0, y: 1.57, z: 0, w: .34, h: .34, d: .34, mult: 2.5 },
    { zone: 'torso', x: 0, y: 1.08, z: 0, w: .54, h: .64, d: .32, mult: 1 },
    { zone: 'arm', x: -.36, y: 1.06, z: 0, w: .16, h: .55, d: .19, mult: .75 },
    { zone: 'arm', x: .36, y: 1.06, z: 0, w: .16, h: .55, d: .19, mult: .75 },
    { zone: 'leg', x: -.15, y: .39, z: 0, w: .23, h: .74, d: .24, mult: .75 },
    { zone: 'leg', x: .15, y: .39, z: 0, w: .23, h: .74, d: .24, mult: .75 }
].map(Object.freeze));
// Height changes translate rigid head and torso, rather than compressing their volumes.
// Limb regions retain their approximate vertical envelope; animation is visual only.
export function partPose(p, height = RULES.height) {
    const delta = RULES.height - RULES.crouchHeight, c = Math.max(0, Math.min(1, (RULES.height - height) / delta)), scale = 1 - delta / RULES.height * c;
    return p.zone === 'head' ? { y: p.y - delta * c, h: p.h } : p.zone === 'torso' || p.zone === 'arm' ? { y: p.y - delta * (.56 / .60) * c, h: p.h } : { y: p.y * scale, h: p.h * scale };
}
export const ROCKET_RADIUS = .0495;
export function cast(map, targets, o, d, range, radius = 0) {
    let distance = range, target = null, part = null, world = false, normal = null, material = null;
    const surface = (h, kind) => {
        if (h && h.distance <= distance) {
            distance = h.distance;
            world = true;
            normal = h.normal;
            material = kind;
        }
    };
    for (const b of map.blocks)
        surface(boxSurface(o, d, b, distance, radius), b.material);
    for (const r of map.ramps)
        surface(rayRamp(o, d, r, distance, radius), r.material || 'deck');
    if (d[1] < -1e-10) {
        const t = Math.max(0, (radius - o[1]) / d[1]);
        if (t <= distance + 1e-8)
            surface({ distance: Math.min(t, distance), normal: [0, 1, 0] }, floorKind(map, o[0] + d[0] * t, o[2] + d[2] * t));
    }
    for (const a of targets) {
        if (a.hp <= 0)
            continue;
        const scale = a.scaleY ?? 1, c = Math.cos(a.yaw ?? 0), s = Math.sin(a.yaw ?? 0), ox = o[0] - a.x, oz = o[2] - a.z, localO = [c * ox - s * oz, o[1] - a.y, s * ox + c * oz], localD = [c * d[0] - s * d[2], d[1], s * d[0] + c * d[2]];
        for (const p of PARTS) {
            const { y, h } = partPose(p, a.height ?? scale * 1.72), x = p.x, z = p.z;
            const t = rayBox(localO, localD, [x - p.w / 2 - radius, y - h / 2 - radius, z - p.d / 2 - radius], [x + p.w / 2 + radius, y + h / 2 + radius, z + p.d / 2 + radius], distance);
            if (t < distance || (!world && !target && t === distance)) {
                distance = t;
                target = a;
                part = p;
                world = false;
                normal = null;
            }
        }
    }
    return { distance, target, part, world, normal, ...(world && material ? { material } : {}), point: o.map((v, i) => v + d[i] * distance - (world && normal ? normal[i] * radius : 0)) };
}
// AI visibility requires a boolean only. Use the exact existing solid tests,
// but stop at the first obstruction rather than computing the nearest impact.
// Does not replace cast/castShot or any gameplay collision/damage calculation.
export function worldOccluded(map, o, d, range) {
    for (const b of map.blocks)
        if (boxSurface(o, d, b, range, 0))
            return true;
    for (const r of map.ramps)
        if (rayRamp(o, d, r, range, 0))
            return true;
    return d[1] < -1e-10 && Math.max(0, -o[1] / d[1]) <= range + 1e-8;
}
// Sample each visible segment, including feet: a ground impact must not be
// measured exclusively to the torso. Cover blocks every obstructed sample.
export function splashDamage(map, hit, target, weapon) {
    if (target === hit.target)
        return weapon.damage;
    const n = hit.normal || [0, 0, 0];
    const center = hit.point.map((v, i) => v + n[i] * .025);
    let best = 0;
    const scale = target.scaleY ?? 1;
    for (const p of PARTS) {
        const c = Math.cos(target.yaw ?? 0), s = Math.sin(target.yaw ?? 0), pose = partPose(p, target.height ?? scale * 1.72), midLocal = [p.x, pose.y, p.z], half = [p.w / 2, pose.h / 2, p.d / 2], dx = center[0] - target.x, dz = center[2] - target.z, local = [c * dx - s * dz, center[1] - target.y, s * dx + c * dz];
        const world = v => [target.x + c * v[0] + s * v[2], target.y + v[1], target.z - s * v[0] + c * v[2]];
        const mid = world(midLocal), closest = world(midLocal.map((v, i) => Math.max(v - half[i] + .015, Math.min(v + half[i] - .015, local[i]))));
        for (const point of [closest, mid]) {
            const delta = point.map((v, i) => v - center[i]), dist = Math.hypot(...delta);
            if (dist >= weapon.blast)
                continue;
            if (dist > 1e-6 && cast(map, [], center, delta.map(v => v / dist), Math.max(0, dist - .002)).world)
                continue;
            best = Math.max(best, Math.round(weapon.damage * (weapon.splashScale ?? .86) * (1 - dist / weapon.blast)));
        }
    }
    return best;
}
export function shotDirection(yaw, pitch, spread, rng = Math.random) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * spread;
    yaw += Math.cos(a) * r;
    pitch += Math.sin(a) * r;
    return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
}
export function pelletDirections(yaw, pitch, spread) {
    const result = [shotDirection(yaw, pitch, 0)];
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, r = spread * (i % 2 ? .78 : 1);
        result.push(shotDirection(yaw + Math.cos(a) * r, pitch + Math.sin(a) * r, 0));
    }
    return result;
}
export function damageFor(w, hit) {
    if (w.kind === 'knife')
        return w.damage;
    if (w.kind === 'shotgun') {
        const t = Math.max(0, Math.min(1, (hit.distance - w.falloffStart) / (w.range - w.falloffStart)));
        return Math.round(w.damage * Math.min(1.65, hit.part.mult) * (w.falloff + (1 - w.falloff) * Math.pow(1 - t, 2.8)) * (hit.penetrationFactor ?? 1));
    }
    const fall = 1 - (1 - w.falloff) * Math.max(0, Math.min(1, (hit.distance - (w.falloffStart ?? w.range * .35)) / (w.range - (w.falloffStart ?? w.range * .35))));
    return Math.round(w.damage * hit.part.mult * fall * (hit.penetrationFactor ?? 1));
}
// Gameplay-only wall penetration. Exact convex intervals use the same geometry as cast().
// The original cast remains authoritative for movement, visibility, splash and melee.
const boxPlanes = b => [[[1, 0, 0], b.x + b.w / 2], [[-1, 0, 0], -b.x + b.w / 2], [[0, 1, 0], b.y + b.h], [[0, -1, 0], -b.y], [[0, 0, 1], b.z + b.d / 2], [[0, 0, -1], -b.z + b.d / 2]];
export function castShot(map, targets, o, d, w) {
    const power = PENETRATION_CLASSES[w.penetration] || 0, first = cast(map, targets, o, d, w.range);
    if (!power || !first.world)
        return first;
    const end = cast({ ...map, blocks: [], ramps: [] }, targets, o, d, w.range), spans = [];
    for (const b of map.blocks) {
        const h = clipSolid(o, d, boxPlanes(b), Infinity);
        if (h && h.distance <= end.distance + 1e-8 && (penetrationBlocked(b) || h.exitDistance - h.distance > 1e-8))
            spans.push({ ...h, material: b.material, blocked: penetrationBlocked(b) });
    }
    for (const r of map.ramps) {
        const h = rayRamp(o, d, r, Infinity);
        if (h && h.distance <= end.distance + 1e-8 && h.exitDistance - h.distance > 1e-8)
            spans.push({ ...h, material: r.material || 'deck', blocked: false });
    }
    spans.sort((a, b) => a.distance - b.distance || Number(b.blocked) - Number(a.blocked) || b.exitDistance - a.exitDistance);
    const penetrations = [];
    let remaining = power, cursor = 0;
    const point = t => o.map((v, i) => v + d[i] * t);
    for (const h of spans) {
        if (h.exitDistance <= cursor + 1e-8 && !h.blocked)
            continue;
        const entry = Math.max(cursor, h.distance), cost = PENETRATION_RULES.entry + (h.exitDistance - entry) * (PENETRATION_MATERIALS[h.material] ?? PENETRATION_RULES.defaultResistance);
        if (h.blocked || h.exitDistance >= end.distance - 1e-8 || penetrations.length >= PENETRATION_RULES.maxSurfaces || (remaining - cost) / power < PENETRATION_RULES.minFactor)
            return { distance: entry, target: null, part: null, world: true, normal: h.normal, material: h.material, point: point(entry), penetrations, penetrationFactor: remaining / power };
        remaining -= cost;
        cursor = h.exitDistance;
        penetrations.push({ entry: point(entry), exit: point(cursor), normal: h.normal, exitNormal: h.exitNormal || d, material: h.material });
    }
    return { ...end, penetrations, penetrationFactor: remaining / power };
}
