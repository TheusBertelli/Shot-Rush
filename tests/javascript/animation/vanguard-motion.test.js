import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as THREE from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';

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
const { corePose } = await import('../../../public/js/entities/character-pose.js');
const { RULES } = await import('../../../public/js/engine/movement-rules.js');
const { fallingEye } = await import('../../../public/js/models/vanguard-motion.js');
const dt = 1 / 120;
const still = { vx: 0, vy: 0, vz: 0, yaw: 0, grounded: true, height: RULES.height };

function setup(index, seconds, solo) {
    const actor = { ...still, x: 0, y: .75, z: 0, pitch: 0, hp: 100, gen: 1, respawn: 0,
        id: 'A', team: 'blue', number: solo ? 1 : 2, arsenal: state(index) };
    if (solo) actor.respawnSeconds = seconds;
    const scene = new THREE.Group();
    const rig = new BotVisuals(scene, [actor], { respawnSeconds: solo ? 2 : seconds });
    rig.tick(0);
    return { actor, rig, v: actor.visual };
}

// Independent floor check using only submitted vertices, after the actual skinning transform.
function floor(mesh) {
    const g = mesh.geometry, p = new THREE.Vector3();
    let low = Infinity;
    for (let i = 0; i < Math.min(g.drawRange.count, g.index.count); i++) {
        const j = g.index.getX(i);
        mesh.applyBoneTransform(j, p.fromBufferAttribute(g.attributes.position, j));
        low = Math.min(low, p.y);
    }
    return low;
}

test('1k starts the camera and operator fall at death for all Solo and LAN countdowns', () => {
    for (const solo of [true, false]) for (const seconds of [1, 2, 3, 5]) {
        const { actor, v, rig } = setup(solo ? 4 : 8, seconds, solo);
        actor.hp = 0;
        for (const [age, fraction] of [[0, 0], [.25, .5], [.5, 1], [seconds - .01, 1]]) {
            actor.respawn = seconds - age;
            rig.tick(dt);
            assert.equal(v.body.rotation.z, (solo ? -1 : 1) * Math.PI * .5 * fraction);
            assert.ok(Math.abs(fallingEye(1.6, actor.respawn, seconds) - (1.6 - 1.28 * fraction)) < 1e-8);
            assert.equal(v.movement.settled, fraction === 1);
            if (age > 0) {
                const y = Math.min(floor(rig.operators.body.mesh), floor(rig.equipment.mesh));
                assert.ok(Math.abs(y - actor.y) < 2e-6, String(y));
                assert.equal(rig.counts.flash, 0);
            }
        }
        actor.respawn = 0;
        rig.tick(dt);
        assert.equal(rig.operators.body.mesh.visible, false);
        actor.hp = 100;
        actor.gen++;
        rig.tick(dt);
        assert.equal(v.body.rotation.z, 0);
        assert.equal(v.root.position.y, actor.y);
        assert.equal(v.movement.settled, false);
        assert.equal(v.head.position.y, corePose(actor.height).headY);
    }
});

test('1k restores the correct pose after culling, death, disconnect and a new life', () => {
    const { actor, rig, v } = setup(6, 5, false);
    const camera = new THREE.PerspectiveCamera(63, 1, .025, 100);
    camera.position.z = -15;
    camera.updateMatrixWorld();
    actor.hp = 0;
    actor.respawn = 4.8;
    rig.tick(dt, null, false, camera);
    assert.equal(v.poseCurrent, false);
    actor.respawn = 4.25;
    rig.tick(dt);
    assert.equal(v.body.rotation.z, Math.PI / 2);
    const settled = v.head.matrixWorld.clone();
    rig.tick(.1);
    assert.ok(v.head.matrixWorld.equals(settled));
    actor.connected = false;
    rig.tick(dt);
    assert.ok(!rig.operators.body.mesh.visible && !rig.equipment.mesh.visible);
    actor.connected = true;
    actor.hp = 100;
    actor.respawn = 0;
    rig.tick(dt);
    assert.ok(v.poseCurrent && !v.movement.settled && !v.dead);
});

test('1k plants the supporting foot against movement, then tucks and absorbs a landing', () => {
    for (const side of [false, true]) {
        const { actor, rig, v } = setup(0, 2, false);
        if (side) actor.vx = RULES.sprint;
        else actor.vz = -RULES.sprint;
        for (let i = 0; i < 70; i++) rig.tick(dt);
        const foot = v.legs.find(l => l.sign === 1).ankle;
        const p = new THREE.Vector3();
        v.movement.phase = 0;
        rig.tick(0);
        const start = foot.getWorldPosition(p).clone();
        rig.tick(dt);
        foot.getWorldPosition(p);
        assert.ok(side ? p.x < start.x : p.z > start.z);
        assert.ok(Math.abs(p.y - start.y) < 1e-6);
        actor.grounded = false;
        actor.vy = -RULES.jump;
        for (let i = 0; i < 42; i++) rig.tick(dt);
        assert.ok(v.movement.air > .99);
        assert.ok(v.legs.every(l => l.ankle.getWorldPosition(p).y > actor.y + .12));
        actor.grounded = true;
        actor.vy = 0;
        rig.tick(dt);
        assert.ok(v.movement.dip > 0);
        for (let i = 0; i < 70; i++) rig.tick(dt);
        assert.ok(v.movement.dip < .001);
    }
});

test('1k preserves living anchors and reachable hand targets on all nine rigs at extreme pitch', () => {
    for (const [index, w] of WEAPONS.entries()) {
        const { actor, v, rig } = setup(index, 2, false);
        actor.vx = 3;
        actor.vz = -4;
        for (const height of [RULES.height, RULES.crouchHeight]) for (const pitch of [-1.53, 1.53]) {
            actor.height = height;
            actor.pitch = pitch;
            const core = corePose(height);
            for (let n = 0; n <= 60; n++) {
                const left = actor.arsenal.reloadLeft = (w.reload || 0) * (1 - n / 60);
                rig.tick(dt);
                assert.equal(actor.arsenal.reloadLeft, left);
                assert.equal(v.head.position.y, core.headY);
                assert.equal(v.chest.position.y, core.torsoY);
                for (const arm of v.arms) {
                    assert.ok(arm.reachError < 1e-5, w.id + ' ' + arm.reachError);
                    assert.ok(arm.hand.matrixWorld.elements.every(Number.isFinite));
                }
            }
        }
    }
});

function launcher(reference1j, cancel) {
    const view = new ViewModel({ reference1j });
    const id = WEAPONS.findIndex(w => w.kind === 'launcher');
    const a = state(id), duration = a.weapon.reload;
    view.update(0, a, still, false, 0, 0, 0);
    const m = view.models[id], prev = m.arms.map(arm => arm.lower.quaternion.clone());
    let min = Infinity, step = 0;
    for (let i = 1; i <= Math.ceil(120 * duration); i++) {
        const left = a.reloadLeft = cancel && i * dt >= .57 * duration ? 0 : Math.max(0, duration - i * dt);
        view.update(dt, a, still, false, 0, 0, 0);
        assert.equal(a.reloadLeft, left);
        for (const [j, arm] of m.arms.entries()) {
            min = Math.min(min, arm.start.distanceTo(arm.target));
            step = Math.max(step, prev[j].angleTo(arm.lower.quaternion));
            prev[j].copy(arm.lower.quaternion);
            assert.ok(arm.reachError < 1e-6);
        }
    }
    assert.equal(m.lastHand, 0);
    assert.ok(m.lastMag.every(x => Math.abs(x) < 1e-8));
    return { min, step };
}

test('1k clears the launcher shoulder and damps forearm rotation on reload and cancellation at 120 Hz', () => {
    for (const cancel of [false, true]) {
        const before = launcher(true, cancel), now = launcher(false, cancel);
        assert.ok(now.min > .13 && now.min > before.min * 3);
        assert.ok(now.step < .30 && now.step < before.step);
    }
});

test('1k uses match speed, attenuates motion on ADS and honors reduced motion and landing reset', () => {
    const view = new ViewModel(), a = state(6), player = { ...still, vz: -RULES.sprint };
    const step = (aim = false, reduced = false) => view.update(dt, a, player, aim, 0, 0, 0, reduced);
    for (let n = 0; n < 60; n++) step();
    assert.ok(view.runBlend > .99);
    for (let n = 0; n < 60; n++) step(true);
    assert.ok(view.runBlend < .001 && view.ads > .99);
    player.grounded = false;
    player.vy = -RULES.jump;
    for (let n = 0; n < 40; n++) step();
    player.grounded = true;
    player.vy = 0;
    for (let n = 0; n < 6; n++) step();
    assert.ok(view.movement.vertical.value < 0);
    step(false, true);
    assert.equal(view.runBlend, 0);
    view.reset();
    assert.equal(view.movement.vertical.value, 0);
    assert.equal(view.movement.phase, 0);
});

test('impact, leg collapse, shoulder contact and recovery are continuous across both teams and every weapon', () => {
    for (const solo of [false, true]) for (let index = 0; index < WEAPONS.length; index++) {
        const { actor, rig, v } = setup(index, 3, solo);
        actor.hp = 0;
        for (const age of [.073, .2, .41, .5, .7]) {
            actor.respawn = 3 - age;
            rig.tick(dt);
            const m = v.movement;
            if (age === .073) assert.ok(m.shock > .99);
            if (age === .2) assert.ok(m.fold > .05 && m.collapse > .5);
            if (age === .41) assert.ok(m.contactPulse > .99);
            if (age >= .5) assert.ok(m.shock === 0 && m.contactPulse < 1e-9 && m.settled);
            const y = Math.min(floor(rig.operators.body.mesh), floor(rig.equipment.mesh));
            assert.ok(Math.abs(y - actor.y) < 2e-6, WEAPONS[index].id + ' at ' + age);
        }
    }
});

test('2.1 world impulse sets fall direction regardless of actor facing and reaches the floor', () => {
    const p = new THREE.Vector3();
    for (const [dx, dz] of [[0,1],[0,-1],[1,0],[-1,0],[.6,.8]]) {
        for (const yaw of [0, .74, Math.PI * .5]) {
            const { actor, v, rig } = setup(0, 1, false);
            Object.assign(actor, { hp:0, fallX:dx, fallZ:dz, yaw });
            for (const age of [.12,.38,.57,.64,.79,.97]) {
                actor.respawn = 1 - age;
                rig.tick(dt);
                const low = Math.min(floor(rig.operators.body.mesh), floor(rig.equipment.mesh));
                assert.ok(Math.abs(low - actor.y) < 3e-6);
                assert.ok(v.arms.every(a => Number.isFinite(a.reachError)));
                if (age < .79) continue;
                p.set(0,1,0).applyQuaternion(v.body.quaternion);
                assert.ok(Math.hypot(p.x-dx, p.z-dz, p.y) < 1e-6);
                assert.ok(v.movement.settled);
            }
        }
    }
});

test('inspection reduces both the wrist turn and blade tilt, and releases on aim', () => {
    const normal = new ViewModel(), reduced = new ViewModel();
    for (const [i, weapon] of WEAPONS.entries()) {
        const a = state(i);
        let restYaw;
        for (const view of [normal, reduced]) {
            const step = aim => view.update(dt, a, still, aim, 0, 0, 0, view === reduced);
            step(false);
            if (weapon.kind === 'knife' && view === reduced)
                restYaw = view.models[i].tool.rotation.y;
            view.inspect();
            for (let frame = 0; frame < 99; frame++) step(false);
            assert.equal(view.choreography.state, 'inspect');
        }
        const full = normal.models[i], small = reduced.models[i];
        assert.ok(Math.abs(small.rootBlend[5]) < Math.abs(full.rootBlend[5]) * .6, weapon.id);
        if (weapon.kind === 'knife')
            assert.ok(Math.abs(small.tool.rotation.y - restYaw) < Math.abs(full.tool.rotation.y - restYaw) * .6);
        for (const view of [normal, reduced]) {
            for (let frame = 0; frame < 21; frame++)
                view.update(dt, a, still, true, 0, 0, 0, view === reduced);
            assert.equal(view.inspectLeft, 0);
            assert.ok(view.models[i].rootBlend.every(x => Math.abs(x) < 1e-6));
        }
    }
});
