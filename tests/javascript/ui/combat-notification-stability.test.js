import test from 'node:test';
import assert from 'node:assert/strict';
import {
    presentConfirmation, presentAwards, presentAssist, clearHitFeedback,
    multiView, rapidKillCount, killMotions, NOTICE_POLICY
} from '../../../public/js/ui/hit-feedback.js';
import { consumeSnapshotEvents, currentActorEvent } from '../../../public/js/network/combat-feedback.js';
import { AudioManager } from '../../../public/js/audio/audio.js';
import { Arsenal } from '../../../public/js/weapons/arsenal.js';
import { newFFA } from '../../../public/js/entities/ffa-performance.js';

function fixture(t, run) {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let now = 100;
    t.mock.method(performance, 'now', () => now);
    const motions = [];
    const animate = frames => {
        const animation = { frames, cancelled: false, cancel() { this.cancelled = true; } };
        motions.push(animation);
        return animation;
    };
    const label = {}, nick = {}, secondary = {};
    const element = (children = {}) => ({
        hidden: true, dataset: {}, style: { setProperty() {} }, querySelector: key => children[key]
    });
    const banner = element({ '.kc-label': label, strong: nick, '.kc-emblem': { animate } });
    const ribbon = element({ '.kc-award-label': secondary, '.kc-award-glyph': { setAttribute() {} } });
    const marker = element(), assist = element();
    const elements = { 'hitmarker': marker, 'kill-confirm': banner, 'award-confirm': ribbon, 'assist-confirm': assist };
    const previous = globalThis.document;
    globalThis.document = { getElementById: id => elements[id], documentElement: { classList: { contains: () => false } } };
    const cues = [], medals = [];
    const audio = { confirm: (...args) => cues.push(args), award: key => medals.push(key) };
    const tick = ms => { now += ms; t.mock.timers.tick(ms); };
    const kill = (name, multi = 1, streak = multi) => presentConfirmation({
        type: 'shot', damage: 100, confirmedKind: 'kill', eliminated: [name], multi, streak
    }, audio);
    try {
        run({ banner, ribbon, marker, assist, label, nick, secondary, motions, cues, medals, audio, tick, kill });
    }
    finally {
        clearHitFeedback();
        globalThis.document = previous;
    }
}

test('solo progresses through five motions and cues despite timer expiry and simultaneous medals', t => fixture(t, fx => {
    const labels = ['ABATE CONFIRMADO', 'ABATE DUPLO', 'TRIPLO ABATE', 'QUATRO ABATES', 'CINCO ABATES'];
    const arsenal = new Arsenal({ blocks: [], ramps: [] }, []);
    arsenal.owner = { id: 'me', hp: 100, kills: 0, ffa: newFFA() };
    arsenal.onDamage = e => presentAwards(e.ffaEvents, fx.audio, e.target.id);
    for (let i = 0; i < 5; i++) {
        const delay = i % 2 ? 1200 : 4100;
        fx.tick(delay);
        arsenal.killAge += delay / 1000;
        const id = 'BOT ' + (i + 1);
        arsenal.hurt({ id, hp: 1, armor: 0, ffa: newFFA() }, 10);
        fx.kill(id, arsenal.multi, arsenal.streak);
        assert.equal(fx.banner.dataset.stage, String(i + 1));
        assert.equal(fx.label.textContent, labels[i]);
        assert.equal(fx.nick.textContent, id);
        assert.equal(fx.motions[i].frames, killMotions[i]);
        assert.equal(fx.ribbon.hidden, ![2, 4].includes(i));
        if (i === 2) assert.equal(fx.secondary.textContent, 'EM ASCENSÃO');
        if (i === 4) assert.equal(fx.secondary.textContent, 'DOMINANDO');
    }
    assert.deepEqual(fx.cues.map(c => c[2]), [1, 2, 1, 2, 1]);
    assert.deepEqual(fx.cues.map(c => c[3]), [1, 2, 3, 4, 5]);
    fx.tick(2501);
    assert.equal(fx.banner.hidden, true);
    assert.equal(fx.ribbon.hidden, true);
    assert.equal(fx.motions.length, 5);
    assert.deepEqual(fx.medals, []);
}));

test('third kill stays at stage 3 for its whole duration, with no replay after expiry', t => fixture(t, fx => {
    presentAwards(['streak-3', 'domination', 'streak-3'], fx.audio, 'A');
    fx.kill('A', 1, 3);
    fx.tick(1451);
    assert.equal(fx.label.textContent, 'TRIPLO ABATE');
    assert.equal(fx.secondary.textContent, 'EM ASCENSÃO  /  DOMINANDO RIVAL');
    assert.equal(fx.banner.hidden, false);
    assert.equal(fx.motions[0].cancelled, false);
    fx.tick(349);
    assert.equal(fx.banner.hidden, true);
    assert.equal(fx.ribbon.hidden, true);
    fx.tick(10000);
    assert.deepEqual(fx.medals, []);
    assert.equal(fx.motions.length, 1);
}));

test('rapid replacement cancels only the old entrance and drops the previous medal', t => fixture(t, fx => {
    presentAwards(['revenge'], fx.audio, 'A');
    fx.tick(60);
    assert.equal(fx.ribbon.dataset.award, 'revenge');
    assert.equal(fx.banner.hidden, true);
    fx.kill('A');
    fx.tick(100);
    fx.kill('B', 2);
    assert.equal(fx.nick.textContent, 'B');
    assert.equal(fx.label.textContent, 'ABATE DUPLO');
    assert.equal(fx.ribbon.hidden, true);
    assert.deepEqual(fx.motions.map(m => m.cancelled), [true, false]);
    fx.tick(1400);
    assert.equal(fx.banner.hidden, false);
    fx.tick(250);
    assert.equal(fx.banner.hidden, true);
    assert.deepEqual(fx.medals, ['revenge']);
}));

test('late medals and aggregated assists cannot restart the skull, sound or lifetime', t => fixture(t, fx => {
    fx.kill('C', 1, 3);
    presentAwards(['streak-3'], fx.audio);
    fx.tick(60);
    presentAssist(1, fx.audio);
    presentAssist(2, fx.audio);
    assert.equal(fx.secondary.textContent, 'EM ASCENSÃO');
    assert.equal(fx.assist.textContent, '3 ASSISTÊNCIAS · +150 PTS');
    assert.equal(fx.banner.dataset.stage, '3');
    assert.equal(fx.motions.length, 1);
    assert.equal(fx.cues.length, 1);
    assert.deepEqual(fx.medals, []);
    fx.tick(1740);
    assert.equal(fx.banner.hidden, true);
    assert.equal(fx.assist.hidden, false);
    fx.tick(160);
    assert.equal(fx.assist.hidden, true);
}));

test('one group per impact, no duplicate victims or unrelated pending medals', t => fixture(t, fx => {
    presentAwards(['revenge', 'revenge', 'streak-3'], fx.audio, 'A');
    presentAwards(['domination'], fx.audio, 'B');
    presentConfirmation({
        type: 'impact', damage: 200, confirmedKind: 'kill', multi: 2, streak: 5, eliminated: ['A', 'B']
    }, fx.audio);
    assert.equal(fx.banner.dataset.stage, '5');
    assert.equal(fx.nick.textContent, 'A · B');
    assert.match(fx.secondary.textContent, /VINGANÇA · A/);
    assert.match(fx.secondary.textContent, /DOMINANDO RIVAL · B/);
    assert.equal(fx.secondary.textContent.match(/VINGANÇA/g).length, 1);
    assert.deepEqual(fx.cues, [['kill', false, 2, 5, 2]]);
    assert.equal(fx.motions.length, 1);
}));

test('bounded medal group does not replay on following kills or after long frames', t => fixture(t, fx => {
    presentAwards(['streak-3', 'streak-5', 'streak-7', 'streak-10', 'streak-15', 'leader'], fx.audio);
    fx.kill('A', 1, 15);
    assert.equal(fx.secondary.textContent.split('/').length, NOTICE_POLICY.maxPending);
    assert.equal(fx.ribbon.dataset.award, 'streak-15');
    for (let i = 0; i < 6; i++) {
        fx.tick(900);
        fx.kill('B' + i, 2, 16 + i);
        assert.equal(fx.ribbon.hidden, true);
    }
    fx.tick(10000);
    assert.equal(fx.banner.hidden, true);
    assert.deepEqual(fx.medals, []);
}));

test('ten is the last animation but the displayed and confirmed count continues', t => fixture(t, fx => {
    for (const streak of [5, 6, 7, 8, 9, 10, 15, 16]) {
        fx.kill('X', 1, streak);
        assert.equal(fx.banner.dataset.stage, String(Math.min(streak, 10)));
        assert.equal(fx.banner.dataset.streak, String(streak));
        assert.equal(fx.motions.at(-1).frames, killMotions[Math.min(streak, 10) - 1]);
        assert.equal(fx.label.textContent, streak === 5 ? 'CINCO ABATES' : streak + ' ABATES');
        assert.equal(fx.cues.at(-1)[3], streak);
    }
}));

test('death clears pending, active and delayed feedback before next life', t => fixture(t, fx => {
    fx.kill('A', 1, 5);
    presentAwards(['revenge', 'leader'], fx.audio, 'A');
    presentAssist(1, fx.audio);
    clearHitFeedback();
    for (const node of [fx.banner, fx.marker, fx.ribbon, fx.assist])
        assert.equal(node.hidden, true);
    fx.kill('B', 1, 1);
    fx.tick(100);
    assert.equal(fx.label.textContent, 'ABATE CONFIRMADO');
    assert.equal(fx.ribbon.hidden, true);
    assert.equal(fx.cues.at(-1)[3], 1);
    fx.tick(10000);
    assert.equal(fx.banner.hidden, true);
    assert.deepEqual(fx.medals, []);
}));

test('rapid count remains separate, legacy data and multiple victims have safe fallbacks', () => {
    assert.equal(rapidKillCount({ streak: 9 }), 1);
    assert.equal(rapidKillCount({ multi: 3, streak: 9 }), 3);
    assert.equal(multiView({ streak: 9 }, ['A']).label, '9 ABATES');
    assert.equal(multiView({ multi: 1, streak: 1 }, ['A', 'B']).label, 'ABATE DUPLO');
    assert.equal(multiView({ multi: 3 }, ['A']).label, 'TRIPLO ABATE');
    for (const streak of [undefined, 0, -1, 0.5, NaN, Infinity])
        assert.equal(multiView({ multi: 1, streak }, ['A']).stage, 1);
});

test('LAN cursor skips duplicates and reconnect backlog, then resumes new events with generation filtering', () => {
    const seen=[];const e=id=>({eventId:id,actorGen:4});
    let last=consumeSnapshotEvents([e(1),e(2),e(2)],0,false,v=>seen.push(v.eventId));
    last=consumeSnapshotEvents([e(2),e(3),e(4)],last,true,v=>seen.push(v.eventId));
    last=consumeSnapshotEvents([e(3),e(4),e(5),{...e(6),actorGen:3}],last,false,v=>{if(currentActorEvent(v,{gen:4}))seen.push(v.eventId);});
    assert.deepEqual(seen,[1,2,5]); assert.equal(last,6);
});

test('audio preemption stops only active medal cues, never world or kill cues', () => {
    const a=new AudioManager(), stopped=[];
    a.activeSamples=new Map(['confirm-award-revenge','confirm-kill-2','shot','music'].map(key=>[key,{key,stop:()=>stopped.push(key)}]));
    a.interruptAward(); assert.deepEqual(stopped,['confirm-award-revenge']);
});

test('ten consecutive kills replace old animations, not the life counter', t => fixture(t, fx => {
    for (let n = 1; n <= 10; n++) {
        fx.kill('Bot ' + n, 1, n);
        fx.tick(90);
        assert.equal(fx.banner.dataset.stage, String(n));
        assert.equal(fx.motions.filter(m => !m.cancelled).length, 1);
    }
    assert.equal(fx.cues.length, 10);
    fx.tick(2890);
    assert.equal(fx.nick.textContent, 'Bot 10');
    assert.equal(fx.banner.hidden, false);
    fx.tick(25);
    assert.equal(fx.banner.hidden, true);
    assert.ok(fx.motions.every(m => m.cancelled));
}));
