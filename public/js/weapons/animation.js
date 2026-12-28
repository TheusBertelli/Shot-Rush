// Presentation only: all times are derived from the existing simulation clocks.
import { drawTime } from './arsenal.js';
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
};
function curve(t, keys) {
    if (t <= keys[0][0])
        return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
        const [b, y] = keys[i], [a, x] = keys[i - 1];
        if (t <= b)
            return x + (y - x) * smooth((t - a) / (b - a));
    }
    return keys.at(-1)[1];
}
// Immutable curves avoid allocating arrays for every actor on every frame.
const RELOAD = [[0, 0], [.18, 1], [.68, 1], [1, 0]], MAG = [[0, 0], [.18, 0], [.36, 1], [.52, 1], [.72, 0], [1, 0]], CHAMBER = [[0, 0], [.72, 0], [.84, 1], [.95, 0], [1, 0]];
const HEAVY_RELOAD = [[0, 0], [.23, 1], [.75, 1], [1, 0]], HEAVY_MAG = [[0, 0], [.22, 0], [.38, 1], [.58, 1], [.78, 0], [1, 0]];
const CYCLES = { sniper: [[0, 0], [.10, 0], [.22, 1], [.43, 1], [.58, 0]], shotgun: [[0, 0], [.13, 0], [.28, 1], [.42, 1], [.60, 0]], pistol: [[0, 1], [.023, 1], [.085, 0]], default: [[0, .72], [.018, 1], [.085, 0]] };
const SLASH = [[0, 0], [.13, -.26], [.38, 1], [.56, .70], [1, 0]], LIFT = [[0, 0], [.13, .45], [.38, 1], [.62, .35], [1, 0]], SHELL = [[0, 0], [.28, 1], [.56, 1], [1, 0]];
export function damp(a, b, dt, rate = 18) {
    return a + (b - a) * (-Math.expm1(-Math.max(0, dt) * rate));
}
export function smoothHandling(state, pose, index, dt) {
    const changed = state.handlingIndex !== index;
    const last = state.handlingPose ?? pose;
    const result = state.handlingPose ?? {};
    for (const k in pose) {
        const v = pose[k];
        result[k] = changed ? v : damp(last[k] ?? v, v, dt, k === 'cycle' ? 70 : k === 'draw' ? 24 : 26);
    }
    state.handlingIndex = index;
    state.handlingPose = result;
    return result;
}
// Three readable insertion gestures for the shotgun's existing single reload action.
// These gestures do not insert ammo or change the reload duration.
export function shellGesture(progress) {
    if (progress <= .16 || progress >= .76)
        return 0;
    const t = (progress - .16) / .60 * 3;
    return curve(t % 1, SHELL);
}
const SHOT = { pistol: { kick: .58, decay: 23, flash: .040 }, smg: { kick: .43, decay: 25, flash: .035 }, rifle: { kick: .70, decay: 21, flash: .045 }, lmg: { kick: .62, decay: 20, flash: .045 }, sniper: { kick: .94, decay: 13, flash: .055 }, shotgun: { kick: 1, decay: 12, flash: .065 }, launcher: { kick: 1, decay: 10, flash: .075 }, knife: { kick: 0, decay: 22, flash: 0 } };
// Helios is an energy weapon, not the conventional rifle presentation.
const HELIOS_SHOT = Object.freeze({ kick: .36, decay: 29, flash: .030 });
const CYLINDER_SHOT = Object.freeze({ kick: .88, decay: 16, flash: .055 });
export const shotPresentation = weapon => weapon?.id === 'revolver' ? CYLINDER_SHOT : weapon?.id === 'laser' ? HELIOS_SHOT : SHOT[weapon?.kind ?? weapon] ?? SHOT.rifle;
// Cosmetic kick only; camera and projectile direction are not modified here.
export function presentationKickScale(aimBlend, reduced = false) {
    return (1 - .65 * clamp(aimBlend)) * (reduced ? .35 : 1);
}
export function animationPose(a) {
    const w = a.weapon, draw = smooth(a.drawLeft / drawTime(w)), loading = a.reloadLeft > 0 && w.reload > 0, r = loading ? clamp(1 - a.reloadLeft / w.reload) : 0, heavy = w.kind === 'lmg' || w.kind === 'launcher', shell = loading && w.kind === 'shotgun' ? shellGesture(r) : 0;
    const reload = loading ? curve(r, heavy ? HEAVY_RELOAD : RELOAD) : 0;
    const mag = loading ? (w.kind === 'shotgun' ? shell : curve(r, heavy ? HEAVY_MAG : MAG)) : 0;
    const chamber = loading && w.kind !== 'launcher' ? curve(r, CHAMBER) : 0;
    const t = a.attackAge, cycle = w.kind === 'knife' || w.kind === 'launcher' || loading || a.drawLeft > 0 ? 0 : curve(t, CYCLES[w.kind] ?? CYCLES.default);
    const k = w.kind === 'knife' ? clamp(t / w.interval) : 1, sign = a.attackVariant ? 1 : -1;
    const slash = curve(k, SLASH), lift = curve(k, LIFT);
    return { draw, reload, mag, chamber, cycle, slash: slash * sign, lift, knifeRoll: slash * sign * .64, shell };
}
// Weapon-only roll while strafing; never applied to the camera or aim angles.
export function strafeRoll(player, aim, reduced = false) {
    if (reduced)
        return 0;
    const yaw = player.yaw ?? 0, side = (player.vx ?? 0) * Math.cos(yaw) - (player.vz ?? 0) * Math.sin(yaw);
    return Math.max(-1, Math.min(1, side / 6)) * .045 * (aim ? .2 : 1);
}
