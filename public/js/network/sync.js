import { contain } from '../gameplay/barrier.js';
import { stepPlayer, FIXED_DT, RULES } from '../engine/physics.js';
import { mobility } from '../weapons/survival.js';
import { WEAPONS, KNIFE } from '../weapons/config.js';
export const NET_DT = 1 / RULES.netHz;
function selected(p, cmd, weapon) {
    if (!p.kit)
        return weapon;
    const eq = [...p.kit, KNIFE];
    let next = weapon;
    if ([0, 1, 2, 3].includes(cmd.select)) {
        const i = cmd.select >= 2 ? KNIFE : p.kit[cmd.select];
        if (eq.includes(i))
            next = i;
    }
    if (cmd.cycle === 1 || cmd.cycle === -1)
        next = eq[(eq.indexOf(next) + cmd.cycle + eq.length) % eq.length];
    return next;
}
export function predict(p, cmd, map, weapon = p.weapon, onStep = null) {
    p.yaw = cmd.yaw;
    p.pitch = cmd.pitch;
    for (let i = 0; i < RULES.fixedHz / RULES.netHz; i++) {
        const before = onStep ? [p.x, p.z] : null;
        stepPlayer(p, { ...cmd, jump: i === 0 && cmd.jump, speedScale: mobility(WEAPONS[weapon], cmd.ads, p.vest ?? 0) }, map, FIXED_DT);
        if (p.barrierZ) contain(p, p.barrierZ);
        onStep?.(p, FIXED_DT, cmd, before);
        if (i === 0 && p.kit) {
            weapon = selected(p, cmd, weapon);
            p.weapon = weapon;
        }
    }
    return p;
}
export function preview(p, cmd, map, weapon, seconds) {
    const q = { ...p };
    for (let t = FIXED_DT; t <= seconds + 1e-9; t += FIXED_DT)
        stepPlayer(q, { ...cmd, jump: false, speedScale: mobility(WEAPONS[weapon], cmd.ads, p.vest ?? 0) }, map, FIXED_DT);
    if (q.barrierZ) contain(q, q.barrierZ);
    return q;
}
export function reconcile(state, pending, map) {
    const p = { ...state };
    for (const cmd of pending)
        predict(p, cmd, map, p.weapon);
    return p;
}
const mix = (a, b, t) => a + (b - a) * t;
const angle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
export function interpolate(a, b, t) {
    if (!a || a.gen !== b.gen || !a.connected || !b.connected || !a.hp || !b.hp)
        return { ...b };
    const p = { ...b };
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'height', 'pitch'])
        p[k] = mix(a[k], b[k], t);
    p.yaw = angle(a.yaw, b.yaw, t);
    return p;
}
export class SnapshotBuffer {
    constructor() {
        this.frames = [];
    }
    push(s, now) {
        this.frames.push({ s, now });
        if (this.frames.length > 12)
            this.frames.shift();
    }
    sample(now) {
        if (!this.frames.length)
            return [];
        const target = now - 75;
        while (this.frames.length > 2 && this.frames[1].now <= target)
            this.frames.shift();
        const [a, b] = this.frames;
        if (!b || target <= a.now)
            return a.s.players;
        const t = Math.max(0, Math.min(1, (target - a.now) / Math.max(1, b.now - a.now)));
        const map = new Map(a.s.players.map(p => [p.id, p]));
        return b.s.players.map(p => interpolate(map.get(p.id), p, t));
    }
}
