import * as THREE from '/vendor/three.module.js';
import { buildWorld } from '../world/build.js';
import { surfaceProfiles } from '../engine/surface-library.js';
import { WorldResources } from '../engine/world-resources.js';
import { ArenaBloom } from '../engine/bloom.js';
import { arenaAtmosphere } from '../engine/atmosphere.js';
const $ = id => document.getElementById(id), canvas = $('preview');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(43, 1, .01, 150), renderer = createRenderer();
function createRenderer() {
    try {
        return new THREE.WebGLRenderer({ canvas, antialias: true });
    }
    catch (e) {
        $('stats').textContent = 'WebGL indisponível: ' + e.message;
        throw e;
    }
}
let bloom = null;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), ambient = new THREE.AmbientLight();
scene.add(hemi, sun, ambient);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x4a5052, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -.08;
scene.add(ground);
const samples = { wood: ['cover_0_crate0_0', 'crate', 1.5, 1.85, 1.5], equipment: ['cover_4', 'metal', 1.2, 1.25, 2.5], container: ['cover_0', 'metal', 3, 2.8, 6], panel: ['base_blue_0', 'metal', 4, 3.5, .65], lamp: ['arch059_station_0', 'lampCyan', 2, .07, .15], column: ['pillar_0', 'concrete', .9, 3.2, .9], masonry: ['cover_0', 'concrete', 3.8, 2.6, .8], timber: ['unit_shutter0', 'wood', .1, 1.15, 1.2] };
let world, resources, box, b, az = .72, el = .40, dist = 5, drag = false, lastX = 0, lastY = 0;
const target = new THREE.Vector3();
function render() {
    const W = Math.max(1, canvas.clientWidth), H = Math.max(1, canvas.clientHeight);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    camera.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, target.z + Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(target);
    const useBloom = $('bloom').value === 'on';
    if (useBloom) {
        bloom ??= new ArenaBloom(renderer);
        bloom.begin(false);
    }
    renderer.render(scene, camera);
    const { triangles, calls } = renderer.info.render;
    const materials = new Set(world?.children.filter(m => m.visible && m.material).map(m => m.material)).size;
    if (useBloom)
        bloom.present();
    $('stats').textContent = `${triangles.toLocaleString('pt-BR')} triângulos na cena · ${calls} chamadas da cena · ${materials} materiais visíveis do objeto`;
}
function setView() {
    const max = Math.max(b.w, b.h, b.d);
    dist = max * 2.25;
    az = .72;
    el = .40;
    switch ($('view').value) {
        case 'front':
            az = 0;
            el = 0;
            break;
        case 'side':
            az = Math.PI / 2;
            el = 0;
            break;
        case 'top':
            az = 0;
            el = Math.PI / 2 - .001;
            break;
        case 'bottom':
            az = .6;
            el = -Math.PI / 2 + .10;
            break;
        case 'combat':
            dist = Math.max(10, max * 3);
            el = .05;
            break;
    }
    ground.visible = $('view').value !== 'bottom' && $('family').value !== 'lamp';
    render();
}
function rebuild() {
    if (world) {
        scene.remove(world);
        resources.dispose();
    }
    if (box) {
        scene.remove(box);
        box.geometry.dispose();
        box.material.dispose();
    }
    const theme = $('theme').value, extended = !['industrial', 'neon'].includes(theme);
    for (const option of $('family').options)
        option.disabled = !extended && ['masonry', 'timber'].includes(option.value);
    if ($('family').selectedOptions[0].disabled)
        $('family').value = 'wood';
    const [id, material, w, h, d] = samples[$('family').value], variant = Number($('variant').value);
    b = { id: variant ? id + 'b' : id, material: material === 'lampCyan' && theme !== 'neon' ? 'lampWarm' : $('family').value === 'masonry' ? (theme === 'desert' ? 'sandstone' : theme === 'maze' ? 'redbrick' : theme === 'modern' ? 'stone' : 'concrete') : material, w: w * (variant ? 1.12 : 1), h, d, x: 0, y: $('family').value === 'lamp' ? 1.5 : 0, z: 0 };
    if ($('family').value === 'wood') {
        b.crateStyle = $('crate-style').value;
        if (b.crateStyle !== 'classic') {
            b.w = 2.8;
            b.h = 2.35;
            b.d = 1.9;
        }
    }
    $('crate-style').disabled = $('family').value !== 'wood';
    const map = { id: ({ industrial: 'foundry', neon: 'metro', desert: 'oasis', arctic: 'outpost', modern: 'courtyard', yard: 'industrial-zone', maze: 'maze', compound: 'compound', forge: 'resoforge' })[theme], name: 'LAB', theme, width: 18, depth: 18, floorMaterial: 'floor', blocks: [b], ramps: [], spawns: [], floorZones: [] };
    const art = arenaAtmosphere(map), l = art.light;
    scene.background = new THREE.Color(art.fog);
    hemi.color.set(l.sky);
    hemi.groundColor.set(l.ground);
    hemi.intensity = l.hemi;
    ambient.color.set(art.ambientColor);
    ambient.intensity = l.ambient;
    sun.color.set(l.sun);
    sun.intensity = art.night ? l.sunPower : l.power;
    sun.position.set(...art.position);
    renderer.toneMappingExposure = l.exposure;
    const profile = surfaceProfiles[$('detail').value], legacy = $('version').value === 'old';
    world = buildWorld(scene, map, profile, { legacy });
    resources = new WorldResources(world);
    for (const m of world.children) {
        m.visible = legacy ? (m.name.startsWith('static-') && !['static-floor', 'static-asphalt'].includes(m.name) || m.name.startsWith('ember-art-') && !m.name.includes('backdrop')) : m.name.startsWith('ember-prop-');
        if (m.visible && m.material && $('inspect').value === 'wire')
            m.material.wireframe = true;
    }
    box = new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-b.w / 2, b.y, -b.d / 2), new THREE.Vector3(b.w / 2, b.y + b.h, b.d / 2)), 0xdb9358);
    box.visible = $('inspect').value === 'bounds';
    scene.add(box);
    target.set(0, b.y + b.h / 2, 0);
    $('textures').replaceChildren();
    if ($('inspect').value === 'textures') {
        const mats = new Set(world.children.filter(m => m.visible && m.material).map(m => m.material));
        for (const mat of mats)
            for (const key of ['map', 'bumpMap', 'roughnessMap']) {
                const img = mat[key]?.image;
                if (!img)
                    continue;
                const card = document.createElement('div'), label = document.createElement('small'), c = document.createElement('canvas');
                label.textContent = (mat.userData.surfaceKind ?? 'legado') + ' / ' + key;
                c.width = 160;
                c.height = Math.round(160 * img.height / img.width);
                c.style.cssText = 'width:160px;height:auto';
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                card.append(label, c);
                $('textures').append(card);
            }
    }
    setView();
}
for (const id of ['family', 'theme', 'version', 'variant', 'crate-style', 'detail', 'inspect'])
    $(id).addEventListener('change', rebuild);
$('view').addEventListener('change', setView);
$('bloom').addEventListener('change', render);
canvas.addEventListener('pointerdown', e => {
    drag = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointerup', () => drag = false);
canvas.addEventListener('pointercancel', () => drag = false);
canvas.addEventListener('pointermove', e => {
    if (!drag)
        return;
    az -= (e.clientX - lastX) * .008;
    el = Math.max(-1.55, Math.min(1.55, el + (e.clientY - lastY) * .008));
    lastX = e.clientX;
    lastY = e.clientY;
    render();
});
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    dist = Math.max(.1, Math.min(45, dist * Math.exp(e.deltaY * .001)));
    render();
}, { passive: false });
window.addEventListener('resize', render);
window.addEventListener('pagehide', () => {
    resources?.dispose();
    box?.geometry.dispose();
    box?.material.dispose();
    ground.geometry.dispose();
    ground.material.dispose();
    bloom?.dispose();
    renderer.dispose();
});
rebuild();
