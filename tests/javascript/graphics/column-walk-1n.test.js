import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import test from 'node:test';
import { MAPS } from '../../../public/js/world/map.js';
import { propBatches, propFamily, selectProps } from '../../../public/js/world/prop-models.js';
import { RULES } from '../../../public/js/engine/movement-rules.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { CameraMotion, OperatorMotion } from '../../../public/js/models/vanguard-motion.js';
import * as THREE from '../../../public/vendor/three.module.js';

const vendor = new URL('../../../public/vendor/three.module.js', import.meta.url).href;
const loader = `export function resolve(id, context, next) {
    return next(id === "/vendor/three.module.js" ? ${JSON.stringify(vendor)} : id, context);
}`;
register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
const { ViewModel } = await import('../../../public/js/weapons/viewmodel.js');

test('Fitted columns close every edge and seal their whole footprint at both junctions', () => {
    let count = 0;
    for (const id of Object.keys(MAPS)) for (const suffix of ['', '-ffa']) {
        const path = new URL('../../../public/data/maps/' + id + suffix + '.json', import.meta.url);
        const map = JSON.parse(readFileSync(path));
        for (const b of selectProps(map)) {
            if (propFamily(b, map.theme) !== 'column') continue;
            count++;
            const ends = [0, 0];
            const edges = new Map();
            for (const { position } of propBatches([b], map.theme, map.blocks, true)) {
                const data = new Float32Array(position);
                const read = i => new THREE.Vector3().fromArray(data, i);
                for (let i = 0; i < data.length; i += 9) {
                    const tri = new THREE.Triangle(read(i), read(i + 3), read(i + 6));
                    const vertices = [tri.a, tri.b, tri.c];
                    assert.ok(tri.getArea() > 1e-6);
                    for (const [index, y] of [b.y, b.y + b.h].entries()) {
                        if (vertices.every(p => Math.abs(p.y - y) < 1e-6)) {
                            ends[index] += tri.getArea();
                            const normal = tri.getNormal(new THREE.Vector3());
                            assert.ok(Math.abs(normal.y - (index ? 1 : -1)) < 1e-6);
                        }
                    }
                    for (const [j, p] of vertices.entries()) {
                        const a = p.toArray().join(','), c = vertices[(j + 1) % 3].toArray().join(',');
                        const key = a < c ? a + '|' + c : c + '|' + a;
                        const edge = edges.get(key) ?? [0, 0];
                        edge[a < c ? 0 : 1]++;
                        edges.set(key, edge);
                    }
                }
            }
            for (const edge of edges.values()) assert.deepEqual(edge, [1, 1], b.id);
            for (const area of ends) assert.ok(Math.abs(area - b.w * b.d) < 1e-5, b.id);
        }
    }
    assert.equal(count, 60);
});

test('Walking follows one clock regardless of frame rate, with a stable supporting boot', () => {
    const speed = RULES.slow;
    for (const fps of [30, 60, 120]) {
        const camera = new CameraMotion(), body = new OperatorMotion();
        const actor = { vz: -speed, height: RULES.height, grounded: true, number: 0 };
        const v = { hips: new THREE.Group(), belt: new THREE.Group() };
        const foot = { ankle: new THREE.Group(), sign: 1, target: new THREE.Vector3() };
        for (let i = 0; i < fps; i++) {
            camera.update(actor, 1 / fps, false, false);
            body.update(actor, { side: 0, forward: speed }, 1 / fps, 0);
            assert.equal(camera.phase, body.phase);
        }
        assert.ok(Math.abs(camera.phase - (Math.PI * speed / 1.25) % (2 * Math.PI)) < 1e-8);
        body.phase = 0;
        function plantedZ(dt) {
            body.update(actor, { side: 0, forward: speed }, dt, 0);
            body.pelvis(v, 0);
            body.foot(foot, v.hips, 0, .111, .065);
            const point = v.hips.localToWorld(foot.target.clone());
            assert.ok(Math.abs(point.y - .065) < 1e-6 && v.hips.position.x > 0);
            return point.z;
        }
        const start = plantedZ(0);
        assert.ok(Math.abs(plantedZ(1 / fps) - speed / fps - start) < .01);
    }
});

test('The live rig ignores legacy bob and stays readable while walking', () => {
    const a = new ViewModel(), b = new ViewModel();
    const pose = { vx: 0, vz: -RULES.slow, yaw: 0, grounded: true };
    const weapon = WEAPONS[6];
    const state = { weapon, index: 6, attackAge: Infinity, drawLeft: 0, reloadLeft: 0, recoil: 0 };
    const samples = [];
    for (let k = 0; k < 360; k++) {
        a.update(1 / 120, state, pose, false, 0, 0, .025 * Math.sin(k / 11));
        b.update(1 / 120, state, pose, false, 0, 0, 0);
        const group = a.models[6].g;
        assert.ok(group.position.equals(b.models[6].g.position));
        if (k > 90) samples.push(group.position.y);
    }
    const range = Math.max(...samples) - Math.min(...samples);
    assert.ok(range > .006 && range < .015, String(range));
});
