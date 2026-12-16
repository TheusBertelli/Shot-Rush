import { RULES } from '../engine/movement-rules.js';
// Visual-only sagittal two-bone IK. Forward is -Z, +X hip rotation
// moves the knee forward; negative knee rotation folds the lower leg back.
// Both segments retain their length and the boot stays level.
export const LEG = .357, ANKLE = .065, HIP_X = .111;
export function legPose(crouch, phase, speed, sign, out = {}) {
    const c = Math.max(0, Math.min(1, crouch)), gait = Math.min(1, Math.max(0, speed) / RULES.sprint), s = Math.sin(phase) * sign;
    const pelvisY = .795 - .455 * c + Math.abs(Math.sin(phase)) * .018 * gait;
    const pelvisZ = .12 * c;
    const footZ = s * .19 * gait * (1 - .48 * c);
    const lift = Math.max(0, Math.cos(phase) * sign) * .085 * gait * (1 - .55 * c);
    const down = pelvisY - .06 - ANKLE - lift, forward = pelvisZ - footZ;
    const d = Math.min(LEG * 2 - .001, Math.max(.04, Math.hypot(down, forward)));
    const half = Math.acos(d / (2 * LEG));
    const hip = Math.atan2(forward, down) + half, knee = -2 * half;
    out.pelvisY = pelvisY;
    out.pelvisZ = pelvisZ;
    out.hip = hip;
    out.knee = knee;
    out.ankle = -hip - knee;
    out.footZ = footZ;
    out.lift = lift;
    return out;
}
