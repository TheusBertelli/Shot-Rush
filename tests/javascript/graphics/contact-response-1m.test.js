import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import * as T from '../../../public/vendor/three.module.js';
import { MAPS } from '../../../public/js/world/map.js';
import { bearing, contactGeometry } from '../../../public/js/world/contact.js';
import { propBatches, selectProps } from '../../../public/js/world/prop-models.js';
import { artBatches } from '../../../public/js/world/arena-art.js';
import { choreography } from '../../../public/js/weapons/choreography.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { CameraMotion } from '../../../public/js/models/vanguard-motion.js';

const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === "/vendor/three.module.js" ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
const { Effects } = await import('../../../public/js/weapons/effects.js');

test('All supported props touch their bearing and the skyline fits the camera range', () => {
    for (const key of Object.keys(MAPS)) for (const suffix of ['', '-ffa']) {
        const path = new URL('../../../public/data/maps/' + key + suffix + '.json', import.meta.url);
        const map = JSON.parse(readFileSync(path));
        for (const b of selectProps(map)) {
            const support = bearing(b, map.blocks);
            if (!support) continue;
            const batches = propBatches([b], map.theme, [b], true);
            const ys = batches.flatMap(part => part.position.filter((_, i) => i % 3 === 1));
            assert.ok(Math.abs(Math.min(...ys) - b.y) < 1e-6, b.id);
            const { position, color } = contactGeometry(map, [b]);
            assert.equal(position.length * 4, color.length * 3);
            for (let i = 0; i < position.length; i += 3) {
                assert.equal(position[i + 1], b.y + .001);
                if (support === b) continue;
                assert.ok(Math.abs(position[i] - support.x) <= support.w / 2 + 1e-5);
                assert.ok(Math.abs(position[i + 2] - support.z) <= support.d / 2 + 1e-5);
            }
        }
        const bg = artBatches(map, { surfaceKits: false }).find(b => b.kind === 'backdrop');
        for (let i = 0; i < bg.position.length; i += 3) {
            assert.ok(Math.hypot(Math.abs(bg.position[i] + bg.x) + map.width / 2, bg.position[i + 1],
                Math.abs(bg.position[i + 2] + bg.z) + map.depth / 2) < 156);
        }
    }
});

test('Inspection rolls through both sides, including compact tools and long equipment', () => {
    for (const weapon of WEAPONS) {
        const state = { weapon, attackAge: 5, reloadLeft: 0, drawLeft: 0 };
        const a = choreography(state, 1.65 * .545).root;
        const b = choreography(state, 1.65 * .265).root;
        assert.ok(a[5] * b[5] < 0 && Math.abs(a[5] - b[5]) > .8);
        if (weapon.kind !== 'knife') assert.ok(a[4] > .95, weapon.id);
        assert.equal(choreography(state, .7, true).state, 'idle');
    }
});

test('Walk and strafe have different handling at equal speed, reduced movement suppresses both', () => {
    function sample(vx, vz, reduced = false) {
        const motion = new CameraMotion(), g = new T.Group();
        for (let i = 0; i < 80; i++) motion.update({ vx, vz, yaw: 0 }, 1 / 120, reduced, false);
        motion.apply(g, 0, false);
        return g;
    }
    assert.ok(sample(0, -2).position.length() > .003);
    assert.ok(sample(2, 0).position.distanceTo(sample(-2, 0).position) > .01);
    assert.equal(sample(2, 0, true).position.length(), 0);
});

test('Material impacts leave their surface, reuse their pool and expire cleanly', () => {
    const ctx = { createImageData: (x, y) => ({ data: new Uint8Array(4 * x * y) }), putImageData() {} };
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
    const scene = new T.Scene(), fx = new Effects(scene), size = scene.children.length;
    const styles = { metal: 'spark', concrete: 'chip', wood: 'splinter', snow: 'powder', sand: 'powder' };
    for (let k = 0; k < 8; k++) for (const [material, kind] of Object.entries(styles)) {
        const hit = { world: true, material, normal: [0, 0, 1], point: [0, 1, -2] };
        const start = fx.pc;
        fx.shot({ type: 'shot', weapon: WEAPONS[6], hit, direction: [0, 0, -1], origin: [0, 1, 0] });
        fx.tick(1 / 120);
        fx.flush();
        const first = fx.particles[start % 96];
        assert.equal(first.kind, kind);
        assert.ok(first.v.z > 0 && first.m.position.z > -2);
        assert.ok(fx.particleBatch.count <= 96 && first.m.matrix.elements.every(Number.isFinite));
    }
    assert.equal(scene.children.length, size);
    assert.ok(fx.smoke.every(s => s.m.isSprite && s.m.material.map === fx.smoke[0].m.material.map));
    for (let i = 0; i < 120; i++) fx.tick(1 / 120);
    fx.flush();
    assert.equal(fx.particleBatch.count, 0);
    assert.ok(fx.smoke.every(s => !s.m.visible));
});
