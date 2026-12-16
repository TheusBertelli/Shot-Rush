import * as THREE from '/vendor/three.module.js';
import { WorldResources } from '../engine/world-resources.js';
import { vanguardStudy } from './vanguard-study.js';

const byId = id => document.getElementById(id);
const canvas = byId('viewer');
const stage = byId('stage');
const angle = byId('orbit');
const angles = document.querySelectorAll('[data-angle]');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 10);
const fill = new THREE.HemisphereLight(0xe8efff, 0xa99a8f);
const key = new THREE.DirectionalLight();
const rim = new THREE.DirectionalLight(0xabcfff, 1.35);
key.position.set(2, 3, -4);
rim.position.set(-2, 1.5, 3);
scene.add(fill, key, rim);
const lights = {
    studio: [0xffe9d3, 2.45, 1.75],
    warm: [0xffc88b, 3.1, 1.55],
    cold: [0x91c6ff, 1.75, .85]
};
let owner;
let drag;

function changeIdentity() {
    const value = byId('identity').value;
    const actor = value === 'blue' || value === 'red' ? { team: value } : { colorIndex: Number(value) };
    const next = new WorldResources(vanguardStudy(actor));
    if (owner) {
        scene.remove(owner.group);
        owner.dispose();
    }
    owner = next;
    scene.add(owner.group);
}

// Demand-driven rendering. The preview never schedules a loop on the gameplay renderer.
function draw() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const zoom = byId('close').checked;
    const extent = (zoom ? .235 : .49) * Math.max(1, h / w);
    const center = zoom ? 1.565 : 1.35;
    const degrees = Number(angle.value), radians = degrees * Math.PI / 180;
    const [color, intensity, ambient] = lights[byId('light').value];
    key.color.setHex(color);
    key.intensity = intensity;
    fill.intensity = ambient;
    const wire = byId('wire').checked;
    for (const mat of owner.materials) {
        mat.wireframe = wire;
    }
    camera.top = extent;
    camera.bottom = -extent;
    camera.right = extent * w / h;
    camera.left = -camera.right;
    camera.position.set(4 * Math.sin(radians), center + .52, -4 * Math.cos(radians));
    camera.lookAt(0, center, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    byId('angle').textContent = degrees + '°';
    for (const button of angles) {
        button.setAttribute('aria-pressed', String(Number(button.dataset.angle) === degrees));
    }
    const stats = renderer.info.render;
    byId('triangles').textContent = wire ? '—' : stats.triangles.toLocaleString('pt-BR');
    byId('draws').textContent = stats.calls;
    byId('materials').textContent = owner.materials.size;
}

function resize() {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    draw();
}

function ready() {
    byId('controls').disabled = false;
    byId('readings').hidden = false;
    byId('still').hidden = true;
    canvas.hidden = false;
    byId('message').textContent = 'Arraste para girar. Os contadores mostram apenas a maquete nesta vista.';
}

changeIdentity();
resize();
ready();
const observer = new ResizeObserver(resize);
observer.observe(stage);
byId('identity').onchange = () => {
    changeIdentity();
    draw();
};
byId('light').onchange = byId('wire').onchange = byId('close').onchange = angle.oninput = draw;
for (const button of angles) {
    button.onclick = () => {
        angle.value = button.dataset.angle;
        draw();
    };
}
canvas.onpointerdown = event => {
    drag = { x: event.clientX, angle: Number(angle.value), id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
};
canvas.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const degrees = drag.angle + (event.clientX - drag.x) * 280 / canvas.clientWidth;
    angle.value = Math.round(((degrees + 180) % 360 + 360) % 360 - 180);
    draw();
};
canvas.onlostpointercapture = () => { drag = undefined; };
canvas.addEventListener('webglcontextlost', () => {
    byId('controls').disabled = true;
    byId('readings').hidden = true;
    byId('message').textContent = 'Contexto gráfico perdido. Aguardando o navegador restaurar o visor.';
});
canvas.addEventListener('webglcontextrestored', () => {
    ready();
    resize();
});
window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    observer.disconnect();
    owner.dispose();
    renderer.dispose();
});
