import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as THREE from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { actorPixels, modelDetail, FULL, MEDIUM, DISTANT } from '../../../public/js/models/model-detail.js';

const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === '/vendor/three.module.js' ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
const { BotVisuals } = await import('../../../public/js/entities/bot-visuals.js');
const ctx = { fillRect() {}, clearRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

function state(index) {
    const weapon = WEAPONS[index];
    return { weapon, index, attackAge: Infinity, attackVariant: 1, reloadLeft: 0,
        reloadTotal: weapon.reload, drawLeft: 0, recoil: 0 };
}

function setup(ids, ffa = false) {
    const scene = new THREE.Group();
    const actors = ids.map((id, i) => ({
        id: 'A' + i, number: i, color: i, team: ffa ? null : i % 2 ? 'red' : 'blue', hp: 100, gen: 1, respawn: 0,
        x: i, y: 0, z: -10, vx: 0, vz: 0, height: 1.72, yaw: 0, pitch: 0, arsenal: state(id)
    }));
    const rig = new BotVisuals(scene, actors);
    rig.tick(0);
    const camera = new THREE.PerspectiveCamera(90, 16/9, .025, 156);
    camera.position.y = .86;
    camera.updateMatrixWorld();
    // Isolate geometry savings by keeping all labels and outlines enabled.
    const step = (distance, height = 768) => {
        if (distance) for (const a of actors) a.z = -distance;
        rig.tick(1/120, null, false, camera, height);
    };
    return { scene, actors, rig, camera, step };
}

function cost(scene) {
    let triangles = 0, calls = 0;
    scene.traverseVisible(o => {
        const g = o.geometry, n = o.isInstancedMesh ? o.count : 1;
        if (!g || !n || !g.drawRange.count) return;
        triangles += n * Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count) / 3;
        calls += Array.isArray(o.material) ? g.groups.length : 1;
    });
    return { triangles, calls };
}

const mixed = [0,1,2,3,4,5,6,8];

test('detail hysteresis avoids oscillations in both directions and recovers in one frame', () => {
    let level = FULL;
    for (const [pixels, expected] of [
        [52, FULL], [51, MEDIUM], [59, MEDIUM], [26, MEDIUM], [25, DISTANT],
        [30, DISTANT], [31, MEDIUM], [60, FULL], [18, DISTANT], [90, FULL]
    ]) {
        level = modelDetail(pixels, level);
        assert.equal(level, expected);
    }
    for (const invalid of [0, -1, NaN, undefined]) assert.equal(modelDetail(invalid, DISTANT), FULL);
});

test('projected standing height uses lens and effective buffer, independently of stride or crouch', () => {
    const { actors: [a], camera, rig, step } = setup([2]);
    const levels = rig.operators.levels;
    step(16);
    assert.equal(levels[0], MEDIUM);
    const height = actorPixels(camera, 768, a);
    a.x = 5;
    a.height = 1.12;
    assert.equal(actorPixels(camera, 768, a), height);
    step(16, 1152);
    assert.equal(levels[0], FULL);
    step(32);
    assert.equal(levels[0], DISTANT);
    camera.fov = 30;
    camera.updateProjectionMatrix();
    step(32);
    assert.equal(levels[0], FULL);
    camera.fov = 90;
    camera.updateProjectionMatrix();
    step(32);
    step(32, 0);
    assert.equal(levels[0], FULL);
});

function rigidFaces(mesh) {
    const { index, drawRange, attributes: { skinIndex, position, normal } } = mesh.geometry;
    assert.ok(drawRange.count && drawRange.count <= index.count && drawRange.count % 3 === 0);
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone();
    for (let i = 0; i < drawRange.count; i += 3) {
        const x = index.getX(i), y = index.getX(i+1), z = index.getX(i+2);
        assert.equal(skinIndex.getX(x), skinIndex.getX(y));
        assert.equal(skinIndex.getX(x), skinIndex.getX(z));
        a.fromBufferAttribute(position, x);
        b.fromBufferAttribute(position, y).sub(a);
        c.fromBufferAttribute(position, z).sub(a);
        assert.ok(b.cross(c).lengthSq() > 0);
        for (const j of [x,y,z]) assert.ok(a.fromBufferAttribute(normal,j).lengthSq() > .99);
    }
}

test('all nine held forms keep rigid faces and return byte-for-byte to full detail', () => {
    for (const [id, weapon] of WEAPONS.entries()) {
        const { rig, step } = setup([id]);
        const layers = [rig.operators.body.mesh, rig.equipment.mesh];
        const outline = rig.operators.outline.mesh.geometry.index;
        const original = layers.map(mesh => {
            const g = mesh.geometry;
            return { g, index: g.index, version: g.attributes.position.version,
                data: g.index.array.slice(0, g.drawRange.count), material: mesh.material };
        });
        const outlineVersion = outline.version;
        let previous = original.map(o => o.data.length);
        for (const distance of [18, 32, 10]) {
            step(distance);
            for (const [i, mesh] of layers.entries()) {
                const o = original[i], g = mesh.geometry;
                assert.equal(mesh.material, o.material);
                assert.equal(g, o.g);
                assert.equal(g.index, o.index);
                assert.equal(g.attributes.position.version, o.version);
                if (distance === 10) assert.deepEqual(g.index.array.slice(0, g.drawRange.count), o.data);
                else assert.ok(g.drawRange.count < previous[i], weapon.id);
                previous[i] = g.drawRange.count;
                rigidFaces(mesh);
            }
            const versions = layers.map(m => m.geometry.index.version);
            step(distance);
            assert.deepEqual(layers.map(m => m.geometry.index.version), versions);
            assert.equal(outline.version, outlineVersion);
        }
    }
});

test('eight mixed operators retain labels, outlines and budget in FFA and TDM', t => {
    for (const ffa of [true, false]) {
        const { scene, actors, rig, step } = setup(mixed, ffa);
        let previous = Infinity;
        const baseline = cost(scene);
        for (const d of [10, 18, 32]) {
            step(d);
            const { triangles, calls } = cost(scene);
            t.diagnostic(JSON.stringify({ ffa, d, triangles, calls }));
            assert.ok(triangles <= 20000 && triangles < previous && calls <= 18);
            assert.equal(calls, baseline.calls);
            assert.ok(actors.every(a => a.visual.label.visible));
            assert.ok(rig.operators.visible.every(x => x === 3));
            previous = triangles;
        }
    }
});

test('mixed distances, culling, reconnect and spawn use the correct slots, including at rest after death', () => {
    const { actors, rig, step } = setup([0,2,8]);
    const [a,b,c] = actors;
    b.z = -18;
    c.z = -32;
    step();
    assert.deepEqual([...rig.operators.levels], [FULL, MEDIUM, DISTANT]);
    const owners = () => {
        const g = rig.equipment.mesh.geometry;
        return [...new Set(Array.from(g.index.array.subarray(0,g.drawRange.count),
            i => Math.floor(g.attributes.skinIndex.getX(i) / 4)))];
    };
    assert.deepEqual(owners(), [0,1,2]);
    a.x = 100;
    c.connected = false;
    step();
    assert.deepEqual(owners(), [1]);
    c.connected = true;
    c.z = -12;
    c.arsenal = state(7);
    step();
    assert.equal(rig.operators.levels[2], FULL);
    assert.deepEqual(owners(), [1,2]);
    b.hp = 0;
    b.respawn = 1;
    for (let i=0; i<65; i++) step();
    b.z = -32;
    step();
    assert.equal(rig.operators.levels[1], DISTANT);
    b.hp = 100;
    b.gen++;
    b.z = -12;
    step();
    assert.equal(rig.operators.levels[1], FULL);
    rigidFaces(rig.equipment.mesh);
});

test('M870 shell follows the animated insert across simultaneous detail switches', () => {
    const { rig, actors: [a], step } = setup([5]);
    const distances = [10,18,32], g = rig.equipment.mesh.geometry;
    const base = distances.map(d => { step(d); return g.drawRange.count; });
    const seen = new Set();
    for (let k = 0; k <= 120; k++) {
        const level = k % distances.length;
        a.arsenal.reloadLeft = a.arsenal.weapon.reload * (1 - k/120);
        step(distances[level]);
        assert.equal(g.drawRange.count > base[level], a.visual.motion.shell);
        if (a.visual.motion.shell) seen.add(level);
    }
    assert.equal(seen.size, 3);
});
