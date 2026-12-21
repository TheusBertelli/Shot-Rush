// Fictional game AI policy. No player weapon or physics parameters are modified.
import { AI } from './ai-config.js';
const C = AI.combat;
export const roleFor = n => C.roleNames[n % C.roleNames.length];
export const combatProfile = w => C.weapons[w.id] ?? C.weapons[w.kind];
export const roleProfile = role => C.roles[role] ?? C.roles.adaptive;
export const idealDistance = (w, role) => combatProfile(w)[0] * (w.kind === 'knife' ? 1 : roleProfile(role).distance);
export const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export function aimStep(a, b, rate, dt) {
    return a + Math.max(-rate * dt, Math.min(rate * dt, angleDelta(a, b)));
}
export function newCombat() {
    return { weapon: null, remaining: 0, window: 0, rest: 0, settle: 0, biasYaw: 0, biasPitch: 0, kick: 0, phase: 'ACQUIRE' };
}
export function resetCombat(c) {
    c.remaining = c.window = c.rest = c.settle = c.biasYaw = c.biasPitch = c.kick = 0;
    c.phase = 'ACQUIRE';
}
// Burst timing is independent of the physics frequency. Consume only actual shots.
export function updateCombat(c, w, role, rules, dt, ready, aligned, rng, distance = 0) {
    const p = combatProfile(w), r = roleProfile(role);
    if (c.weapon !== w.id) {
        resetCombat(c);
        c.weapon = w.id;
    }
    c.kick *= Math.exp(-7 * dt);
    c.rest = Math.max(0, c.rest - dt);
    c.window = Math.max(0, c.window - dt);
    if (!ready) {
        c.remaining = 0;
        c.settle = 0;
        c.phase = 'ACQUIRE';
        return false;
    }
    if (c.remaining > 0 && c.window <= 0) {
        c.remaining = 0;
        c.rest = Math.max(c.rest, p[3] * r.pause);
    }
    c.settle = aligned ? c.settle + dt : 0;
    if (c.rest > 0) {
        c.phase = 'RECOVER';
        return false;
    }
    if (c.settle < (rules.settle ?? C.settleSeconds)) {
        c.phase = 'SETTLE';
        return false;
    }
    if (!c.remaining) {
        c.remaining = Math.max(1, Math.round(p[1] * r.burst * (rules.burstScale ?? 1) * (.8 + rng() * .4)));
        if (w.auto && distance > Math.max(14, p[0] * 1.1))
            c.remaining = Math.min(c.remaining, distance >= 26 ? 2 : 3);
        c.window = Math.max(p[2], w.interval * c.remaining + .12);
        c.biasYaw = (rng() * 2 - 1) * rules.error;
        c.biasPitch = (rng() * 2 - 1) * rules.error * .65;
    }
    c.phase = 'BURST';
    return true;
}
export function recordShot(c, w, role, rules) {
    c.kick = Math.min(.12, c.kick + (w.kick ?? 0) * .45);
    if (--c.remaining <= 0) {
        c.remaining = 0;
        c.rest = Math.max(combatProfile(w)[3], rules.pause) * roleProfile(role).pause;
        c.phase = 'RECOVER';
    }
}
export const shotPitch = c => c.biasPitch + c.kick;
// Only the recipient's own position and a coarse, already perceived team report are used.
export function radioPoint(p, out) {
    const g = C.radioGrid;
    out.x = Math.floor(p.x / g) * g + g / 2;
    out.y = p.y;
    out.z = Math.floor(p.z / g) * g + g / 2;
    return out;
}
export function radioDestination(b, p, out) {
    const off = roleProfile(b.role)['offset'];
    const dx = p.x - b.x, dz = p.z - b.z, n = Math.hypot(dx, dz) || 1;
    out.x = p.x - dz / n * off;
    out.z = p.z + dx / n * off;
    out.y = p.y;
    return out;
}
export function acceptRadio(b, p, sender, duration = C.radioMemory) {
    if (!b.team || b.team !== sender.team || b === sender || b.hp <= 0 || b.seen || b.memory > duration || b.stimulus === 'radio' && b.memory > duration * .5 || Math.hypot(b.x - sender.x, b.z - sender.z) > C.radioRange)
        return false;
    radioPoint(p, b.radioPoint);
    radioDestination(b, b.radioPoint, b.radioGoal);
    b.lastKnown = b.radioPoint;
    b.memory = b.memoryTotal = duration;
    b.stimulus = 'radio';
    b.arrived = false;
    return true;
}

// Two visible samples, never the target's actual velocity. Discard implausible
// jumps and stale tracks. This also bounds the work to one update per scan.
export function trackVisible(observer, target, continuous) {
    const last = observer.observed, elapsed = observer.trackAge;
    const dx = continuous && last ? target.x - last.x : 0;
    const dz = continuous && last ? target.z - last.z : 0;
    const scale = elapsed >= .025 && elapsed <= .25 && Math.hypot(dx, dz) <= 9 * elapsed ? 1 / elapsed : 0;
    observer.trackX = dx * scale;
    observer.trackZ = dz * scale;
    observer.trackAge = 0;
}
export function trackTime(age, reaction, kind) {
    if (kind === 'knife' || age > .18) return 0;
    return Math.min(.12, age + (kind === 'launcher' ? .065 : 0)) * Math.max(.22, 1 - reaction);
}
