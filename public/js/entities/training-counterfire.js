// Optional, local-only virtual counterfire: a dummy responds after taking damage.
import { Arsenal } from '../weapons/arsenal.js';
import { worldOccluded } from '../weapons/ballistics.js';
export function armCounter(map, target, body, onEvent, onDamage) {
    if (!target.counter) {
        const a = new Arsenal(map, [body], e => onEvent(target, e), Math.random, [1]);
        a.owner = target;
        a.aiControlled = true;
        a.onDamage = onDamage;
        target.counter = a;
        target.counterAction = { fire: false, press: false, reload: false };
        target.counterOrigin = [0, 0, 0];
        target.counterDirection = [0, 0, 0];
    }
    target.counterWait = Math.max(target.counterWait ?? 0, .65);
}
export function tickCounter(map, t, body, dt) {
    if (!t.counter || t.hp <= 0 || body.hp <= 0)
        return;
    const a = t.counter, action = t.counterAction, o = t.counterOrigin, d = t.counterDirection;
    t.counterWait = Math.max(0, t.counterWait - dt);
    action.fire = action.press = false;
    action.reload = !a.slot.ammo;
    // Do not probe visibility every tick. Only consider a response at a bounded cadence.
    if (t.counterWait <= 0 && !a.reloadLeft && !a.drawLeft && a.slot.cooldown <= dt && a.slot.ammo) {
        t.counterWait = .8 + Math.random() * .6;
        o[0] = t.x;
        o[1] = t.y + 1.12;
        o[2] = t.z;
        const dx = body.x - o[0], dy = body.y + (body.height ?? 1.72) * .58 - o[1], dz = body.z - o[2], len = Math.hypot(dx, dy, dz);
        if (len > .25 && len < 24) {
            d[0] = dx / len;
            d[1] = dy / len;
            d[2] = dz / len;
            if (!worldOccluded(map, o, d, len - .05)) {
                t.yaw = Math.atan2(-dx, -dz) + (Math.random() - .5) * .09;
                t.pitch = Math.atan2(dy, Math.hypot(dx, dz)) + (Math.random() - .5) * .09;
                t.mesh.rotation.y = t.yaw;
                t.grounded = true;
                t.height = 1.72;
                action.press = true;
            }
        }
    }
    a.tick(dt, action, t, o);
}
