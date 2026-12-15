// Shared local mouse preferences and camera math. Network commands still carry angles.
export const mouseDefaults = Object.freeze({ sensitivity: 1.1, adsSensitivity: .75, scopeSensitivity: .55, scaleSensitivityFov: true, separateAxes: false, verticalSensitivity: 1, invertY: false, rawMouse: true, mouseSmoothing: 0 });
export const mouseRanges = Object.freeze({ sensitivity: [.05, 3], adsSensitivity: [.2, 2], scopeSensitivity: [.2, 2], verticalSensitivity: [.5, 1.5], mouseSmoothing: [0, 100] });
export const canAim = (weapon, input, arsenal) => !!(input.ads && weapon && weapon.kind !== 'knife' && !arsenal.reloadLeft && !arsenal.drawLeft);
export function mouseAngles(dx, dy, settings, weapon, aim, renderedFov = settings.fov) {
    const base = settings.sensitivity * .0017, mult = aim && weapon.kind !== 'knife' ? (weapon.kind === 'sniper' ? settings.scopeSensitivity : settings.adsSensitivity) : 1;
    const ratio = settings.scaleSensitivityFov ? Math.tan(renderedFov * Math.PI / 360) / Math.tan(settings.fov * Math.PI / 360) : 1;
    const scale = base * mult * ratio;
    return [dx * scale, dy * scale * (settings.separateAxes ? settings.verticalSensitivity : 1) * (settings.invertY ? -1 : 1)];
}
// Accumulated displacement, not an average of events: no polling-rate dependent loss.
export class MouseMotion {
    constructor() {
        this.reset();
    }
    reset(capturedAt = -Infinity) {
        this.x = this.y = 0;
        this.capturedAt = capturedAt;
        this.first = true;
        this.rejected = false;
    }
    push(x, y, now = Infinity) {
        if (!Number.isFinite(x) || !Number.isFinite(y))
            return false;
        // Chromium can report a cursor-warp delta on the first event after capture.
        // Only the first nonzero event in a short capture window is eligible for rejection.
        if (x || y) {
            if (this.first) {
                this.first = false;
                if (now - this.capturedAt < 80 && Math.hypot(x, y) > 900) {
                    this.rejected = true;
                    return false;
                }
            }
        }
        this.x += x;
        this.y += y;
        return true;
    }
    consume(dt = 0, smoothing = 0) {
        const amount = smoothing > 0 ? 1 - Math.exp(-Math.max(0, dt) / (.004 + .076 * smoothing / 100)) : 1;
        const x = this.x * amount, y = this.y * amount;
        this.x -= x;
        this.y -= y;
        if (Math.abs(this.x) < 1e-7)
            this.x = 0;
        if (Math.abs(this.y) < 1e-7)
            this.y = 0;
        return [x, y];
    }
}
// Modern implementations return a promise; legacy ones return undefined and
// report completion through pointerlockchange/error. Register before requesting.
export function requestMouseLock(canvas, raw = true, doc = document) {
    const attempt = options => new Promise((resolve, reject) => {
        let done = false, timer, promiseBased = false;
        const finish = (error) => {
            if (done)
                return;
            done = true;
            clearTimeout(timer);
            doc.removeEventListener('pointerlockchange', change);
            doc.removeEventListener('pointerlockerror', failure);
            error ? reject(error) : resolve();
        };
        const change = () => {
            if (doc.pointerLockElement === canvas)
                finish();
        };
        const failure = () => {
            if (!promiseBased)
                finish(new Error('Pointer Lock indisponível'));
        };
        doc.addEventListener('pointerlockchange', change);
        doc.addEventListener('pointerlockerror', failure);
        timer = setTimeout(() => finish(new Error('Pointer Lock indisponível')), 1800);
        try {
            const result = options ? canvas.requestPointerLock(options) : canvas.requestPointerLock();
            if (result?.then) {
                promiseBased = true;
                result.then(change, finish);
            }
            change();
        }
        catch (e) {
            finish(e);
        }
    });
    if (doc.pointerLockElement === canvas)
        return Promise.resolve();
    return raw ? attempt({ unadjustedMovement: true }).catch(() => attempt()) : attempt();
}
