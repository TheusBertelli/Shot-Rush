import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as THREE from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { finish } from '../../../public/js/models/arsenal-profile.js';
import { cameraTile, dressMaterial, packSurface } from '../../../public/js/models/vanguard-surfaces.js';
import { WorldResources } from '../../../public/js/engine/world-resources.js';

const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === "/vendor/three.module.js" ? ${JSON.stringify(vendor)} : id, context);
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

const { ViewModel } = await import('../../../public/js/weapons/viewmodel.js');
const player = { vx: 0, vz: 0, yaw: 0, grounded: true };

function equip(view, index) {
    view.update(1/120, state(index), player, false, 0, 0, 0);
    const meshes = [];
    view.models[index].g.traverse(o => { if (o.isMesh) meshes.push(o); });
    return meshes;
}

function sameGeometry(now, before) {
    assert.deepEqual(now.index?.array, before.index?.array);
    assert.deepEqual(now.drawRange, before.drawRange);
    for (const [name, attr] of Object.entries(before.attributes)) {
        assert.deepEqual(now.attributes[name].array, attr.array, name);
    }
    assert.equal(before.attributes.afSurface, undefined);
    const f = now.attributes.afSurface;
    assert.ok(f.array instanceof Uint8Array && !f.normalized);
    assert.equal(f.itemSize, 4);
    assert.equal(f.count, now.attributes.position.count);
    const limit = Math.min(now.drawRange.count, now.index?.count ?? f.count);
    for (let i = 0; i < limit; i++) {
        const j = now.index?.getX(i) ?? i;
        assert.ok(f.getX(j) > 0 && f.getZ(j) > 0 && f.getW(j) <= 4);
        const start = i - i % 3;
        assert.equal(f.getW(j), f.getW(now.index?.getX(start) ?? start), 'one pattern per face');
    }
}

test('nine first-person models keep 1i geometry and only dress lit surfaces', () => {
    const now = new ViewModel(), before = new ViewModel({ reference1i: true });
    for (const [i, w] of WEAPONS.entries()) {
        const meshes = equip(now, i), old = equip(before, i);
        assert.equal(meshes.length, old.length, w.id);
        let body = 0;
        for (const [j, mesh] of meshes.entries()) {
            assert.equal(mesh.name, old[j].name);
            if (mesh.material.isMeshStandardMaterial) {
                sameGeometry(mesh.geometry, old[j].geometry);
                assert.equal(mesh.material.afTile, now.armRig.tile);
                if (mesh.name.endsWith('-body')) body++;
            } else {
                assert.equal(mesh.geometry.attributes.afSurface, undefined);
                assert.equal(mesh.material.afTile, undefined);
            }
        }
        assert.equal(body, 1, w.id);
    }
});

test('cloth, steel, wood, lenses and rubber have distinct linear responses and stable team markers', () => {
    const colors = [finish.textile, finish.steel, finish.walnut, 0x244360, finish.rubber, finish.steel];
    const color = new THREE.Float32BufferAttribute(colors.flatMap(c => new THREE.Color(c).toArray()), 3);
    const normal = new THREE.Float32BufferAttribute(colors.flatMap(() => [1, 0, 0]), 3);
    const position = new THREE.Float32BufferAttribute(colors.flatMap(() => [0, 0, 0]), 3);
    const a = packSurface({ position, normal, color }, 'body', 'rifle', ['shirt', null, null, null, null, 'accent']);
    assert.deepEqual(colors.map((_, i) => a[i*4 + 3]), [1, 2, 3, 0, 4, 0]);
    assert.ok(a[12] < a[4] && a[4] < a[8] && a[8] < a[0]);
    assert.ok(a[5] > 128 && a[1] === 0 && a[9] === 0 && a[17] === 0);
    assert.equal(a[22], 128);
});

test('team changes rebind finished collars and sleeves without replacing the shared camera texture', () => {
    const v = new ViewModel(), rig = v.armRig, tile = rig.tile;
    for (const i of WEAPONS.keys()) equip(v, i);
    for (const actor of [{ team: 'blue' }, { team: 'red' }, { color: 0 }, { color: 5 }, null]) {
        v.setOperator(actor);
        assert.equal(v.setOperator(actor), false);
        for (const arm of rig.armBindings) {
            for (const part of [arm.lower, arm.cuff]) {
                assert.ok(part.geometry.attributes.afSurface);
                assert.equal(part.material.afTile, tile);
            }
        }
    }
    const resources = new WorldResources(v.scene);
    assert.ok(resources.textures.has(tile));
    let disposed = 0;
    tile.addEventListener('dispose', () => disposed++);
    resources.dispose();
    resources.dispose();
    assert.equal(disposed, 1);
});

test('each camera owns a deterministic linear RGBA tile with mipmaps and four varying channels', () => {
    const a = cameraTile(), b = cameraTile();
    assert.notEqual(a.image.data.buffer, b.image.data.buffer);
    assert.deepEqual(a.image.data, b.image.data);
    assert.equal(a.colorSpace, THREE.NoColorSpace);
    assert.equal(a.image.data.length, 128 * 128 * 4);
    assert.equal(a.minFilter, THREE.LinearMipmapLinearFilter);
    assert.equal(a.generateMipmaps, true);
    for (let channel = 0; channel < 4; channel++) {
        const values = a.image.data.filter((_, i) => i % 4 === channel);
        const mean = values.reduce((n, v) => n + v, 0) / values.length;
        assert.ok(Math.abs(mean - 128) < 5 && new Set(values).size > 60);
    }
});

test('remote finish updates only on weapon changes and excludes outlines, energy and flash', () => {
    function setup(reference1i) {
        const scene = new THREE.Group();
        const actor = { id: 'A', number: 0, team: 'blue', hp: 100, gen: 1, respawn: 0,
            x: 0, y: 0, z: 0, vx: 0, vz: 0, height: 1.72, yaw: 0, pitch: 0, arsenal: state(0) };
        const rig = new BotVisuals(scene, [actor], { reference1i });
        rig.tick(0);
        return { scene, actor, rig, body: rig.operators.body.mesh, item: rig.equipment.mesh };
    }
    const now = setup(false), old = setup(true);
    sameGeometry(now.body.geometry, old.body.geometry);
    const attr = now.item.geometry.attributes.afSurface;
    for (const i of WEAPONS.keys()) {
        for (const { rig, actor } of [now, old]) {
            actor.arsenal = state(i);
            rig.tick(0);
        }
        sameGeometry(now.item.geometry, old.item.geometry);
        const rev = attr.version;
        now.rig.tick(1/120);
        assert.equal(now.item.geometry.attributes.afSurface, attr);
        assert.equal(rev, attr.version);
        assert.equal(rev, i + 1);
        assert.equal(now.body.geometry.attributes.afSurface.version, 0);
    }
    now.scene.traverse(o => {
        if (!o.isMesh) return;
        assert.equal(o.material.afTile, undefined);
        if (o !== now.body && o !== now.item) assert.equal(o.geometry.attributes.afSurface, undefined);
    });
});

test('r160 standard shader hooks keep camera and skinned programs separate', () => {
    const tile = cameraTile(), keys = new Set();
    for (const texture of [tile, null]) {
        const m = dressMaterial(new THREE.MeshStandardMaterial({ vertexColors: true }), texture);
        const shader = { ...THREE.ShaderLib.standard, uniforms: {} };
        m.onBeforeCompile(shader);
        keys.add(m.customProgramCacheKey());
        assert.match(shader.vertexShader, /vAfFinish = afSurface/);
        assert.match(shader.vertexShader, /#include <skinning_vertex>/);
        assert.match(shader.fragmentShader, /diffuseColor.rgb \*= vAfFinish.z/);
        assert.match(shader.fragmentShader, /roughnessFactor = .*vAfFinish.x/);
        assert.match(shader.fragmentShader, /metalnessFactor = vAfFinish.y/);
        assert.equal(shader.uniforms.afTile?.value ?? null, texture);
        assert.equal(shader.fragmentShader.includes('afTile'), !!texture);
        assert.equal(shader.vertexShader.includes('vAfUV'), !!texture);
    }
    assert.equal(keys.size, 2);
});
