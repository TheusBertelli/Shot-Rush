import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawArena, arenaSize } from '../../../public/js/ui/arena-preview.js';
import { MAPS, DUEL_MAPS } from '../../../public/js/world/map.js';
import { safeSpawn, visible } from '../../../public/js/entities/bot-ai.js';
import { RULES, blocked } from '../../../public/js/engine/physics.js';

const load = id => JSON.parse(readFileSync('public/data/maps/' + id + '.json'));
const noop = () => {};
function markers(map, mode, size) {
    const points = [];
    const ctx = { moveTo: noop, lineTo: noop, beginPath: noop, closePath: noop, save: noop,
        restore: noop, setLineDash: noop, clearRect: noop, fill: noop, stroke: noop,
        arc(x, y) { points.push([x, y]); } };
    drawArena({ width: 760, height: 460, getContext: () => ctx }, map, mode, size);
    for (const [x, y] of points)
        assert.ok(x > 0 && x < 760 && y > 0 && y < 460, map.id);
    assert.match(arenaSize(map), /^(Compacto|Pequeno|Médio|Grande)$/);
    return points.length;
}
test('map picker marks actual spawn pads in every format', () => {
    for (const id of Object.keys(MAPS)) {
        const ffa = load(id + '-ffa'), tdm = load(id);
        assert.equal(markers(ffa, 'ffa'), ffa.spawns.length);
        assert.equal(markers(tdm, 'tdm'), tdm.tdmSpawns.length);
        for (const s of tdm.tdmSpawns)
            assert.equal(Math.abs(s.z) - 5, tdm.depth / 2 - tdm.baseDepth);
    }
    for (const id of DUEL_MAPS) {
        const court = load(id);
        for (const n of [1, 2]) assert.equal(markers(court, 'tdm', n), n * 2);
    }
});
test('FFA returns out of enemy sight and away from the last death on all nine maps', () => {
    for (const id of Object.keys(MAPS)) {
        const map = load(id + '-ffa');
        const death = map.spawns[0];
        const opponent = { ...map.spawns[1], hp: 100, quiet: .5 };
        for (const roll of [0, .45, .99]) {
            const s = safeSpawn(map, [opponent], [], null, [death], () => roll, [], death);
            assert.ok(Math.hypot(s.x - death.x, s.z - death.z) >= 12, id);
            const eye = [opponent.x, opponent.y + RULES.height - RULES.eyeOffset, opponent.z];
            assert.equal(visible(map, [s.x, s.y + 1.5, s.z], eye), false, id);
        }
    }
});

test('all 72 starting views face a clear path through the team base', () => {
    for (const id of Object.keys(MAPS)) {
        const arena = load(id);
        for (const s of arena.tdmSpawns) {
            assert.ok(s.z * Math.cos(s.yaw) > 0, id);
            for (let i = 1; i <= 80; i++) {
                const x = s.x - Math.sin(s.yaw) * i / 10;
                const z = s.z - Math.cos(s.yaw) * i / 10;
                assert.equal(blocked(arena, x, z, s.y, RULES.height), false, id);
            }
        }
    }
});
