import test from 'node:test';
import assert from 'node:assert/strict';
import { paintSoloHealth, paintSoloWeapon } from '../../../public/js/ui/hud/solo-status.js';
import { paintLanStatus } from '../../../public/js/ui/hud/lan-status.js';
import { WEAPONS } from '../../../public/js/weapons/config.js';
import { rankPlayers, tableRows } from '../../../public/js/ui/hud/lan-scoreboard.js';
import { renderRows } from '../../../public/js/ui/hud/solo-scoreboard.js';
import { renderList } from '../../../public/js/network/lobby/room-list.js';
import { readConfig, configFields } from '../../../public/js/network/lobby/room-config.js';
import { readTraining, describeTraining, trainingHudText, trainingFields } from '../../../public/js/ui/menus/training-controls.js';

function element(tag = 'div') {
    return { tag, dataset: {}, children: [], style: { setProperty(key, value) { this[key] = value; } }, classList: { values: new Set(), toggle(key, on) { if (on) this.values.add(key); else this.values.delete(key); }, contains(key) { return this.values.has(key); } }, append(...children) { this.children.push(...children); }, replaceChildren() { this.children = []; } };
}
function withDocument(elements, run) {
    const previous = globalThis.document;
    globalThis.document = { getElementById: id => elements[id], createElement: element, documentElement: element('html') };
    try { run(); } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
}

test('LAN ranking keeps stable ordering, FFA overtime ties and input unchanged', () => {
    const players = [{ id: 'a', kills: 3, deaths: 2, color: 1 }, { id: 'b', kills: 3, deaths: 1, color: 2 }, { id: 'c', kills: 3, deaths: 1, color: 0 }, { id: 'd', kills: 1, deaths: 0, color: 3 }];
    const result = rankPlayers(players, { mode: 'tdm', overtime: true });
    assert.deepEqual(result.map(p => [p.id, p.rank]), [['c', 1], ['b', 1], ['a', 3], ['d', 4]]);
    assert.deepEqual(rankPlayers(players, { mode: 'ffa', overtime: true }).map(p => p.rank), [1, 1, 1, 4]);
    assert.deepEqual(players.map(p => p.id), ['a', 'b', 'c', 'd']);
    assert.ok(players.every(p => !('rank' in p)));
});

test('scoreboard adapters retain mode-specific columns and update cache on LAN ping', () => {
    const headers = [element('th'), element('th'), element('th')];
    const root = element('tbody'); root.closest = () => ({ querySelectorAll: () => headers });
    const p = { id: 'a', nick: 'A', player: true, rank: 1, kills: 3, deaths: 1, assists: 2, ffa: { points: 400, bestStreak: 3 } };
    withDocument({ 'score-rows': root }, () => {
        renderRows('score-rows', [p]);
        assert.equal(root.children[0].children.length, 8);
        assert.ok(headers.every(h => !h.hidden));
        const original = root.children[0]; renderRows('score-rows', [p]); assert.equal(root.children[0], original);
        tableRows('score-rows', [p], 'a', 12, () => '#aaa');
        assert.equal(root.children[0].children.length, 10);
        assert.equal(root.children[0].children.at(-1).textContent, '12 ms');
        tableRows('score-rows', [p], 'a', 24, () => '#aaa');
        assert.equal(root.children[0].children.at(-1).textContent, '24 ms');
        const tdm = { ...p, ffa: undefined, team: 'blue' };
        tableRows('score-rows', [tdm], 'a', 24, () => '#aaa');
        assert.equal(root.children[0].children.length, 7);
        assert.ok(headers.every(h => h.hidden));
        renderRows('score-rows', [tdm]); assert.equal(root.children[0].children.length, 5);
    });
});

test('room list delegates join with identity read at click time and retains disabled buttons', () => {
    const root = element(); let nick = 'Old'; const sent = [];
    const rooms = [{ id: 'open', name: 'Sala', mode: 'ffa', players: 1, maxPlayers: 8, phase: 'lobby' }, { id: 'full', name: 'Cheia', mode: 'tdm', players: 6, maxPlayers: 6, phase: 'lobby' }, { id: 'busy', name: 'Partida', mode: 'ffa', players: 2, maxPlayers: 8, phase: 'match' }];
    withDocument({ 'room-list': root }, () => {
        const send = (...args) => sent.push(args), identity = () => ({ nick });
        renderList(rooms, send, identity);
        assert.deepEqual(root.children.map(r => r.children[1].disabled), [false, true, true]);
        nick = 'New'; root.children[0].children[1].onclick();
        assert.deepEqual(sent, [['room.join', { nick: 'New', roomId: 'open' }]]);
        const old = root.children[0]; renderList(rooms, send, identity); assert.equal(root.children[0], old);
        renderList([], send, identity); assert.match(root.children[0].textContent, /Nenhuma sala/);
    });
});

test('room configuration keeps native types and legacy null protection', () => {
    const values = { mode: 'ffa', map: 'foundry', maxPlayers: '8', bots: '4', difficulty: 'medium', limit: '50', seconds: '600', respawnSeconds: '2', spawnProtection: 'null', overtime: 'false' };
    const root = { querySelectorAll: () => configFields.map(([key]) => ({ dataset: { key }, value: values[key] })) };
    assert.deepEqual(readConfig(root), { ...values, maxPlayers: 8, bots: 4, limit: 50, seconds: 600, respawnSeconds: 2, spawnProtection: null, overtime: false });
});

test('training control adapter uses existing normalization and HUD statistics', () => {
    const fields = { exercise: 'flick', movement: 'evasive', count: '5', speed: '2', vest: '1', weapon: '2', infinite: true, refill: true, hostile: true };
    const elements = Object.fromEntries(Object.entries(trainingFields).map(([key, id]) => [id, typeof fields[key] === 'boolean' ? { type: 'checkbox', checked: fields[key] } : { type: 'select-one', value: fields[key] }]));
    elements['training-description'] = element();
    withDocument(elements, () => {
        const config = readTraining({ pool: Array(8) });
        assert.deepEqual(config, { exercise: 'flick', movement: 'static', count: 1, speed: 2, vest: 1, infinite: true, refill: true, hostile: false, weapon: 2 });
        describeTraining(); assert.equal(elements['training-count'].disabled, true); assert.equal(elements['training-hostile'].disabled, true);
        assert.equal(trainingHudText({ kills: 2, shots: 4, hits: 3, damageDone: 200 }, { config, time: 9.9 }), 'FLICK · 2 ALVOS · 75% · 9s');
    });
});

function statusElements() {
    return Object.fromEntries(['hp-value', 'hp-fill', 'armor-hud', 'armor-label', 'armor-fill', 'spawn-shield', 'respawn-notice', 'respawn-time', 'scope', 'crosshair', 'weapon-name', 'ammo-count', 'ammo-reserve', 'reload-progress', 'weapon-status', 'train-score', 'weapon-slots', 'stance', 'pause-shop'].map(id => [id, element()]));
}
const arsenal = { weapon: WEAPONS[2], slot: { ammo: 1, reserve: 10 }, reloadLeft: 0, drawLeft: 0, equipped: [], index: 2, kills: 3 };

test('Solo HUD extraction preserves low health, protection, scope and ammo presentation', () => {
    const els = statusElements();
    withDocument(els, () => {
        const solo = { hp: 30.5, proxy: { armor: 10, armorMax: 25 }, protection: 1.1, ended: false, deaths: 1, limit: 50, left: 99 };
        paintSoloHealth(solo, null, (id, on) => { els[id].hidden = !on; });
        assert.equal(els['hp-value'].textContent, 31);
        assert.equal(els['hp-fill'].style.width, '31%');
        assert.equal(els['hp-fill'].style.background, '#e88860');
        assert.equal(els['spawn-shield'].hidden, false);
        paintSoloWeapon(arsenal, solo, { autoReload: true }, true, () => { throw Error('training callback must not be called in Solo'); });
        assert.equal(els.scope.hidden, false);
        assert.equal(els.crosshair.hidden, true);
        assert.equal(els['ammo-count'].classList.contains('low'), true);
        assert.equal(els['weapon-status'].textContent, 'MUNIÇÃO BAIXA');
        assert.equal(els['train-score'].textContent, '3/50 ELIM. · 1 MORTES · 1:39');
        paintSoloWeapon(arsenal, null, { autoReload: true }, false, () => 'TREINO');
        assert.equal(els['train-score'].textContent, 'TREINO');
    });
});

test('LAN HUD extraction preserves authoritative health, scope and reconnect protection', () => {
    const els = statusElements();
    withDocument(els, () => {
        const local = { hp: 30.5, armor: 10, armorMax: 25, protect: 1.1, respawn: 0 };
        const player = { height: 1.7, grounded: true, vx: 0, vz: 0 };
        paintLanStatus(local, { players: [] }, null, player, 'a', arsenal, { locked: true, ads: true }, false, true, false);
        assert.equal(els['hp-value'].textContent, 31);
        assert.equal(els['hp-fill'].style.width, '30.5%');
        assert.equal(els.scope.hidden, false);
        assert.equal(els['weapon-status'].textContent, 'PRONTO');
        assert.equal(els['spawn-shield'].hidden, false);
        paintLanStatus(local, { players: [] }, null, player, 'a', arsenal, { locked: false, ads: false }, false, true, true);
        assert.equal(els['spawn-shield'].hidden, true);
        assert.equal(els.scope.hidden, true);
        assert.equal(els.crosshair.hidden, false);
    });
});
