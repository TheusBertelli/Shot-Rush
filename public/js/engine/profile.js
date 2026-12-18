import { effectiveFrameLimit, unlockedPresentation } from './frame-pacing.js';
// Bounded rolling capture of rendered frames. The HUD uses only the last 600
// samples; export uses the selected duration and never claims a full capture
// if fewer samples are available. No telemetry is sent over the network.
const percentile = (sorted, p) => sorted[Math.ceil(sorted.length * p) - 1] ?? null;
const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
export class FrameProfile {
    constructor(capacity = 600, { windowSeconds = Infinity, includeLongFrames = false } = {}) {
        this.capacity = capacity;
        this.windowSeconds = windowSeconds;
        this.includeLongFrames = includeLongFrames;
        this.generation = 0;
        this.reset();
    }
    reset() {
        this.generation++;
        this.samples = [];
        this.next = 0;
        this.count = 0;
        this.totalMs = 0;
        this.lastCalls = 0;
        this.lastScale = 1;
        this.cpu = [];
        this.counters = [];
        this.resources = null;
        this.gpu = [];
        this.gpuNext = 0;
        this.context = null;
        this.sequence = 0;
    }
    configure(seconds) {
        if (this.windowSeconds !== seconds) {
            this.windowSeconds = seconds;
            this.reset();
        }
    }
    sample(seconds, calls = 0, scale = 1, info = null, cpuMs = null) {
        if (!Number.isFinite(seconds) || seconds <= 0 || (!this.includeLongFrames && seconds > 1))
            return;
        const ms = seconds * 1000;
        if (this.count === this.capacity) {
            this.totalMs -= this.samples[this.next];
            this.count--;
        }
        this.samples[this.next] = ms;
        this.cpu[this.next] = Number.isFinite(cpuMs) && cpuMs >= 0 ? cpuMs : null;
        const row = this.counters[this.next] ??= {};
        row.calls = calls;
        row.triangles = info?.render.triangles ?? null;
        row.scale = scale;
        row.sequence = ++this.sequence;
        this.next = (this.next + 1) % this.capacity;
        this.count++;
        this.totalMs += ms;
        while (this.count > 1 && this.totalMs - this.samples[(this.next - this.count + this.capacity) % this.capacity] >= this.windowSeconds * 1000) {
            this.totalMs -= this.samples[(this.next - this.count + this.capacity) % this.capacity];
            this.count--;
        }
        this.lastCalls = calls;
        this.lastScale = scale;
        if (info) {
            const r = this.resources ??= {};
            r.triangles = info.render.triangles;
            r.lines = info.render.lines;
            r.points = info.render.points;
            r.geometries = info.memory.geometries;
            r.textures = info.memory.textures;
        }
    }
    values(array, limit = this.count) {
        const n = Math.min(this.count, limit);
        return Array.from({ length: n }, (_, i) => array[(this.next - n + i + this.capacity) % this.capacity]);
    }
    summary(limit = this.count) {
        if (!this.count)
            return null;
        const sorted = this.values(this.samples, limit).sort((a, b) => a - b), n = sorted.length;
        return { frames: n, averageFPS: Math.round(1000 / mean(sorted)), p95FrameMs: Math.round(percentile(sorted, .95) * 10) / 10, slowFrames: Math.round(100 * sorted.filter(v => v > 33.3334).length / n), drawCalls: this.lastCalls, renderScale: Math.round(this.lastScale * 100) };
    }
    extended() {
        if (!this.count)
            return null;
        const sorted = this.values(this.samples).sort((a, b) => a - b), slow = sorted.slice(-Math.max(1, Math.ceil(sorted.length * .01))), cpu = this.values(this.cpu).filter(Number.isFinite).sort((a, b) => a - b);
        return { p99FrameMs: percentile(sorted, .99), onePercentLowFPS: 1000 / mean(slow), cpuFrameP95Ms: percentile(cpu, .95), cpuSamples: cpu.length, resources: this.resources };
    }
    recordGPU(ms, stage = null) {
        if (Number.isFinite(ms) && ms >= 0) {
            this.gpu[this.gpuNext] = { ms, stage, sequence: this.sequence };
            this.gpuNext = (this.gpuNext + 1) % 4096;
        }
    }
    detail() {
        if (!this.count)
            return null;
        const rows = this.values(this.counters), frames = this.values(this.samples), first = rows[0].sequence, gpu = this.gpu.filter(v => v.sequence >= first && !v.stage).map(v => v.ms).sort((a, b) => a - b);
        const stats = values => {
            const v = values.filter(Number.isFinite).sort((a, b) => a - b);
            return v.length ? { mean: mean(v), p95: percentile(v, .95), max: v.at(-1) } : null;
        };
        const adjacent = frames.slice(1).map((ms, i) => Math.abs(ms - frames[i]));
        return { frameIntervalVariationMs: stats(adjacent), frameIntervalHistogram: { under8: frames.filter(v => v < 8).length, from8to12: frames.filter(v => v >= 8 && v < 12).length, from12to20: frames.filter(v => v >= 12 && v < 20).length, from20to33: frames.filter(v => v >= 20 && v < 33).length, from33to50: frames.filter(v => v >= 33 && v < 50).length, overOrEqual50: frames.filter(v => v >= 50).length }, targetSeconds: this.windowSeconds, recordedSeconds: this.totalMs / 1000, capacityReached: this.count === this.capacity, slowFrameCount: frames.filter(v => v > 33.3334).length, framesOver50ms: frames.filter(v => v > 50).length, framesOver100ms: frames.filter(v => v > 100).length, maxFrameMs: frames.reduce((a, b) => Math.max(a, b), 0), drawCalls: stats(rows.map(r => r.calls)), triangles: stats(rows.map(r => r.triangles)), effectiveScale: stats(rows.map(r => r.scale * 100)), gpuBloomPassMs: Object.fromEntries(['scene', 'extract', 'blurHorizontal', 'blurVertical', 'composite'].map(stage => {
                const samples = this.gpu.filter(v => v.sequence >= first && v.stage === stage).map(v => v.ms);
                return [stage, samples.length ? { samples: samples.length, ...stats(samples) } : null];
            })), gpuFrameMs: gpu.length ? { samples: gpu.length, mean: mean(gpu), p95: percentile(gpu, .95), max: gpu.at(-1) } : null };
    }
}
export const frameProfile = new FrameProfile(60000, { windowSeconds: 60, includeLongFrames: true });
export function profileText(ping = null) {
    const p = frameProfile.summary(600);
    return p ? `${p.averageFPS} FPS · ${p.p95FrameMs} ms P95 · ${p.drawCalls} CALLS · ${p.renderScale}%${ping === null ? '' : ` · ${ping} ms LAN`}` : '— FPS';
}
const graphics = s => ({ renderScale: s.renderScale, shadows: s.shadows, antialias: s.antialias, surfaceDetail: s.surfaceDetail, decorationDistance: s.decorationDistance, localLighting: s.localLighting, particles: s.particles, environmentEffects: s.environmentEffects, reducedMotion: s.reducedMotion, adaptiveResolution: s.adaptiveResolution, fpsLimit: s.fpsLimit, effectiveFPSLimit: effectiveFrameLimit(s.fpsLimit, typeof document !== 'undefined' && unlockedPresentation(document.documentElement)), bloom: s.bloom });
// Do not mix graphics presets or arenas in one capture. The last capture
// remains exportable after leaving/pausing a game.
export function prepareProfile(settings, context) {
    frameProfile.configure(Number(settings.profileSeconds) || 60);
    const c = frameProfile.context, g = c?.graphics, unlocked = typeof document !== 'undefined' && unlockedPresentation(document.documentElement);
    if (c && c.quality === settings.quality && c.telemetry === settings.telemetry && c.unlocked === unlocked && g.renderScale === settings.renderScale && g.shadows === settings.shadows && g.antialias === settings.antialias && g.surfaceDetail === settings.surfaceDetail && g.decorationDistance === settings.decorationDistance && g.localLighting === settings.localLighting && g.particles === settings.particles && g.environmentEffects === settings.environmentEffects && g.reducedMotion === settings.reducedMotion && g.adaptiveResolution === settings.adaptiveResolution && g.fpsLimit === settings.fpsLimit && g.bloom === settings.bloom && c.map === context.map && c.gameMode === context.gameMode && c.participants === context.participants && c.bots === context.bots && c.viewport.width === context.viewport.width && c.viewport.height === context.viewport.height) {
        c.drawingBuffer.width = context.drawingBuffer.width;
        c.drawingBuffer.height = context.drawingBuffer.height;
        return false;
    }
    frameProfile.reset();
    frameProfile.context = { ...context, viewport: { ...context.viewport }, drawingBuffer: { ...context.drawingBuffer }, quality: settings.quality, telemetry: settings.telemetry, unlocked, graphics: graphics(settings) };
    return true;
}
export function bindProfileExport(settings, mode) {
    document.getElementById('export-profile')?.addEventListener('click', () => {
        const { key, ...context } = frameProfile.context || {};
        let desktop = null;
        try {
            desktop = JSON.parse(document.documentElement.dataset.agDesktopDiagnostics || 'null');
        }
        catch {
        }
        const report = { version: '1.6.2-hotfix.1n', protocol: 1, mode, quality: context.quality ?? settings.quality, graphics: context.graphics ?? graphics(settings), adaptiveResolution: context.graphics?.adaptiveResolution ?? settings.adaptiveResolution, viewport: context.viewport ?? { width: innerWidth, height: innerHeight }, capture: context, desktop, metrics: frameProfile.summary(), extended: frameProfile.extended(), detail: frameProfile.detail() };
        const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'afterglow-desempenho.json';
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
}
