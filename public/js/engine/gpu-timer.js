// Asynchronous WebGL2 timer queries, no gl.finish/readPixels or blocking waits.
// Unsupported/disjoint timing is reported as unavailable, never estimated.
export class GpuTimer {
    constructor(gl) {
        this.gl = gl;
        this.ext = typeof gl.createQuery === 'function' ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null;
        this.pending = [];
        this.active = null;
        this.counter = 0;
        this.stageCounter = 0;
        this.scheduledStage = null;
        this.scheduledEpoch = 0;
    }
    get supported() {
        return !!this.ext;
    }
    begin(enabled, epoch, onResult, stages = null) {
        this.scheduledStage = null;
        if (!this.ext)
            return;
        const gl = this.gl, e = this.ext;
        if (!enabled) {
            if (this.pending.length || this.active)
                this.clear();
            return;
        }
        if (++this.counter % 8 !== 0)
            return;
        if (gl.isContextLost?.()) {
            this.pending = [];
            this.active = null;
            return;
        }
        if (gl.getParameter(e.GPU_DISJOINT_EXT)) {
            this.clear();
            return;
        }
        while (this.pending.length && gl.getQueryParameter(this.pending[0].query, gl.QUERY_RESULT_AVAILABLE)) {
            const { query, epoch: tag, stage } = this.pending.shift(), ns = gl.getQueryParameter(query, gl.QUERY_RESULT);
            gl.deleteQuery(query);
            if (enabled && tag === epoch && Number.isFinite(ns) && ns >= 0)
                onResult(ns / 1e6, stage);
        }
        if (this.active || this.pending.length >= 4)
            return;
        if (stages?.length && this.counter % 16 === 0) {
            this.scheduledStage = stages[this.stageCounter++ % stages.length];
            this.scheduledEpoch = epoch;
            return;
        }
        this.start(epoch, null);
    }
    start(epoch, stage) {
        if (!this.ext || this.active || this.pending.length >= 4)
            return;
        const query = this.gl.createQuery();
        if (!query)
            return;
        this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, query);
        this.active = { query, epoch, stage };
    }
    beginStage(stage) {
        if (this.scheduledStage === stage)
            this.start(this.scheduledEpoch, stage);
    }
    endStage(stage) {
        if (this.active?.stage === stage)
            this.end();
    }
    end() {
        this.scheduledStage = null;
        if (!this.active)
            return;
        this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
        this.pending.push(this.active);
        this.active = null;
    }
    clear() {
        this.scheduledStage = null;
        if (this.active)
            this.end();
        for (const p of this.pending)
            this.gl.deleteQuery(p.query);
        this.pending = [];
    }
}
export function graphicsIdentity(gl) {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderer: gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER), vendor: gl.getParameter(ext?.UNMASKED_VENDOR_WEBGL ?? gl.VENDOR), webgl: gl.getParameter(gl.VERSION), timerQuery: typeof gl.createQuery === 'function' && !!gl.getExtension('EXT_disjoint_timer_query_webgl2') };
}
