// Static submission counts only. No WebGL context, frame timings or occlusion test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import * as THREE from '../../public/vendor/three.module.js';
import { WEAPONS } from '../../public/js/weapons/config.js';
import { RULES } from '../../public/js/engine/movement-rules.js';

const vendor = new URL('../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === '/vendor/three.module.js' ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
const { BotVisuals } = await import('../../public/js/entities/bot-visuals.js');
const { ViewModel } = await import('../../public/js/weapons/viewmodel.js');
const ctx = { fillRect() {}, clearRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

function arsenal(index) {
    const weapon = WEAPONS[index];
    return { weapon, index, attackAge: Infinity, attackVariant: 1, reloadLeft: 0,
        reloadTotal: weapon.reload, drawLeft: 0, recoil: 0 };
}

function cost(root, frustum = null) {
    let triangles = 0, calls = 0;
    root.traverseVisible(o => {
        const g = o.geometry, instances = o.isInstancedMesh ? o.count : 1;
        if (!g || !instances || !g.drawRange.count) return;
        if (frustum && o.frustumCulled && !frustum.intersectsObject(o)) return;
        triangles += instances * Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count) / 3;
        calls += Array.isArray(o.material) ? g.groups.length : 1;
    });
    return { triangles, calls };
}

const view = new ViewModel();
view.camera.aspect = 16/9;
view.camera.updateProjectionMatrix();
view.camera.updateMatrixWorld();
const lens = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(view.camera.projectionMatrix, view.camera.matrixWorldInverse));
const items = WEAPONS.map(({ id }, i) => {
    view.update(1/120, arsenal(i), { vx: 0, vz: 0, yaw: 0, grounded: true }, false, 0, 0, 0);
    const root = view.models[i].g;
    root.updateMatrixWorld(true);
    const result = cost(root, lens);
    assert.ok(result.triangles > 0 && result.triangles <= 3000 && result.calls <= 18, id);
    return { id, ...result };
});
console.table(items);

const equipment = [0,1,2,3,4,5,6,8];
function sample(map, height) {
    const scene = new THREE.Group();
    const actors = equipment.map((index, i) => ({
        ...map.spawns[i], number: i, id: 'BOT' + i, hp: 100, gen: 1, respawn: 0,
        vx: 0, vz: 0, height: RULES.height, pitch: 0, arsenal: arsenal(index)
    }));
    const rig = new BotVisuals(scene, actors);
    const camera = new THREE.PerspectiveCamera(90, 1366/768, .025, 156);
    let frames = 0, full = 0, adaptive = 0, peakCalls = 0;
    const counts = [0,0,0];
    // Look around from each unoccupied spawn. Keep the two series independent
    // so that full-detail comparisons do not reset the hysteresis on each turn.
    for (const origin of map.spawns.slice(8)) {
        camera.position.set(origin.x, origin.y + RULES.height - RULES.eyeOffset, origin.z);
        const reference = [];
        for (const pixels of [0, height]) {
            rig.operators.levels.fill(0);
            for (let k = 0; k < 24; k++) {
                camera.rotation.y = k * Math.PI / 12;
                camera.updateMatrixWorld();
                rig.tick(0, origin, false, camera, pixels);
                const result = cost(scene);
                if (!pixels) {
                    reference.push(result);
                    full += result.triangles;
                    continue;
                }
                assert.equal(result.calls, reference[k].calls);
                assert.ok(result.triangles <= reference[k].triangles && result.triangles <= 20000);
                assert.ok(result.calls <= 18);
                peakCalls = Math.max(peakCalls, result.calls);
                adaptive += result.triangles;
                frames++;
                for (let i = 0; i < actors.length; i++) {
                    if (rig.operators.visible[i]) counts[rig.operators.levels[i]]++;
                }
            }
        }
    }
    assert.ok(frames > 0 && adaptive < full);
    return { map: map.id, height, frames, full, adaptive, peakCalls, counts: counts.join('/') };
}
const samples = [];
for (const id of ['foundry', 'metro']) {
    const file = new URL(`../../public/data/maps/${id}-ffa.json`, import.meta.url);
    const map = JSON.parse(readFileSync(file, 'utf8'));
    for (const height of [768,1152]) samples.push(sample(map, height));
}
console.table(samples);
