// Wall-clock pressure over a bounded window; no allocation or framebuffer churn per frame.
export class AdaptiveResolution {
    constructor(cap = 1) {
        this.reset(cap);
    }
    reset(cap) {
        this.cap = cap;
        this.scale = cap;
        this.time = 0;
        this.frames = 0;
        this.missed = 0;
        this.fast = 0;
    }
    sample(elapsed, target = 60) {
        if (!Number.isFinite(elapsed) || elapsed <= 0)
            return null;
        target = Math.max(1, Math.min(60, Number(target) || 60));
        this.time += Math.min(elapsed, .25);
        this.frames++;
        if (elapsed > 1.11 / target)
            this.missed++;
        if (this.time < 1.5)
            return null;
        const fps = this.frames / this.time, pressure = this.missed / this.frames;
        this.time = 0;
        this.frames = 0;
        this.missed = 0;
        let next = this.scale;
        if (fps < target * .92 || pressure > .05) {
            this.fast = 0;
            next = this.scale > 1 ? Math.max(1, this.scale - .15) : Math.max(Math.min(this.cap, .75), this.scale - .10);
        }
        else if (fps >= target * .98 && pressure <= .01) {
            if (++this.fast >= 5) {
                next = Math.min(this.cap, this.scale + .05);
                this.fast = 0;
            }
        }
        else
            this.fast = 0;
        if (Math.abs(next - this.scale) < .001)
            return null;
        this.scale = next;
        return next;
    }
}
