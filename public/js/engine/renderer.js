import { EnvironmentFX } from './environment-fx.js';
import { makeSurface } from './textures.js';
import { WorldResources } from './world-resources.js';
import { geometryFootprint } from './static-geometry.js';
import { updateDecorationLOD } from './decoration-lod.js';
import { ArenaBloom } from './bloom.js';
import { bloomMode, BLOOM_STAGES } from './bloom-mode.js';
import { NIGHT, arenaFixtures } from './night-light.js';
import { LocalLightPool } from './local-light-pool.js';
import { arenaAtmosphere, paintSky } from './atmosphere.js';
import { graphicsOptions } from './graphics.js';
import * as THREE from '/vendor/three.module.js';
import { GpuTimer, graphicsIdentity } from './gpu-timer.js';
import { AdaptiveResolution } from './performance.js';
import { buildWorld } from '../world/build.js';
export const PRESETS = { low: { scale: .70, shadow: 0, aniso: 2, bump: 0 }, medium: { scale: 1, shadow: 1024, aniso: 4, bump: 0 }, high: { scale: 1.25, shadow: 2048, aniso: 8, bump: .75 }, ultra: { scale: 1.5, shadow: 2048, aniso: 12, bump: 1 } };
function skyTexture(atmosphere) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    paintSky(c.getContext('2d'), c.width, c.height, atmosphere);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}
export class ArenaRenderer {
    constructor(canvas, map, settings) {
        this.canvas = canvas;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
        this.gpuTimer = new GpuTimer(this.renderer.getContext());
        this.graphicsIdentity = graphicsIdentity(this.renderer.getContext());
        this.nativeAA = !!this.renderer.getContext().getContextAttributes()?.antialias;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.02;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.shadowMap.autoUpdate = false;
        this.renderer.info.autoReset = false;
        this.adaptive = new AdaptiveResolution();
        this.pmrem = new THREE.PMREMGenerator(this.renderer);
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0xa8bac5, 42, 95);
        this.camera = new THREE.PerspectiveCamera(settings.fov, 1, .12, 156);
        this.camera.rotation.order = 'YXZ';
        this.hemi = new THREE.HemisphereLight(0xd8edff, 0x8d8273, 1.35);
        this.ambient = new THREE.AmbientLight(0xbacbe3, 0);
        this.scene.add(this.hemi, this.ambient);
        this.sun = new THREE.DirectionalLight(0xffead2, 2.6);
        this.sun.position.set(-25, 36, -15);
        this.sun.castShadow = true;
        Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 36, bottom: -36, near: 1, far: 100 });
        this.sun.shadow.normalBias = .025;
        this.sun.shadow.bias = -.00012;
        this.scene.add(this.sun);
        this.settings = settings;
        this.setMap(map);
        this.resize = () => {
            const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
            this.renderer.setSize(w, h, false);
            this.camera.aspect = w / h;
            this.camera.updateProjectionMatrix();
        };
        this.apply(settings);
        window.addEventListener('resize', this.resize);
        this.contextLost = e => {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('arena-render-error', { detail: 'Contexto WebGL perdido. Recarregue a página.' }));
        };
        canvas.addEventListener('webglcontextlost', this.contextLost);
    }
    // Warm the level once. Let the driver link programs in parallel while
    // the loading view is visible instead of compiling on a countdown frame.
    async warmLevel() {
        if (this.compiledLevel === this.world) return;
        const level = this.world;
        if (this.renderer.extensions.has('KHR_parallel_shader_compile'))
            await this.renderer.compileAsync(this.scene, this.camera);
        if (level === this.world) this.compiledLevel = level;
    }
    setMap(map) {
        this.compiledLevel = null;
        this.environmentFX?.dispose();
        if (this.world) {
            this.scene.remove(this.world);
            this.worldResources.dispose();
        }
        this.scene.environment = null;
        this.scene.background = null;
        this.sky?.dispose();
        this.environment?.dispose();
        const art = this.atmosphere = arenaAtmosphere(map), night = art.night, light = art.light;
        this.sky = skyTexture(art);
        this.environment = this.pmrem.fromEquirectangular(this.sky);
        this.scene.background = this.sky;
        this.scene.environment = this.environment.texture;
        this.scene.fog.color.set(art.fog);
        this.scene.fog.near = art.near;
        this.scene.fog.far = art.far;
        this.hemi.color.set(light.sky);
        this.hemi.groundColor.set(light.ground);
        this.hemi.intensity = light.hemi;
        this.ambient.color.set(art.ambientColor);
        this.ambient.intensity = light.ambient;
        this.sun.color.set(light.sun);
        this.sun.intensity = night ? light.sunPower : light.power;
        this.sun.position.set(...art.position);
        this.renderer.toneMappingExposure = light.exposure;
        const profile = graphicsOptions(this.settings);
        this.world = buildWorld(this.scene, map, profile);
        this.worldResources = new WorldResources(this.world, makeSurface, profile);
        this.environmentFX = new EnvironmentFX(THREE, this.scene, map);
        this.environmentFX.configure(this.settings.environmentEffects, this.settings.reducedMotion);
        this.artMeshes = 0;
        this.artTriangles = 0;
        for (const mesh of this.world.children) {
            if ((mesh.name.startsWith('ember-art-') || mesh.name.startsWith('ember-prop-'))) {
                this.artMeshes++;
                this.artTriangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
            }
        }
        this.fixtures = arenaFixtures(map);
        this.localLights = [];
        this.nightMap = night;
        for (let i = 0; i < this.fixtures.length; i++) {
            const light = new THREE.PointLight(0xffffff, 0, 12, 2);
            light.castShadow = false;
            this.world.add(light);
            this.localLights.push(light);
        }
        this.lightPool = new LocalLightPool(this.fixtures, this.localLights);
        const half = Math.max(map.width, map.depth) * .72;
        Object.assign(this.sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
        this.sun.shadow.camera.updateProjectionMatrix();
        this.applyWorldQuality();
        this.applyLocalLights();
        this.renderer.shadowMap.needsUpdate = true;
    }
    applyLocalLights() {
        this.lightPool.configure(this.settings.localLighting ?? 'medium');
        if (this.nightMap) {
            const fill = Math.max(0, 6 - this.lightPool.count);
            this.hemi.intensity = NIGHT.hemi + fill * .045;
            this.ambient.intensity = NIGHT.ambient + fill * .025;
        }
    }
    applyWorldQuality() {
        this.worldResources.applyQuality(graphicsOptions(this.settings), this.renderer.capabilities.getMaxAnisotropy());
    }
    apply(s) {
        this.settings = s;
        this.environmentFX.configure(s.environmentEffects, s.reducedMotion);
        if (bloomMode(s.bloom) !== 'full' && this.bloom) {
            this.renderer.setRenderTarget(null);
            this.bloom.dispose();
            this.bloom = null;
        }
        if (bloomMode(s.bloom) === 'full' && this.noAATarget) {
            this.releaseNoAA();
        }
        const p = graphicsOptions(s);
        const scaleKey = `${p.scale}:${p.adaptive}`;
        if (this.scaleKey !== scaleKey) {
            this.scaleKey = scaleKey;
            this.adaptive.reset(p.scale);
            this.renderer.setPixelRatio(p.scale);
            this.resize?.();
        }
        const shadowKey = p.shadow;
        if (this.shadowKey !== shadowKey) {
            this.shadowKey = shadowKey;
            this.renderer.shadowMap.enabled = p.shadow > 0;
            this.sun.castShadow = p.shadow > 0;
            if (!p.shadow) {
                this.sun.shadow.map?.dispose();
                this.sun.shadow.map = null;
            }
            else {
                const size = Math.min(p.shadow, this.renderer.capabilities.maxTextureSize);
                if (this.sun.shadow.mapSize.x !== size) {
                    this.sun.shadow.map?.dispose();
                    this.sun.shadow.map = null;
                    this.sun.shadow.mapSize.set(size, size);
                }
            }
            this.sun.shadow.needsUpdate = true;
            this.renderer.shadowMap.needsUpdate = true;
        }
        this.applyLocalLights();
        const detailKey = `${p.bump}:${p.aniso}:${p.textureSize}:${p.reliefSize}:${p.roughnessSize}`;
        if (this.detailKey !== detailKey) {
            this.detailKey = detailKey;
            this.applyWorldQuality();
        }
        if (this.aaEnabled !== p.antialias) {
            this.aaEnabled = p.antialias;
            const note = document.getElementById('graphics-note');
            if (note)
                note.textContent = p.antialias && !this.nativeAA ? 'Este navegador/GPU não disponibilizou antisserrilhamento nativo. Os demais ajustes permanecem ativos.' : 'Os presets são opcionais. Alterar um recurso cria um perfil personalizado.';
            if (p.antialias) {
                this.releaseNoAA();
            }
        }
        if (this.camera.fov !== s.fov) {
            this.camera.fov = s.fov;
            this.camera.updateProjectionMatrix();
        }
    }
    // The default framebuffer keeps native MSAA. To disable it live, draw both world and weapon to a single-sample target and present once. No context recreation or pointer-lock loss.
    beginFrame() {
        const r = this.renderer;
        if (bloomMode(this.settings.bloom) === 'full') {
            this.bloom ??= new ArenaBloom(r);
            this.bloom.begin(this.aaEnabled);
            return;
        }
        if (this.aaEnabled || !this.nativeAA) {
            r.setRenderTarget(null);
            return;
        }
        const size = r.getDrawingBufferSize(this.bufferSize ??= new THREE.Vector2());
        if (!this.noAATarget) {
            const type = r.capabilities.isWebGL2 && r.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
            this.noAATarget = new THREE.WebGLRenderTarget(size.x, size.y, { type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false });
        }
        else if (this.noAATarget.width !== size.x || this.noAATarget.height !== size.y)
            this.noAATarget.setSize(size.x, size.y);
        r.setRenderTarget(this.noAATarget);
    }
    present() {
        this.gpuTimer.endStage('scene');
        if (this.bloom && bloomMode(this.settings.bloom) === 'full') {
            this.bloom.present(this.gpuTimer);
            return;
        }
        if (this.aaEnabled || !this.noAATarget)
            return;
        const r = this.renderer;
        if (!this.copyScene) {
            this.copyScene = new THREE.Scene();
            this.copyCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
            this.copyMaterial = new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false });
            const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.copyMaterial);
            quad.frustumCulled = false;
            this.copyScene.add(quad);
        }
        if (this.copyMaterial.map !== this.noAATarget.texture) {
            this.copyMaterial.map = this.noAATarget.texture;
            this.copyMaterial.needsUpdate = true;
        }
        r.setRenderTarget(null);
        r.render(this.copyScene, this.copyCamera);
    }
    beginTiming(enabled, epoch, onResult) {
        this.gpuTimer.begin(enabled, epoch, onResult, bloomMode(this.settings.bloom) === 'full' ? BLOOM_STAGES : null);
    }
    sampleFrame(elapsed, target = Number(this.settings.fpsLimit) || 60) {
        if (this.settings.adaptiveResolution === false)
            return;
        const next = this.adaptive.sample(elapsed, target);
        if (next != null) {
            this.renderer.setPixelRatio(next);
            this.resize();
        }
    }
    prepareCamera(p, eye, bob, fov) {
        if (this.worldResources)
            updateDecorationLOD(this.worldResources.decorations, p.x, p.z, this.settings.decorationDistance ?? this.settings.surfaceDetail);
        this.lightPool.update(p.x, p.z, performance.now());
        this.camera.position.set(p.x, p.y + eye + bob, p.z);
        this.camera.rotation.set(p.pitch, p.yaw, p.roll ?? 0);
        if (Math.abs(this.camera.fov - fov) > .01) {
            this.camera.fov = fov;
            this.camera.updateProjectionMatrix();
        }
        this.camera.updateMatrixWorld(true);
    }
    render(p, eye, bob, fov) {
        this.prepareCamera(p, eye, bob, fov);
        this.renderPrepared();
    }
    releaseNoAA() {
        if (this.copyMaterial) {
            this.copyMaterial.map = null;
            this.copyMaterial.needsUpdate = true;
        }
        this.noAATarget?.dispose();
        this.noAATarget = null;
    }
    resourceSnapshot() {
        return { ...this.worldResources.snapshot(), ...this.worldResources.surfaceSnapshot(), ...geometryFootprint(this.worldResources.geometries), artMeshes: this.artMeshes, artTriangles: this.artTriangles, localLightBudget: this.lightPool.count, localFixtures: this.fixtures.length, ...this.environmentFX.snapshot() };
    }
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        window.removeEventListener('resize', this.resize);
        this.canvas.removeEventListener('webglcontextlost', this.contextLost);
        if (!this.renderer.getContext().isContextLost?.())
            this.gpuTimer.clear();
        this.renderer.setRenderTarget(null);
        this.bloom?.dispose();
        this.releaseNoAA();
        if (this.copyScene)
            disposeGroup(this.copyScene);
        this.scene.environment = null;
        this.scene.background = null;
        this.environmentFX.dispose();
        this.worldResources.dispose();
        this.scene.remove(this.world);
        this.sky.dispose();
        this.environment.dispose();
        this.sun.shadow.dispose();
        this.pmrem.dispose();
        this.renderer.dispose();
    }
    renderPrepared() {
        this.environmentFX.update(performance.now(), this.camera, this.renderer.domElement.height);
        this.renderer.info.reset();
        this.beginFrame();
        this.gpuTimer.beginStage('scene');
        this.renderer.render(this.scene, this.camera);
    }
}
export function disposeGroup(group) {
    new WorldResources(group).dispose();
}
