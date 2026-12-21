import { nearbyBlocks, nearbyRamps } from '../world/spatial-index.js';
import { rampHeight } from '../world/map.js';
import { RULES } from './movement-rules.js';
export { RULES };
export const FIXED_DT = 1 / RULES.fixedHz;
const EPS = RULES.collisionEpsilon;
const approach = (v, t, n) => v < t ? Math.min(t, v + n) : Math.max(t, v - n);
const clamp = (x, l, h) => Math.max(l, Math.min(h, x));
function overlaps(x, z, b, r = RULES.radius) {
    return x + r > b.x - b.w / 2 + EPS && x - r < b.x + b.w / 2 - EPS && z + r > b.z - b.d / 2 + EPS && z - r < b.z + b.d / 2 - EPS;
}
// Use exactly the same footprint for side blocking and vertical support.
// The highest point beneath the footprint keeps the collision hull above the solid slope.
export function rampSupport(r, x, z) {
    const radius = RULES.radius;
    if (x + radius <= r.x - r.w / 2 + EPS || x - radius >= r.x + r.w / 2 - EPS || z + radius <= r.z0 + EPS || z - radius >= r.z1 - EPS)
        return null;
    return rampHeight(r, clamp(z + (r.h1 >= r.h0 ? radius : -radius), r.z0, r.z1));
}
// Query the highest reachable contact directly. No height list per axis or probe.
function floorUnder(map, x, z, maxY) {
    let floor = 0;
    for (const b of nearbyBlocks(map, x, z)) {
        const top = b.y + b.h;
        if (top > floor && top <= maxY + EPS && overlaps(x, z, b)) floor = top;
    }
    for (const r of nearbyRamps(map, x, z)) {
        const top = rampSupport(r, x, z);
        if (top !== null && top > floor && top <= maxY + EPS) floor = top;
    }
    return floor;
}

// A diagonal command into a wall must not spend the tangential acceleration
// budget pushing into that wall. Use the same step and headroom as actual motion.
function obstructed(p, map, x, z) {
    const floor = floorUnder(map, x, z, p.y + RULES.step);
    return blocked(map, x, z, floor >= p.y - RULES.step ? floor : p.y, p.height);
}
function insideBounds(map, x, z) {
    return (!Number.isFinite(map.width) || Math.abs(x) <= map.width / 2 - RULES.radius + EPS) && (!Number.isFinite(map.depth) || Math.abs(z) <= map.depth / 2 - RULES.radius + EPS);
}
export function blocked(map, x, z, feet, height) {
    if (!insideBounds(map, x, z))
        return true;
    for (const b of nearbyBlocks(map, x, z)) {
        if (overlaps(x, z, b) && feet < b.y + b.h - EPS && feet + height > b.y + EPS)
            return true;
    }
    for (const r of nearbyRamps(map, x, z)) {
        const h = rampSupport(r, x, z);
        if (h !== null && feet < h - EPS && feet + height > 0)
            return true;
    }
    return false;
}
// Only invalid states are rescued; ordinary falls from platforms are untouched.
function recover(p, map) {
    const finite = [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.height].every(Number.isFinite);
    if (finite && p.y >= -EPS && insideBounds(map, p.x, p.z) && !blocked(map, p.x, p.z, p.y, p.height))
        return;
    if (finite && insideBounds(map, p.x, p.z)) {
        const y = floorUnder(map, p.x, p.z, Infinity);
        if (y - p.y <= RULES.step + EPS && y >= p.y - EPS && !blocked(map, p.x, p.z, y, p.height)) {
            Object.assign(p, { y, vy: 0, grounded: true });
            return;
        }
    }
    const pool = p.team && map.tdmSpawns ? map.tdmSpawns.filter(s => s.team === p.team) : map.spawns || [];
    const spawn = pool.find(s => !blocked(map, s.x, s.z, s.y, RULES.height));
    if (spawn)
        Object.assign(p, { ...(p.team ? { yaw: spawn.yaw } : {}), x: spawn.x, y: spawn.y, z: spawn.z, vx: 0, vy: 0, vz: 0, height: RULES.height, grounded: true, coyote: 0, ...movementState() });
}
// The entire movement state is serialized in authoritative LAN snapshots.
const initialMovement = Object.freeze({ crouchFatigue: 0, crouchHeld: false, airTuck: 0, jumpStamina: 1, landLeft: 0, landStrength: 0, tagLeft: 0, tagStrength: 0, moveMode: 'run', moveMax: RULES.sprint });
const movementEntries = Object.entries(initialMovement);
export const movementState = () => ({ ...initialMovement });
export function createPlayer(spawn) {
    return { x: spawn.x, y: spawn.y, z: spawn.z, vx: 0, vy: 0, vz: 0, yaw: spawn.yaw ?? 0, pitch: 0, height: RULES.height, grounded: true, coyote: RULES.coyote, jumpQueued: false, ...movementState() };
}
export function isWalking(input) {
    return !!input.shift !== !!input.sprint;
}
export function applyTag(p, w) {
    const strength = RULES.tagStrength[w.kind] ?? 0;
    if (!strength)
        return;
    const current = (p.tagStrength ?? 0) * (p.tagLeft ?? 0) / RULES.tagTime;
    p.tagStrength = Math.max(current, strength);
    p.tagLeft = RULES.tagTime;
    p.tagPending = true;
}
export function tagFactor(p) {
    return Math.max(RULES.tagMin, 1 - (p.tagStrength ?? 0) * (p.tagLeft ?? 0) / RULES.tagTime);
}
export function landingDip(p) {
    return RULES.landingDip * (p.landStrength ?? 0) * Math.max(0, (p.landLeft ?? 0) / RULES.landingTime);
}
export function stepPlayer(p, input, map, dt = FIXED_DT) {
    dt = clamp(dt, 0, FIXED_DT);
    if (!dt)
        return p;
    for (const [k, v] of movementEntries)
        if (p[k] == null)
            p[k] = v;
    recover(p, map);
    p.tagLeft = Math.max(0, p.tagLeft - dt);
    p.landLeft = Math.max(0, p.landLeft - dt);
    p.crouchFatigue = Math.max(0, p.crouchFatigue - dt * RULES.crouchRecovery);
    const crouching = !!input.crouch;
    const fatigue = p.crouchFatigue;
    if (crouching && !p.crouchHeld)
        p.crouchFatigue = Math.min(1, fatigue + RULES.crouchFatigueAdd);
    // First press remains fast; subsequent presses within the recovery interval slow the transition.
    const fatigueFactor = Math.max(RULES.crouchFatigueFloor, 1 - Math.max(0, p.crouchFatigue - RULES.crouchFatigueAdd));
    p.crouchHeld = crouching;
    const targetHeight = crouching ? RULES.crouchHeight : RULES.height;
    const nextHeight = approach(p.height, targetHeight, dt * RULES.crouchRate * fatigueFactor);
    if (p.grounded)
        p.airTuck = 0;
    if (!p.grounded) {
        const tuck = RULES.crouchTuck * clamp((RULES.height - nextHeight) / (RULES.height - RULES.crouchHeight), 0, 1);
        const y = p.y + tuck - p.airTuck;
        if (y >= 0 && !blocked(map, p.x, p.z, y, nextHeight)) {
            p.y = y;
            p.height = nextHeight;
            p.airTuck = tuck;
        }
    }
    else if (nextHeight <= p.height || !blocked(map, p.x, p.z, p.y, nextHeight))
        p.height = nextHeight;
    let f = Number(!!input.forward) - Number(!!input.back), s = Number(!!input.right) - Number(!!input.left);
    const length = Math.hypot(f, s);
    if (length) {
        f /= length;
        s /= length;
    }
    const walking = isWalking(input);
    p.moveMode = crouching ? 'crouch' : walking ? 'walk' : 'run';
    const max = RULES.sprint * clamp(input.speedScale ?? 1, RULES.minMobility, RULES.maxMobility);
    p.moveMax = max;
    const landing = 1 - (1 - RULES.landingMin) * p.landStrength * p.landLeft / RULES.landingTime;
    const speed = max * (crouching ? RULES.crouch / RULES.sprint : walking ? RULES.slow / RULES.sprint : 1) * tagFactor(p) * landing;
    const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), dx = s * cos - f * sin, dz = -f * cos - s * sin;
    let vel = Math.hypot(p.vx, p.vz);
    if (p.grounded) {
        p.jumpStamina = Math.min(1, p.jumpStamina + dt * RULES.jumpStaminaRecovery);
        const alignment = length && vel > EPS ? (p.vx * dx + p.vz * dz) / vel : 1;
        const reversing = alignment < RULES.counterDot;
        const drop = RULES.friction * Math.max(vel, RULES.stopSpeed) * dt, ratio = vel ? Math.max(0, vel - drop) / vel : 0;
        p.vx *= ratio;
        p.vz *= ratio;
        vel = Math.hypot(p.vx, p.vz);
        if (length) {
            if (reversing) {
                if (vel > EPS) {
                    const brake = Math.min(vel, RULES.counterAccel * dt);
                    p.vx *= 1 - brake / vel;
                    p.vz *= 1 - brake / vel;
                }
                else {
                    p.vx = 0;
                    p.vz = 0;
                }
            }
            else {
                // Extra traction peaks at a right angle. Full reversals still brake to zero.
                const gain = (RULES.accel + RULES.turnAccel * Math.max(0, 1 - Math.abs(alignment))) * dt;
                let tx = dx * speed, tz = dz * speed;
                if (Math.abs(tx) > EPS && Math.abs(tz) > EPS) {
                    if (Math.abs(p.vx) <= gain && obstructed(p, map, p.x + tx * dt, p.z)) tx = 0;
                    if (Math.abs(p.vz) <= gain && obstructed(p, map, p.x, p.z + tz * dt)) tz = 0;
                }
                const ex = tx - p.vx, ez = tz - p.vz, n = Math.hypot(ex, ez);
                const a = n ? Math.min(1, gain / n) : 0;
                p.vx += ex * a;
                p.vz += ez * a;
            }
        }
        // Tagging and stance changes act on actual velocity, not only on the requested speed.
        vel = Math.hypot(p.vx, p.vz);
        if (length && vel > speed && speed > 0) {
            const cap = Math.max(speed, vel - RULES.accel * dt);
            p.vx *= cap / vel;
            p.vz *= cap / vel;
        }
    }
    else {
        if (p.tagLeft > 0 && vel > max * tagFactor(p) && vel <= max * RULES.airSpeedCap) {
            const cap = Math.max(max * tagFactor(p), vel - RULES.tagAirBrake * dt);
            p.vx *= cap / vel;
            p.vz *= cap / vel;
            vel = cap;
        }
        if (length) {
            const dot = p.vx * dx + p.vz * dz, add = Math.min(Math.max(0, max * RULES.airWishCap - dot), (Math.abs(s) * RULES.airAccel + Math.abs(f) * RULES.airForwardAccel) * dt);
            const cap = Math.max(vel, max * RULES.airSpeedCap * tagFactor(p));
            p.vx += dx * add;
            p.vz += dz * add;
            const n = Math.hypot(p.vx, p.vz);
            if (n > cap) {
                p.vx *= cap / n;
                p.vz *= cap / n;
            }
        }
    }
    p.coyote = p.grounded ? RULES.coyote : Math.max(0, p.coyote - dt);
    if (input.jump && p.coyote > 0) {
        p.vy = RULES.jump * (RULES.jumpMin + (1 - RULES.jumpMin) * p.jumpStamina);
        p.jumpStamina = Math.max(0, p.jumpStamina - RULES.jumpStaminaCost);
        p.grounded = false;
        p.coyote = 0;
    }
    // A rising slope can pass the feet within this tick. Sweep its support
    // under the old and new footprints, without granting an airborne step.
    const rise = Math.max(0, (p.vy - RULES.gravity * dt) * dt);
    for (let i = 0; i < 2; i++) {
        const axis = i === 0 ? 'x' : 'z';
        const velocity = axis === 'x' ? 'vx' : 'vz';
        const x = p.x + (axis === 'x' ? p.vx * dt : 0), z = p.z + (axis === 'z' ? p.vz * dt : 0);
        let y = p.y;
        if (p.grounded) {
            const floor = floorUnder(map, x, z, p.y + RULES.step);
            if (floor >= p.y - RULES.step)
                y = floor;
        }
        let probe = y;
        if (!p.grounded && axis === 'z' && z !== p.z) {
            for (const ramp of nearbyRamps(map, x, z)) {
                const top = rampSupport(ramp, x, z);
                if (top === null || top <= probe + EPS) continue;
                const before = rampSupport(ramp, p.x, p.z);
                if (before === null || before > p.y + EPS) continue;
                if (top - p.y > RULES.step || (rise > 0 && top > p.y + rise + EPS)) continue;
                probe = top;
                if (!rise) y = top;
            }
        }
        if (!blocked(map, x, z, probe, p.height)) {
            p.x = x;
            p.z = z;
            p.y = y;
        }
        else
            p[velocity] = 0;
    }
    const old = p.y, wasGrounded = p.grounded;
    p.vy -= RULES.gravity * dt;
    let next = old + p.vy * dt;
    p.grounded = false;
    if (p.vy <= 0) {
        const floor = floorUnder(map, p.x, p.z, old + RULES.groundProbe);
        if (next <= floor + EPS) {
            next = floor;
            if (!wasGrounded && -p.vy > RULES.landingSoundMin) {
                p.landStrength = clamp(-p.vy / RULES.jump, .15, 1);
                p.landLeft = RULES.landingTime;
                const gain = 1 - (1 - RULES.landingMin) * p.landStrength;
                p.vx *= gain;
                p.vz *= gain;
            }
            p.vy = 0;
            p.grounded = true;
            p.airTuck = 0;
        }
    }
    else {
        for (const b of nearbyBlocks(map, p.x, p.z)) {
            if (overlaps(p.x, p.z, b) && old + p.height <= b.y + EPS && next + p.height >= b.y) {
                next = Math.min(next, b.y - p.height);
                p.vy = 0;
            }
        }
    }
    p.y = Math.max(0, next);
    recover(p, map);
    return p;
}
