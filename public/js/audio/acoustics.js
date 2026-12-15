import { nearbyBlocks } from '../world/spatial-index.js';
import { rayBox } from '../weapons/ballistics.js';
// One segment query per spatial event. The existing padded grid returns conservative candidates.
// Endpoints are trimmed so a surface impact on the wall does not occlude itself.
export function obstructed(map, listener, source) {
    if (!map?.blocks || !listener || !source)
        return false;
    const dx = source[0] - listener[0], dy = source[1] - listener[1], dz = source[2] - listener[2], length = Math.hypot(dx, dy, dz);
    if (length < .4)
        return false;
    const d = [dx / length, dy / length, dz / length], origin = listener.map((v, i) => v + d[i] * .12), limit = length - .24, seen = new Set();
    const steps = Math.max(1, Math.ceil(length / 2));
    for (let i = 0; i <= steps; i++)
        for (const b of nearbyBlocks(map, listener[0] + dx * i / steps, listener[2] + dz * i / steps)) {
            if (seen.has(b))
                continue;
            seen.add(b);
            const t = rayBox(origin, d, [b.x - b.w / 2, b.y, b.z - b.d / 2], [b.x + b.w / 2, b.y + b.h, b.z + b.d / 2], limit);
            if (Number.isFinite(t) && t < limit)
                return true;
        }
    return false;
}
export function roomAmount(map) {
    return /desert|arctic|oasis|outpost/i.test(`${map?.theme} ${map?.id}`) ? .12 : /foundry|metro|cistern|industrial/i.test(`${map?.theme} ${map?.id}`) ? .40 : .24;
}
export function spatialProfile(distance, blocked = false) {
    const t = 1 - Math.exp(-Math.max(0, distance) / 24);
    return { cutoff: Math.min(blocked ? 1700 : 20000, 19000 * Math.pow(1800 / 19000, t)), gain: blocked ? .58 : 1 };
}
