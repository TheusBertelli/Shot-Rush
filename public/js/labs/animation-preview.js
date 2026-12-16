import * as THREE from '/vendor/three.module.js';
import { ViewModel } from '../weapons/viewmodel.js';

import { BotVisuals } from '../entities/bot-visuals.js';

import { WEAPONS } from '../weapons/config.js';
import { drawTime } from '../weapons/arsenal.js';
import { DECAL_TYPES, TILE, decalPixels } from '../weapons/impact-decals.js';
const $ = id => document.getElementById(id), weapon = $('weapon'), action = $('action'), time = $('time'), status = $('status');
const reference = new URLSearchParams(location.search).get('reference');
const historical = reference === '132';
const [{ ViewModel: BaselineViewModel }, { BotVisuals: BaselineBotVisuals }] = await Promise.all([
    historical ? import('./baseline132/weapons/viewmodel.js') : import('./baseline1c/weapons/viewmodel.js'),
    historical ? import('./baseline132/entities/bot-visuals.js') :
        reference === '1c' ? import('./baseline1c/entities/bot-visuals.js') : import('./baseline1e/entities/bot-visuals.js')
]);
if (historical) {
    $('intro').textContent = 'Comparação histórica com 1.3.2. A Helios só aparece na vista atual.';
}
else if (reference === '1c') {
    $('intro').textContent = 'Compare os blocos da 1c com os modelos Vanguarda da 1g em 1ª e 3ª pessoa.';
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
    return { scene, actor, sun, visuals: new Visuals(scene, [actor]) };
};
const variants = {};
for (const [key, team, slot] of [
    ['ember', null, null], ['blue', 'blue', 3], ['red', 'red', 1], ['mint', null, 5], ['lilac', null, 3]
]) {
    variants[key] = [makeWorld(BaselineBotVisuals, team, slot), makeWorld(BotVisuals, team, slot)];
}
let worlds = variants[$('operator').value];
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
function state(t) {
    return { weapon: w, index, reloadTotal: mode === 'reload' ? w.reload : 0, drawLeft: mode === 'equip' ? Math.max(0, drawTime(w) - t) : 0, reloadLeft: mode === 'reload' ? Math.max(0, w.reload - t) : 0, attackAge: mode === 'fire' ? t : Infinity, attackVariant: 1, recoil: mode === 'fire' ? Math.exp(-15 * t) * .6 : 0 };
}
function sample(t, dt) {
    const a = state(t), glow = $('local-glow').checked ? 'local' : 'off';
    models[0].setBloomMode?.(glow);
    models[1].setBloomMode(glow);
    player.vx = mode === 'strafe' ? 4 : 0;
    player.vz = mode === 'walk' ? -2 : mode === 'run' ? -5.8 : mode === 'crouch' ? -1.6 : 0;
    for (const v of models)
        v.update(dt, a, player, false, 0, 0, 0);
    for (const { actor, visuals } of worlds) {
        actor.arsenal = a;
        actor.vx = player.vx;
        actor.vz = player.vz;
        actor.height = mode === 'crouch' ? 1.12 : 1.72;
        // Diagnostic vertical trajectory only. The same transform is applied to both rigs.
        const air = mode === 'jump' ? Math.max(0, 1 - ((t - .85) / .49) ** 2) : 0;
        actor.y = air * .52;
        actor.grounded = air === 0;
        actor.yaw = mode === 'turn' ? 2 * Math.PI * t / duration : 0;
        actor.hp = mode === 'death' && t > .3 ? 0 : mode === 'damage' && t > .4 ? 70 : 100;
        actor.respawn = actor.hp === 0 ? Math.max(.01, 2 - (t - .3)) : 0;
        if (mode === 'fire' && t < .03)
            visuals.fire(actor);
        visuals.tick(dt, null, glow);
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
    if (w.kind === 'knife' && action.value === 'reload')
        action.value = 'fire';
    action.querySelector('[value=reload]').disabled = w.kind === 'knife';
    mode = action.value;
    duration = mode === 'reload' ? w.reload + .3 : mode === 'equip' ? drawTime(w) + .3 : mode === 'inspect' ? 1.95 : mode === 'fire' ? Math.max(.8, w.interval + .2) : 2.3;
    elapsed = 0;
    start();
    draw();
}
function cameraFor(third, aspect) {
    const preset = $('camera').value, angle = preset === 'back' ? Math.PI : preset === 'side' ? Math.PI / 2 : preset === 'three' ? -.43 : preset === 'free' ? orbit : 0;
    if (third) {
        worldCamera.aspect = aspect;
        const jumping = mode === 'jump';
        const distance = Math.max(jumping ? 3.95 : 3.1, (mode === 'death' ? 5.5 : 1.85) / aspect);
        focus.y = jumping ? 1.25 : .98;
        focus.x = mode === 'death' ? (worlds[1].actor.number % 2 ? .69 : -.69) : 0;
        worldCamera.position.set(focus.x - distance * Math.sin(angle), focus.y + .52, -distance * Math.cos(angle));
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
    const excluded = new Set([model.support, model.right, model.knifeHand, model.flash]);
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
function draw() {
    const solo = $('focus').checked, third = $('perspective').value === 'third', width = Math.max(320, Math.min(1400, $('stage').clientWidth)), height = Math.max(268, Math.round(width * (solo ? .5 : .39))), half = solo ? width : Math.floor(width / 2);
    $('reference').textContent = historical ? '1.3.2 · histórica' :
        third ? (reference === '1c' ? '1.6.2-hotfix.1c · blocos' : '1.6.2-hotfix.1e · antes') :
        (reference === '1c' ? '1.6.2-hotfix.1c · blocos' : '1.6.2-hotfix.1f · antes');
    if (renderer.domElement.width !== width || renderer.domElement.height !== height)
        renderer.setSize(width, height, false);
    const m = models[1].models[index], debug = $('debug').checked && !third;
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
    const sunHex = light === 'cool' ? 0x91bcff : light === 'warm' ? 0xffc08f : 0xffe7ce;
    const sunIntensity = light === 'cool' ? 1.4 : 2.5;
    for (const world of worlds) {
        world.sun.color.setHex(sunHex);
        world.sun.intensity = sunIntensity;
    }
    for (const keyLight of viewLights) {
        if (keyLight) {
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
            renderer.render(worlds[i].scene, cameraFor(true, half / height));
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
    if (third) {
        const v = worlds[1].actor.visual;
        status.textContent = `3ª pessoa · ${mode} · erro máximo de alcance dos braços: ${(Math.max(...v.arms.map(a => a.reachError)) * 100).toFixed(2)} cm`;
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
    status.textContent += '\n' + counts.join('    /    ') + ' (cena completa do laboratório)';
    $('labels').classList.toggle('single', solo);
    time.value = Math.round(elapsed / duration * 1000);
    $('clock').textContent = `${Math.round(elapsed / duration * 100)}% · ${elapsed.toFixed(2)} s`;
}
$('local-glow').onchange = () => {
    sample(simulated, 0);
    draw();
};
$('operator').onchange = () => {
    worlds = variants[$('operator').value];
    models[1].setOperator(worlds[1].actor);
    reset();
};
weapon.onchange = action.onchange = reset;
for (const id of ['camera', 'debug', 'focus', 'perspective', 'light', 'hide-outline'])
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
time.oninput = () => {
    playing = false;
    $('play').textContent = 'Reproduzir';
    elapsed = duration * Number(time.value) / 1000;
    advance(elapsed);
    draw();
};
$('sniper-end').onclick = () => {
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
    if (drag && $('camera').value === 'free') {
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
