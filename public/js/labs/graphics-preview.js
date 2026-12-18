import { arenaAtmosphere } from '../engine/atmosphere.js';
import { loadMap } from '../world/map.js';
import { normalizeSettings } from '../ui/settings.js';
import { FrameProfile } from '../engine/profile.js';
const $ = id => document.getElementById(id), canvas = $('preview'), profile = new FrameProfile(60000, { windowSeconds: 60, includeLongFrames: true });
let atmosphere = null, arena = null, map = null, settings = null, Renderer = null, loading = false, disposed = false, last = 0, raf = 0, report = null, captureStart = null, nextStats = 0, loadMs = null;
const pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
function options() {
    return normalizeSettings({ quality: 'custom', surfaceDetail: $('detail').value, decorationDistance: $('decorationDistance').value, localLighting: $('localLighting').value, environmentEffects: $('environmentEffects').value, shadows: $('shadow').value, bloom: $('bloom').value, antialias: $('aa').checked, renderScale: Number($('scale').value), adaptiveResolution: false });
}
function invalidate() {
    if (captureStart !== null)
        $('status').textContent = 'Captura cancelada · inicie outra medição';
    captureStart = null;
    profile.reset();
    report = null;
    $('export').disabled = true;
    last = 0;
}
function position() {
    const p = map.spawns[Number($('view').value)] ?? map.spawns[0];
    pose.x = p.x;
    pose.y = p.y ?? 0;
    pose.z = p.z;
    pose.yaw = Math.atan2(p.x, p.z);
    pose.pitch = 0;
}
function controls(enabled) {
    for (const id of ['map', 'view', 'detail', 'decorationDistance', 'localLighting', 'environmentEffects', 'shadow', 'bloom', 'aa', 'scale', 'capture', 'release'])
        $(id).disabled = !enabled;
}
async function rebuild(release = false) {
    if (loading || disposed)
        return;
    loading = true;
    controls(false);
    invalidate();
    $('status').textContent = 'Carregando arena…';
    const start = performance.now();
    try {
        Renderer ??= (await import('../engine/renderer.js')).ArenaRenderer;
        const next = await loadMap($('map').value);
        if (disposed)
            return;
        if (release && arena) {
            arena.dispose();
            arena = null;
        }
        settings = options();
        if (!arena)
            arena = new Renderer(canvas, next, settings);
        else {
            arena.setMap(next);
            arena.apply(settings);
        }
        map = next;
        atmosphere = arenaAtmosphere(map);
        position();
        arena.resize();
        loadMs = performance.now() - start;
        $('status').textContent = 'Prévia ativa · câmera fixa';
        controls(true);
    }
    catch (e) {
        $('status').textContent = 'Não foi possível iniciar: ' + e.message + ' · Confira o Three.js local com diagnostico.bat.';
        controls(false);
        $('map').disabled = false;
    }
    finally {
        loading = false;
    }
}
function configure() {
    if (!arena || loading)
        return;
    invalidate();
    settings = options();
    arena.apply(settings);
    position();
    $('status').textContent = 'Prévia ativa · câmera fixa';
}
function snapshot() {
    return { version: '1.6.2-hotfix.1o', scenario: 'graphics-lab-static', map: map.id, atmosphere: { name: atmosphere.name, fogNear: atmosphere.near, fogFar: atmosphere.far, sunPosition: atmosphere.position }, view: Number($('view').value), settings: { surfaceDetail: settings.surfaceDetail, decorationDistance: settings.decorationDistance, localLighting: settings.localLighting, environmentEffects: settings.environmentEffects, shadows: settings.shadows, bloom: settings.bloom, antialias: settings.antialias, renderScale: settings.renderScale, adaptiveResolution: false }, gpu: arena.graphicsIdentity, viewport: { width: canvas.clientWidth, height: canvas.clientHeight }, drawingBuffer: { width: canvas.width, height: canvas.height }, loadMs, ownedWorld: arena.resourceSnapshot(), metrics: profile.summary(), extended: profile.extended(), detail: profile.detail() };
}
const recordGPU = (ms, stage) => profile.recordGPU(ms, stage);
function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!arena || loading || disposed)
        return;
    const start = performance.now(), elapsed = last ? (now - last) / 1000 : 0;
    last = now;
    try {
        arena.beginTiming(captureStart !== null, profile.generation, recordGPU);
        try {
            arena.render(pose, 1.58, 0, settings.fov);
            arena.present();
        }
        finally {
            arena.gpuTimer.end();
        }
        if (captureStart !== null && elapsed > 0)
            profile.sample(elapsed, arena.renderer.info.render.calls, arena.renderer.getPixelRatio(), arena.renderer.info, performance.now() - start);
        if (captureStart !== null && now - captureStart >= 60000) {
            report = snapshot();
            captureStart = null;
            $('export').disabled = false;
            $('status').textContent = 'Captura concluída · ' + report.detail.recordedSeconds.toFixed(1) + ' s';
        }
        if (now >= nextStats) {
            nextStats = now + 500;
            const r = arena.renderer.info, m = arena.resourceSnapshot(), p = profile.summary();
            $('stats').textContent = `GPU: ${arena.graphicsIdentity.renderer}\nAtmosfera: ${atmosphere.name}\nNeblina inicia: ${atmosphere.near.toFixed(1)} m\nBuffer: ${canvas.width} × ${canvas.height}\nDraw calls: ${r.render.calls}\nTriângulos: ${r.render.triangles}\nGeometrias GPU: ${r.memory.geometries}\nTexturas GPU: ${r.memory.textures}\nMateriais da arena: ${m.materials}\nBuffers de geometria: ${((m.geometryBytes ?? 0) / 1048576).toFixed(2)} MiB · ${m.vertices ?? "—"} vértices\nTexturas de superfície (estimativa): ${((m.estimatedSurfaceBytes ?? 0) / 1048576).toFixed(2)} MiB\nPartículas ambientais: ${m.environmentParticles ?? 0} · ${m.environmentBatches ?? 0} lotes\nLuzes locais: ${m.localLightBudget ?? "—"}/${m.localFixtures ?? "—"}\nDecorações visíveis: ${m.visibleDecorations}/${m.decorations}\nKits Ember: ${m.artMeshes ?? "—"} lotes · ${m.artTriangles ?? "—"} triângulos totais\nCarregamento (CPU): ${loadMs.toFixed(1)} ms\n${p ? `FPS médio: ${p.averageFPS}\nP95: ${p.p95FrameMs} ms` : ''}\n${captureStart !== null ? `Capturando: ${Math.floor((now - captureStart) / 1000)}/60 s` : ''}`;
        }
    }
    catch (e) {
        cancelAnimationFrame(raf);
        controls(false);
        $('status').textContent = 'Falha gráfica: ' + e.message + ' · Recarregue esta página.';
    }
}
$('map').addEventListener('change', () => rebuild());
for (const id of ['view', 'detail', 'decorationDistance', 'localLighting', 'environmentEffects', 'shadow', 'bloom', 'aa', 'scale'])
    $(id).addEventListener('change', configure);
$('release').addEventListener('click', () => rebuild(true));
$('capture').addEventListener('click', () => {
    invalidate();
    captureStart = performance.now();
    $('status').textContent = 'Capturando 60 segundos…';
});
$('export').addEventListener('click', () => {
    if (!report)
        return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'afterglow-graphics-lab.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});
window.addEventListener('resize', () => invalidate());
document.addEventListener('visibilitychange', () => {
    if (document.hidden)
        invalidate();
});
window.addEventListener('pagehide', e => {
    if (e.persisted)
        return;
    disposed = true;
    cancelAnimationFrame(raf);
    arena?.dispose();
});
controls(false);
rebuild();
raf = requestAnimationFrame(frame);
