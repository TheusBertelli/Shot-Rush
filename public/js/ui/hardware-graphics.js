// Conservative hardware tiers, not a benchmark or a guaranteed FPS estimate.
export function recommendGraphics({ renderer = '', ramGiB, logicalCores, webgl = true } = {}) {
    const gpu = String(renderer).toLowerCase();
    const software = /swiftshader|llvmpipe|software|basic render/.test(gpu) || !webgl;
    const limited = (Number.isFinite(ramGiB) && ramGiB < 6) || (Number.isFinite(logicalCores) && logicalCores < 4);
    const integrated = /intel|\buhd\b|\bhd graphics\b|\biris\b|radeon\(tm\) graphics|radeon graphics|\bvega\b|\bapu\b|apple|mali|adreno/.test(gpu);
    const discrete = /geforce|quadro|radeon rx|rtx|gtx|intel\(r\) arc/.test(gpu) && !software;
    const base = { quality: 'custom', adaptiveResolution: true, bloom: 'off' };
    if (software || limited || !gpu)
        return { label: 'Perfil leve', settings: { ...base, renderScale: 70, shadows: 'off', surfaceDetail: 'low', decorationDistance: 'high', localLighting: 'low', particles: 'low', environmentEffects: 'off', antialias: false } };
    if (discrete && !limited)
        return { label: 'Perfil equilibrado — GPU dedicada', settings: { ...base, renderScale: 100, shadows: 'medium', surfaceDetail: 'high', decorationDistance: 'ultra', localLighting: 'high', particles: 'medium', environmentEffects: 'medium', antialias: true } };
    return { label: integrated ? 'Perfil leve — GPU integrada' : 'Perfil conservador', settings: { ...base, bloom: integrated ? 'local' : 'off', renderScale: 100, shadows: 'low', surfaceDetail: 'low', decorationDistance: 'high', localLighting: 'low', particles: 'low', environmentEffects: 'off', antialias: false } };
}
export function detectHardware() {
    let desktop = {};
    try {
        desktop = JSON.parse(document.documentElement.dataset.agDesktopDiagnostics || '{}')?.hardware || {};
    }
    catch {
    }
    let gl, renderer = '', webgl = false;
    try {
        gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' });
        if (gl) {
            webgl = true;
            const ext = gl.getExtension('WEBGL_debug_renderer_info');
            renderer = String(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) || '');
        }
    }
    catch {
    }
    finally {
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }
    return { renderer, webgl, ramGiB: desktop.ramGiB ?? navigator.deviceMemory, logicalCores: desktop.logicalCores ?? navigator.hardwareConcurrency };
}
