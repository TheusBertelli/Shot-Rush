import * as THREE from '/vendor/three.module.js';
import { translate } from '../ui/strings.js';
import { drawEquipment } from './arsenal-camera.js';
import { ViewModel } from '../weapons/viewmodel.js';

import { BotVisuals } from '../entities/bot-visuals.js';

import { modelKey } from '../models/contract.js';
import { WORLD_WEAPONS } from '../weapons/world-model.js';
import { RULES } from '../engine/movement-rules.js';
import { WEAPONS } from '../weapons/config.js';
import { drawTime } from '../weapons/arsenal.js';
import { DECAL_TYPES, TILE, decalPixels } from '../weapons/impact-decals.js';
const $ = id => document.getElementById(id), weapon = $('weapon'), action = $('action'), time = $('time'), status = $('status');
const reference = new URLSearchParams(location.search).get('reference') || '1n';
const comparingDetail = reference === '1n';
const historical = reference === '132';
const earlyArms = ['1f', '1e', '1c'].includes(reference);
const olderFinish = ['1i', '1h', '1g', '1f', '1e', '1c'].includes(reference);
const BaselineViewModel = historical ? (await import('./baseline132/weapons/viewmodel.js')).ViewModel :
    earlyArms ? (await import('./baseline1c/weapons/viewmodel.js')).ViewModel :
    class extends ViewModel {
        constructor() { super({ referenceAim: true, reference1g: reference === '1g', reference1i: olderFinish, reference1j: !comparingDetail }); }
    };
const BaselineBotVisuals = historical ? (await import('./baseline132/entities/bot-visuals.js')).BotVisuals :
    reference === '1c' ? (await import('./baseline1c/entities/bot-visuals.js')).BotVisuals :
    reference === '1e' ? (await import('./baseline1e/entities/bot-visuals.js')).BotVisuals :
    class extends BotVisuals {
        constructor(scene, actors) {
            super(scene, actors, { legacyFall: true, reference1h: ['1h', '1g', '1f'].includes(reference), reference1i: olderFinish, reference1j: !comparingDetail });
        }
    };
const referenceLabel = historical ? '1.3.2 · histórica' :
    'Arquivo 1.x · revisão ' + (olderFinish || comparingDetail ? reference : '1j');
let itemYaw = .36, itemPitch = .32, heldYaw = 1.21, heldPitch = .16;
// Older laboratories share their body and prop batches. Only the separate
// equipment layers from 1f onward can be compared without the operator.
const separate = !historical && reference !== '1c' && reference !== '1e';
$('camera').querySelector('[value=remote]').disabled = !separate;
if (comparingDetail || reference === '1j') {
    $('perspective').value = 'third';
    $('camera').value = 'three';
    action.value = comparingDetail ? 'walk' : 'run';
} else if (['1i', '1g', '1f'].includes(reference)) {
    $('perspective').value = 'first';
    $('camera').value = 'player';
}
if (historical) {
    $('intro').textContent = 'Comparação histórica com 1.3.2. A Helios só aparece na vista atual.';
}
else if (!comparingDetail) {
    $('intro').textContent = 'Referência ' + reference + ' à esquerda. A versão atual aparece à direita em detalhe completo. Abra Detalhe 1n para comparar os três níveis.';
}
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0x24282a);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.autoClear = false;
$('stage').append(renderer.domElement);
const models = [new BaselineViewModel(), new ViewModel()], player = { vx: 0, vz: 0, yaw: 0, grounded: true }, fixed = 1 / 120;
const viewLights = models.map(v => v.scene.children.find(o => o.isDirectionalLight));
const worldCamera = new THREE.PerspectiveCamera(40, 1, .025, 20), orbitCamera = new THREE.PerspectiveCamera(63, 1, .025, 20), focus = new THREE.Vector3(0, 1, 0), fpFocus = new THREE.Vector3(0, -.2, -.4);
const makeActor = (team, colorIndex) => ({
    team, colorIndex, id: colorIndex == null ? 'PREVIEW' : 'P' + colorIndex, number: (colorIndex ?? 2) - 1, hp: 100, armor: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, height: 1.72, gen: 1, respawn: 0 });
const makeWorld = (Visuals, team, colorIndex) => {
    const scene = new THREE.Scene(), actor = makeActor(team, colorIndex);
    scene.add(new THREE.HemisphereLight(0xe8f3ff, 0x857560, 1.5));
    const sun = new THREE.DirectionalLight(0xffe7ce, 2.5);
    sun.position.set(-1, 4, 3);
    scene.add(sun);
    const floor = new THREE.GridHelper(8, 16, 0x665649, 0x45403a);
    scene.add(floor);
    const visuals = new Visuals(scene, [actor]);
    const hidden = visuals.operators ? [floor, visuals.shadows, actor.visual.label,
        visuals.operators.body.mesh, visuals.operators.outline.mesh] : [];
    return { scene, actor, sun, visuals, hidden, saved: new Uint8Array(hidden.length) };
};
const variants = {};
for (const [key, team, slot] of [
    ['ember', null, null], ['blue', 'blue', 3], ['red', 'red', 1], ['mint', null, 5], ['lilac', null, 3]
]) {
    variants[key] = [makeWorld(BaselineBotVisuals, team, slot), makeWorld(BotVisuals, team, slot)];
}
let worlds = variants[$('operator').value];
models[0].setOperator?.(worlds[0].actor);
models[1].setOperator(worlds[1].actor);
const markerGeometry = new THREE.SphereGeometry(.012, 8, 6), markerMaterial = new THREE.MeshBasicMaterial({ color: 0xffbd57, depthTest: false });
const marks = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(markerGeometry, markerMaterial);
    m.visible = false;
    models[1].scene.add(m);
    return m;
});
let playing = true, elapsed = 0, last = performance.now(), w = WEAPONS[6], index = 6, mode = 'reload', duration = 2.2, simulated = 0, orbit = 0, drag = false;
for (const [i, item] of WEAPONS.entries()) {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = item.name + ' · ' + item.role;
    weapon.append(o);
}
weapon.value = '6';
const inspect = new URLSearchParams(location.search).get('inspect');
if (inspect === 'ak-ads') {
    $('focus').checked = false;
    $('perspective').value = 'first';
    $('camera').value = 'player';
    weapon.value = String(WEAPONS.findIndex(item => item.id === 'ak'));
    action.value = 'ads';
    $('intro').textContent = 'Compare o enquadramento da AK-47 à esquerda com a mira de ferro à direita. Pause durante o disparo para conferir o alinhamento da alça com a massa de mira.';
}
if (inspect === 'armory') {
    $('focus').checked = true;
    $('perspective').value = 'first';
    $('camera').value = 'player';
    weapon.value = String(WEAPONS.findIndex(item => item.kind === 'rifle' && item.id !== 'laser'));
    action.value = 'inspect';
    let lang = 'pt-BR';
    try { lang = localStorage.getItem('shot-rush.language'); } catch { /* Local storage may be disabled. */ }
    $('intro').textContent = translate('Escolha uma arma e pause a inspeção para conferir a empunhadura.', lang);
}
if (inspect === 'death') {
    $('perspective').value = 'third';
    $('camera').value = 'three';
    action.value = 'death';
    $('intro').textContent = 'Compare a queda anterior e a nova. Pause e arraste o tempo para ver o apoio dos pés, o impacto e a posição final.';
}
if (inspect === 'face' || inspect === 'sniper') {
    const face = inspect === 'face';
    $('focus').checked = true;
    $('model-detail').value = '80';
    $('perspective').value = face ? 'third' : 'first';
    $('camera').value = face ? 'face' : 'player';
    $('light-angle').value = face ? '150' : '0';
    action.value = face ? 'idle' : 'walk';
    if (!face) weapon.value = String(WEAPONS.findIndex(item => item.kind === 'sniper'));
    $('intro').textContent = face ?
        'Arraste para ver os olhos e o encaixe da máscara de vários ângulos. Use a iluminação para conferir as laterais.' :
        'Observe a junção da lateral verde com a parte metálica da AWP. Alterne entre andar e correr ou pause o movimento.';
}
function respawnTime() {
    return Number($('respawn').value) || 3;
}
const ADS_SHOT_TICK = 114;
function state(t) {
    const shotTime = mode === 'ads' ? ADS_SHOT_TICK * fixed : 0;
    const firing = (mode === 'fire' || mode === 'ads') && t + 1e-8 >= shotTime;
    const age = firing ? Math.max(0, t - shotTime) : Infinity;
    const loading = mode === 'reload' || mode === 'extreme' || (mode === 'cancel' && t < .57 * w.reload);
    return { weapon: w, index, reloadTotal: loading ? w.reload : 0, drawLeft: mode === 'equip' ? Math.max(0, drawTime(w) - t) : 0, reloadLeft: loading ? Math.max(0, w.reload - t) : 0, attackAge: age, attackVariant: 1, recoil: Math.exp(-15 * age) * .6 };
}
function sample(t, dt) {
    const a = state(t), glow = $('local-glow').checked ? 'local' : 'off';
    models[0].setBloomMode?.(glow);
    models[1].setBloomMode(glow);
    player.vx = mode === 'strafe' ? 4 : 0;
    player.vz = mode === 'walk' ? -RULES.slow : mode === 'run' ? -RULES.sprint : mode === 'crouch' ? -RULES.crouch : 0;
    const air = mode === 'jump' ? Math.max(0, 1 - ((t - .85) / .49) ** 2) : 0;
    player.grounded = air === 0;
    player.vy = air ? -1.04 * (t - .85) / (.49 ** 2) : 0;
    player.height = mode === 'crouch' || mode === 'extreme' ? 1.12 : 1.72;
    if (mode === 'transition') {
        const low = Math.max(0, Math.min(1, (t - 1.38) / .24, (3.04 - t) / .24));
        player.vz = -5.8 * Math.max(0, Math.min(1, t / .21, (1.28 - t) / .175));
        player.vx = 1.6 * Math.max(0, Math.min(1, (t - 1.72) / .16, (2.73 - t) / .18));
        player.height = 1.72 - .60 * low;
    }
    const aiming = mode === 'ads' && t >= .35 && t < 1.72;
    const sightShot = mode === 'ads' && dt > 0 && Math.round(t / fixed) === ADS_SHOT_TICK;
    for (const v of models) {
        if (sightShot) v.shot(w);
        v.update(dt, a, player, aiming, 0, 0, 0);
    }
    for (const { actor, visuals } of worlds) {
        actor.arsenal = a;
        actor.vx = player.vx;
        actor.vz = player.vz;
        actor.height = player.height;
        actor.y = air * .52;
        actor.grounded = player.grounded;
        actor.vy = player.vy;
        actor.yaw = mode === 'turn' ? 2 * Math.PI * t / duration : 0;
        actor.pitch = mode === 'extreme' ? 1.48 * Math.sin(Math.min(1, t / w.reload) * 2 * Math.PI) : 0;
        actor.respawnSeconds = respawnTime();
        const dead = mode === 'death' && t >= .3 && t < .3 + actor.respawnSeconds;
        if (actor.hp === 0 && !dead) actor.gen++;
        const from = $('fall-direction').value;
        actor.fallX = dead ? (from === 'left' ? 1 : from === 'right' ? -1 : 0) : 0;
        actor.fallZ = dead ? (from === 'front' ? 1 : from === 'rear' ? -1 : 0) : 0;
        actor.hp = dead ? 0 : mode === 'damage' && t > .4 ? 70 : 100;
        actor.respawn = dead ? Math.max(.001, actor.respawnSeconds - (t - .3)) : 0;
        if ((mode === 'fire' && t < .03) || sightShot)
            visuals.fire(actor);
        const preview = comparingDetail && visuals === worlds[1].visuals ? Number($('model-detail').value) : 0;
        visuals.tick(dt, null, glow, null, 0, preview);
    }
}
function start() {
    for (const v of models) {
        v.reset();
        v.update(0, state(0), player, false, 0, 0, 0);
        if (mode === 'inspect')
            v.inspect();
        if (mode === 'fire')
            v.shot(w);
    }
    for (const { actor, visuals } of worlds) {
        actor.gen++;
        actor.hp = 100;
        actor.arsenal = state(0);
        visuals.reset();
    }
    simulated = 0;
    sample(0, 0);
}
function advance(target) {
    if (target < simulated - 1e-8)
        start();
    while (simulated + fixed <= target + 1e-8) {
        simulated += fixed;
        sample(simulated, fixed);
    }
}
function reset() {
    index = Number(weapon.value);
    w = WEAPONS[index];
    if (historical) {
        $('focus').disabled = w.id === 'laser';
        if ($('focus').disabled) $('focus').checked = true;
    }
    const canCompareAim = w.id === 'ak';
    action.querySelector('[value=ads]').disabled = !canCompareAim;
    if (!canCompareAim && action.value === 'ads') action.value = 'idle';
    const reloadModes = ['reload', 'extreme', 'cancel'];
    if (w.kind === 'knife' && reloadModes.includes(action.value))
        action.value = 'fire';
    for (const choice of reloadModes)
        action.querySelector('[value=' + choice + ']').disabled = w.kind === 'knife';
    mode = action.value;
    duration = mode === 'transition' ? 3.45 : mode === 'death' ? respawnTime() + .85 :
        mode === 'cancel' ? .57 * w.reload + .4 :
        mode === 'reload' || mode === 'extreme' ? w.reload + .3 : mode === 'equip' ? drawTime(w) + .3 : mode === 'inspect' ? 1.95 : mode === 'fire' ? Math.max(.8, w.interval + .2) : 2.3;
    elapsed = 0;
    start();
    draw();
}
const rear = { smg: .26, pistol: .07, sniper: .30, lmg: .31, launcher: .18,
    shotgun: .31, rifle: .29, m4a1: .30, revolver: .095, knife: .09, laser: .29 };
const direction = new THREE.Vector3();
function equipmentCamera(aspect, isolated) {
    const v = worlds[1].actor.visual;
    const key = modelKey(w), tip = WORLD_WEAPONS[key].tip[2];
    const distance = isolated ?
        .64 * Math.hypot(rear[key] - tip, .46, .21) / (Math.sin(worldCamera.fov * Math.PI / 360) * Math.min(1, aspect)) :
        Math.max(1.8, 2.45 / aspect);
    if (isolated) {
        focus.set(0, -.019, (rear[key] + tip) * .5).applyMatrix4(v.gun.matrixWorld);
    } else {
        focus.set(.085, .08, -.31).applyMatrix4(v.chest.matrixWorld);
    }
    direction.set(-Math.sin(heldYaw) * Math.cos(heldPitch), Math.sin(heldPitch),
        -Math.cos(heldYaw) * Math.cos(heldPitch));
    worldCamera.aspect = aspect;
    worldCamera.position.copy(focus).addScaledVector(direction, distance);
    worldCamera.lookAt(focus);
    worldCamera.updateProjectionMatrix();
    return worldCamera;
}
function renderWorld(world, aspect) {
    const preset = $('camera').value;
    if (preset === 'face') {
        // Follow the head joint as the character breathes or crouches.
        const head = world.actor.visual.helmet;
        if (head?.getWorldPosition) head.getWorldPosition(focus);
        else focus.set(0, world.actor.height - .15, 0);
        worldCamera.aspect = aspect;
        direction.set(-Math.sin(orbit), .04, -Math.cos(orbit)).normalize();
        worldCamera.position.copy(focus).addScaledVector(direction, Math.max(.57, .53 / aspect));
        worldCamera.lookAt(focus);
        worldCamera.updateProjectionMatrix();
        renderer.render(world.scene, worldCamera);
        return;
    }
    if (preset !== 'remote') {
        renderer.render(world.scene, preset === 'held' ? equipmentCamera(aspect, false) : cameraFor(true, aspect, world));
        return;
    }
    const { hidden, saved } = world;
    for (let i = 0; i < hidden.length; i++) {
        saved[i] = Number(hidden[i].visible);
        hidden[i].visible = false;
    }
    try {
        renderer.render(world.scene, equipmentCamera(aspect, true));
    } finally {
        for (let i = 0; i < hidden.length; i++) hidden[i].visible = !!saved[i];
    }
}
function cameraFor(third, aspect, world) {
    const preset = $('camera').value, angle = preset === 'back' ? Math.PI : preset === 'side' ? Math.PI / 2 : preset === 'three' ? -.43 : preset === 'free' ? orbit : 0;
    if (third) {
        worldCamera.aspect = aspect;
        const jumping = mode === 'jump';
        const distance = Math.max(jumping ? 3.95 : 3.1, (mode === 'death' ? 3.55 : 1.85) / aspect);
        const falling = mode === 'death';
        const actor = world?.actor;
        const baseline = world === worlds[0];
        const from = $('fall-direction').value;
        const horizontal = baseline ? (actor?.number % 2 ? 1 : -1) : from === 'left' ? 1 : from === 'right' ? -1 : 0;
        focus.z = falling && !baseline ? (from === 'front' ? .65 : from === 'rear' ? -.65 : 0) : 0;
        focus.y = jumping ? 1.25 : falling ? .72 : .98;
        focus.x = falling ? horizontal * .63 : 0;
        worldCamera.position.set(focus.x - distance * Math.sin(angle), focus.y + (falling ? 1.82 : .52),
            focus.z - distance * Math.cos(angle));
        worldCamera.lookAt(focus);
        worldCamera.updateProjectionMatrix();
        return worldCamera;
    }
    orbitCamera.aspect = aspect;
    orbitCamera.position.set(.8 * Math.sin(angle), -.12, -.4 + .8 * Math.cos(angle));
    orbitCamera.lookAt(fpFocus);
    orbitCamera.updateProjectionMatrix();
    return orbitCamera;
}
function weaponStats(model, camera) {
    const bounds = new THREE.Box3(), v = new THREE.Vector3(), lo = new THREE.Vector2(Infinity, Infinity), hi = new THREE.Vector2(-Infinity, -Infinity);
    let meshes = 0, triangles = 0, armMeshes = 0, armTriangles = 0, minDepth = Infinity;
    const excluded = new Set([model.support, model.right, model.knifeHand, model.guard, model.flash]);
    for (const a of model.arms ?? []) {
        excluded.add(a.upper);
        excluded.add(a.lower);
        excluded.add(a.cuff);
    }
    model.g.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    function countArm(node) {
        if (!node?.visible)
            return;
        if (node === model.magazine)
            return;
        if (node.isMesh) {
            armMeshes++;
            const geo = node.geometry;
            armTriangles += (geo.index?.count ?? geo.attributes.position.count) / 3;
        }
        for (const child of node.children)
            countArm(child);
    }
    for (const root of excluded) {
        if (root && root !== model.flash)
            countArm(root);
    }
    function walk(node) {
        if (!node.visible)
            return;
        if (excluded.has(node)) {
            if (model.magazine?.parent === node)
                walk(model.magazine);
            return;
        }
        if (node.isMesh) {
            meshes++;
            const geo = node.geometry;
            triangles += (geo.index?.count ?? geo.attributes.position.count) / 3;
            if (!geo.boundingBox)
                geo.computeBoundingBox();
            bounds.copy(geo.boundingBox);
            for (let i = 0; i < 8; i++) {
                v.set(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z).applyMatrix4(node.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
                minDepth = Math.min(minDepth, -v.z);
                if (v.z >= -camera.near)
                    continue;
                v.applyMatrix4(camera.projectionMatrix);
                lo.x = Math.min(lo.x, v.x);
                lo.y = Math.min(lo.y, v.y);
                hi.x = Math.max(hi.x, v.x);
                hi.y = Math.max(hi.y, v.y);
            }
        }
        for (const child of node.children)
            walk(child);
    }
    walk(model.g);
    const width = Math.max(0, Math.min(1, hi.x) - Math.max(-1, lo.x)), height = Math.max(0, Math.min(1, hi.y) - Math.max(-1, lo.y));
    return { area: width * height * 25, center: lo.x <= 0 && hi.x >= 0 && lo.y <= 0 && hi.y >= 0, minDepth, meshes, triangles, armMeshes, armTriangles };
}
// Compare both vectors in weapon space, including the blade's extra pivot.
const forearmAxis = new THREE.Vector3();
const palmAxis = new THREE.Vector3();
function wristAngle(arm) {
    forearmAxis.subVectors(arm.end, arm.elbow);
    palmAxis.set(0,0,-.024).applyQuaternion(arm.h.quaternion).add(arm.h.position);
    if (arm.tool) palmAxis.applyQuaternion(arm.tool.quaternion).add(arm.tool.position);
    return THREE.MathUtils.radToDeg(palmAxis.sub(arm.end).angleTo(forearmAxis)).toFixed(1);
}

function draw() {
    const solo = $('focus').checked, third = $('perspective').value === 'third', width = Math.max(320, Math.min(1400, $('stage').clientWidth)), height = Math.max(268, Math.round(width * (solo ? .5 : .39))), half = solo ? width : Math.floor(width / 2);
    const item = !third && $('camera').value === 'item';
    $('model-detail').disabled = !comparingDetail || !third;
    $('reference').textContent = mode === 'ads' && !third && comparingDetail ? 'AK-47 · postura genérica' : referenceLabel;
    if (renderer.domElement.width !== width || renderer.domElement.height !== height)
        renderer.setSize(width, height, false);
    const m = models[1].models[index], debug = $('debug').checked && !third && !item;
    for (const marker of marks)
        marker.visible = false;
    if (debug && m?.arms) {
        let k = 0;
        for (const arm of m.arms)
            for (const point of [arm.start, arm.elbow, arm.end]) {
                marks[k].position.copy(point);
                m.g.localToWorld(marks[k].position);
                marks[k++].visible = true;
            }
    }
    const counts = [];
    if (third) {
        const show = !$('hide-outline').checked;
        for (const { visuals } of worlds) {
            if (visuals.operators) {
                const mesh = visuals.operators.outline.mesh;
                mesh.visible = show && mesh.geometry.drawRange.count > 0;
            }
            if (visuals.outlines) {
                for (const batch of Object.values(visuals.outlines)) batch.visible = show;
            }
        }
    }
    const light = $('light').value;
    const angle = Number($('light-angle').value) * Math.PI / 180;
    const c = Math.cos(angle), s = Math.sin(angle);
    const sunHex = light === 'cool' ? 0x91bcff : light === 'warm' ? 0xffc08f : 0xffe7ce;
    const sunIntensity = light === 'cool' ? 1.4 : 2.5;
    for (const world of worlds) {
        world.sun.position.set(-c + 3 * s, 4, s + 3 * c);
        world.sun.color.setHex(sunHex);
        world.sun.intensity = sunIntensity;
    }
    for (const keyLight of viewLights) {
        if (keyLight) {
            keyLight.position.set(-c + s, 2, s + c);
            keyLight.color.setHex(sunHex);
            keyLight.intensity = sunIntensity;
        }
    }
    renderer.setScissorTest(true);
    for (let i = solo ? 1 : 0; i < 2; i++) {
        const x = solo ? 0 : i * half;
        renderer.setViewport(x, 0, half, height);
        renderer.setScissor(x, 0, half, height);
        renderer.clear(true, true, true);
        if (third) {
            renderWorld(worlds[i], half / height);
        }
        else if (item) {
            drawEquipment(renderer, models, index, i, half / height, itemYaw, itemPitch);
        }
        else if ($('camera').value === 'player') {
            models[i].render(renderer, half / height);
        }
        else
            renderer.render(models[i].scene, cameraFor(false, half / height));
        const { calls, triangles } = renderer.info.render;
        counts.push((i ? 'Atual' : 'Referência') + ' · ' + calls + ' chamadas · ' + triangles + ' triângulos');
    }
    renderer.setScissorTest(false);
    const a = models[0].models[index], b = models[1].models[index];
    if (item) {
        status.textContent = 'Modelo em repouso · mesma escala nos dois lados · arraste para girar';
    }
    else if (third) {
        const v = worlds[1].actor.visual;
        status.textContent = $('camera').value === 'remote' ?
            '3ª pessoa · equipamento em repouso · mesma escala nos dois lados · arraste para girar' :
            `3ª pessoa · ${mode} · erro máximo de alcance dos braços: ${(Math.max(...v.arms.map(a => a.reachError)) * 100).toFixed(2)} cm`;
    }
    else if (a && b) {
        const cm = x => `${(x * 100).toFixed(1)} cm`;
        status.textContent = `Diferença de posição: ${cm(a.g.position.distanceTo(b.g.position))} | Rotação: ${(a.g.quaternion.angleTo(b.g.quaternion) * 180 / Math.PI).toFixed(1)}°`;
        const stats = models.map(v => {
            v.camera.aspect = half / height;
            v.camera.updateProjectionMatrix();
            return weaponStats(v.models[index], v.camera);
        });
        status.textContent += `\nArma (meshes ${stats[0].meshes} → ${stats[1].meshes} | triângulos ${stats[0].triangles} → ${stats[1].triangles} | cobertura ${stats[0].area.toFixed(1)}% → ${stats[1].area.toFixed(1)}% | prof. mín. ${stats[1].minDepth.toFixed(3)} m)`;
        status.textContent += `\nBraços e luvas (meshes ${stats[0].armMeshes} → ${stats[1].armMeshes} | triângulos ${stats[0].armTriangles} → ${stats[1].armTriangles} | centro no bbox da arma: ${stats[1].center ? 'sim' : 'não'})`;
        if (debug) {
            status.textContent += `\nErro de alcance: ${cm(Math.max(0, ...b.arms.map(a => a.reachError)))}`;
            for (const arm of b.arms) {
                const side = arm.sign > 0 ? 'direito' : 'esquerdo';
                status.textContent += ` | Punho ${side} ${wristAngle(arm)}°`;
            }
            if (b.guard && b.knifeHand) {
                const curl = hand => Math.round(hand.children[0].morphTargetInfluences[0] * 100);
                status.textContent += ` | Flexão esquerda ${curl(b.guard)}% · direita ${curl(b.knifeHand)}%`;
            }
            if (b.magazine?.visible) {
                const h = w.kind === 'launcher' ? b.right : b.support;
                status.textContent += ` | Prop: ${b.magazine.parent === h ? 'mão' : 'receptor'}`;
            }
            const near = b.arms.some(a => {
                const p = a.end.clone();
                b.g.localToWorld(p);
                return p.z > -.025;
            });
            status.textContent += ` | Pulso no near plane: ${near ? 'ALERTA' : 'não'}`;
        }
    }
    if (third && mode === 'death') {
        const left = worlds[1].actor.respawn;
        status.textContent += left > 0 ? '\nRespawn em ' + left.toFixed(2) + ' s' :
            simulated < .3 ? '\nAntes da queda' : '\nOperador de volta';
    }
    if (third && comparingDetail) {
        const gearOnly = $('camera').value === 'remote';
        const tris = worlds.map(({ visuals }) => (visuals.equipment.mesh.geometry.drawRange.count +
            (gearOnly ? 0 : visuals.operators.body.mesh.geometry.drawRange.count)) / 3);
        const level = ['completo', 'intermediário', 'distante'][worlds[1].visuals.operators.levels[0]];
        status.textContent += `\n${gearOnly ? 'Equipamento' : 'Corpo e equipamento'} · ${level} · ${tris[0]} → ${tris[1]} triângulos`;
    }
    status.textContent += '\n' + counts.join('    /    ') + ' (cena completa do laboratório)';
    $('labels').classList.toggle('single', solo);
    time.value = Math.round(elapsed / duration * 1000);
    $('clock').textContent = `${Math.round(elapsed / duration * 100)}% · ${elapsed.toFixed(2)} s`;
}
$('model-detail').onchange = $('local-glow').onchange = () => {
    sample(simulated, 0);
    draw();
};
$('operator').onchange = () => {
    worlds = variants[$('operator').value];
    models[0].setOperator?.(worlds[0].actor);
    models[1].setOperator(worlds[1].actor);
    reset();
};
function exitItem() {
    if ($('camera').value === 'item') $('camera').value = 'player';
    if ($('camera').value === 'remote') $('camera').value = 'held';
}
weapon.onchange = reset;
$('fall-direction').onchange = $('respawn').onchange = () => {
    action.value = 'death';
    action.onchange();
};
action.onchange = () => {
    exitItem();
    if (action.value === 'death' || action.value === 'extreme') {
        $('perspective').value = 'third';
        $('camera').value = 'three';
    } else if (action.value === 'cancel' || action.value === 'ads') {
        $('perspective').value = 'first';
        $('camera').value = 'player';
    }
    reset();
};
$('perspective').onchange = () => {
    exitItem();
    if ($('perspective').value === 'first' && ['held', 'face'].includes($('camera').value)) $('camera').value = 'player';
    draw();
};
$('camera').onchange = () => {
    const preset = $('camera').value;
    if (preset === 'face') {
        $('perspective').value = 'third';
        $('model-detail').value = '80';
        $('light-angle').value = '150';
        orbit = 0;
        action.value = 'idle';
        reset();
    } else if (preset === 'held' || preset === 'remote') {
        $('perspective').value = 'third';
        heldYaw = preset === 'held' ? 1.21 : 1.76;
        heldPitch = preset === 'held' ? .16 : .26;
        if (preset === 'remote') {
            action.value = 'idle';
            reset();
        } else draw();
    } else if (preset === 'item') {
        $('perspective').value = 'first';
        action.value = 'idle';
        itemYaw = .36;
        itemPitch = .32;
        reset();
    } else draw();
};
for (const id of ['debug', 'focus', 'light', 'hide-outline'])
    $(id).onchange = draw;
$('restart').onclick = () => {
    elapsed = 0;
    start();
    draw();
};
$('play').onclick = () => {
    playing = !playing;
    $('play').textContent = playing ? 'Pausar' : 'Reproduzir';
};
$('light-angle').oninput = draw;
time.oninput = () => {
    playing = false;
    $('play').textContent = 'Reproduzir';
    elapsed = duration * Number(time.value) / 1000;
    advance(elapsed);
    draw();
};
$('sniper-end').onclick = () => {
    exitItem();
    weapon.value = '2';
    action.value = 'reload';
    reset();
    playing = false;
    $('play').textContent = 'Reproduzir';
    elapsed = w.reload * .70;
    advance(elapsed);
    draw();
};
for (const type of DECAL_TYPES) {
    const panel = document.createElement('div'), label = document.createElement('div');
    label.textContent = type;
    panel.append(label);
    for (let v = 0; v < 2; v++) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = TILE;
        canvas.style.cssText = 'width:92px;display:inline-block;background:#837b70';
        const ctx = canvas.getContext('2d'), data = ctx.createImageData(TILE, TILE);
        data.data.set(decalPixels(type, v));
        ctx.putImageData(data, 0, 0);
        panel.append(canvas);
    }
    $('decal-preview').append(panel);
}
renderer.domElement.addEventListener('pointerdown', e => {
    drag = true;
    renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointerup', () => drag = false);
renderer.domElement.addEventListener('pointercancel', () => drag = false);
renderer.domElement.addEventListener('pointermove', e => {
    if (drag && $('camera').value === 'item') {
        itemYaw += e.movementX * .012;
        itemPitch = Math.max(-1.25, Math.min(1.25, itemPitch + e.movementY * .009));
        draw();
    }
    if (drag && ($('camera').value === 'held' || $('camera').value === 'remote')) {
        heldYaw += e.movementX * .012;
        heldPitch = Math.max(-1.25, Math.min(1.25, heldPitch + e.movementY * .009));
        draw();
    }
    if (drag && ($('camera').value === 'free' || $('camera').value === 'face')) {
        orbit += e.movementX * .012;
        draw();
    }
});
$('fullscreen').onclick = () => {
    if (document.fullscreenElement)
        document.exitFullscreen();
    else
        $('stage').requestFullscreen();
};
function loop(now) {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (playing) {
        elapsed += dt * Number($('speed').value);
        if (elapsed > duration) {
            elapsed = 0;
            start();
        }
        advance(elapsed);
        draw();
    }
    requestAnimationFrame(loop);
}
window.addEventListener('resize', draw);
reset();
requestAnimationFrame(loop);
