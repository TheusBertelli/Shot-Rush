import { recoilStance } from './config.js';
import { handling, patternIndex } from './handling.js';
import { steady } from './survival.js';
// Mouse angles are the base; weapon recoil is a transient offset, never a permanent aim change.
const limit = p => Math.max(-1.48, Math.min(1.48, p));
export function aimAngles(p, r = p) {
    return { yaw: p.yaw + (r.recoilYaw || 0), pitch: limit(p.pitch + (r.recoilPitch || 0)) };
}
export function kickAim(p, r, pitch, yaw) {
    r.recoilPitch = Math.max(0, Math.min(1.48 - p.pitch, (r.recoilPitch || 0) + pitch));
    r.recoilYaw = (r.recoilYaw || 0) + yaw;
}
export function recoverAim(r, dt) {
    const decay = Math.exp(-(r.recoilRecovery ?? 8) * Math.max(0, dt));
    for (const k of ['recoilPitch', 'recoilYaw']) {
        const v = (r[k] || 0) * decay;
        r[k] = Math.abs(v) < 1e-5 ? 0 : v;
    }
}
export function resetAim(r) {
    r.recoilPitch = r.recoilYaw = 0;
    r.recoilRecovery = 8;
    r.patternKick = false;
}
// Preserve all mouse travel for pattern compensation. With single shots
// the opposing movement still consumes the transient offset first.
export function moveAim(p, r, dyaw, dpitch) {
    for (const [axis, delta, key] of [['yaw', dyaw, 'recoilYaw'], ['pitch', dpitch, 'recoilPitch']]) {
        let offset = r[key] || 0, remaining = delta;
        if (!r.patternKick && offset * delta < 0) {
            const cancel = Math.sign(delta) * Math.min(Math.abs(delta), Math.abs(offset));
            r[key] = offset + cancel;
            remaining -= cancel;
        }
        p[axis] += remaining;
    }
    p.pitch = limit(p.pitch);
    r.recoilPitch = Math.min(r.recoilPitch || 0, 1.48 - p.pitch);
}
export function weaponKick(p, r, w, ads, chain, held) {
    const h = handling(w), stance = recoilStance(p), lmg = w.kind === 'lmg', stability = lmg ? steady(w, held) : 1;
    const index = Math.max(0, Math.floor(chain || 1) - 1);
    r.recoilRecovery = h.cameraRecovery;
    r.patternKick = !!h.spray;
    const vertical = h.vertical[index % h.vertical.length];
    const pitch = w.kick * (ads ? h.adsKick : 1) * stability * stance * vertical;
    if (h.spray) {
        // Follow the lateral direction of the next round instead of applying
        // an unrelated, alternating kick on top of the ballistic pattern.
        const next = h.spray[patternIndex(h, index + 1)];
        const current = h.spray[patternIndex(h, index)];
        const side = (next[0] - current[0]) * .001 * stance * (ads ? h.sprayADS : 1);
        kickAim(p, r, pitch * h.sprayImpulse, side * h.sprayImpulse);
    } else {
        kickAim(p, r, pitch, h.horizontal[index % h.horizontal.length] * w.side * stance);
    }
}
