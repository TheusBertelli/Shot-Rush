import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { roundOutcome, clearRound, paintRound } from '../../../public/js/ui/round-presentation.js';
import { finishRate, finishActors } from '../../../public/js/ui/finish-shot.js';
import { indexStaticMap } from '../../../public/js/world/spatial-index.js';
import { cast } from '../../../public/js/weapons/ballistics.js';
import { navigationFor } from '../../../public/js/world/navigation.js';
import { blocked, RULES } from '../../../public/js/engine/physics.js';

test('duel plate follows team, waits for opponents and distinguishes simultaneous wipes', () => {
    for (const team of ['blue','red']) {
        const result = { phase: 'result', last: team };
        assert.equal(roundOutcome(result, team), 'win');
        assert.equal(roundOutcome(result, team === 'blue' ? 'red' : 'blue'), 'loss');
        assert.equal(roundOutcome({ ...result, last: null }, team), 'tie');
        assert.equal(roundOutcome({ ...result, waiting: true }, team), null);
        assert.equal(roundOutcome({ phase: 'fight' }, team), null);
    }
});

test('repeated snapshots hold a single banner, buy countdown uses actual binding and stays silent', () => {
    const node = () => ({ children: [], dataset: {}, setAttribute() {}, remove() {},
        append(child) { this.children.push(child); this.lastChild = child; } });
    const hud = node(), samples = [];
    const root = { createElement: node, getElementById: () => hud, documentElement: { lang: 'en' } };
    const round = { number: 19, phase: 'equip', timer: 8 };
    const paint = () => paintRound(round, 'red', { sample: name => samples.push(name) },
        { bindings: { shop: 'KeyF' } }, root);
    paint();
    round.timer = 3.2;
    paint();
    assert.equal(hud.children.length, 1);
    assert.equal(hud.lastChild.lastChild.textContent, '0:04');
    assert.match(hud.lastChild.children[2].textContent, /^F · /);
    assert.equal(hud.lastChild.children[1].textContent, 'BUY PHASE');
    round.phase = 'fight';
    paint();
    round.phase = 'result';
    round.last = null;
    paint();
    assert.deepEqual(samples, []);
    round.last = 'red';
    paint();
    paint();
    assert.deepEqual(samples, ['result-round-win']);
    assert.equal(hud.lastChild.children[1].textContent, 'VICTORY');
    clearRound();
    round.last = 'blue';
    paint();
    paint();
    assert.deepEqual(samples, ['result-round-win', 'result-round-loss']);
    clearRound();
});

test('finish time slows continuously and reconciles a kill without touching game or network state', () => {
    let rate = 1;
    for (let i = 0; i <= 100; i++) {
        const next = finishRate(i / 100);
        assert.ok(next > 0 && next < rate);
        rate = next;
    }
    const original = Object.freeze({ id: 'Bot', netId: '1', hp: 100, x: 2, visual: {}, arsenal: {} });
    const packet = Object.freeze({ id: '1', hp: 0, x: 3, respawn: 1.5 });
    const [actor] = finishActors([original], [packet]);
    assert.equal(actor.id, 'Bot');
    assert.equal(actor.hp, 0);
    assert.equal(actor.visual, original.visual);
    actor.x++;
    assert.equal(original.x, 2);
    assert.equal(packet.x, 3);
});

test('extended duel courts have four protected seats, reachable exits and baked navigation parity', () => {
    for (const [name, w, d] of [['relay',28,32],['kiln',32,34]]) {
        const map = indexStaticMap(JSON.parse(fs.readFileSync('public/data/maps/' + name + '.json')));
        assert.equal(map.width, w);
        assert.equal(map.depth, d);
        assert.equal(map.barrier, d/2-4);
        const nav = navigationFor(map);
        const baked = JSON.parse(fs.readFileSync('server/data/navigation/' + name + '.json'));
        assert.deepEqual(nav.walkable.map(n => n.id), baked.walkable);
        assert.equal(map.tdmSpawns.length, 4);
        for (const a of map.tdmSpawns) {
            assert.ok(Math.abs(a.z) > map.barrier);
            assert.equal(blocked(map, a.x, a.z, 0, RULES.height), false);
            assert.ok(nav.walkable.some(n => Math.hypot(n.x - a.x, n.z - a.z) < 1.3));
            for (const b of map.tdmSpawns.filter(b => b.team !== a.team)) {
                const length = Math.hypot(a.x-b.x, a.z-b.z);
                const hit = cast(map, [], [a.x,1.6,a.z], [(b.x-a.x)/length,0,(b.z-a.z)/length], length);
                assert.ok(hit.world);
            }
        }
    }
});

test('49 handling events, menu fallback and two localized-outcome voices are distinct PCM masters', () => {
    const records = JSON.parse(fs.readFileSync('docs/audio-mastering-221.json'));
    const hashes = new Set();
    for (const [name, record] of Object.entries(records)) {
        const data = fs.readFileSync('public/' + (name.startsWith('round-') ? 'music/' : 'audio/') + name);
        const hash = createHash('sha256').update(data).digest('hex');
        assert.equal(hash, record.sha256);
        assert.equal(data.readUInt32LE(24), 48000);
        assert.equal(record.clippedSamples, 0);
        if (name.startsWith('ag-equip-')) assert.ok(record.truePeakEstimateDbfs < -12);
        hashes.add(hash);
    }
    assert.equal(hashes.size, 52);
    assert.equal(createHash('sha256').update(fs.readFileSync('public/music/silent-extraction.mp3')).digest('hex'), '52c65915d78ef145c3f6342e4e8d1da21c71eab1955e2aef213e3fc8aba94aa7');
});
