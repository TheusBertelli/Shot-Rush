import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS } from '../../../public/js/world/map.js';
import { createPlayer, stepPlayer, RULES, rampSupport } from '../../../public/js/engine/physics.js';
import { replacementSlot } from '../../../public/js/ui/shop.js';
import { SoloMatch } from '../../../public/js/entities/solo.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { Arsenal } from '../../../public/js/weapons/arsenal.js';
import { splashDamage } from '../../../public/js/weapons/ballistics.js';
import { propBatches } from '../../../public/js/world/prop-models.js';

const maps = Object.keys(MAPS).flatMap(name => [name, name + '-ffa']).map(id =>
    JSON.parse(readFileSync(new URL('../../../public/data/maps/' + id + '.json', import.meta.url))));

test('a loaded kit can swap either slot without overspending or moving its partner', () => {
    assert.equal(replacementSlot([0, 1], 0, 2), 0);
    assert.equal(replacementSlot([1, 0], 1, 2), 1);
    assert.equal(replacementSlot([0, 5], 2, 2), -1);
    const solo = new SoloMatch({ mode: 'tdm', vest: 2 });
    solo.sync(createPlayer({ x: 0, y: 0, z: 28 }));
    assert.equal(solo.shopStatus(27), 'open');
    assert.equal(solo.shopStatus(20), 'base');
    solo.proxy.armor = 22;
    solo.changeVest(0);
    solo.changeVest(2);
    assert.equal(solo.proxy.armor, 22);
    solo.unprotect();
    assert.equal(solo.shopStatus(27), 'locked');
    solo.hp = 0;
    assert.equal(solo.shopStatus(27), 'respawn');
});

test('direct launcher hits defeat a full heavy vest while splash keeps its original strength', () => {
    const weapon = WEAPONS[4];
    const enemy = { id: 'target', hp: 100, armor: 50, x: 0, y: 0, z: -4 };
    const map = { blocks: [], ramps: [] };
    const hit = { target: enemy, point: [0, 1, -4] };
    const arsenal = new Arsenal(map, [enemy], () => {}, Math.random, [4]);
    assert.equal(splashDamage(map, hit, enemy, weapon), 150);
    assert.ok(Math.abs(weapon.damage * weapon.splashScale - 135 * .94) < 1e-8);
    arsenal.impact({ id: 1, weapon, direction: [0, 0, -1], origin: [0, 1, 0] }, hit);
    assert.equal(enemy.hp + enemy.armor, 0);
    assert.equal(arsenal.kills, 1);
});

test('every uphill jump preserves forward speed at takeoff, even with depleted stamina', () => {
    let checked = 0;
    for (const map of maps) {
        for (const r of map.ramps) {
            const sign = Math.sign(r.h1 - r.h0);
            const z = (r.z1 + r.z0) / 2;
            for (const stamina of [0, 1]) {
                const p = createPlayer({ x: r.x, y: rampSupport(r, r.x, z), z, yaw: sign > 0 ? Math.PI : 0 });
                p.vz = sign * RULES.sprint;
                p.jumpStamina = stamina;
                stepPlayer(p, { jump: true, forward: true }, map);
                const msg = map.id + '/' + r.id;
                assert.equal(p.grounded, false, msg);
                assert.ok(p.vz * sign > RULES.sprint * .99 && p.y > rampSupport(r, p.x, p.z), msg);
                checked++;
            }
        }
    }
    assert.ok(checked > 0);
});

test('no narrower-than-player straight gaps between neighboring solids in the 18 layouts', () => {
    for (const { id, blocks } of maps) {
        for (const a of blocks) for (const b of blocks) {
            if (a === b || Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) <= .025) continue;
            const gx = Math.abs(a.x - b.x) - (a.w + b.w) / 2;
            const gz = Math.abs(a.z - b.z) - (a.d + b.d) / 2;
            if (Math.min(gx, gz) >= -.02) continue;
            const gap = Math.max(gx, gz);
            assert.ok(gap <= 1e-5 || gap >= RULES.radius * 2 - 1e-5, [id, a.id, b.id, gap].join('/'));
        }
    }
    const box = { id: 'crate', material: 'crate', x: 0, z: 0, y: 0, w: 2, h: 2, d: 2 };
    const wall = { ...box, id: 'west', material: 'metal', x: -2, h: 4, d: 10 };
    const batches = propBatches([box], 'industrial', [box, wall], true);
    const vertices = batches.find(batch => batch.kind === 'wood').position;
    assert.ok(vertices.some((x, i) => i % 3 === 0 && x === -1 && vertices[i + 1] === 0));
});
