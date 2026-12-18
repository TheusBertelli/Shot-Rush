// Pure cosmetic effect planning. No physics, lights, textures or render targets.
export const ENVIRONMENT_BUDGET = Object.freeze({ off: 0, low: 32, medium: 72, high: 128, ultra: 192 });
// [kind, weight, anchors (optional)]. Weather is restricted to uncovered space.
export const ENVIRONMENT_PROFILES = Object.freeze({
    foundry: [['ember', 2, ['cover_press_a', 'cover_press_b']], ['smoke', 1, ['cover_kiln_a', 'cover_kiln_b']], ['dust', 1]],
    metro: [['steam', 2, ['cover_relay_a', 'cover_relay_b']], ['dust', 1]],
    oasis: [['sand', 4]], outpost: [['snow', 4], ['steam', 1, ['utility_duct']]],
    courtyard: [['pollen', 4]], 'industrial-zone': [['dust', 3], ['steam', 1, ['cargo_w', 'cargo_e']]],
    maze: [['dust', 4]], compound: [['dust', 3], ['steam', 1, ['guard_wall', 'station']]],
    resoforge: [['ember', 3, ['reactor-1', 'reactor1', 'cyclone_a', 'cyclone_b']], ['smoke', 1, ['reactor-1', 'reactor1']]]
});
// color, point diameter (m), opacity, life (s), horizontal drift, vertical travel
const STYLE = { dust: [0xc5b8a1, .065, .17, 7, 2, .38], sand: [0xd9b77c, .10, .20, 5, 4, .25], snow: [0xe4f0ff, .085, .55, 6, 1.6, -4.2], pollen: [0xd9d5a5, .055, .25, 8, 1.5, .55], steam: [0xbecbd0, .45, .12, 3.6, .7, 1.7], smoke: [0x94918d, .52, .10, 4.5, .8, 1.5], ember: [0xffb66c, .055, .66, 1.8, .65, 1.25] };
function rngFor(id) {
    let s = 2166136261;
    for (const c of id)
        s = Math.imul(s ^ c.charCodeAt(0), 16777619);
    return () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
    };
}
// Test the complete swept AABB, including the point radius, against solid blocks and ramps.
export function clearEffectPath(map, p, v, r) {
    const lo = p.map((x, i) => Math.min(x, x + v[i]) - r), hi = p.map((x, i) => Math.max(x, x + v[i]) + r);
    if (lo[0] < -map.width / 2 + .6 || hi[0] > map.width / 2 - .6 || lo[2] < -map.depth / 2 + .6 || hi[2] > map.depth / 2 - .6 || lo[1] < .12)
        return false;
    for (const b of map.blocks) {
        if (lo[0] < b.x + b.w / 2 && hi[0] > b.x - b.w / 2 && lo[2] < b.z + b.d / 2 && hi[2] > b.z - b.d / 2 && lo[1] < b.y + b.h && hi[1] > b.y)
            return false;
    }
    for (const a of map.ramps ?? []) {
        if (lo[0] < a.x + a.w / 2 && hi[0] > a.x - a.w / 2 && lo[2] < Math.max(a.z0, a.z1) && hi[2] > Math.min(a.z0, a.z1) && lo[1] < Math.max(a.h0, a.h1))
            return false;
    }
    return true;
}
export function planEnvironment(map) {
    const base = map.id.replace(/-ffa$/, ''), profile = ENVIRONMENT_PROFILES[base] ?? [], random = rngFor(map.id), slots = profile.flatMap(e => Array(e[1]).fill(e)), out = [];
    if (!slots.length)
        return out;
    for (let i = 0; i < ENVIRONMENT_BUDGET.ultra; i++) {
        const [kind, , ids] = slots[i % slots.length], s = STYLE[kind], anchors = ids?.map(id => map.blocks.find(b => b.id === id)).filter(Boolean);
        if (ids && !anchors.length)
            continue;
        for (let attempt = 0; attempt < 70; attempt++) {
            const a = anchors?.[Math.floor(random() * anchors.length)], size = s[1] * (.75 + random() * .5), life = s[3] * (.85 + random() * .3), v = [s[4] * (.4 + random() * .6), s[5] * (.8 + random() * .4), (random() - .5) * s[4] * .7];
            const p = a ? [a.x + (random() - .5) * a.w * .65, a.y + a.h + size + .10, a.z + (random() - .5) * a.d * .65] : [(random() - .5) * (map.width - 4), kind === 'snow' ? 5.9 + random() * 1.3 : kind === 'sand' ? .45 + random() * .8 : .8 + random() * 3, (random() - .5) * (map.depth - 4)];
            if (kind === 'snow' && map.blocks.some(b => b.y > 1.5 && Math.min(p[0], p[0] + v[0]) < b.x + b.w / 2 + .5 && Math.max(p[0], p[0] + v[0]) > b.x - b.w / 2 - .5 && Math.min(p[2], p[2] + v[2]) < b.z + b.d / 2 + .5 && Math.max(p[2], p[2] + v[2]) > b.z - b.d / 2 - .5))
                continue;
            if (!clearEffectPath(map, p, v, size * .85))
                continue;
            out.push({ kind, p, v, size, life, phase: random(), color: s[0], alpha: s[2] });
            break;
        }
    }
    return out;
}
// Single transparent point batch. GPU animates immutable attributes; CPU updates uniforms only.
// Phase offsets stay within the validated swept AABB. Lift and wind
// progress independently so weather never drifts through a covered route.
const vertex = `attribute vec3 travel; attribute vec3 tint; attribute vec4 params; attribute float phase;
uniform float clock; uniform float pixels; uniform float maxDistance; varying vec3 vTint; varying float vAlpha;
attribute float family;
varying float vFamily;
varying float vTime;
void main(){
    float t = fract(clock / params.y + phase);
    float gust = sin(6.283185 * (t + phase)) * t * (1.0 - t);
    vec3 progress = vec3(t + .55 * gust, t, t - .84 * gust);
    if (family > 2.5) progress.y = t * (1.38 - .38 * t);
    vec4 mv = modelViewMatrix * vec4(position + travel * progress, 1.0);
    float d = length(mv.xyz);
    float fade = smoothstep(2.5,5.0,d) * (1.0 - smoothstep(maxDistance * .72,maxDistance,d));
    vAlpha = params.z * fade * smoothstep(0.0,.16,t) * (1.0 - smoothstep(.72,1.0,t));
    vTint = tint;
    vTime = t;
    vFamily = family;
    if (family > 2.5) {
        vTint *= vec3(1.24, 1.0 - .6*t, .83 - .7*t);
        vAlpha *= .82 + .18 * sin(23.0 * t + 9.0 * phase);
    }
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(params.x * (1.0 + params.w*t) * pixels / max(1.0,-mv.z),1.0,24.0);
    if (vAlpha < .002 || mv.z >= 0.0) {
        gl_Position = vec4(2.0,2.0,2.0,1.0);
        gl_PointSize = 1.0;
    }
}`;
const fragment = `varying vec3 vTint;
varying float vAlpha;
varying float vFamily;
varying float vTime;
void main(){
    vec2 xy = gl_PointCoord * 2.0 - 1.0;
    float r = length(xy);
    if (vFamily > 2.5) r = length(vec2(2.1 * xy.x + .39 * xy.y, xy.y));
    else if (vFamily > 1.5) r *= 1.07 + .09 * sin(8.0 * xy.x + 5.0 * vTime) * cos(9.0 * xy.y);
    else if (vFamily > .5) r = length(xy * vec2(1.28, 1.0));
    float a = (1.0 - smoothstep(vFamily > 1.5 && vFamily < 2.5 ? .0 : .2,1.0,r)) * vAlpha;
    if (a < .006) discard;
    gl_FragColor = vec4(vTint,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export class EnvironmentFX {
    constructor(THREE, scene, map) {
        this.THREE = THREE;
        this.scene = scene;
        this.map = map;
        this.clock = 0;
        this.last = null;
        this.level = 'off';
        this.count = 0;
        this.disposed = false;
    }
    build() {
        const T = this.THREE, plan = planEnvironment(this.map), g = new T.BufferGeometry(), n = plan.length;
        const p = new Float32Array(n * 3), v = new Float32Array(n * 3), c = new Float32Array(n * 3), params = new Float32Array(n * 4), phase = new Float32Array(n), color = new T.Color();
        const family = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const a = plan[i];
            family[i] = a.kind === 'ember' ? 3 : (a.kind === 'smoke' || a.kind === 'steam') ? 2 :
                a.kind === 'snow' ? 1 : 0;
            p.set(a.p, i * 3);
            v.set(a.v, i * 3);
            color.setHex(a.color);
            c.set([color.r, color.g, color.b], i * 3);
            params.set([a.size, a.life, a.alpha, (a.kind === 'steam' || a.kind === 'smoke') ? .65 : 0], i * 4);
            phase[i] = a.phase;
        }
        for (const [key, array, size] of [['position', p, 3], ['travel', v, 3], ['tint', c, 3], ['params', params, 4], ['phase', phase, 1], ['family', family, 1]])
            g.setAttribute(key, new T.BufferAttribute(array, size));
        this.capacity = n;
        this.uniforms = { clock: { value: 0 }, pixels: { value: 1 }, maxDistance: { value: 32 } };
        const m = new T.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, depthTest: true });
        this.points = new T.Points(g, m);
        this.points.name = 'environment-fx';
        this.points.frustumCulled = false;
        this.points.castShadow = false;
        this.points.receiveShadow = false;
        this.scene.add(this.points);
    }
    configure(level, reduced = false) {
        if (this.disposed)
            return;
        this.level = reduced ? 'off' : Object.hasOwn(ENVIRONMENT_BUDGET, level) ? level : 'low';
        const budget = ENVIRONMENT_BUDGET[this.level];
        if (budget && !this.points)
            this.build();
        this.count = Math.min(budget, this.capacity ?? 0);
        if (this.points) {
            this.points.visible = this.count > 0;
            this.points.geometry.setDrawRange(0, this.count);
            this.uniforms.maxDistance.value = { off: 0, low: 24, medium: 32, high: 40, ultra: 48 }[this.level];
        }
        this.last = null;
    }
    update(now, camera, height) {
        if (!this.count || this.disposed)
            return;
        const dt = this.last === null ? 0 : Math.max(0, Math.min(.05, (now - this.last) / 1000));
        this.last = now;
        this.clock = (this.clock + dt);
        this.uniforms.clock.value = this.clock;
        this.uniforms.pixels.value = height * camera.projectionMatrix.elements[5] * .5;
    }
    snapshot() {
        return { environmentLevel: this.level, environmentParticles: this.count, environmentCapacity: this.capacity ?? 0, environmentBatches: this.count ? 1 : 0 };
    }
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        this.count = 0;
        if (this.points) {
            this.scene.remove(this.points);
            this.points.geometry.dispose();
            this.points.material.dispose();
            this.points = null;
        }
        this.map = null;
    }
}
