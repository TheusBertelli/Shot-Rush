import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { WEAPONS, shotSpread } from '../../../public/js/weapons/config.js';
import { Arsenal } from '../../../public/js/weapons/arsenal.js';
import { FireFeedback } from '../../../public/js/network/fire-feedback.js';
import { handling, resumeChain, applySpray } from '../../../public/js/weapons/handling.js';
import { moveAim, recoverAim, weaponKick } from '../../../public/js/weapons/camera-recoil.js';

const map = { blocks: [], ramps: [], width: 100, depth: 100 };
const actor = () => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, height: 1.72, grounded: true });
const dt = 1 / 120;

test('Short pauses recover once per shot, and held fire retains its cadence', () => {
    for (const w of WEAPONS.filter(w => w.auto)) {
        const h = handling(w);
        for (const chain of [1, 4, 10, w.mag - 1]) {
            assert.equal(resumeChain(w, chain, .125), chain);
            assert.equal(resumeChain(w, chain, h.reset), 0);
        }
        const half = (h.reset + h.sprayHold) / 2;
        assert.equal(resumeChain(w, 10, half), 5);
        for (let i = 0; i < 12; i++) {
            const point = n => applySpray({ yaw: 0, pitch: 0 }, w, n, 1, false);
            assert.ok(point(i + 1).pitch >= point(i).pitch);
        }
    }
});

test('Manual compensation is preserved across transient camera recovery for all automatics', () => {
    for (const w of WEAPONS.filter(w => w.auto)) {
        const p = actor(), r = {};
        let peak = 0;
        for (let n = 1; n <= w.mag; n++) {
            weaponKick(p, r, w, false, n, n * .1);
            peak = Math.max(peak, r.recoilPitch);
            moveAim(p, r, -.0005, -.001);
            recoverAim(r, .1);
        }
        recoverAim(r, 2);
        assert.ok(Math.abs(p.pitch + .001 * w.mag) < 1e-9);
        assert.ok(Math.abs(p.yaw + .0005 * w.mag) < 1e-9);
        assert.ok(peak > 0 && peak < .008);
        assert.equal(r.recoilPitch, 0);
    }
});

test('Full AK burst keeps random dispersion bounded and recovers before the next fresh burst', () => {
    const i = WEAPONS.findIndex(w => w.id === 'ak'), p = actor();
    const a = new Arsenal(map, [], () => {}, () => 0, [i]);
    a.drawLeft = 0;
    a.autoReload = false;
    for (let k = 0; a.slot.ammo && k < 500; k++) {
        a.tick(dt, { fire: true }, p, [0, 1.6, 0]);
        assert.ok(shotSpread(a.weapon, p, false, a.bloom) < .015);
    }
    assert.equal(a.shots, 30);
    for (let k = 0; k < 36; k++) a.tick(dt, {}, p, [0, 1.6, 0]);
    assert.equal(a.bloom, 0);
    assert.equal(a.chain, 0);
});

test('Solo, predicted shots and Python agree through interruptions, crouch and ADS', () => {
    const frames = [22, -2, 10, -4, 9, -8, 9, -10, 6].flatMap(n => Array(Math.abs(n)).fill(n > 0));
    const ids = WEAPONS.map((w, i) => w.auto ? i : -1).filter(i => i >= 0);
    const py = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-B', '-c', `
import json, sys
from unittest.mock import patch
from server.match import Match, DT
from server.rooms import settings
frames, ids = json.load(sys.stdin)
results = []
with patch('server.gameplay.weapon_handling.random.random', return_value=0):
    for i in ids:
        m = Match(settings(dict(mode='ffa', bots=0)), [dict(id='p', nick='P', kit=[i])])
        a = m.actors['p']
        a.update(weapon=i, drawLeft=0, yaw=0, pitch=0, height=1.12, protect=0)
        m.events.clear()
        for n, fire in enumerate(frames):
            for k in range(4):
                m.combat(a, dict(fire=fire, ads=n >= 27), DT)
        results.append([[e['shotChain'], e['direction']] for e in m.events if e['type']=='shot'])
print(json.dumps(results))
`], { encoding: 'utf8', input: JSON.stringify([frames, ids]) });
    assert.equal(py.status, 0, py.stderr);
    const results = JSON.parse(py.stdout);
    for (const [index, i] of ids.entries()) {
        const events = [], chains = [];
        const a = new Arsenal(map, [], e => { if (e.type === 'shot') events.push(e.direction); }, () => 0, [i]);
        a.aiControlled = true;
        a.drawLeft = 0;
        const f = new FireFeedback();
        f.sync({ weapon: i, gen: 1, hp: 100, kit: [i], drawLeft: 0, reloadLeft: 0,
            attackAge: 10, attackVariant: 0, recoil: 0, bloom: 0, held: 0, chain: 0 }, a.slots);
        const p = { ...actor(), height: 1.12 };
        for (const [n, fire] of frames.entries()) {
            const cmd = { seq: n + 1, fire, ads: n >= 27 };
            for (const shot of f.advance(cmd)) chains.push(shot.chain);
            for (let k = 0; k < 4; k++) a.tick(dt, cmd, p, [0, 1.6, 0]);
            assert.equal(a.chain, f.state.chain);
        }
        assert.equal(events.length, results[index].length);
        assert.equal(chains.length, events.length);
        assert.ok(events.length > 10);
        for (const [j, [chain, direction]] of results[index].entries()) {
            assert.equal(chains[j], chain);
            assert.ok(direction.every((v, k) => Math.abs(v - events[j][k]) < 1e-10));
        }
    }
});
