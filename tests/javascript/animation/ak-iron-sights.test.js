import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { PerspectiveCamera, Raycaster, Vector3 } from '../../../public/vendor/three.module.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { shotDirection } from '../../../public/js/weapons/ballistics.js';
import { AK_SIGHT_HEIGHT } from '../../../public/js/models/arsenal-forms.js';
import { paintIronSights, paintWeaponAim } from '../../../public/js/ui/hud/weapon-status-common.js';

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

// Measure the actual steel edges after the mesh has been fitted to the rig.
// Use the two inner corners of the rear leaf and the flat tip of the post.
function sightEdges(body, near, far) {
    const positions = body.geometry.attributes.position;
    const points = [];
    for (let k = 0; k < positions.count; k++) {
        const v = new Vector3().fromBufferAttribute(positions, k);
        if (v.z > near || v.z < far || Math.abs(v.y - AK_SIGHT_HEIGHT) > 1e-7) continue;
        points.push(v);
    }
    const left = points.filter(v => v.x < 0).sort((a,b) => b.x - a.x);
    const right = points.filter(v => v.x > 0).sort((a,b) => a.x - b.x);
    assert.ok(left.length && right.length);
    const center = left[0].clone().lerp(right[0], .5);
    return { center, left: left[0], outer: left.at(-1) };
}

test('AK post and notch track the same aim ray while moving, turning and firing', () => {
    for (const [width, height, fps] of [[1024, 768, 30], [1366, 768, 60], [1920, 1080, 120], [2560, 1080, 144]]) {
        for (const reduced of [false, true]) {
            const view = new ViewModel(), a = kit(), dt = 1 / fps;
            view.camera.aspect = width / height;
            view.camera.updateProjectionMatrix();
            view.update(0, a, player, false, 0, 0, 0);
            const model = view.models[a.index];
            const body = model.g.getObjectByName('vanguard-rifle-body');
            const leaf = sightEdges(body, -.16, -.18);
            const post = sightEdges(body, -.64, -.66);
            const project = p => body.localToWorld(p.clone()).project(view.camera);
            const stock = model.g.getObjectByName('vanguard-rifle-trim');
            stock.geometry.computeBoundingBox();
            const world = new PerspectiveCamera(79, width / height, .1, 160);
            world.position.set(-12, 1.6, 5);
            const pixelError = (a, b) =>
                Math.hypot((a.x-b.x)*width, (a.y-b.y)*height) / 2;
            for (let i = 0; i < fps; i++) {
                if (i === Math.floor(fps / 2)) {
                    view.shot(a.weapon);
                    a.attackAge = 0;
                    a.recoil = .6;
                }
                view.update(dt, a, moving, true, 29, -24, .07, reduced);
                model.g.updateMatrixWorld(true);
                for (const arm of model.arms) assert.ok(arm.reachError < 1e-7);
                const yaw = i / fps, pitch = -.4 + .005 * i;
                world.rotation.set(pitch, yaw, .015, 'YXZ');
                world.updateMatrixWorld(true);
                const tracer = new Vector3(...view.muzzleWorld(world, a.index)).project(world);
                const muzzle = model.flash.getWorldPosition(new Vector3()).project(view.camera);
                assert.ok(pixelError(tracer, muzzle) < .01);
                if ((i + 1) * dt >= .19) assert.ok(view.ironSightsReady);
                if (view.ironSightsReady) {
                    const stockDepth = -stock.localToWorld(stock.geometry.boundingBox.max.clone()).z;
                    assert.ok(stockDepth > view.camera.near);
                    const shot = new Vector3(...shotDirection(yaw, pitch, 0))
                        .multiplyScalar(30).add(world.position).project(world);
                    for (const part of [leaf, post]) {
                        const center = project(part.center);
                        assert.ok(Math.abs(center.z) < 1);
                        assert.ok(pixelError(center, shot) < .01);
                        assert.ok(pixelError(center, { x: 0, y: 0 }) < .01);
                    }
                    const span = p => pixelError(shot, project(p)) * 2 / height;
                    assert.ok(span(leaf.outer) > .18 && span(leaf.outer) < .29);
                    assert.ok(span(leaf.left) > .04 && span(leaf.left) < .07);
                    assert.ok(span(post.outer) > .009 && span(post.outer) < .017);
                    if (model.flash.visible) assert.ok(model.flash.scale.x < .6);
                }
                a.attackAge += dt;
                a.recoil *= Math.exp(-15 * dt);
            }
        }
    }
});

test('the AK notch is open above and on both sides of the tip, with no glass in the sight line', () => {
    const view = new ViewModel(), a = kit();
    for (let i = 0; i < 18; i++) view.update(1/60, a, player, true, 0, 0, 0);
    const model = view.models[a.index];
    model.g.updateMatrixWorld(true);
    assert.equal(model.g.getObjectByName('ak-reflex-glass'), undefined);
    const ray = new Raycaster();
    const hit = (x, y) => {
        ray.setFromCamera({ x, y }, view.camera);
        return ray.intersectObject(model.g, true)
            .find(h => h.object.visible && h.object.name.startsWith('vanguard-'));
    };
    // NDC here uses a square viewport. Probe both sides, not just the center line.
    assert.equal(hit(0, .004), undefined);
    for (const side of [-1, 1]) {
        assert.equal(hit(.028 * side, -.016), undefined);
        assert.ok(hit(.080 * side, -.016).distance < .6);
    }
    assert.ok(hit(0, -.006).distance > .9);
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
        assert.ok(!view.ironSightsReady);
        assert.ok(Math.abs(view.camera.fov - 63) < .001);
        a[key] = 0;
    }
    for (let i = 0; i < 55; i++) frame();
    const m4 = kit('m4a1');
    view.update(1 / 60, m4, player, false, 0, 0, 0);
    assert.equal(view.ads, 0);
    assert.equal(view.camera.fov, 63);
    assert.equal(view.ironSightsReady, false);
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

test('the HUD hands off only after the AK aligns and returns on release or a switch', () => {
    const old = globalThis.document;
    const set = new Set();
    const reticle = { classList: { toggle: (name, on) => on ? set.add(name) : set.delete(name) } };
    const scope = {};
    globalThis.document = { getElementById: id => id === 'scope' ? scope : reticle };
    try {
        const view = new ViewModel(), a = kit();
        const tick = (gun, aim) => {
            view.update(1 / 60, gun, player, aim, 0, 0, 0);
            paintIronSights(view.ironSightsReady);
        };
        paintWeaponAim(a.weapon, true, false, true);
        tick(a, true);
        assert.ok(set.has('focus') && !set.has('iron-sights-ready'));
        for (let i = 0; i < 16; i++) tick(a, true);
        assert.ok(set.has('iron-sights-ready'));
        tick(a, false);
        assert.ok(!set.has('iron-sights-ready'));
        for (let i = 0; i < 16; i++) tick(a, true);
        assert.ok(set.has('iron-sights-ready'));
        const m4 = kit('m4a1');
        tick(m4, true);
        paintWeaponAim(m4.weapon, true, false, true);
        assert.ok(set.has('focus') && !set.has('iron-sights-ready'));
        paintWeaponAim(kit('sniper').weapon, true, true, false);
        assert.ok(!scope.hidden && reticle.hidden);
        paintWeaponAim(a.weapon, false, false, false);
        assert.ok(scope.hidden && reticle.hidden);
    } finally {
        if (old === undefined) delete globalThis.document;
        else globalThis.document = old;
    }
});
