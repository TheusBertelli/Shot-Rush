// Visual-only budget. Active slots stay visible to keep the shader light count
// stable while walking. A slot may move only at zero intensity.
export const LIGHT_FADE_SECONDS = .30;
const LIMITS = { off: 0, low: 2, medium: 4, high: 6, fixed: Infinity };
export function fixtureBudget(mode, total) {
    return Math.min(total, LIMITS[mode] ?? LIMITS.medium);
}
export class LocalLightPool {
    constructor(fixtures, lights) {
        this.fixtures = fixtures;
        this.lights = lights;
        this.count = 0;
        this.mode = null;
        this.current = new Int32Array(lights.length).fill(-1);
        this.desired = new Int32Array(lights.length).fill(-1);
        this.scores = new Float64Array(lights.length);
        this.levels = new Float64Array(lights.length);
        this.wanted = new Uint8Array(fixtures.length);
        this.occupied = new Uint8Array(fixtures.length);
        this.initialized = false;
        this.last = 0;
        this.nextRank = 0;
    }
    configure(mode) {
        if (this.mode === mode)
            return;
        this.mode = mode;
        this.count = fixtureBudget(mode, this.lights.length);
        this.initialized = false;
        this.last = 0;
        this.nextRank = 0;
        this.current.fill(-1);
        this.desired.fill(-1);
        this.levels.fill(0);
        this.wanted.fill(0);
        this.occupied.fill(0);
        for (let i = 0; i < this.lights.length; i++) {
            this.lights[i].intensity = 0;
            this.lights[i].visible = i < this.count;
        }
        if (mode === 'fixed') {
            for (let i = 0; i < this.count; i++) {
                this.assign(i, i);
                this.levels[i] = 1;
                this.lights[i].intensity = this.fixtures[i].power;
            }
            this.initialized = true;
        }
    }
    assign(slot, id) {
        const f = this.fixtures[id], l = this.lights[slot];
        l.intensity = 0;
        l.color.set(f.color);
        l.distance = f.range;
        l.position.set(f.x, f.y, f.z);
        this.current[slot] = id;
    }
    rank(x, z) {
        const n = this.count;
        this.scores.fill(Infinity);
        this.desired.fill(-1);
        this.wanted.fill(0);
        this.occupied.fill(0);
        for (let i = 0; i < n; i++)
            if (this.current[i] >= 0)
                this.occupied[this.current[i]] = 1;
        // 15% distance hysteresis for retained lights, stable source-order ties.
        for (let j = 0; j < this.fixtures.length; j++) {
            const f = this.fixtures[j], dx = f.x - x, dz = f.z - z, d = (dx * dx + dz * dz) * (this.occupied[j] ? .7225 : 1);
            for (let i = 0; i < n; i++) {
                if (d >= this.scores[i])
                    continue;
                for (let k = n - 1; k > i; k--) {
                    this.scores[k] = this.scores[k - 1];
                    this.desired[k] = this.desired[k - 1];
                }
                this.scores[i] = d;
                this.desired[i] = j;
                break;
            }
        }
        for (let i = 0; i < n; i++)
            if (this.desired[i] >= 0)
                this.wanted[this.desired[i]] = 1;
    }
    update(x, z, now) {
        if (!this.count || this.mode === 'fixed')
            return;
        if (!this.initialized) {
            this.rank(x, z);
            for (let i = 0; i < this.count; i++) {
                this.assign(i, this.desired[i]);
                this.levels[i] = 1;
                this.lights[i].intensity = this.fixtures[this.current[i]].power;
            }
            this.initialized = true;
            this.last = now;
            this.nextRank = now + 150;
            return;
        }
        const step = Math.min(.1, Math.max(0, (now - this.last) / 1000)) / LIGHT_FADE_SECONDS;
        this.last = now;
        if (now >= this.nextRank) {
            this.rank(x, z);
            this.nextRank = now + 150;
        }
        // Keep retained fixtures in their original slots; no rank-order repositioning.
        this.occupied.fill(0);
        for (let i = 0; i < this.count; i++)
            if (this.current[i] >= 0)
                this.occupied[this.current[i]] = 1;
        for (let i = 0; i < this.count; i++) {
            const id = this.current[i], keep = this.wanted[id] === 1;
            this.levels[i] = Math.max(0, Math.min(1, this.levels[i] + (keep ? step : -step)));
            this.lights[i].intensity = this.fixtures[id].power * this.levels[i];
            if (!keep && this.levels[i] === 0) {
                for (let j = 0; j < this.count; j++) {
                    const next = this.desired[j];
                    if (next < 0 || this.occupied[next])
                        continue;
                    this.occupied[id] = 0;
                    this.assign(i, next);
                    this.occupied[next] = 1;
                    break;
                }
            }
        }
    }
}
