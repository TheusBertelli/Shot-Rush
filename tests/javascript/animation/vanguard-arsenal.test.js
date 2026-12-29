import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { register } from 'node:module';
import * as THREE from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { drawTime } from '../../../public/js/weapons/arsenal.js';
import { drawEquipment } from '../../../public/js/labs/arsenal-camera.js';

const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === '/vendor/three.module.js' ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
const { ViewModel } = await import('../../../public/js/weapons/viewmodel.js');
const player = { vx: 0, vz: 0, yaw: 0, grounded: true };

function update(view, index, age = 0, action = 'idle', dt = 1/120, variant = 1) {
    const weapon = WEAPONS[index];
    const state = {
        index, weapon, reloadTotal: weapon.reload, attackVariant: variant,
        reloadLeft: action === 'reload' ? Math.max(0, weapon.reload - age) : 0,
        drawLeft: action === 'draw' ? Math.max(0, drawTime(weapon) - age) : 0,
        attackAge: action === 'fire' ? age : Infinity,
        recoil: action === 'fire' ? Math.exp(-15 * age) * .6 : 0
    };
    view.update(dt, state, player, action === 'ads', 0, 0, 0);
    const model = view.models[index];
    model.g.updateMatrixWorld(true);
    return model;
}

function equipment(model) {
    const meshes = [];
    model.g.traverse(node => {
        if (node.isMesh && /^vanguard-.+-(body|trim|insert|moving|light|cell)$/.test(node.name)) {
            meshes.push(node);
        }
    });
    return meshes;
}

test('eleven unique camera shapes have finite indexed data, nondegenerate facets and independent materials', () => {
    const view = new ViewModel(), second = new ViewModel();
    const hashes = new Set(), a = new THREE.Vector3(), b = a.clone(), c = a.clone();
    const owners = new Set();
    for (const [i, w] of WEAPONS.entries()) {
        const m = update(view, i), pieces = equipment(m);
        const hash = createHash('sha256');
        assert.equal(pieces.length, w.id === 'laser' ? 6 : w.id === 'knife' ? 2 : w.id === 'comet' ? 3 : 4);
        const triangles = new Set();
        for (const mesh of pieces) {
            owners.add(mesh.material);
            assert.equal(mesh.material.vertexColors, true);
            const geo = mesh.geometry, { position, normal, color } = geo.attributes;
            assert.equal(position.count, normal.count);
            assert.equal(position.count, color.count);
            assert.ok(position.array.every(Number.isFinite));
            assert.ok(color.array.every(x => Number.isFinite(x) && x >= 0 && x <= 1));
            hash.update(position.array);
            for (let k = 0; k < normal.count; k++) {
                assert.ok(Math.abs(a.fromBufferAttribute(normal, k).length() - 1) < 1e-5, mesh.name);
            }
            const at = k => geo.index ? geo.index.getX(k) : k;
            for (let k = 0; k < (geo.index?.count ?? position.count); k += 3) {
                a.fromBufferAttribute(position, at(k)).applyMatrix4(mesh.matrixWorld);
                b.fromBufferAttribute(position, at(k+1)).applyMatrix4(mesh.matrixWorld);
                c.fromBufferAttribute(position, at(k+2)).applyMatrix4(mesh.matrixWorld);
                const key = [a,b,c].map(v => v.toArray().join(',')).sort().join('|');
                assert.ok(!triangles.has(key), mesh.name + ' exact duplicate');
                triangles.add(key);
                assert.ok(b.sub(a).cross(c.sub(a)).length() > 1e-10, mesh.name);
            }
        }
        hashes.add(hash.digest('hex'));
        const other = equipment(update(second,i));
        for (const mesh of other) assert.ok(!owners.has(mesh.material));
        assert.equal(!!m.g.userData.laserEnergy, w.id === 'laser');
    }
    assert.equal(hashes.size, WEAPONS.length);
    assert.equal(owners.size, 3);
});

test('1h preserves all 1g attachment transforms, visibility and glove buffers at 120 Hz', () => {
    const before = new ViewModel({ reference1g: true }), now = new ViewModel();
    for (const v of [before, now]) v.setOperator({ team: 'red' });
    for (const [i,w] of WEAPONS.entries()) {
        for (const action of ['reload', 'draw', 'inspect', 'fire', 'ads', 'cancel']) {
            if ((action === 'reload' || action === 'cancel') && !w.reload) continue;
            for (const v of [before, now]) {
                v.reset();
                update(v, i, 0, 'idle', 0);
                if (action === 'fire') v.shot(w);
                if (action === 'inspect') v.inspect();
            }
            const duration = action === 'draw' ? drawTime(w) : action === 'inspect' ? 1.65 :
                action === 'reload' || action === 'cancel' ? w.reload : .7;
            for (let f = 1; f <= Math.ceil(duration * 120); f++) {
                const t = f / 120;
                const mode = action === 'cancel' ? (t < duration * .41 ? 'reload' : 'idle') : action;
                const a = update(before,i,t,mode), b = update(now,i,t,mode);
                const msg = w.id + ' ' + action + ' ' + f;
                assert.equal(b.g.visible, a.g.visible, msg);
                assert.equal(b.flash.visible, a.flash.visible, msg);
                assert.ok(b.g.matrixWorld.equals(a.g.matrixWorld), msg);
                for (const name of ['grip', 'foregrip', 'magazine', 'mechanism', 'muzzle']) {
                    const u = a.sockets[name], v = b.sockets[name];
                    assert.equal(!!v, !!u, msg);
                    if (!u) continue;
                    u.updateWorldMatrix(true,false);
                    v.updateWorldMatrix(true,false);
                    assert.ok(v.matrixWorld.equals(u.matrixWorld), msg + ' ' + name);
                }
                if (a.magazine) {
                    assert.equal(a.magazine.visible,b.magazine.visible,msg);
                    assert.ok(a.magazine.matrixWorld.equals(b.magazine.matrixWorld),msg);
                    assert.equal(a.magazine.parent === a.g,b.magazine.parent === b.g,msg);
                }
                for (let k = 0; k < a.arms.length; k++) {
                    for (const part of ['upper','lower','cuff']) {
                        assert.ok(b.arms[k][part].matrixWorld.equals(a.arms[k][part].matrixWorld), msg);
                    }
                }
            }
        }
    }
    for (const group of ['staticGeometries','dynamicGeometries']) {
        for (const [key, geometry] of Object.entries(now.armRig[group])) {
            const ref = before.armRig[group][key];
            for (const name of ['position','normal','color']) {
                assert.deepEqual(geometry.attributes[name].array,ref.attributes[name].array);
            }
        }
    }
});

test('all visible equipment vertices clear the local near plane in sampled actions, including both knife clips', () => {
    const view = new ViewModel();
    for (const [i,w] of WEAPONS.entries()) {
        for (const action of ['reload','draw','inspect','ads','fire','alternate']) {
            if (action === 'reload' && !w.reload || action === 'alternate' && w.kind !== 'knife') continue;
            view.reset();
            const m = update(view,i,0,'idle',0);
            const pieces = equipment(m);
            if (action === 'inspect') view.inspect();
            if (action === 'fire' || action === 'alternate') view.shot(w);
            const length = action === 'reload' ? w.reload : action === 'inspect' ? 1.65 :
                action === 'draw' ? drawTime(w) : .8;
            let depth = Infinity;
            for (let f = 1; f <= Math.ceil(length * 120); f++) {
                update(view,i,f/120,action === 'alternate' ? 'fire' : action,1/120,Number(action !== 'alternate'));
                if (!m.g.visible) continue;
                for (const node of pieces) {
                    if (!node.parent.visible) continue;
                    const p = node.geometry.attributes.position, e = node.matrixWorld.elements;
                    for (let k = 0; k < p.count; k++) {
                        const z = e[2]*p.getX(k) + e[6]*p.getY(k) + e[10]*p.getZ(k) + e[14];
                        depth = Math.min(depth,-z);
                    }
                }
            }
            if (action === 'ads' && w.kind === 'sniper') assert.equal(depth,Infinity);
            else assert.ok(Number.isFinite(depth) && depth > view.camera.near, w.id + ' ' + action + ' ' + depth);
        }
    }
});

test('colored variants fit the camera budget with no draw-call increase over 1g for any item', () => {
    function counts(v,i) {
        const m = update(v,i);
        v.camera.aspect = 16/9;
        v.camera.updateProjectionMatrix();
        v.camera.updateMatrixWorld();
        const projection = new THREE.Matrix4().multiplyMatrices(v.camera.projectionMatrix,v.camera.matrixWorldInverse);
        const f = new THREE.Frustum().setFromProjectionMatrix(projection);
        let calls = 0, tris = 0;
        m.g.traverseVisible(n => {
            if (!n.isMesh || !f.intersectsObject(n)) return;
            const g = n.geometry;
            calls += Array.isArray(n.material) ? g.groups.length : 1;
            tris += (g.index?.count ?? g.attributes.position.count) / 3;
        });
        return { tris, calls };
    }
    for (const actor of [null, {color:0}, {team:'blue'}, {team:'red'}]) {
        const before = new ViewModel({ reference1g:true }), now = new ViewModel();
        before.setOperator(actor);
        now.setOperator(actor);
        for (const [i,w] of WEAPONS.entries()) {
            const a = counts(before,i), b = counts(now,i);
            assert.ok(b.calls <= 18 && b.tris <= 3000 && b.calls <= a.calls, w.id + ' ' + JSON.stringify(b));
        }
    }
});

test('studio orbit fits both versions and restores hand visibility even when rendering fails', () => {
    const models = [new ViewModel({ reference1g:true }), new ViewModel()];
    const point = new THREE.Vector3();
    for (const [i,w] of WEAPONS.entries()) {
        const pair = models.map(v => update(v,i));
        for (const aspect of [.6,1.28,16/9,2]) {
            for (const side of [0,1]) {
                const m = pair[side];
                const renderer = { render(scene,camera) {
                    scene.updateMatrixWorld();
                    camera.updateMatrixWorld();
                    assert.ok(m.arms.every(a => !a.upper.visible && !a.h.visible));
                    let vertices = 0;
                    m.g.traverseVisible(node => {
                        if (!node.isMesh) return;
                        const p = node.geometry.attributes.position;
                        for (let n = 0; n < p.count; n++) {
                            point.fromBufferAttribute(p,n).applyMatrix4(node.matrixWorld).project(camera);
                            vertices++;
                            assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z)) < 1,
                                w.id + ' ' + aspect + ' ' + point.toArray());
                        }
                    });
                    assert.ok(vertices > 0);
                }};
                for (const [yaw,pitch] of [[.36,.32],[0,0],[1.57,.21],[1.56,1.25],[-.96,-1.2]]) {
                    drawEquipment(renderer,models,i,side,aspect,yaw,pitch);
                }
                assert.throws(() => drawEquipment({render() { throw Error('simulated'); }},
                    models,i,side,aspect,0,0),/simulated/);
                assert.ok(m.arms.every(a => a.upper.visible && a.h.visible));
            }
        }
    }
});

test('sniper stock is recessed from both receiver walls throughout the walking cycle', () => {
    const view = new ViewModel();
    const index = WEAPONS.findIndex(w => w.kind === 'sniper');
    const model = update(view, index);
    const walls = ['body', 'trim'].map(role => model.g.getObjectByName('vanguard-sniper-' + role));
    const state = { index, weapon: WEAPONS[index], drawLeft: 0, reloadLeft: 0, attackAge: Infinity, recoil: 0 };
    const walk = { ...player, vz: -3.016, moveMode: 'walk', height: 1.72 };
    const origin = new THREE.Vector3(), direction = new THREE.Vector3();
    const probe = new THREE.Raycaster();
    for (let frame = 0; frame < 144; frame++) {
        view.update(1/120, state, walk, false, 0, 0, 0);
        if (frame % 6 !== 5) continue;
        view.scene.updateMatrixWorld(true);
        for (const side of [-1, 1]) {
            for (const z of [-.148, -.18, -.215, -.25]) {
                origin.set(side * .11, .003, z).applyMatrix4(model.g.matrixWorld);
                direction.set(-side, 0, 0).transformDirection(model.g.matrixWorld);
                probe.set(origin, direction);
                const [receiver, stock] = walls.map(mesh => probe.intersectObject(mesh, false)[0]);
                assert.ok(receiver && stock);
                assert.ok(stock.distance - receiver.distance > .002, 'overlapping stock at ' + z);
            }
        }
    }
});

test('knife, MP5 and RPG gloves touch both sides of the held mesh during inspection', () => {
    // Work in the local space of the grip so camera motion cannot fake a contact.
    const view = new ViewModel();
    for (const [index, rear, front] of [[0,-.265,-.373], [4,-.305,-.373], [7,.034,-.085]]) {
        view.reset();
        const m = update(view,index);
        const hand = m.knifeHand || m.support;
        const descriptor = m.tool || m.g;
        const surface = equipment(m).find(mesh => mesh.name.endsWith('-trim'));
        const geo = surface.geometry;
        const vertices = hand.children[0].geometry.attributes.position;
        view.inspect();
        let previous = 0;
        for (const frame of [0, 68, 99, 144, 198]) {
            if (frame) update(view,index,0,'idle',(frame-previous)/120);
            previous = frame;
            const toGrip = descriptor.matrixWorld.clone().invert().multiply(hand.matrixWorld);
            const point = new THREE.Vector3(), closest = point.clone(), face = new THREE.Triangle();
            const sides = new Set();
            for (let k=0;k<vertices.count;k++) {
                hand.children[0].getVertexPosition(k,point).applyMatrix4(toGrip);
                if (point.z < front || point.z > rear || Math.abs(point.x) < .012) continue;
                for (let j=0; j<geo.index.count; j+=3) {
                    face.setFromAttributeAndIndices(geo.attributes.position,
                        geo.index.getX(j),geo.index.getX(j+1),geo.index.getX(j+2));
                    if (face.closestPointToPoint(point,closest).distanceTo(point) < .003) {
                        sides.add(Math.sign(point.x));
                        break;
                    }
                }
                if (sides.size === 2) break;
            }
            assert.equal(sides.size,2,WEAPONS[index].id+' contact at frame '+frame);
            if (m.tool) {
                assert.equal(m.guard.parent,m.g);
                assert.equal(hand.parent,m.tool);
            }
        }
    }
});

test('R-357 uses a rotating cylinder and a lateral opening, with a seated return', () => {
    const view = new ViewModel();
    const index = WEAPONS.findIndex(w => w.id === 'revolver');
    const m = update(view,index);
    update(view,index,.08,'fire');
    assert.ok(m.slide.rotation.z > .4);
    assert.equal(m.slide.position.z,m.slide.userData.home.z);
    update(view,index,WEAPONS[index].reload*.49,'reload');
    assert.ok(m.slide.position.x < -.08);
    assert.equal(m.magazine.parent,m.support);
    update(view,index,0,'idle',.15);
    assert.equal(m.magazine.parent,m.g);
    assert.ok(m.slide.position.equals(m.slide.userData.home));
});
