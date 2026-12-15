import test from 'node:test';
import assert from 'node:assert/strict';
import { paintWeaponAmmo } from '../../../public/js/ui/hud/weapon-status-common.js';
import { radar, resetCombatHUD } from '../../../public/js/ui/combat-hud.js';

function withDocument(doc, run) {
    const previous = globalThis.document;
    globalThis.document = doc;
    try { run(); } finally { globalThis.document = previous; }
}

test('unchanged ammo text is not rewritten; reload, weapon switch and external writes are reflected', () => {
    let writes = 0;
    const ids = ['weapon-name', 'ammo-count', 'ammo-reserve'];
    const elements = Object.fromEntries(ids.map(id => {
        let value = '';
        return [id, { get textContent() { return value; }, set textContent(v) { writes++; value = String(v); } }];
    }));
    withDocument({ getElementById: id => elements[id] }, () => {
        const rifle = { name: 'Rifle', kind: 'rifle' }, slot = { ammo: 30, reserve: 90 };
        for (let i = 0; i < 600; i++) paintWeaponAmmo(rifle, slot);
        assert.equal(writes, 3);
        slot.ammo--;
        paintWeaponAmmo(rifle, slot);
        assert.equal(writes, 4);
        assert.equal(elements['ammo-count'].textContent, '29');
        elements['ammo-count'].textContent = '0';
        paintWeaponAmmo(rifle, slot);
        assert.equal(elements['ammo-count'].textContent, '29');
        paintWeaponAmmo({ name: 'Faca', kind: 'knife' }, {});
        assert.deepEqual(ids.map(id => elements[id].textContent), ['Faca', '—', 'CORPO A CORPO']);
        paintWeaponAmmo(rifle, { ammo: 30, reserve: 60 });
        assert.deepEqual(ids.map(id => elements[id].textContent), ['Rifle', '30', '/ 60']);
    });
});

test('radar filters allies only on redraw, preserves Solo/LAN markers and original 125ms gate', () => {
    let checks = 0, points = [];
    const context = new Proxy({ arc: (x,z) => points.push([x,z]) }, { get: (o,k) => o[k] ?? (() => {}) });
    const canvas = { width: 100, height: 100, getContext: () => context };
    const map = { width: 100, depth: 100, blocks: [], ramps: [] };
    const player = { x: 0, z: 0, yaw: 0, team: 'blue' };
    const actors = [
        { id: 'me', team: 'blue', connected: true, hp: 100, x: 1, z: 1 },
        { id: 'ally', team: 'blue', connected: true, hp: 100, x: 2, z: 2 },
        { id: 'offline', team: 'blue', connected: false, hp: 100, x: 3, z: 3 },
        { id: 'enemy', team: 'red', connected: true, hp: 100, x: 4, z: 4 },
        { id: 'dead', team: 'blue', connected: true, hp: 0, x: 5, z: 5 },
    ].map(a => ({ ...a, get team() { checks++; return a.team; } }));
    withDocument({ getElementById: id => id === 'radar' ? canvas : null, createElement: () => ({ ...canvas }), documentElement: { classList: { contains: () => false } } }, () => {
        resetCombatHUD();
        radar(map, player, actors, 125, 'blue', 'me', true);
        assert.equal(points.length, 1);
        const lanPoints = points.slice(), before = checks;
        radar(map, player, actors, 249, 'blue', 'me', true);
        assert.equal(checks, before);
        assert.equal(points.length, 1);
        points = [];
        radar(map, player, actors.filter(a => a.id !== 'me' && a.team === 'blue' && a.connected), 250);
        assert.deepEqual(points, lanPoints);
        points = [];
        radar(map, player, actors, 375, 'blue');
        assert.equal(points.length, 3);
        const soloPoints = points.slice();
        points = [];
        radar(map, player, actors.filter(a => a.team === 'blue'), 500);
        assert.deepEqual(points, soloPoints);
        resetCombatHUD();
    });
});
