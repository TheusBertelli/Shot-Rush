// The viewmodel has its own projection. Match its on-screen muzzle in world camera space.
export function projectedMuzzle(tip, viewFov, worldFov) {
    const ratio = Math.tan(worldFov * Math.PI / 360) / Math.tan(viewFov * Math.PI / 360);
    return [tip[0] * ratio, tip[1] * ratio, tip[2]];
}
// Fallback for an actor whose held prop has not yet been submitted. Uses the
// current stance, not a standing-height constant. Coordinates are cosmetic.
export function stanceMuzzle(actor, direction, reach = .65) {
    const yaw = actor.yaw ?? 0;
    return [actor.x + Math.cos(yaw) * .15 + direction[0] * reach, actor.y + (actor.height ?? 1.72) - .38 + direction[1] * reach, actor.z - Math.sin(yaw) * .15 + direction[2] * reach];
}
