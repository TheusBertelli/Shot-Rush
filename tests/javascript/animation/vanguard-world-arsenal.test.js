import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { register } from 'node:module';
import * as THREE from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { WORLD_WEAPONS } from '../../../public/js/weapons/world-model.js';
import { modelKey } from '../../../public/js/models/contract.js';
import { WorldResources } from '../../../public/js/engine/world-resources.js';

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

function setup(ids, reference1h = false) {
    const scene = new THREE.Group();
    const actors = ids.map((id, i) => ({
        id: 'A' + i, number: i, team: i % 2 ? 'red' : 'blue', hp: 100, gen: 1, respawn: 0,
        x: i, y: 0, z: 0, vx: 0, vz: 0, height: 1.72, yaw: 0, pitch: 0, arsenal: state(id)
    }));
    const rig = new BotVisuals(scene, actors, { reference1h });
    rig.tick(0);
    return { scene, actors, rig, mesh: rig.equipment?.mesh };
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

test('all eleven world forms have distinct visible geometry, finite normals and one rigid weight per face', () => {
    const { rig, actors: [actor], mesh } = setup([0]);
    const g = mesh.geometry, { position, normal, color, skinIndex, skinWeight } = g.attributes;
    const hashes = new Set(), vertices = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const [index, weapon] of WEAPONS.entries()) {
        actor.arsenal = state(index);
        rig.tick(0);
        const hash = createHash('sha256');
        const inverse = actor.visual.gun.matrixWorld.clone().invert();
        const spec = WORLD_WEAPONS[modelKey(weapon)];
        let front = Infinity, rear = -Infinity;
        for (let k = 0; k < g.drawRange.count; k += 3) {
            const bone = skinIndex.getX(g.index.getX(k));
            assert.ok(mesh.skeleton.bones[bone]);
            for (let j = 0; j < 3; j++) {
                const id = g.index.getX(k+j);
                assert.equal(skinIndex.getX(id), bone);
                assert.equal(skinWeight.getX(id), 1);
                const v = vertices[j];
                assert.ok(Math.abs(v.fromBufferAttribute(normal, id).length() - 1) < 1e-5, weapon.id);
                assert.ok(v.fromBufferAttribute(color, id).toArray().every(c => c >= 0 && c <= 1));
                mesh.applyBoneTransform(id, v.fromBufferAttribute(position, id)).applyMatrix4(inverse);
                assert.ok(v.toArray().every(Number.isFinite));
                front = Math.min(front, v.z);
                rear = Math.max(rear, v.z);
                hash.update(JSON.stringify(v.toArray()));
            }
            const [a,b,c] = vertices;
            assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-16, weapon.id);
        }
        assert.ok(Math.abs(front - spec.tip[2]) < .004, weapon.id + ' effect origin');
        assert.ok(front <= spec.support && rear >= spec.support, weapon.id);
        hashes.add(hash.digest('hex'));
    }
    assert.equal(hashes.size, WEAPONS.length);
});

test('world 1i and 1h keep hands, movable pivots, effects and muzzle in step at 120 Hz', () => {
    const before = setup([0], true), now = setup([0]);
    const a = before.actors[0], b = now.actors[0];
    for (const [index, w] of WEAPONS.entries()) {
        a.arsenal = state(index);
        b.arsenal = state(index);
        const duration = w.reload || .7;
        for (let k = 0; k <= Math.ceil(duration * 120); k++) {
            const t = k / 120;
            for (const { rig, actors: [actor] } of [before, now]) {
                actor.pitch = .95 * Math.sin(t * 7);
                actor.yaw = t * 3.1;
                actor.height = 1.42 + .3 * Math.cos(t * 5);
                actor.vz = -3.7 * Math.sin(t * 4);
                actor.arsenal.reloadLeft = Math.max(0, w.reload - t);
                if (k === 0) rig.fire(actor);
                rig.tick(1/120);
            }
            const av = a.visual, bv = b.visual;
            assert.equal(av.kind, bv.kind);
            for (const side of [0, 1]) {
                assert.ok(av.arms[side].hand.position.distanceTo(bv.arms[side].hand.position) < 1e-8);
            }
            for (const slot of ['anchor', 'mechanism', 'lower']) {
                const old = av.weapons[av.kind][slot]?.node, current = bv.weapons[bv.kind][slot]?.node;
                assert.equal(!!old, !!current);
                if (!old) continue;
                assert.ok(old.position.distanceTo(current.position) < 1e-8);
                assert.ok(old.quaternion.angleTo(current.quaternion) < 1e-6);
                assert.ok(now.mesh.skeleton.bones.includes(current));
            }
            assert.deepEqual(before.rig.muzzle(a), now.rig.muzzle(b));
            for (const name of ['energy', 'flash']) {
                const old = before.rig.batches[name], current = now.rig.batches[name];
                assert.equal(current.count, old.count);
                assert.deepEqual(current.instanceMatrix.array.subarray(0, current.count*16),
                    old.instanceMatrix.array.subarray(0, old.count*16));
            }
        }
    }
});

test('visibility, reconnection, equipment replacement and shell gating reuse the same buffers', () => {
    const { rig, actors, mesh } = setup([5, 8, 6]);
    const g = mesh.geometry, attr = g.attributes.position, version = attr.version;
    const index = g.index, initial = g.drawRange.count;
    const visible = () => new Set([...index.array.subarray(0,g.drawRange.count)]
        .map(i => Math.floor(g.attributes.skinIndex.getX(i)/4)));
    assert.deepEqual(visible(), new Set([0,1,2]));
    const first = index.version;
    rig.tick(1/120);
    assert.equal(first, index.version);
    const a = actors[0].arsenal;
    let seen = false;
    for (let k = 0; k <= 120; k++) {
        a.reloadLeft = a.weapon.reload * (1 - k/120);
        rig.tick(1/120);
        const shell = actors[0].visual.motion.shell;
        assert.equal(g.drawRange.count > initial, shell);
        seen ||= shell;
    }
    assert.ok(seen);
    actors[1].connected = false;
    rig.tick(1/60);
    assert.deepEqual(visible(), new Set([0,2]));
    assert.equal(rig.batches.energy.count, 0);
    assert.equal(attr.version, version);
    actors[1].arsenal = state(7);
    actors[1].connected = true;
    rig.tick(1/60);
    assert.deepEqual(visible(), new Set([0,1,2]));
    assert.equal(rig.batches.energy.count, 0);
    assert.equal(mesh.skeleton.bones[7], actors[1].visual.gun);
    assert.equal(g.index, index);
    assert.equal(g.attributes.position, attr);
    assert.ok(attr.version > version);
    for (const actor of actors) actor.connected = false;
    rig.tick(0);
    assert.equal(g.drawRange.count, 0);
    assert.equal(mesh.visible, false);
    assert.equal(setup([]).mesh.visible, false);
});

test('eight operators stay within budget for mixed and single-item rosters including labels and outlines', () => {
    const mixed = [0,1,2,3,4,5,6,8];
    const baseline = cost(setup(mixed, true).scene);
    const current = cost(setup(mixed).scene);
    assert.ok(current.calls < baseline.calls && current.triangles < baseline.triangles);
    for (const [i, weapon] of WEAPONS.entries()) {
        const result = cost(setup(Array(8).fill(i)).scene);
        assert.ok(result.triangles <= 20000 && result.calls <= 18, weapon.id + JSON.stringify(result));
    }
});

test('equipment bone texture belongs to one roster and is released exactly once', () => {
    const { mesh, scene } = setup([6, 7, 8]);
    const next = setup([6, 7, 8]);
    assert.notEqual(mesh.geometry, next.mesh.geometry);
    assert.notEqual(mesh.material, next.mesh.material);
    mesh.skeleton.computeBoneTexture();
    mesh.skeleton.update();
    assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite));
    let drops = 0;
    mesh.skeleton.boneTexture.addEventListener('dispose', () => drops++);
    const resources = new WorldResources(scene);
    resources.dispose();
    resources.dispose();
    assert.equal(drops, 1);
    assert.equal(mesh.skeleton.boneTexture, null);
    assert.ok(next.mesh.visible);
    new WorldResources(next.scene).dispose();
});
