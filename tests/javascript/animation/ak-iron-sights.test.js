import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { Vector3 } from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { AK_SIGHT_HEIGHT } from '../../../public/js/models/arsenal-forms.js';
import { paintWeaponAim } from '../../../public/js/ui/hud/weapon-status-common.js';

const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === '/vendor/three.module.js' ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
const { ViewModel } = await import('../../../public/js/weapons/viewmodel.js');
const player = { vx: 0, vz: 0, grounded: true, height: 1.72, yaw: 0 };
const moving = { ...player, vx: 4, vz: -3, height: 1.16 };
function kit(id = 'ak') {
    const index = WEAPONS.findIndex(w => w.id === id), weapon = WEAPONS[index];
    return { weapon, index, attackAge: Infinity, attackVariant: 1, reloadLeft: 0,
        reloadTotal: weapon.reload, drawLeft: 0, recoil: 0 };
}

// Probe the actual mesh rather than testing the position of an empty helper.
function centerOfTop(model, near, far) {
    const body = model.g.getObjectByName('vanguard-rifle-body');
    const pos = body.geometry.attributes.position;
    let low = Infinity, high = -Infinity;
    for (let k = 0; k < pos.count; k++) {
        if (pos.getZ(k) > near || pos.getZ(k) < far ||
            Math.abs(pos.getY(k) - AK_SIGHT_HEIGHT) > 1e-7) continue;
        low = Math.min(low, pos.getX(k));
        high = Math.max(high, pos.getX(k));
    }
    assert.ok(low < 0 && high > 0);
    return new Vector3((low + high) / 2, AK_SIGHT_HEIGHT, (near + far) / 2);
}

test('AK front post and rear notch share the optical axis while moving, turning and firing', () => {
    for (const [width, height, fps] of [[1024, 768, 30], [1366, 768, 60], [1920, 1080, 120], [2560, 1080, 144]]) {
        for (const reduced of [false, true]) {
            const view = new ViewModel(), a = kit(), dt = 1 / fps;
            view.camera.aspect = width / height;
            view.camera.updateProjectionMatrix();
            view.update(0, a, player, false, 0, 0, 0);
            const model = view.models[a.index];
            const post = centerOfTop(model, -.648, -.658);
            const notch = centerOfTop(model, -.197, -.213);
            const projection = new Vector3();
            for (let i = 0; i < fps; i++) {
                if (i === Math.floor(fps / 2)) {
                    view.shot(a.weapon);
                    a.attackAge = 0;
                    a.recoil = .6;
                }
                view.update(dt, a, moving, true, 29, -24, .07, reduced);
                model.g.updateMatrixWorld(true);
                for (const arm of model.arms) assert.ok(arm.reachError < 1e-7);
                if ((i + 1) * dt >= .19) {
                    for (const anchor of [post, notch]) {
                        projection.copy(anchor).applyMatrix4(model.g.matrixWorld).project(view.camera);
                        assert.ok(Math.hypot(projection.x * width, projection.y * height) / 2 < .01);
                        assert.ok(Math.abs(projection.z) < 1);
                    }
                    if (model.flash.visible) assert.ok(model.flash.scale.x < .6);
                }
                a.attackAge += dt;
                a.recoil *= Math.exp(-15 * dt);
            }
        }
    }
});

test('AK ADS releases while reloading or drawing and never carries over to a different gun', () => {
    const view = new ViewModel(), a = kit();
    const frame = () => view.update(1 / 120, a, player, true, 0, 0, 0);
    for (const key of ['reloadLeft', 'drawLeft']) {
        for (let i = 0; i < 55; i++) frame();
        const model = view.models[a.index], pos = model.g.position.clone();
        assert.ok(view.ads > .999);
        for (let i = 0; i < 48; i++) {
            a[key] = Math.max(.001, (key === 'reloadLeft' ? a.reloadTotal : .24) - i / 120);
            frame();
            assert.ok(pos.distanceTo(model.g.position) < .05, key);
            pos.copy(model.g.position);
        }
        assert.ok(view.ads < .001);
        a[key] = 0;
    }
    for (let i = 0; i < 55; i++) frame();
    const m4 = kit('m4a1');
    view.update(1 / 60, m4, player, false, 0, 0, 0);
    assert.equal(view.ads, 0);
    assert.equal(view.models[a.index].g.visible, false);
    assert.equal(view.models[m4.index].g.position.x, .24);
    view.reset();
    assert.equal(view.adsSpring.velocity, 0);
});

test('AK ADS yields to hip fire smoothly when tapped and cancels inspection', () => {
    const view = new ViewModel(), a = kit();
    const tick = aim => view.update(1 / 120, a, player, aim, 0, 0, 0);
    tick(false);
    view.inspect();
    for (let i = 0; i < 80; i++) tick(false);
    tick(true);
    assert.equal(view.inspectLeft, 0);
    for (let i = 0; i < 24; i++) tick(true);
    const model = view.models[a.index], last = model.g.position.clone();
    for (let i = 0; i < 160; i++) {
        tick(i < 90 && i % 12 < 5);
        assert.ok(last.distanceTo(model.g.position) < .05);
        last.copy(model.g.position);
    }
    assert.ok(Math.abs(model.g.position.x - .24) < 1e-6);
});

test('iron reticle handoff is restricted to AK ADS and clears for a scope, release or death', () => {
    const old = globalThis.document;
    const set = new Set();
    const reticle = { classList: { toggle: (name, on) => on ? set.add(name) : set.delete(name) } };
    const scope = {};
    globalThis.document = { getElementById: id => id === 'scope' ? scope : reticle };
    try {
        const { weapon } = kit();
        paintWeaponAim(weapon, true, false, true);
        assert.ok(set.has('iron-sight'));
        paintWeaponAim(weapon, false, false, true);
        assert.ok(!set.has('iron-sight'));
        paintWeaponAim(kit('m4a1').weapon, true, false, true);
        assert.ok(set.has('focus') && !set.has('iron-sight'));
        paintWeaponAim(kit('sniper').weapon, true, true, false);
        assert.ok(!scope.hidden && reticle.hidden && !set.has('iron-sight'));
        paintWeaponAim(weapon, false, false, false);
        assert.ok(scope.hidden && reticle.hidden && !set.has('iron-sight'));
    } finally {
        if (old === undefined) delete globalThis.document;
        else globalThis.document = old;
    }
});
