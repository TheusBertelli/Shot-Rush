import test from 'node:test';
import assert from 'node:assert/strict';
import { standings } from '../../../public/js/entities/solo.js';
import { rankPlayers } from '../../../public/js/ui/hud/lan-scoreboard.js';
import { rankRows } from '../../../public/js/gameplay/modes/ranking.js';
import { ffaColumns, killDeathRatio, scoreName, beginScoreRows, showFFAColumns } from '../../../public/js/ui/hud/scoreboard-common.js';
import { paintWeaponAim, paintWeaponAmmo, paintReloadProgress, pendingWeaponStatus } from '../../../public/js/ui/hud/weapon-status-common.js';
import { presentActorConfirmation, clearHitFeedback } from '../../../public/js/ui/hit-feedback.js';

const withDocument = (doc, run) => {
    const old = globalThis.document;
    globalThis.document = doc;
    try { run(); } finally {
        if (old === undefined) delete globalThis.document;
        else globalThis.document = old;
    }
};

function element() {
    const classes = new Set();
    return { hidden: true, dataset: {}, style: { setProperty(key, value) { this[key] = value; } }, classList: { toggle(key, on) { if (on) classes.add(key); else classes.delete(key); }, contains: key => classes.has(key) } };
}

test('shared rank rules preserve tied places, gaps, and independent FFA points', () => {
    const players = [
        { id: 'a', kills: 5, deaths: 2, color: 0, ffa: { points: 0 } },
        { id: 'b', kills: 5, deaths: 2, color: 1, ffa: { points: 2000 } },
        { id: 'c', kills: 5, deaths: 4, color: 2 },
        { id: 'd', kills: 3, deaths: 0, color: 3, ffa: { points: 5000 } }
    ];
    const before = structuredClone(players);
    assert.deepEqual(rankRows(players, false, (a, b) => a.color - b.color).map(p => p.rank), [1, 1, 3, 4]);
    assert.deepEqual(rankPlayers(players, { mode: 'ffa', overtime: true }).map(p => p.rank), [1, 1, 1, 4]);
    assert.deepEqual(rankPlayers(players, { mode: 'tdm', overtime: true }).map(p => p.rank), [1, 1, 3, 4]);
    assert.deepEqual(players, before);
});

test('Solo and LAN retain distinct display tie-breaks but identical rank semantics', () => {
    const bots = [{ id: 'Z', color: 0, kills: 5, deaths: 1 }, { id: 'A', color: 1, kills: 5, deaths: 1 }];
    const solo = standings(0, 0, bots);
    const lan = rankPlayers(bots, { mode: 'ffa', overtime: false });
    assert.deepEqual(solo.map(p => [p.id, p.rank]), [['A', 1], ['Z', 1], ['VOCÊ', 3]]);
    assert.deepEqual(lan.map(p => [p.id, p.rank]), [['Z', 1], ['A', 1]]);
});

test('shared table helpers retain FFA defaults, K/D, self and cache semantics', () => {
    const headers = [element(), element(), element()];
    let cleared = 0;
    const root = { dataset: {}, replaceChildren() { cleared++; }, closest: () => ({ querySelectorAll: () => headers }) };
    withDocument({ getElementById: () => root }, () => {
        assert.equal(beginScoreRows('score', 'a'), root);
        assert.equal(beginScoreRows('score', 'a'), null);
        assert.equal(beginScoreRows('score', 'b'), root);
        assert.equal(cleared, 2);
        assert.equal(showFFAColumns(root, [{ ffa: {} }]), true);
        assert.ok(headers.every(h => !h.hidden));
        assert.equal(showFFAColumns(root, [{}]), false);
        assert.ok(headers.every(h => h.hidden));
        assert.deepEqual(ffaColumns({}, true), [0, 0, 0]);
        assert.deepEqual(ffaColumns({ assists: 2, ffa: { points: 250, bestStreak: 4 } }, true), [2, 250, 4]);
        assert.deepEqual(ffaColumns({ assists: 2 }, false), []);
        assert.equal(killDeathRatio({ kills: 5, deaths: 0 }), '5.00');
        assert.equal(killDeathRatio({ kills: 5, deaths: 2 }), '2.50');
        const td = element(); scoreName(td, '#aaa', true);
        assert.equal(td.dataset.self, 'true'); assert.equal(td.style['--player-color'], '#aaa');
        assert.equal(td.className, 'score-name');
    });
});

test('shared weapon HUD preserves scope, knife, draw and actual reload total', () => {
    const els = Object.fromEntries(['scope', 'crosshair', 'weapon-name', 'ammo-count', 'ammo-reserve', 'reload-progress'].map(id => [id, element()]));
    const gun = { name: 'Rifle', kind: 'rifle', reload: 3 }, knife = { name: 'Faca', kind: 'knife', reload: 0 };
    withDocument({ getElementById: id => els[id] }, () => {
        paintWeaponAim(gun, true, true, false);
        assert.equal(els.scope.hidden, false); assert.equal(els.crosshair.hidden, true);
        paintWeaponAim(gun, true, false, true);
        assert.equal(els.crosshair.classList.contains('focus'), true);
        paintWeaponAim(knife, true, false, true);
        assert.equal(els.crosshair.classList.contains('focus'), false);
        paintWeaponAmmo(gun, { ammo: 0, reserve: 9 });
        assert.equal(els['ammo-count'].textContent, 0); assert.equal(els['ammo-reserve'].textContent, '/ 9');
        paintWeaponAmmo(knife, {});
        assert.equal(els['ammo-count'].textContent, '—'); assert.equal(els['ammo-reserve'].textContent, 'CORPO A CORPO');
        paintReloadProgress({ reloadLeft: 1, reloadTotal: 2 }, gun);
        assert.equal(els['reload-progress'].hidden, false); assert.equal(els['reload-progress'].style['--progress'], '50%');
        paintReloadProgress({ reloadLeft: 0 }, knife);
        assert.equal(els['reload-progress'].hidden, true); assert.equal(els['reload-progress'].style['--progress'], '0%');
        assert.equal(pendingWeaponStatus({ reloadLeft: 1, drawLeft: 1 }, gun), 'RECARREGANDO');
        assert.equal(pendingWeaponStatus({ reloadLeft: 0, drawLeft: 1 }, gun), 'EQUIPANDO');
        assert.equal(pendingWeaponStatus({ reloadLeft: 0, drawLeft: 0 }, knife), 'MOBILIDADE +18%');
        assert.equal(pendingWeaponStatus({ reloadLeft: 0, drawLeft: 0 }, gun), null);
    });
});

test('shared combat dispatch never opens a banner for a posthumous kill', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const children = { '.kc-label': {}, strong: {} };
    const notice = { ...element(), querySelector: key => children[key] }, marker = element();
    const played = [], audio = { confirm: (...args) => played.push(args) };
    const e = { type: 'impact', damage: 100, confirmedKind: 'kill', headKill: true, multi: 2, streak: 5, eliminated: ['A', 'B'] };
    withDocument({ getElementById: id => ({ 'kill-confirm': notice, hitmarker: marker })[id], documentElement: { classList: { contains: () => true } } }, () => {
        try {
            presentActorConfirmation(e, audio, false);
            assert.deepEqual(played, [['kill', true, 2, 2, 2]]);
            assert.equal(notice.hidden, true); assert.equal(marker.hidden, true);
            presentActorConfirmation({ ...e, confirmedKind: 'body' }, audio, false);
            assert.equal(played.length, 1);
            presentActorConfirmation(e, audio, true);
            assert.equal(notice.hidden, false); assert.equal(marker.hidden, false);
            assert.equal(children['.kc-label'].textContent, 'CINCO ABATES');
            assert.deepEqual(played[1], ['kill', true, 2, 5, 2]);
            assert.equal(played.length, 2);
            clearHitFeedback(); t.mock.timers.tick(20000);
            assert.equal(notice.hidden, true); assert.equal(marker.hidden, true);
        } finally { clearHitFeedback(); }
    });
});
