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
