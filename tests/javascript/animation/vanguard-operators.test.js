import { OPERATOR_ARM } from '../../../public/js/models/contract.js';
import { LEG } from '../../../public/js/entities/leg-pose.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as THREE from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { corePose } from '../../../public/js/entities/character-pose.js';
import { FFA_COLORS } from '../../../public/js/entities/solo.js';
import { WorldResources } from '../../../public/js/engine/world-resources.js';
import { matchesVisualRoster } from '../../../public/js/network/visual-roster.js';

const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === '/vendor/three.module.js' ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
const { BotVisuals, operatorPalette } = await import('../../../public/js/entities/bot-visuals.js');
const ctx = {
    fillRect() {}, clearRect() {}, fillText() {},
    createRadialGradient() { return { addColorStop() {} }; }
};
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

function setup(indices = [6], teams = []) {
    const scene = new THREE.Group();
    const actors = indices.map((index, i) => ({
        x: i, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, hp: 100, height: 1.72,
        team: teams[i], number: i, colorIndex: i, id: 'P' + i, gen: 1, respawn: 0,
        arsenal: { index, weapon: WEAPONS[index], drawLeft: 0, reloadLeft: 0, attackAge: Infinity, recoil: 0 }
    }));
    const rig = new BotVisuals(scene, actors);
    rig.tick(0);
    const { body, outline } = rig.operators;
    return { scene, actors, rig, body, outline, mesh: body.mesh };
}

test('operator has finite rigid bindings, no degenerate faces and a bounded helmet', () => {
    const { actors: [actor], mesh, outline } = setup();
    assert.equal(mesh.skeleton, outline.mesh.skeleton);
    assert.equal(mesh.skeleton.bones.length, 17);
    for (const layer of [mesh, outline.mesh]) {
        const { position, color, skinIndex, skinWeight, normal } = layer.geometry.attributes;
        const index = layer.geometry.index;
        let helmet = 0;
        for (let i = 0; i < position.count; i++) {
            const pivot = mesh.skeleton.bones[skinIndex.getX(i)];
            assert.ok(pivot);
            assert.equal(skinWeight.getX(i), 1);
            const point = new THREE.Vector3().fromBufferAttribute(position, i);
            if (normal) assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(normal, i).length() - 1) < 1e-6);
            if (pivot === actor.visual.helmet && layer === mesh) {
                helmet++;
                assert.ok(point.toArray().every(x => Math.abs(x) <= .170001));
            }
            const expected = point.clone().applyMatrix4(pivot.matrixWorld);
            assert.ok(layer.applyBoneTransform(i, point).distanceTo(expected) < 1e-6);
        }
        if (layer === mesh) assert.ok(helmet > 100);
        assert.ok(color.array.every(x => Number.isFinite(x) && x >= 0 && x <= 1));
        for (let i = 0; i < index.count; i += 3) {
            const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2);
            assert.equal(skinIndex.getX(a), skinIndex.getX(b));
            assert.equal(skinIndex.getX(b), skinIndex.getX(c));
            assert.ok(a !== b && a !== c && b !== c);
        }
    }
});

test('nine FFA slots and both teams use the same silhouette and distinct identification', () => {
    const { actors, body, mesh } = setup(FFA_COLORS.map(() => 6));
    assert.deepEqual(actors.map(a => a.visual.team), FFA_COLORS);
    assert.equal(new Set(actors.map(a => a.visual.palette.variant)).size, 3);
    assert.equal(operatorPalette({ team: 'blue' }).accent, '#68b8f0');
    assert.equal(operatorPalette({ team: 'red' }).accent, '#ef716d');
    const { position, color } = mesh.geometry.attributes;
    for (const [i, list] of body.indices.entries()) {
        const accent = new THREE.Color(actors[i].visual.team);
        let count = 0;
        assert.equal(list.length, body.indices[0].length);
        for (const [j, k] of list.entries()) {
            for (let axis = 0; axis < 3; axis++)
                assert.equal(position.array[k*3 + axis], position.array[body.indices[0][j]*3 + axis]);
            if (Math.abs(color.getX(k) - accent.r) + Math.abs(color.getY(k) - accent.g) +
                Math.abs(color.getZ(k) - accent.b) < 1e-6) count++;
        }
        assert.ok(count > 100 && count < list.length / 3);
    }
});

test('rig follows height, airborne motion, landing, turns, crouch, respawn and all nine equipment poses', () => {
    const { actors: [a], rig, mesh } = setup();
    const v = a.visual, g = mesh.geometry;
    const byPivot = new Map();
    for (let i = 0; i < g.attributes.position.count; i++) {
        const joint = mesh.skeleton.bones[g.attributes.skinIndex.getX(i)];
        if (!byPivot.has(joint)) byPivot.set(joint, []);
        byPivot.get(joint).push(i);
    }
    const point = new THREE.Vector3();
    function extent(joint) {
        let min = Infinity, max = -Infinity;
        for (const i of byPivot.get(joint)) {
            mesh.applyBoneTransform(i, point.fromBufferAttribute(g.attributes.position, i));
            min = Math.min(point.y, min);
            max = Math.max(point.y, max);
        }
        return { min, max };
    }
    for (const [index, weapon] of WEAPONS.entries()) {
        Object.assign(a.arsenal, { index, weapon });
        for (let i = 0; i <= 120; i++) {
            const t = i / 120;
            a.height = 1.72 - .6 * Math.sin(t*Math.PI);
            a.vz = -5.8 * Math.cos(2*Math.PI*t);
            a.vx = 2 * Math.sin(Math.PI*t);
            a.yaw = Math.PI*t;
            a.pitch = Math.sin(6*t) * 1.2;
            a.y = Math.max(0, .6 - 5 * (t-.4)**2);
            a.arsenal.reloadLeft = weapon.reload * (1 - t);
            rig.tick(1/120);
            assert.equal(v.head.position.y, corePose(a.height).headY);
            assert.equal(v.chest.position.y, corePose(a.height).torsoY);
            const neck = extent(v.neck);
            assert.ok(neck.max > extent(v.helmet).min && neck.min < extent(v.shell).max);
            for (const l of v.legs) {
                assert.ok(l.joint.z <= (l.hip.position.z + l.end.z) / 2 + 1e-7);
                assert.ok(Math.abs(l.hip.position.distanceTo(l.joint) - LEG) < 1e-6);
            }
            for (const arm of v.arms) {
                assert.ok(arm.reachError < 1e-6);
                const socket = arm.shoulder.clone().applyQuaternion(v.shell.quaternion);
                assert.ok(socket.distanceTo(arm.start) <= OPERATOR_ARM.clavicle + 1e-7);
                assert.ok(arm.hand.position.distanceTo(arm.grip) < 1e-6);
            }
        }
    }
    a.hp = 0;
    a.respawn = 1.5;
    rig.tick(.01);
    assert.ok(mesh.visible && Math.abs(v.body.rotation.z) > 1.5);
    a.respawn = 0;
    rig.tick(.01);
    assert.ok(!mesh.visible);
    Object.assign(a, { hp: 100, gen: 2, height: 1.72, vx: 0, vz: 0, y: 0 });
    rig.tick(0);
    assert.equal(v.body.rotation.z, 0);
    assert.ok(mesh.visible && v.label.visible);
});

test('visibility changes reuse indices and exclude the correct actors, including after reconnect', () => {
    const { actors, rig, body, mesh, outline } = setup([2, 1, 0]);
    const g = mesh.geometry, index = g.index, version = index.version;
    const observer = { x: 0, z: 0 };
    rig.tick(1/60, observer);
    assert.equal(index.version, version);
    actors[1].connected = false;
    actors[2].x = 48;
    rig.tick(1/60, observer);
    assert.equal(g.index, index);
    assert.equal(g.drawRange.count, body.indices[0].length * 2);
    assert.deepEqual(index.array.slice(body.indices[0].length, g.drawRange.count), body.indices[2]);
    assert.equal(outline.mesh.geometry.drawRange.count, outline.indices[0].length);
    actors[1].connected = true;
    rig.tick(1/60, observer);
    assert.equal(g.drawRange.count, index.count);
    assert.equal(outline.mesh.geometry.drawRange.count, outline.indices[0].length * 2);
    assert.equal(setup([]).mesh.visible, false);
});

test('mixed eight-operator reference stays in the triangle and draw budgets at rest', () => {
    const { scene, mesh, outline } = setup([0,1,2,3,4,5,6,8]);
    let draws = 0, triangles = 0;
    scene.traverseVisible(o => {
        if (!o.geometry) return;
        const instances = o.isInstancedMesh ? o.count : 1;
        if (!instances) return;
        const g = o.geometry;
        draws++;
        triangles += instances * Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count) / 3;
    });
    assert.equal(mesh.geometry.drawRange.count / 24, 1063);
    assert.equal(outline.mesh.geometry.drawRange.count / 24, 880);
    assert.ok(draws <= 18 && triangles <= 20000, draws + ' / ' + triangles);
});

test('one bone texture belongs exclusively to the roster, released once even after repeated disposal', () => {
    const { scene, mesh } = setup([1, 3]);
    const next = setup([1, 3]);
    mesh.skeleton.computeBoneTexture();
    mesh.skeleton.update();
    assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite));
    assert.notEqual(mesh.skeleton, next.mesh.skeleton);
    let count = 0;
    mesh.skeleton.boneTexture.addEventListener('dispose', () => count++);
    const world = new WorldResources(scene);
    world.dispose();
    world.dispose();
    assert.equal(count, 1);
    assert.equal(mesh.skeleton.boneTexture, null);
    new WorldResources(next.scene).dispose();
});

test('LAN palette changes invalidate cached visuals, pose and connection changes do not', () => {
    const roster = [{ id: 'A', color: 1, team: 'blue' }];
    const check = extra => matchesVisualRoster(roster, [{ id: 'me' }, { ...roster[0], ...extra }], 'me');
    assert.ok(check({ connected: false, x: 9, hp: 0 }));
    for (const patch of [{ color: 3 }, { team: 'red' }, { id: 'B' }]) assert.ok(!check(patch));
    assert.ok(!matchesVisualRoster(roster, [], 'me'));
});

test('operator proportions, belt and head remain consistent with the standing rig', () => {
    const { actors: [a], mesh } = setup();
    const v = a.visual, { skinIndex, position } = mesh.geometry.attributes;
    const byBone = new Map();
    for (let i = 0; i < position.count; i++) {
        const bone = mesh.skeleton.bones[skinIndex.getX(i)];
        if (!byBone.has(bone)) byBone.set(bone, new THREE.Box3());
        const point = mesh.applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(position, i));
        byBone.get(bone).expandByPoint(point);
    }
    const helmet = byBone.get(v.helmet), crown = helmet.getSize(new THREE.Vector3());
    const heights = helmet.max.y / crown.y;
    assert.ok(heights > 6 && heights < 6.5);
    assert.ok(crown.x >= .25 && crown.x <= .265);
    assert.ok(OPERATOR_ARM.shoulderX * 2 <= .45);
    assert.ok(OPERATOR_ARM.upper + OPERATOR_ARM.lower <= .68);
    assert.ok(byBone.get(v.hips).intersectsBox(byBone.get(v.belt)));
    assert.ok(byBone.get(v.belt).intersectsBox(byBone.get(v.shell)));
    for (const leg of v.legs) {
        const foot = byBone.get(leg.ankle);
        assert.ok(Math.abs(foot.min.y) < 1e-6);
        assert.ok(foot.max.x - foot.min.x < .18);
        assert.ok(byBone.get(leg.knee).intersectsBox(foot));
    }
});

test('the outline follows all 17 joints, including the gloves, hips and neck, with no separate item outlines', () => {
    const { rig, mesh, outline, scene } = setup();
    const edge = outline.mesh, g = edge.geometry;
    const seen = new Set(), bodyPoints = new Set();
    const key = (attr, i) => [attr.skinIndex.getX(i), attr.position.getX(i), attr.position.getY(i), attr.position.getZ(i)].join('/');
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++)
        bodyPoints.add(key(mesh.geometry.attributes, i));
    let matches = 0;
    for (let i = 0; i < g.attributes.position.count; i++) {
        seen.add(g.attributes.skinIndex.getX(i));
        if (bodyPoints.has(key(g.attributes, i))) matches++;
    }
    // The small triangular bridge at the visor closes two one-sided eye panels.
    assert.ok(matches >= g.attributes.position.count - 6);
    assert.equal(seen.size, 17);
    assert.equal(scene.children.filter(o => o.material?.side === THREE.BackSide && o.name !== 'spawn-immunity').length, 1);
    const field = scene.getObjectByName('spawn-immunity');
    assert.ok(field.material.transparent && field.material.depthTest && !field.material.depthWrite);
    assert.ok(edge.material.depthTest && !edge.material.depthWrite);
    assert.equal(edge.renderOrder, 2);
    assert.equal(rig.outlines, undefined);
    // For every welded edge, two neighboring triangles traverse it in opposite directions.
    const balance = new Map();
    for (let i = 0; i < g.index.count; i += 3) {
        for (let j = 0; j < 3; j++) {
            const a = g.index.getX(i+j), b = g.index.getX(i+(j+1)%3);
            const id = [Math.min(a,b), Math.max(a,b)].join('/');
            balance.set(id, (balance.get(id) ?? 0) + (a < b ? 1 : -1));
        }
    }
    assert.ok([...balance.values()].every(v => v === 0));
});

test('outline offset is in viewport pixels after skinning and uses a shared uniform across sizes', () => {
    const { outline: { mesh }, rig } = setup();
    const shader = { vertexShader: THREE.ShaderLib.basic.vertexShader, uniforms: {} };
    mesh.material.onBeforeCompile(shader);
    const code = shader.vertexShader;
    assert.ok(code.indexOf('gl_Position.xy +=') > code.indexOf('#include <skinning_vertex>'));
    const uniform = shader.uniforms.outlinePixel.value;
    for (const [w,h] of [[1366,768],[683,768],[1920,1080],[320,268]]) {
        mesh.onBeforeRender({ getCurrentViewport: target => target.set(0, 0, w, h) });
        assert.equal(shader.uniforms.outlinePixel.value, uniform);
        assert.equal(uniform.x, 2/w);
        assert.equal(uniform.y, 2/h);
    }
    for (const glow of ['off','local','full']) {
        rig.tick(1/60, { x: 0, z: 39.99 }, glow);
        assert.ok(mesh.visible);
        rig.tick(1/60, { x: 0, z: 40 }, glow);
        assert.ok(!mesh.visible && rig.operators.body.mesh.visible);
    }
});

test('mask clears the eyes and temple seals cover the skin on both sides', () => {
    const { mesh, actors: [actor] } = setup([2], ['red']);
    const helmet = mesh.skeleton.bones.indexOf(actor.visual.helmet);
    const { position, color, skinIndex } = mesh.geometry.attributes;
    const index = mesh.geometry.index;
    const point = i => new THREE.Vector3().fromBufferAttribute(position, i);
    function visibleColor(x, y) {
        const ray = new THREE.Ray(new THREE.Vector3(x * .82, y * .905, -.4), new THREE.Vector3(0, 0, 1));
        const hit = new THREE.Vector3();
        let closest = Infinity, tone;
        for (let i = 0; i < mesh.geometry.drawRange.count; i += 3) {
            const a = index.getX(i);
            if (skinIndex.getX(a) !== helmet) continue;
            if (ray.intersectTriangle(point(a), point(index.getX(i+1)), point(index.getX(i+2)), true, hit) &&
                hit.z < closest) {
                closest = hit.z;
                tone = new THREE.Color().fromBufferAttribute(color, a).getHex();
            }
        }
        return tone;
    }
    for (const side of [-1, 1]) {
        assert.equal(visibleColor(side * .035, .015), 0x10171e);
        assert.equal(visibleColor(side * .022, .014), 0xead6bd);
        assert.equal(visibleColor(side * .052, .016), 0xead6bd);
        assert.equal(visibleColor(side * .035, .029), 0xb67954);
        for (const x of [.078, .086, .093]) assert.equal(visibleColor(side * x, .031), 0x171e26);
    }
});
