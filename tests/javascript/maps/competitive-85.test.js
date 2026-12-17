import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS } from '../../../public/js/world/map.js';
import { artBatches } from '../../../public/js/world/arena-art.js';
import { sectorPlates } from '../../../public/js/world/district.js';
import { exposedFaces } from '../../../public/js/world/surfaces.js';
import { RULES, blocked, createPlayer, stepPlayer } from '../../../public/js/engine/physics.js';
import { auditTactical } from '../../../tools/maps/audit-tactical-layout.mjs';

const read = path => readFileSync(new URL('../../../' + path, import.meta.url), 'utf8');
const report = JSON.parse(read('public/data/maps/tactical-audit.json')).results;
for (const name of Object.keys(MAPS)) {
    test('8.5 · ' + name + ' preserves gates, cover, navigation and readable sectors', () => {
        const layouts = [];
        for (const id of [name, name + '-ffa']) {
            const data = read('public/data/maps/' + id + '.json');
            const graph = read('server/data/navigation/' + id + '.json');
            assert.ok(data === read('public/js/world/' + id + '.json'), 'stale client mirror ' + id);
            assert.ok(graph === read('server/data/' + id + '.json'), 'stale server mirror ' + id);
            const map = JSON.parse(data);
            assert.equal(map.arenaDesign.edition, '8.5');
            assert.equal(map.trainingTargets.length, 8);
            const audit = auditTactical(map, JSON.parse(graph));
            assert.deepEqual(audit, report.find(a => a.map === id));
            assert.equal(audit.landmarks.length, 5);
            if (id === name) {
                assert.equal(audit.opposingTdmSpawnVisiblePairs, 0);
                for (const { blueSeconds, redSeconds } of audit.landmarks.slice(0, 3)) {
                    assert.ok(blueSeconds > 0 && redSeconds > 0);
                    assert.ok(Math.abs(blueSeconds - redSeconds) <= .4);
                }
            } else {
                assert.ok(audit.ffaPairsWithin24m > 0);
                assert.ok(audit.ffaVisiblePairsWithin24m <= audit.ffaPairsWithin24m / 4);
            }
            const batches = artBatches(map);
            assert.ok(batches.length <= 10);
            assert.ok(batches.reduce((n, b) => n + b.position.length / 9, 0) <= 2200);
            const b = batches.find(b => b.kind === 'backdrop');
            assert.equal(b.uv.length * 3, b.position.length * 2);
            assert.ok(b.uv.every(v => v >= 0 && v <= 1));
            const sides = new Set();
            for (let i = 0; i < b.position.length; i += 3) {
                const x = b.position[i] + b.x, z = b.position[i + 2] + b.z;
                const dx = Math.abs(x) - map.width / 2, dz = Math.abs(z) - map.depth / 2;
                assert.ok(Math.max(dx, dz) > 5 && Number.isFinite(b.position[i + 1]));
                sides.add(dx > dz ? Math.sign(x) : 2 * Math.sign(z));
            }
            assert.equal(sides.size, 4);
            const faces = exposedFaces(map.blocks);
            const plates = sectorPlates(map, faces);
            assert.deepEqual(plates.map(p => p.zone).sort(), [0, 0, 1, 1, 2, 2]);
            for (const plate of plates) {
                assert.ok(faces.some(f => f.id === plate.id && f.axis !== 1 && plate.points.every(p =>
                    Math.abs(p[f.axis] - f.plane - f.sign * .008) < 1e-6 &&
                    p[f.u] >= f.rect[0] && p[f.u] <= f.rect[1] &&
                    p[f.v] >= f.rect[2] && p[f.v] <= f.rect[3])), 'unsupported plate ' + plate.id);
            }
            layouts.push(map.blocks);
        }
        assert.notDeepEqual(...layouts);
    });
}

test('8.5 · diagonal input retains its tangential component along either wall axis', () => {
    for (const horizontal of [true, false]) {
        const wall = { x: 0, z: 0, y: 0, w: horizontal ? 20 : 1, d: horizontal ? 1 : 20, h: 4 };
        const map = { width: 40, depth: 40, blocks: [wall], ramps: [] };
        const p = createPlayer({ x: horizontal ? 0 : -2, y: 0, z: horizontal ? 2 : 0 });
        for (let i = 0; i < 160; i++) {
            stepPlayer(p, { forward: true, right: true }, map);
            assert.ok(!blocked(map, p.x, p.z, p.y, p.height));
        }
        assert.equal(horizontal ? p.vz : p.vx, 0);
        assert.ok(Math.abs((horizontal ? p.vx : -p.vz) - RULES.sprint / Math.SQRT2) < 1e-6);
    }
});

test('8.5 · release and right-angle input remain bounded at 120 Hz', () => {
    const map = { width: 60, depth: 60, blocks: [], ramps: [] };
    const p = createPlayer({ x: 0, y: 0, z: 0 });
    for (let i = 0; i < 120; i++) stepPlayer(p, { right: true }, map);
    const turn = { ...p };
    assert.equal(p.vx, 5.8);
    for (let i = 0; i < 20; i++) stepPlayer(p, {}, map);
    assert.ok(p.vx > 0);
    stepPlayer(p, {}, map);
    assert.equal(p.vx, 0);
    for (let i = 0; i < 16; i++) {
        stepPlayer(turn, { forward: true }, map);
        assert.ok(Math.hypot(turn.vx, turn.vz) <= RULES.sprint + 1e-6);
    }
    assert.ok(Math.abs(turn.vx) <= .05 && turn.vz < -5);
});
