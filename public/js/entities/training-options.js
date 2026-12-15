import { motionOffset } from './training-session.js';
import { navSurface } from '../world/navigation.js';
import { blocked, RULES } from '../engine/physics.js';
import { equipArmor } from '../weapons/survival.js';
export function trainingConfig(value = {}) {
    return { moving: value.moving === true, vest: [0, 1, 2].includes(value.vest) ? value.vest : 0 };
}
export function restoreTarget(t, vest) {
    t.hp = 100;
    t.respawn = 0;
    equipArmor(t, vest);
    t.vx = t.vy = t.vz = 0;
    t.impulsePending = t.tagPending = false;
}
export function targetMotion(map, t, time, speed = 1, evasive = false) {
    const axis = t.motionAxis ?? 'x', offset = motionOffset(time, t.phase, speed, evasive), x = t.homeX + (axis === 'x' ? offset : 0), z = t.homeZ + (axis === 'z' ? offset : 0);
    if (Math.abs((navSurface(map, x, z, t.y) ?? -999) - t.y) > .08 || blocked(map, x, z, t.y, RULES.height))
        return false;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - t.x, z - t.z) / .18));
    for (let i = 1; i <= steps; i++) {
        const a = i / steps, px = t.x + (x - t.x) * a, pz = t.z + (z - t.z) * a;
        if (blocked(map, px, pz, t.y, RULES.height) || Math.abs((navSurface(map, px, pz, t.y) ?? -999) - t.y) > .08)
            return false;
    }
    t.x = x;
    t.z = z;
    return true;
}
