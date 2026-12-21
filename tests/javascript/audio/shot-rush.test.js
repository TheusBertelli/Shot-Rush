import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { groundMaterial, footMaterial } from '../../../public/js/world/surfaces.js';
const read = file => readFileSync(new URL('../../../' + file, import.meta.url));
const metrics = JSON.parse(read('docs/audio-mastering-200.json'));

test('three result cues, three score loops and twelve surface contacts match the delivered PCM masters', () => {
    const hashes = new Set();
    for (const [name, data] of Object.entries(metrics)) {
        const score = name.startsWith('board-'), cue = name.startsWith('ag-result-');
        const raw = read('public/' + (score ? 'music/' : 'audio/') + name);
        assert.equal(raw.toString('ascii', 8, 12), 'WAVE');
        assert.equal(raw.readUInt16LE(20), 1);
        assert.equal(raw.readUInt16LE(22), score || cue ? 2 : 1);
        assert.equal(raw.readUInt32LE(24), 48000);
        assert.equal(raw.readUInt16LE(34), 16);
        assert.equal(raw.readUInt32LE(40), raw.length - 44);
        assert.equal(data.clippedSamples, 0);
        assert.ok(data.truePeakEstimateDbfs < -1);
        const checksum = createHash('sha256').update(raw).digest('hex');
        assert.equal(checksum, data.sha256, name);
        hashes.add(checksum);
    }
    assert.equal(hashes.size, 18);
    for (const outcome of ['win','loss','tie']) {
        assert.equal(metrics['ag-result-' + outcome + '.wav'].seconds, 3.76);
        assert.ok(metrics['board-' + outcome + '.wav'].seconds > 9);
    }
});

test('Foundry ground and industrial platforms use the updated contact families', () => {
    for (const arena of ['foundry', 'foundry-ffa']) {
        const map = JSON.parse(read('public/data/maps/' + arena + '.json'));
        assert.ok(['metal', 'stone'].includes(groundMaterial(map)));
        const materials = new Set(map.blocks.map(b => footMaterial(map, {x:b.x, y:b.y+b.h, z:b.z})));
        assert.ok(materials.has('metal'));
        for (const surface of ['metal', 'stone']) {
            for (let i = 1; i <= 4; i++) assert.ok(metrics['ag-step-' + surface + '-' + i + '.wav']);
            for (let i = 1; i <= 2; i++) assert.ok(metrics['ag-land-' + surface + '-' + i + '.wav']);
        }
    }
});
