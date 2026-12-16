import { PARTS, partPose } from '../../../weapons/ballistics.js';
import { RULES } from '../../../engine/physics.js';
const head = PARTS.find(p => p.zone === 'head'), torso = PARTS.find(p => p.zone === 'torso');
// Sample the authoritative affine hitbox anchors once; no temporary objects in motionPose.
const headStand = partPose(head, RULES.height).y, headCrouch = partPose(head, RULES.crouchHeight).y, torsoStand = partPose(torso, RULES.height).y, torsoCrouch = partPose(torso, RULES.crouchHeight).y;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const blend = (a, b, dt, rate) => a + (b - a) * (1 - Math.exp(-Math.max(0, dt) * rate));
// Anchor the damage-critical regions to exactly the authoritative hitbox centers.
export function corePose(height, out = {}) {
    const crouch = clamp((RULES.height - height) / (RULES.height - RULES.crouchHeight), 0, 1), headY = headStand + (headCrouch - headStand) * crouch, torsoY = torsoStand + (torsoCrouch - torsoStand) * crouch;
    out.headY = headY;
    out.torsoY = torsoY;
    out.neckY = (torsoY + .285 + headY - .159) / 2;
    out.crouch = crouch;
    return out;
}
export function motionPose(state, actor, dt) {
    const core = corePose(actor.height ?? RULES.height, state.pose ??= {}), alive = actor.hp > 0, total = actor.hp + (actor.armor ?? 0), generation = actor.gen ?? actor.generation, reset = state.gen !== generation || (state.dead && alive);
    if (reset) {
        state.gait = 0;
        state.phase = 0;
        state.localX = 0;
        state.localZ = 0;
        state.flinch = 0;
        state.lastTotal = total;
        state.handlingPose = undefined;
        state.handlingIndex = undefined;
        state.crouch = clamp(core.crouch, 0, 1);
    }
    if (alive && state.lastTotal !== undefined && total < state.lastTotal - .01)
        state.flinch = 1;
    state.lastTotal = total;
    state.gen = generation;
    state.dead = !alive;
    state.flinch = Math.max(0, (state.flinch ?? 0) - dt * 5.5);
    const prior = state.gait ?? 0, target = alive ? Math.hypot(actor.vx ?? 0, actor.vz ?? 0) : 0;
    state.gait = blend(prior, target, dt, 12);
    state.crouch = core.crouch; /* physical height is already transitioned */
    state.phase = (state.phase ?? 0) + 4.2 * (target * dt + (prior - target) * (-Math.expm1(-12 * dt)) / 12);
    state.idle = (state.idle ?? 0) + dt * 2.1;
    const yaw = actor.yaw ?? 0, c = Math.cos(yaw), s = Math.sin(yaw), vx = alive ? (actor.vx ?? 0) : 0, vz = alive ? (actor.vz ?? 0) : 0;
    state.localX = blend(state.localX ?? 0, vx * c - vz * s, dt, 14);
    state.localZ = blend(state.localZ ?? 0, vx * s + vz * c, dt, 14);
    core.speed = state.gait;
    core.phase = state.phase;
    core.breath = Math.sin(state.idle);
    core.flinch = state.flinch;
    core.side = state.localX;
    core.forward = -state.localZ;
    return core;
}
