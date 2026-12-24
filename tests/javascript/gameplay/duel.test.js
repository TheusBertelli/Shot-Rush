import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BotSquad } from '../../../public/js/entities/bot-ai.js';
import { SoloMatch } from '../../../public/js/entities/solo.js';
import { validLoadout } from '../../../public/js/weapons/config.js';
import { createPlayer } from '../../../public/js/engine/physics.js';
import { contain } from '../../../public/js/gameplay/barrier.js';
import { mapKey, DUEL_MAPS } from '../../../public/js/world/map.js';
import { resultModel } from '../../../public/js/ui/match-result.js';
import { tickBase } from '../../../public/js/entities/match-rules.js';

test('both courts have fixed opposing seats and swap ends without changing teammates', () => {
    for (const id of DUEL_MAPS) {
        assert.equal(mapKey(id, 'tdm'), id);
        assert.notEqual(mapKey(id, 'ffa'), id);
        const map = JSON.parse(readFileSync('public/data/maps/' + id + '.json'));
        for (const duelSize of [1, 2]) {
            const team = new BotSquad(map, 7, 'medium', () => {}, Math.random, 'tdm', { duelSize });
            assert.equal(team.items.length, duelSize * 2 - 1);
            const human = team.spawnPoint([], 'blue');
            const enemy = team.items.find(b => b.team === 'red');
            assert.equal(enemy.x, -human.x);
            assert.equal(enemy.z, -human.z);
            if (duelSize === 2) {
                assert.equal(team.items[0].z, human.z);
                assert.equal(team.items[0].x, -human.x);
            }
            team.swap = true;
            const next = team.spawnPoint([], 'blue');
            assert.equal(next.z, -human.z);
            for (const sign of [-1, 1]) {
                const actor = { z: 0, x: 4, vz: 7 };
                contain(actor, sign * map.barrier);
                assert.deepEqual(actor, { z: sign * map.barrier, x: 4, vz: 0 });
            }
        }
    }
});

test('rounds ignore frags, simultaneous wipes are replayed, 10 wins ends the duel', () => {
    const game = new SoloMatch({ mode: 'tdm', duelSize: 2, seconds: 1, limit: 5 });
    const bots = [{ team: 'red', id: 'R1' }, { team: 'red', id: 'R2' }, { team: 'blue', id: 'B' }];
    const revive = () => { for (const b of bots) b.hp = 100; };
    const tick = dt => game.tick(dt, 120, revive, bots);
    revive();
    assert.equal(game.shopStatus(0), 'open');
    tick(8);
    assert.equal(game.shopStatus(0), 'locked');
    game.damage(0);
    bots.forEach(b => b.hp = 0);
    tick(.01);
    tick(2.5);
    assert.equal(game.duel.number, 1);
    for (let i = 1; i <= 10; i++) {
        tick(8);
        bots[0].hp = 0;
        tick(2);
        assert.equal(game.scores.blue, i - 1);
        bots[1].hp = 0;
        tick(.01);
        assert.equal(game.scores.blue, i);
        if (i !== 10) tick(2.5);
    }
    assert.equal(game.outcome, 'VITÓRIA');
    const result = resultModel({ ...game, team: 'blue', map: 'Relay', rows: game.results });
    assert.equal(result.context, 'DUELO 2V2 · RELAY');
    assert.equal(result.left, 10);
    assert.equal(validLoadout([2,4], 2, true), true);
    assert.equal(validLoadout([2,4], 2), false);
    assert.equal(validLoadout([2,2], 2, true), false);
});

test('leaving base removes protection, damage stops and re-entry does not grant immunity', () => {
    const game = new SoloMatch({ mode: 'tdm', spawnProtection: false });
    const player = createPlayer({ x: 0, y: 0, z: -30, yaw: 0 });
    game.sync(player);
    game.unprotect();
    assert.equal(game.protection, 15);
    const damage = { hurt: (target, amount) => game.damage(target.hp - amount) };
    for (let n = 0; n < 1860; n++) game.tick(1/120, 0, () => {}, [], damage);
    assert.equal(game.hp, 90);
    player.z += 6;
    game.sync(player);
    tickBase(game.proxy, 1, damage);
    assert.equal(game.hp, 90);
    player.z -= 6;
    game.sync(player);
    assert.equal(game.protection, 0);
    const ffa = new SoloMatch({ spawnProtection: false });
    ffa.sync(player);
    assert.equal(ffa.protection, 8);
    player.x += .001;
    ffa.sync(player);
    assert.equal(ffa.protection, 0);
});

test('custom duelRounds and roundSeconds resolve round timeouts fairly in SoloMatch', () => {
    const game = new SoloMatch({ mode: 'tdm', duelSize: 1, duelRounds: 3, roundSeconds: 60 });
    const bots = [{ team: 'red', id: 'R1', hp: 100, armor: 0 }];
    const revive = () => { bots[0].hp = 100; bots[0].armor = 0; };
    assert.equal(game.limit, 3);
    assert.equal(game.duel.target, 3);
    assert.equal(game.duel.roundSeconds, 60);
    // Enter fight phase and expire timer with equal health -> tie replays round 1.
    game.tick(8, 0, revive, bots);
    assert.equal(game.duel.phase, 'fight');
    game.tick(60, 0, revive, bots);
    assert.equal(game.duel.phase, 'result');
    assert.equal(game.scores.blue, 0);
    assert.equal(game.scores.red, 0);
    game.tick(2.5, 0, revive, bots);
    assert.equal(game.duel.number, 1);
    // Win 3 rounds via timeout health advantage.
    for (let i = 1; i <= 3; i++) {
        game.tick(8, 0, revive, bots);
        bots[0].hp = 35;
        game.tick(60, 0, revive, bots);
        assert.equal(game.scores.blue, i);
        if (i < 3) game.tick(2.5, 0, revive, bots);
    }
    assert.equal(game.ended, true);
    assert.equal(game.outcome, 'VITÓRIA');
});

