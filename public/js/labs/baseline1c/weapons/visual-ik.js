// Presentation-only analytic two-segment IK; all outputs are caller-owned.
// Pole is a direction in the same coordinate system as shoulder and target.
export function solveTwoBone(start, target, pole, a, b, elbow, end) {
    let x = target.x - start.x, y = target.y - start.y, z = target.z - start.z;
    const raw = Math.hypot(x, y, z);
    if (raw < 1e-8) {
        x = 0;
        y = 0;
        z = -1;
    }
    else {
        x /= raw;
        y /= raw;
        z /= raw;
    }
    const d = Math.max(Math.abs(a - b) + 1e-5, Math.min(a + b - 1e-5, raw));
    const projection = pole.x * x + pole.y * y + pole.z * z;
    let px = pole.x - projection * x, py = pole.y - projection * y, pz = pole.z - projection * z;
    let n = Math.hypot(px, py, pz);
    if (n < 1e-6) {
        const q = Math.abs(y) < .9 ? 1 : 0;
        const dot = q * y + (1 - q) * x;
        px = 1 - q - dot * x;
        py = q - dot * y;
        pz = -dot * z;
        n = Math.hypot(px, py, pz);
    }
    const along = (a * a - b * b + d * d) / (2 * d), bend = Math.sqrt(Math.max(0, a * a - along * along)) / n;
    elbow.set(start.x + x * along + px * bend, start.y + y * along + py * bend, start.z + z * along + pz * bend);
    end.set(start.x + x * d, start.y + y * d, start.z + z * d);
    return Math.abs(raw - d);
}
// Exact critically damped integration with constant target over dt.
export function spring(s, target, dt, omega = 36) {
    const x = s.value - target, v = s.velocity, k = v + omega * x, e = Math.exp(-omega * Math.max(0, dt));
    s.value = target + (x + k * dt) * e;
    s.velocity = (v - omega * k * dt) * e;
    return s.value;
}
export const springState = (value = 0) => ({ value, velocity: 0 });
