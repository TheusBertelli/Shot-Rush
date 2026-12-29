import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as THREE from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { drawTime } from '../../../public/js/weapons/arsenal.js';
import { WorldResources } from '../../../public/js/engine/world-resources.js';
import { CAMERA_ARM, FABRIC, VANGUARD_SURFACE } from '../../../public/js/models/contract.js';

const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === '/vendor/three.module.js' ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);

const { ViewModel } = await import('../../../public/js/weapons/viewmodel.js');
const { ViewModel: BaselineViewModel } = await import('../../../public/js/labs/baseline1c/weapons/viewmodel.js');

const player = { vx: 0, vz: 0, yaw: 0, grounded: true };

function state(index, extra = {}) {
    const weapon = WEAPONS[index];
    return {
        index, weapon, reloadTotal: weapon.reload,
        reloadLeft: 0, drawLeft: 0, attackAge: Infinity, attackVariant: 1, recoil: 0,
        ...extra
    };
}

function hasVertexColor(geometry, hex) {
    const target = new THREE.Color(hex);
    const color = geometry.attributes.color;
    for (let i = 0; i < color.count; i++) {
        if (Math.abs(color.getX(i) - target.r) + Math.abs(color.getY(i) - target.g) +
            Math.abs(color.getZ(i) - target.b) < 1e-5) {
            return true;
        }
    }
    return false;
}

test('Vanguarda first-person geometries have unit normals, zero degenerate faces, closed digits and amber cuff marks', () => {
    const view = new ViewModel();
    const all = { ...view.armRig.staticGeometries, ...view.armRig.dynamicGeometries };
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ab = new THREE.Vector3(), ac = new THREE.Vector3();
    for (const [name, geo] of Object.entries(all)) {
        const { position, normal, color } = geo.attributes;
        assert.equal(position.count, normal.count, name);
        assert.equal(position.count, color.count, name);
        assert.ok(position.array.every(Number.isFinite), name);
        assert.ok(color.array.every(v => Number.isFinite(v) && v >= 0 && v <= 1), name);
        assert.equal(hasVertexColor(geo, FABRIC.skin), false, name + ' must not expose skin');
        for (let i = 0; i < normal.count; i++) {
            const len = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
            assert.ok(Math.abs(len - 1) < 1e-5, name);
        }
        const indices = geo.index ? geo.index.array :
            Uint16Array.from({ length: position.count }, (_, i) => i);
        for (let k = 0; k < indices.length; k += 3) {
            a.fromBufferAttribute(position, indices[k]);
            b.fromBufferAttribute(position, indices[k + 1]);
            c.fromBufferAttribute(position, indices[k + 2]);
            ab.subVectors(b, a);
            ac.subVectors(c, a);
            assert.ok(ab.cross(ac).length() > 1e-10, name + ' degenerate triangle');
        }
    }
    for (const key of ['gloveLeft', 'gloveRight', 'gloveKnife']) {
        const geo = all[key];
        for (const tone of [
            VANGUARD_SURFACE.graphite, VANGUARD_SURFACE.slate,
            VANGUARD_SURFACE.rubber, VANGUARD_SURFACE.palm, VANGUARD_SURFACE.steel
        ]) {
            assert.ok(hasVertexColor(geo, tone), key + ' missing surface ' + tone.toString(16));
        }
        const box = geo.boundingBox;
        assert.ok(box.max.y > .044, key + ' palm volume');
        assert.ok(Math.max(Math.abs(box.min.x), Math.abs(box.max.x)) > .038, key + ' thumb and finger span');
        assert.ok(box.min.z <= -.052, key + ' closed fingertips');
        assert.ok(box.max.z >= CAMERA_ARM.wristZ + .008, key + ' wrist seal overlap');
    }
    for (const key of ['cuffLeft', 'cuffRight']) {
        const geo = all[key];
        assert.ok(hasVertexColor(geo, VANGUARD_SURFACE.amber), key + ' amber signature');
        assert.ok(hasVertexColor(geo, VANGUARD_SURFACE.steel), key + ' steel clasp');
        assert.ok(hasVertexColor(geo, VANGUARD_SURFACE.rubber), key + ' rubber gasket');
    }
});

test('elbow hinge basis prevents twist discontinuities and preserves bone lengths, mag contact and near-plane safety', () => {
    const view = new ViewModel();
    const xUpper = new THREE.Vector3(), xLower = new THREE.Vector3(), wristWorld = new THREE.Vector3();
    for (let i = 0; i < WEAPONS.length; i++) {
        const w = WEAPONS[i];
        for (const action of ['reload', 'equip', 'inspect', 'fire']) {
            if (w.kind === 'knife' && action === 'reload') continue;
            const variants = w.kind === 'knife' && action === 'fire' ? [0, 1] : [1];
            for (const variant of variants) {
                view.reset();
                view.update(0, state(i, { attackVariant: variant }), player, false, 0, 0, 0);
                if (action === 'inspect') view.inspect();
                if (action === 'fire') view.shot(w);
                const total = action === 'reload' ? w.reload :
                    action === 'equip' ? drawTime(w) :
                    action === 'inspect' ? 1.65 : Math.max(.35, w.interval);
                const dt = 1 / 120, steps = Math.max(1, Math.ceil(total / dt));
                let prevLower = null;
                for (let s = 1; s <= steps; s++) {
                    const t = Math.min(total, s * dt);
                    const a = state(i, {
                        reloadLeft: action === 'reload' ? Math.max(0, w.reload - t) : 0,
                        drawLeft: action === 'equip' ? Math.max(0, total - t) : 0,
                        attackAge: action === 'fire' ? t : Infinity,
                        attackVariant: variant,
                        recoil: action === 'fire' ? Math.exp(-15 * t) * .6 : 0
                    });
                    view.update(dt, a, player, false, 0, 0, 0);
                    const m = view.models[i];
                    m.g.updateMatrixWorld(true);
                    const quats = [];
                    for (const arm of m.arms) {
                        assert.ok(arm.reachError < 1e-7, `${w.id} ${action}`);
                        assert.ok(Math.abs(arm.start.distanceTo(arm.elbow) - CAMERA_ARM.upper) < 1e-8);
                        assert.ok(Math.abs(arm.elbow.distanceTo(arm.end) - CAMERA_ARM.lower) < 1e-8);
                        xUpper.set(1, 0, 0).applyQuaternion(arm.upper.quaternion);
                        xLower.set(1, 0, 0).applyQuaternion(arm.lower.quaternion);
                        assert.ok(xUpper.distanceTo(xLower) < 1e-6, `${w.id} ${action} elbow hinge alignment`);
                        wristWorld.copy(arm.end).applyMatrix4(m.g.matrixWorld);
                        assert.ok(wristWorld.z < -view.camera.near, `${w.id} ${action} wrist near-plane clearance`);
                        quats.push(arm.lower.quaternion.clone());
                    }
                    if (prevLower) {
                        for (let k = 0; k < quats.length; k++) {
                            assert.ok(quats[k].angleTo(prevLower[k]) < .40, `${w.id} ${action} smooth forearm rotation`);
                        }
                    }
                    prevLower = quats;
                    if (m.magazine && m.magazine.visible) {
                        const hand = w.kind === 'launcher' ? m.right : m.support;
                        const moved = m.magPose.position.distanceTo(m.magPose.userData.home) > 1e-7;
                        assert.equal(m.magazine.parent, moved ? hand : m.g, `${w.id} magazine contact`);
                    }
                }
            }
        }
    }
});

test('all eleven first-person views stay within 3,000 triangles and 18 draw calls at rest and reduce draw calls vs 1f', () => {
    function inspectRest(View) {
        const v = new View();
        v.camera.aspect = 16 / 9;
        v.camera.updateProjectionMatrix();
        v.camera.updateMatrixWorld(true);
        const frustum = new THREE.Frustum().setFromProjectionMatrix(
            new THREE.Matrix4().multiplyMatrices(v.camera.projectionMatrix, v.camera.matrixWorldInverse)
        );
        return WEAPONS.map((w, i) => {
            v.update(1 / 60, state(i), player, false, 0, 0, 0);
            const m = v.models[i];
            m.g.updateMatrixWorld(true);
            let calls = 0, triangles = 0;
            m.g.traverseVisible(node => {
                if (!node.isMesh) return;
                if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
                const sphere = node.geometry.boundingSphere.clone().applyMatrix4(node.matrixWorld);
                if (!frustum.intersectsSphere(sphere)) return;
                calls++;
                triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3;
            });
            return { id: w.id, calls, triangles };
        });
    }
    const baseline = inspectRest(BaselineViewModel);
    const current = inspectRest(ViewModel);
    for (let i = 0; i < WEAPONS.length; i++) {
        const old = baseline[i], now = current[i];
        assert.ok(now.calls <= 18, `${now.id} calls ${now.calls}`);
        assert.ok(now.calls < old.calls, `${now.id} expected fewer calls (${old.calls} -> ${now.calls})`);
        assert.ok(now.triangles <= 3000, `${now.id} triangles ${now.triangles}`);
    }
});

test('operator identity updates sleeves and cuff pips in place, reuses buffers per owner and disposes cleanly', () => {
    const a = new ViewModel(), b = new ViewModel();
    for (let i = 0; i < WEAPONS.length; i++) {
        a.update(1 / 60, state(i), player, false, 0, 0, 0);
    }
    b.update(1 / 60, state(6), player, false, 0, 0, 0);

    // Equipped weapons within one ViewModel share the owner's rig geometries and materials.
    assert.equal(a.models[0].arms[0].upper.geometry, a.models[6].arms[0].upper.geometry);
    assert.equal(a.models[0].support.children[0].geometry, a.models[9].support.children[0].geometry);
    assert.notEqual(a.models[6].arms[0].upper.geometry, b.models[6].arms[0].upper.geometry);

    let dynamicDisposed = 0;
    for (const geo of Object.values(a.armRig.dynamicGeometries)) {
        geo.addEventListener('dispose', () => dynamicDisposed++);
    }
    assert.equal(a.setOperator(null), false);
    assert.equal(a.setOperator({ team: 'blue' }), true);
    assert.equal(dynamicDisposed, 4);
    assert.equal(a.armRig.materials.sleeve.color.getHex(), FABRIC.blue);
    assert.ok(hasVertexColor(a.models[6].arms[0].lower.geometry, FABRIC.blue));
    assert.ok(hasVertexColor(a.models[6].arms[0].cuff.geometry, 0x68b8f0));
    assert.ok(hasVertexColor(a.models[6].arms[0].cuff.geometry, VANGUARD_SURFACE.amber));

    assert.equal(a.setOperator({ team: 'red' }), true);
    assert.equal(a.armRig.materials.sleeve.color.getHex(), FABRIC.red);
    assert.ok(hasVertexColor(a.models[6].arms[0].lower.geometry, FABRIC.red));
    assert.ok(hasVertexColor(a.models[6].arms[0].cuff.geometry, 0xef716d));

    assert.equal(a.setOperator({ id: 'VOCÊ' }), true);
    assert.equal(a.armRig.materials.sleeve.color.getHex(), FABRIC.sleeve);
    assert.ok(hasVertexColor(a.models[6].arms[0].cuff.geometry, 0xd5e46e));

    const resA = new WorldResources(a.scene);
    const resB = new WorldResources(b.scene);
    let releasedA = 0;
    for (const item of [...resA.geometries, ...resA.materials]) {
        item.addEventListener('dispose', () => releasedA++);
    }
    const expectedA = resA.geometries.size + resA.materials.size;
    resA.dispose();
    resA.dispose();
    assert.equal(releasedA, expectedA);
    // Second ViewModel remains completely intact until its own disposal.
    b.update(1 / 60, state(6), player, false, 0, 0, 0);
    assert.ok(b.models[6].arms.every(arm => arm.reachError < 1e-7));
    resB.dispose();
});

test('knife guard and fist have no coplanar patches fighting for the same pixels', () => {
    const view = new ViewModel();
    // Project only parallel faces on the same plane. A common edge is fine,
    // but an intersection with positive area will alternate in the depth buffer.
    const axis = new THREE.Vector3();
    const separated = (a, b, normal) => {
        for (let i = 0; i < 3; i++) {
            axis.subVectors(a[(i+1)%3], a[i]).cross(normal).normalize();
            if (Math.min(...b.map(v => axis.dot(v))) >= axis.dot(a[i]) - 1e-7) return true;
        }
        return false;
    };
    for (const name of ['gloveGuard','gloveKnife','gloveLeft','gloveRight','gloveVertical','gloveCradle']) {
        const geo = view.armRig.staticGeometries[name];
        const faces = [];
        const count = geo.index?.count ?? geo.attributes.position.count;
        for (let k = 0; k < count; k += 3) {
            const p = [0,1,2].map(j => new THREE.Vector3().fromBufferAttribute(
                geo.attributes.position, geo.index ? geo.index.getX(k+j) : k+j));
            const n = new THREE.Triangle(...p).getNormal(new THREE.Vector3());
            const d = n.dot(p[0]);
            for (const other of faces) {
                if (n.dot(other.n) < .99999999 || other.p.some(v => Math.abs(n.dot(v)-d) > 1e-7)) continue;
                assert.ok(separated(p,other.p,n) || separated(other.p,p,n), name+' '+k+' / '+other.k);
            }
            faces.push({ p, n, k });
        }
    }
});

test('knife wrists stay aligned and both hands remain in view when breathing and walking', () => {
    const view = new ViewModel();
    const i = WEAPONS.findIndex(w => w.kind === 'knife');
    const a = state(i);
    const walk = { ...player, vz: -3.016, moveMode: 'walk', height: 1.72 };
    view.camera.aspect = 16/9;
    view.camera.updateProjectionMatrix();
    const palm = new THREE.Vector3(), forearm = new THREE.Vector3();
    for (let tick = 0; tick < 240; tick++) {
        view.update(1/120, a, tick < 120 ? player : walk, false, 0, 0, 0);
        const m = view.models[i];
        m.g.updateMatrixWorld(true);
        assert.equal(m.arms.length, 2);
        for (const arm of m.arms) {
            forearm.subVectors(arm.end,arm.elbow);
            palm.set(0,0,-.024).applyQuaternion(arm.h.quaternion).add(arm.h.position);
            if (arm.tool) palm.applyQuaternion(arm.tool.quaternion).add(arm.tool.position);
            const radians = palm.sub(arm.end).angleTo(forearm);
            assert.ok(radians < Math.PI / 6, 'wrist '+arm.sign+' frame '+tick+' bend '+radians);
            assert.ok(arm.h.visible && arm.h.children[0].visible);
            palm.set(0,0,0).applyMatrix4(arm.h.matrixWorld).project(view.camera);
            assert.ok(Math.max(Math.abs(palm.x), Math.abs(palm.y), Math.abs(palm.z)) < 1);
        }
    }
});

test('knife guard projects below the reticle, back of the fist facing the camera', () => {
    const view = new ViewModel();
    const i = WEAPONS.findIndex(w => w.kind === 'knife');
    view.camera.aspect = 16/9;
    view.camera.updateProjectionMatrix();
    view.update(0, state(i), player, false, 0, 0, 0);
    const m = view.models[i];
    m.g.updateMatrixWorld(true);
    const projected = (obj, point, x, y) => {
        point.applyMatrix4(obj.matrixWorld).project(view.camera);
        assert.ok(Math.abs(.5 + .5 * point.x - x) < .035, 'horizontal framing');
        assert.ok(Math.abs(.5 - .5 * point.y - y) < .045, 'vertical framing');
    };
    projected(m.tool, new THREE.Vector3(0,0,-.408), .43, .615);
    projected(m.tool, new THREE.Vector3(0,0,-.106), .63, .765);
    projected(m.tool, new THREE.Vector3(0,0,.066), .81, .90);
    for (const arm of m.arms) {
        projected(m.g, arm.end.clone(), arm.sign > 0 ? .74 : .27, .97);
        const towardEye = arm.h.worldToLocal(new THREE.Vector3()).normalize();
        assert.ok(towardEye.y > .7, 'expose the back of the glove');
    }
});

test('knife fingers flex independently at rest and stay still with reduced motion', () => {
    const i = WEAPONS.findIndex(w => w.kind === 'knife');
    for (const reduced of [false, true]) {
        const view = new ViewModel(), a = state(i);
        view.update(0, a, player, false, 0, 0, 0, reduced);
        const m = view.models[i];
        const gloves = [m.knifeHand.children[0], m.guard.children[0]];
        const weights = gloves.map(() => [[],[]]);
        const tip = new THREE.Vector3(), start = new THREE.Vector3();
        for (const glove of gloves) {
            const geometry = glove.geometry;
            for (const target of geometry.morphAttributes.position) {
                let max = 0;
                for (let k = 0; k < target.count; k++) {
                    start.fromBufferAttribute(geometry.attributes.position, k);
                    max = Math.max(max, tip.fromBufferAttribute(target, k).distanceTo(start));
                }
                assert.ok(max > (glove === gloves[1] ? .012 : .0025));
            }
        }
        for (let frame = 0; frame < 300; frame++) {
            view.update(1/60, a, player, false, 0, 0, 0, reduced);
            gloves.forEach((mesh, j) => {
                const [curl, pinch] = mesh.morphTargetInfluences;
                assert.ok(curl >= 0 && pinch >= 0 && curl + pinch <= 1);
                weights[j][0].push(curl);
                weights[j][1].push(pinch);
            });
        }
        for (const [curl, pinch] of weights) {
            for (const track of [curl, pinch]) {
                const range = Math.max(...track) - Math.min(...track);
                assert.ok(reduced ? range === 0 : range > .10);
            }
            if (!reduced) assert.notEqual(curl.indexOf(Math.max(...curl)), pinch.indexOf(Math.max(...pinch)));
        }
    }
});

test('breaking knife inspection into either slash keeps wrist alignment and grip continuity', () => {
    const i = WEAPONS.findIndex(w => w.kind === 'knife');
    const view = new ViewModel();
    for (const variant of [0,1]) {
        const a = state(i, { attackVariant: variant });
        view.reset();
        view.update(0, a, player, false, 0, 0, 0);
        const m = view.models[i];
        m.knifeHand.updateMatrix();
        const socket = m.knifeHand.matrix.clone();
        const previous = m.tool.quaternion.clone();
        const direction = new THREE.Vector3(), forearm = new THREE.Vector3();
        view.inspect();
        let squeeze = 0;
        for (let f = 0; f < 216; f++) {
            if (f >= 93) {
                view.inspectLeft = 0;
                a.attackAge = (f - 93) / 120;
            }
            view.update(1/120, a, player, false, 0, 0, 0);
            m.g.updateMatrixWorld(true);
            assert.ok(m.knifeHand.matrix.equals(socket));
            assert.ok(m.tool.quaternion.angleTo(previous) < .10);
            previous.copy(m.tool.quaternion);
            squeeze = Math.max(squeeze, m.pressure.value);
            for (const arm of m.arms) {
                const [curl, pinch] = arm.h.children[0].morphTargetInfluences;
                assert.ok(curl >= 0 && pinch >= 0 && curl + pinch <= 1);
                direction.set(0,0,-.024).applyQuaternion(arm.h.quaternion).add(arm.h.position);
                if (arm.tool) direction.applyQuaternion(arm.tool.quaternion).add(arm.tool.position);
                forearm.subVectors(arm.end,arm.elbow);
                assert.ok(direction.sub(arm.end).angleTo(forearm) < Math.PI/4, 'overextended wrist');
            }
        }
        assert.ok(squeeze > .85 && m.pressure.value < .001);
        view.update(0, state(0), player, false, 0, 0, 0);
        view.update(0, state(i), player, false, 0, 0, 0);
        assert.equal(m.tilt.value, 0);
        assert.equal(m.pressure.value, 0);
    }
});

test('knife inspection keeps the projected edge clear of the free fingertips as it sweeps left', () => {
    const view = new ViewModel();
    view.camera.aspect = 16/9;
    view.camera.updateProjectionMatrix();
    const i = WEAPONS.findIndex(w => w.kind === 'knife'), a = state(i);
    const screen = new THREE.Vector3();
    const sample = (mesh, top) => {
        let bound = top ? -Infinity : Infinity;
        for (let k = 0; k < mesh.geometry.attributes.position.count; k++) {
            mesh.getVertexPosition(k, screen).applyMatrix4(mesh.matrixWorld).project(view.camera);
            // The left hand stays left of the reticle. Exclude the pommel
            // and grip on the right, which move below the fingertips.
            if (!top && screen.x > 0) continue;
            bound = top ? Math.max(bound, screen.y) : Math.min(bound, screen.y);
        }
        return bound;
    };
    for (const reduced of [false, true]) {
        view.reset();
        view.update(0, a, player, false, 0, 0, 0, reduced);
        const m = view.models[i];
        const blade = m.tool.children.filter(child => child.isMesh);
        assert.ok(blade.length > 0);
        view.inspect();
        for (let frame = 1; frame <= 88; frame++) {
            view.update(1/120, a, player, false, 0, 0, 0, reduced);
            if (frame < 40 || frame % 4) continue;
            m.g.updateMatrixWorld(true);
            const fingertips = sample(m.guard.children[0], true);
            const edge = Math.min(...blade.map(mesh => sample(mesh, false)));
            assert.ok(Number.isFinite(edge) && edge - fingertips > .04, 'separation at frame '+frame);
        }
    }
});
