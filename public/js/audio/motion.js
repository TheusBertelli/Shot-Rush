import { isWalking, RULES } from '../engine/physics.js';
// Distance-based steps, airborne landing velocity, no events from teleports.
export function motionAudio(state, p, dt, movement = null, before = null) {
    const speed = Math.hypot(p.vx || 0, p.vz || 0), mode = p.moveMode === 'crouch' || movement?.crouch ? 'crouch' : 'run', silent = movement ? isWalking(movement) : p.moveMode === 'walk';
    const previous = before ?? state.position, position = [p.x, p.z], valid = position.every(Number.isFinite);
    state.position = valid ? position : null;
    const distance = valid && previous ? Math.hypot(position[0] - previous[0], position[1] - previous[1]) : 0;
    state.cooldown = Math.max(0, (state.cooldown || 0) - dt);
    state.landCooldown = Math.max(0, (state.landCooldown || 0) - dt);
    if (!p.grounded) {
        state.fall = Math.max(state.fall || 0, -(p.vy || 0));
        state.grounded = false;
        state.distance = 0;
        return [];
    }
    const landed = state.grounded === false;
    state.grounded = true;
    if (landed) {
        const fall = state.fall || 0;
        state.fall = 0;
        state.distance = 0;
        state.cooldown = Math.max(state.cooldown, .18);
        if (fall < Math.max(2.6, RULES.landingSoundMin) || state.landCooldown > 0)
            return [];
        state.landCooldown = .30;
        return [{ type: 'land', strength: Math.min(1, Math.max(.15, fall / RULES.landingSoundFull)) }];
    }
    state.fall = 0;
    // A discontinuity, collision without displacement, or a silent/idle period cannot bank steps.
    if (silent || speed < RULES.stepMinSpeed || distance > Math.max(.25, speed * dt * 2 + .04) || !distance || state.mode !== mode) {
        state.distance = 0;
        state.mode = mode;
        if (silent || speed < RULES.stepMinSpeed || !distance || distance > Math.max(.25, speed * dt * 2 + .04))
            return [];
    }
    state.distance = (state.distance || 0) + distance;
    const stride = mode === 'crouch' ? RULES.crouchStride : RULES.runStride;
    if (state.distance >= stride && state.cooldown <= 0) {
        state.distance = 0;
        state.cooldown = mode === 'crouch' ? .42 : .22;
        return [{ type: 'step', mode }];
    }
    state.distance = Math.min(state.distance, stride);
    return [];
}
export function voicePitch(id) {
    let h = 2166136261;
    for (const c of String(id ?? ''))
        h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return .90 + (h >>> 0) % 201 / 1000;
}
export function sampleKey(name) {
    return /^ag-[a-z0-9-]+\.wav$/.test(name) ? (/^ag-confirm-kill-(?:[1-9]|10)\.wav$/.test(name) ? name.slice(3, -4) : name.slice(3, -4).replace(/-\d+$/, '')) : null;
}
export function closestOnSegment(a, b, p) {
    const d = b.map((v, i) => v - a[i]), len = d.reduce((s, v) => s + v * v, 0);
    if (!len)
        return null;
    const t = Math.max(0, Math.min(1, d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / len));
    return { t, point: a.map((v, i) => v + t * d[i]) };
}
// Shared Euclidean distance for source attenuation and moving loops.
export function audioDistance(pos, listener) {
    return pos && listener ? Math.hypot(...pos.map((v, i) => v - listener[i])) : 0;
}
