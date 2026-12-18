import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Arsenal } from '../../../public/js/weapons/arsenal.js';
import { WEAPONS, recoilStance } from '../../../public/js/weapons/config.js';
import { applySpray, expireChain, handling } from '../../../public/js/weapons/handling.js';
import { shotDirection } from '../../../public/js/weapons/ballistics.js';

const empty = { blocks: [], ramps: [], width: 180, depth: 180 };
const origin = [0, 1.6, 0];
const close = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-10);
const cases = [];
for (const [id, w] of WEAPONS.entries()) {
    if (!w.auto) continue;
    for (const ads of [false, true]) for (const height of [1.72, 1.12]) {
        cases.push([id, ads, height]);
    }
}

test('Automatic bursts traverse the same accepted shots on the Solo and LAN combat paths', () => {
    // Remove only the dispersion sample. Server and Solo start with identical view angles.
    const py = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-B', '-c', `
import json,sys
from unittest.mock import patch
from server.match import Match, W, DT
from server.rooms import settings
out = []
for index, ads, height in json.load(sys.stdin):
    m = Match(settings(dict(mode='ffa', bots=0)), [dict(id='u', nick='Tester', kit=[index])])
    a = m.actors['u']
    a.update(weapon=index, drawLeft=0, yaw=0, pitch=0, height=height, protect=0)
    m.events.clear()
    with patch('server.gameplay.weapon_handling.random.random', return_value=0):
        for step in range(1600):
            m.combat(a, dict(fire=True, ads=ads), DT)
            if not a['slots'][index]['ammo']:
                break
    out.append([e['direction'] for e in m.events if e['type']=='shot'])
print(json.dumps(out))
`], { input: JSON.stringify(cases), encoding: 'utf8' });
    assert.equal(py.status, 0, py.stderr);
    const remote = JSON.parse(py.stdout);
    for (const [k, [id, ads, height]] of cases.entries()) {
        const w = WEAPONS[id], seen = [];
        const a = new Arsenal(empty, [], e => { if (e.type === 'shot') seen.push(e.direction); }, () => 0, [id]);
        // Disable client camera recoil just for this fixed-view input, as for an AI actor.
        a.aiControlled = true;
        a.drawLeft = 0;
        const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, height, grounded: true };
        for (let step = 0; step < 1600 && a.slot.ammo; step++)
            a.tick(1 / 120, { fire: true, ads }, p, origin);
        assert.equal(seen.length, w.mag);
        assert.equal(remote[k].length, w.mag);
        assert.ok(close(seen[0], [0, 0, -1]));
        assert.ok(seen[6][1] > seen[1][1]);
        assert.ok(seen.some(d => d[0] < -.005) && seen.some(d => d[0] > .005));
        for (const [i, v] of seen.entries()) {
            assert.ok(close(v, remote[k][i]), w.id + ' shot ' + (i + 1));
            assert.ok(Math.abs(v[1]) < .11);
        }
        assert.equal(p.pitch, 0);
        assert.equal(p.yaw, 0);
    }
});

test('Spray resets on pause, supports manual correction and respects posture', () => {
    for (const w of WEAPONS) {
        const p = applySpray({ yaw: 0, pitch: 0 }, w, 9, 1, false);
        const rest = expireChain(w, 9, handling(w).reset);
        assert.equal(rest, 0);
        assert.equal(expireChain(w, 9, .01), 9);
        assert.deepEqual(applySpray({ yaw: 0, pitch: 0 }, w, rest, 1, false), { yaw: 0, pitch: 0 });
        if (!w.auto) {
            assert.equal(p.yaw + p.pitch, 0);
            continue;
        }
        const aimed = applySpray({ yaw: 0, pitch: 0 }, w, 9, recoilStance({ height: 1.12 }), true);
        assert.ok(aimed.pitch < p.pitch && aimed.pitch > 0);
        const counter = applySpray({ yaw: -p.yaw, pitch: -p.pitch }, w, 9, 1, false);
        assert.ok(close(shotDirection(counter.yaw, counter.pitch, 0), [0, 0, -1]));
    }
});
