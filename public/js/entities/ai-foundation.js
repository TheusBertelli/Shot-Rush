import { AI } from './ai-config.js';
export const ACTIONS = ['ENGAGE', 'COVER', 'RETREAT', 'RELOAD', 'INVESTIGATE', 'SEARCH', 'PATROL'];
export const clamp01 = n => Math.max(0, Math.min(1, n));
export const confidence = (remaining, total) => total > 0 ? clamp01(remaining / total) : 0;
export function inView(yaw, dx, dz, fov) {
    return Math.abs(Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yaw), Math.cos(Math.atan2(-dx, -dz) - yaw))) <= fov / 2;
}
export function hearingRange(kind, profile, occluded = false, strength = 1) {
    return (AI.soundRanges[kind] ?? 0) * profile.hearing * (occluded ? AI.occludedHearing : 1) * clamp01(strength);
}
export function soundPosition(origin, out = {}) {
    const g = AI.soundGrid;
    out.x = Math.floor(origin[0] / g) * g + g / 2;
    out.y = Math.max(0, origin[1]);
    out.z = Math.floor(origin[2] / g) * g + g / 2;
    return out;
}
// Scores use observations only. The state executor owns movement and weapons.
export function scoreActions(s, out = new Float64Array(ACTIONS.length)) {
    const hp = clamp01(s.hp / 100), armor = clamp01((s.armor ?? 0) / 50), ammo = clamp01(s.ammo), risk = clamp01((s.threats - 1) / 2), seen = s.visible, canReload = s.reserve > 0 && ammo < 1, role = AI.combat?.roles[s.role], awareness = s.riskAwareness ?? 1, adapt = s.adaptCover ?? 0;
    out[0] = seen && s.usable && !s.reloading ? 72 + 16 * hp + 8 * ammo + 4 * armor - 18 * risk * awareness + (role?.attackBias ?? 0) : 0;
    out[1] = seen && (s.reloading || !s.usable && canReload) ? 115 : seen && hp < (role?.coverHealth ?? .38) * awareness ? 76 + 20 * (1 - hp) + (role?.coverBias ?? 0) + adapt : 0;
    out[2] = seen && hp < .24 && s.retreatReady ? 105 + 12 * risk : 0;
    out[3] = !seen && canReload && (ammo < .28 || s.reloading) ? 98 : 0;
    out[4] = !seen && s.memory > 0 && !s.arrived ? 55 + 35 * s.memory : 0;
    out[5] = !seen && s.memory > 0 && s.arrived ? 70 : 0;
    out[6] = !seen ? 42 : 0;
    return out;
}
export function chooseAction(s, previous = 'PATROL', held = 0, out = new Float64Array(ACTIONS.length)) {
    scoreActions(s, out);
    let best = 0;
    for (let i = 1; i < out.length; i++)
        if (out[i] > out[best])
            best = i;
    const old = ACTIONS.indexOf(previous);
    if (old >= 0 && out[old] > 0 && out[best] < 110 && (held < AI.commitSeconds || out[best] - out[old] < AI.switchMargin))
        return previous;
    return ACTIONS[best];
}
