import { RULES } from '../engine/movement-rules.js';
// Fictional arena-game handling: values shared with the authoritative simulation.
export const handling = w => RULES.weaponHandling[w.id];
export function decayBloom(w, bloom, dt) {
    return Math.max(0, bloom - handling(w).recovery * Math.max(0, dt));
}
export function addBloom(w, bloom) {
    const h = handling(w);
    return Math.min(h.cap, bloom + w.kick * h.gain);
}
export function expireChain(w, chain, age) {
    return age + 1e-9 >= handling(w).reset ? 0 : chain;
}

export function patternIndex(h, chain) {
    const count = h.spray.length;
    if (chain < count) return chain;
    if (h.sprayLoop == null) return count - 1;
    return h.sprayLoop + (chain - h.sprayLoop) % (count - h.sprayLoop);
}

// Only sample once, on an accepted shot. Applying the easing every tick would
// compound the recovery and make a pause depend on the simulation frequency.
export function resumeChain(w, chain, age) {
    const h = handling(w);
    if (!chain || age + 1e-9 >= h.reset) return 0;
    if (!h.spray || age <= h.sprayHold) return chain;
    const t = (age - h.sprayHold) / (h.reset - h.sprayHold);
    const remaining = 1 - t * t * (3 - 2 * t);
    return Math.floor(patternIndex(h, chain) * remaining + .5 + 1e-9);
}

// Angles already include the transient camera impulse. Add the independent
// ballistic pattern once per accepted shot, before the small random dispersion.
// The integer chain counts rounds already fired. No changes to the mouse base.
export function applySpray(angles, w, chain, stance, ads) {
    const h = handling(w);
    if (!chain || !h.spray) return angles;
    const point = h.spray[patternIndex(h, chain)];
    const scale = .001 * stance * (ads ? h.sprayADS : 1);
    angles.yaw += point[0] * scale;
    angles.pitch = Math.max(-1.48, Math.min(1.48, angles.pitch + point[1] * scale));
    return angles;
}
