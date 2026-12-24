import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { computeWeaponDamageTable, replacementSlot } from '../../../public/js/ui/shop.js';

test('regional body damage matrix matches authoritative Head, Torso, Arm and Leg damage curves', () => {
    const ak = WEAPONS.find(w => w.id === 'ak');
    const akTable = computeWeaponDamageTable(ak);
    assert.deepEqual(akTable.rows.map(r => r.key), ['head', 'torso', 'arm', 'leg']);
    assert.equal(akTable.rows[0].values[0], 100);
    assert.equal(akTable.rows[1].values[0], 40);
    assert.equal(akTable.rows[2].values[0], 30);
    assert.equal(akTable.rows[3].values[0], 30);
    assert.ok(akTable.rows[0].values[2] < akTable.rows[0].values[0]);

    const awp = WEAPONS.find(w => w.id === 'sniper');
    const awpTable = computeWeaponDamageTable(awp);
    assert.deepEqual(awpTable.rows.map(r => r.values[0]), [313, 125, 94, 94]);

    const shotgun = WEAPONS.find(w => w.id === 'breach');
    const sgTable = computeWeaponDamageTable(shotgun);
    // 17 * 1.65 rounded = 28 per pellet * 9 pellets = 252 close head burst
    assert.equal(sgTable.rows[0].values[0], 252);
    assert.equal(sgTable.rows[1].values[0], 153);

    const launcher = WEAPONS.find(w => w.id === 'comet');
    const rpgTable = computeWeaponDamageTable(launcher);
    assert.equal(rpgTable.rows[0].values[0], 150);
    assert.ok(rpgTable.rows[0].values[1] > rpgTable.rows[0].values[2]);

    const knife = WEAPONS.find(w => w.id === 'knife');
    const knifeTable = computeWeaponDamageTable(knife);
    assert.deepEqual(knifeTable.rows.map(r => r.values), [[55], [55], [55], [55]]);
    assert.equal(replacementSlot([0, 1], 1, 6), 0);
});
