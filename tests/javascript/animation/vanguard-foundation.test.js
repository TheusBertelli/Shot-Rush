import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createHash } from 'node:crypto';
import * as THREE from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { WORLD_WEAPONS } from '../../../public/js/weapons/world-model.js';
import { WorldResources } from '../../../public/js/engine/world-resources.js';
import { OPERATOR_CAPACITY, modelKey } from '../../../public/js/models/contract.js';
import { ProfileGeometry } from '../../../public/js/models/profile-geometry.js';
import { vanguardStudy } from '../../../public/js/labs/vanguard-study.js';
import { corePose } from '../../../public/js/entities/character-pose.js';

// Resolve only the browser's absolute Three.js specifier. Exercise the real CPU geometry.
const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === '/vendor/three.module.js' ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
const { ViewModel } = await import('../../../public/js/weapons/viewmodel.js');
const { BotVisuals } = await import('../../../public/js/entities/bot-visuals.js');
const { ViewModel: OldView } = await import('../../../public/js/labs/baseline1c/weapons/viewmodel.js');
const { BotVisuals: OldActors } = await import('../../../public/js/labs/baseline1c/entities/bot-visuals.js');

const player = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, height: 1.72, grounded: true };
const ctx = {
    fillRect() {}, clearRect() {}, fillText() {},
    createRadialGradient() { return { addColorStop() {} }; }
};
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

function signature(root, skip = null, keep = null) {
    const hash = createHash('sha256');
    root.updateMatrixWorld(true);
    function visit(node) {
        if (!node.visible) return;
        if (skip?.has(node)) {
            if (keep && keep.parent === node) visit(keep);
            return;
        }
        if (node.geometry) {
            const geometry = node.geometry;
            hash.update(JSON.stringify([node.matrixWorld.elements, geometry.groups, node.count]));
            for (const part of [geometry.index, ...Object.values(geometry.attributes)]) {
                if (part) hash.update(part.array);
            }
            if (node.isInstancedMesh) {
                hash.update(node.instanceMatrix.array.subarray(0, node.count * 16));
                if (node.instanceColor) hash.update(node.instanceColor.array.subarray(0, node.count * 3));
            }
            for (const m of [node.material].flat()) {
                hash.update(JSON.stringify([m.type, m.color, m.emissive, m.roughness, m.metalness, m.side]));
            }
        }
        for (const child of node.children) visit(child);
    }
    visit(root);
    return hash.digest('hex');
}

function pair(View, Actors, options) {
    const scene = new THREE.Group();
    const actor = { ...player, hp: 100, id: 'A', team: 'blue', number: 0, gen: 1 };
    const visuals = new Actors(scene, [actor], { reference1h: true, reference1j: true });
    const view = new View(options);
    return (a, height) => {
        actor.arsenal = a;
        actor.height = height;
        visuals.tick(1 / 60);
        view.update(1 / 60, a, player, false, 0, 0, 0);
        const parts = (actor.visual.pieces?.length ?? 0) + actor.visual.weapons[actor.visual.kind].length;
        assert.ok(parts <= OPERATOR_CAPACITY);
        const equipment = ['matte', 'metal', 'round', 'energy', 'flash'].map(key => signature(visuals.batches[key]));
        const m = view.models[a.index];
        const limbNodes = new Set([
            m.support, m.right, m.knifeHand,
            ...(m.arms ?? []).flatMap(arm => [arm.upper, arm.lower, arm.cuff])
        ].filter(Boolean));
        return [signature(m.g, limbNodes, m.magazine), equipment, visuals.muzzle(actor)];
    };
}

test('1g and 1h comparisons preserve 1c remote equipment for all nine IDs and the historical camera hashes', () => {
    const before = pair(OldView, OldActors);
    const preserved = pair(ViewModel, BotVisuals, { reference1g: true, reference1j: true });
    const now = pair(ViewModel, BotVisuals);
    assert.equal(WEAPONS.length, 11);
    assert.equal(new Set(WEAPONS.map(modelKey)).size, WEAPONS.length);
    // The frozen 1c reference predates the two additions.
    for (const [index, weapon] of WEAPONS.slice(0, 9).entries()) {
        assert.ok(WORLD_WEAPONS[modelKey(weapon)]);
        for (const phase of [0, .2, .5, .85, 1]) {
            const a = { index, weapon, reloadLeft: weapon.reload * (1 - phase), reloadTotal: weapon.reload,
                attackAge: Infinity, drawLeft: 0, attackVariant: 1, recoil: 0 };
            const height = 1.72 - .60 * phase;
            const historical = before(a, height);
            assert.deepEqual(preserved(a, height), historical, weapon.id + ' 1g ' + phase);
            const current = now(a, height);
            assert.deepEqual(current.slice(1), historical.slice(1), weapon.id + ' remote ' + phase);
            assert.notEqual(current[0], historical[0], weapon.id + ' new camera form ' + phase);
        }
    }
});

test('Helios uses named shape variants independent of the shared gameplay class', () => {
    const helios = WEAPONS.find(w => w.id === 'laser');
    assert.equal(helios.kind, 'rifle');
    const parts = WORLD_WEAPONS[modelKey(helios)].parts;
    assert.deepEqual(parts.filter(d => d.profile).map(d => d.profile), ['chassis', 'rim']);
});

test('the study has finite normals, matching identification variants and bounded head anchors', () => {
    const variants = [{ team: 'blue' }, { team: 'red' }, { colorIndex: 4 }, { colorIndex: 3 }, { colorIndex: 5 }];
    const forms = new Set(), colors = new Set();
    for (const actor of variants) {
        const group = vanguardStudy(actor);
        const head = group.getObjectByName('head');
        const chest = group.getObjectByName('chest');
        assert.equal(head.position.y, corePose(1.72).headY);
        assert.equal(chest.position.y, corePose(1.72).torsoY);
        const extents = new THREE.Box3().setFromObject(head);
        extents.translate(head.position.clone().negate());
        assert.ok(extents.min.toArray().every(n => n >= -.17001));
        assert.ok(extents.max.toArray().every(n => n <= .17001));
        const shape = createHash('sha256'), palette = createHash('sha256');
        let triangles = 0;
        group.traverse(mesh => {
            if (!mesh.isMesh) return;
            const geo = mesh.geometry;
            const { position, normal, color } = geo.attributes;
            assert.equal(position.count, normal.count);
            assert.equal(position.count, color.count);
            assert.ok(position.array.every(Number.isFinite));
            assert.ok(color.array.every(Number.isFinite));
            for (let i = 0; i < normal.count; i++) {
                const len = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
                assert.ok(Math.abs(len - 1) < 1e-5, mesh.name);
            }
            triangles += (geo.index?.count ?? position.count) / 3;
            shape.update(position.array);
            if (geo.index) shape.update(geo.index.array);
            palette.update(color.array);
        });
        assert.equal(triangles, 2330);
        forms.add(shape.digest('hex'));
        colors.add(palette.digest('hex'));
        new WorldResources(group).dispose();
    }
    assert.equal(forms.size, 1);
    assert.equal(colors.size, variants.length);
});

test('study resources are scoped to the preview and released once on palette change', () => {
    const old = new WorldResources(vanguardStudy({ team: 'red' }));
    const other = new WorldResources(vanguardStudy({ team: 'blue' }));
    assert.equal(old.geometries.size, 7);
    assert.equal(old.materials.size, 4);
    let released = 0;
    for (const item of [...old.geometries, ...old.materials]) {
        assert.ok(!other.geometries.has(item) && !other.materials.has(item));
        item.addEventListener('dispose', () => released++);
    }
    old.dispose();
    old.dispose();
    assert.equal(released, 11);
    other.dispose();
});

test('profile builder rejects invalid cross sections and zero thickness', () => {
    const batch = new ProfileGeometry();
    const front = [[0, 0, 0], [1, 0, 0], [1, 1, 0]];
    assert.throws(() => batch.loft(0, [front, front.slice(1)]), RangeError);
    assert.throws(() => batch.panel(0, front, [0, 0, 0]), RangeError);
    assert.throws(() => batch.panel(0, front, [0, 0, 1], 1), RangeError);
});
