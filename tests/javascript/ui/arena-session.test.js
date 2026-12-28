import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { actions, defaultBindings, normalizeBindings, assignKey, validCode } from '../../../public/js/entities/bindings.js';
import { Input } from '../../../public/js/entities/input.js';
import { normalizeSettings, loadSettings, saveSettings } from '../../../public/js/ui/settings.js';
import { topScore } from '../../../public/js/ui/score-hud.js';
import { presentResult, resultModel, cancelResult } from '../../../public/js/ui/match-result.js';
import { AudioManager } from '../../../public/js/audio/audio.js';

const file = name => readFileSync(new URL('../../../' + name, import.meta.url));

test('twenty bindings round trip, swap conflicts and reject ambiguous or reserved keys', () => {
    assert.equal(Object.keys(actions).length, 20);
    const before = globalThis.localStorage;
    const store = new Map();
    globalThis.localStorage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) };
    try {
        const keys = assignKey(defaultBindings, 'reload', 'KeyF');
        assert.equal(keys.inspect, 'KeyR');
        assert.equal(keys.reload, 'KeyF');
        for (const k of ['Escape', 'F10', 'F11', 'MetaLeft', 'AltRight', 'Mouse7', 'KeyA1']) {
            assert.ok(!validCode(k));
            assert.equal(assignKey(keys, 'left', k), keys);
        }
        const config = normalizeSettings({ bindings: keys, quality: 'ultra', volume: .3 });
        saveSettings(config);
        assert.deepEqual(loadSettings(), config);
        assert.equal(normalizeBindings({ forward: 'KeyS' }), defaultBindings);
        assert.deepEqual(normalizeSettings({}).bindings, defaultBindings);
    } finally {
        globalThis.localStorage = before;
    }
});

test('Input consumes custom physical keys and mouse buttons only while locked and playing', () => {
    const old = { document: globalThis.document, window: globalThis.window };
    const doc = globalThis.document = new EventTarget();
    const win = globalThis.window = new EventTarget();
    win.parent = win;
    win.document = doc;
    doc.documentElement = { dataset: {} };
    const canvas = doc.pointerLockElement = new EventTarget();
    function send(type, fields) {
        const event = Object.assign(new Event(type, { cancelable: true }), fields);
        doc.dispatchEvent(event);
        return event.defaultPrevented;
    }
    try {
        const input = new Input(canvas, () => {});
        let bindings = defaultBindings;
        for (const [name, code] of Object.entries({
            forward: 'ArrowUp', reload: 'Mouse3', ads: 'KeyZ', fire: 'KeyP', jump: 'Mouse1',
            board: 'KeyT', knife: 'KeyV', chat: 'KeyY', inspect: 'KeyX', training: 'F7', shop: 'KeyU'
        })) bindings = assignKey(bindings, name, code);
        input.configureMouse(normalizeSettings({ bindings }));
        for (const [name, code] of Object.entries(bindings)) {
            assert.equal(input.action(code.startsWith('Mouse') ? { button: Number(code.at(-1)) } : { code }), name);
        }
        for (const code of ['KeyW','KeyR','Tab','Digit3']) send('keydown', { code });
        send('mousedown', { button: 0 });
        assert.ok(!input.movement().forward && !input.held('board') && !input.fire);
        assert.equal(input.consumeCombat().select, null);
        for (const code of ['KeyP','ArrowUp','KeyT','KeyZ','KeyV']) assert.ok(send('keydown', { code }));
        send('mousedown', { button: 3 });
        send('mousedown', { button: 1 });
        assert.equal(input.sample(false).jump, true);
        assert.equal(input.sample(false).jump, false);
        assert.ok(input.movement().forward && input.held('board'));
        assert.deepEqual(input.consumeCombat(), { fire: true, press: true, reload: true, select: 2, cycle: 0, ads: true });
        assert.equal(input.consumeCombat().press, false);
        send('keyup', { code: 'KeyP' });
        assert.equal(input.fire, false);
        input.clear();
        input.suspended = true;
        send('keydown', { code: 'KeyP' });
        send('mousedown', { button: 3 });
        assert.ok(!input.fire && !input.reload);
        doc.pointerLockElement = null;
        input.suspended = false;
        assert.equal(send('keydown', { code: 'ArrowUp' }), false);
    } finally {
        Object.assign(globalThis, old);
    }
});

class Element extends EventTarget {
    constructor(tagName) {
        super();
        this.tagName = tagName;
        this.children = [];
        this.dataset = {};
        this.style = { setProperty() {} };
        this.classList = { add() {}, toggle() {}, contains() { return false; } };
    }
    get firstElementChild() { return this.children[0]; }
    get lastElementChild() { return this.children.at(-1); }
    append(...els) { this.children.push(...els); }
    replaceChildren(...els) { this.children = els; }
    remove() { this.removed = true; }
    setAttribute(k,v) { this[k] = v; }
    querySelector(tag) { return this.children.find(c => c.tagName === tag); }
}
function fixture() {
    const doc = new EventTarget(), nodes = new Map();
    doc.getElementById = id => {
        if (!nodes.has(id)) nodes.set(id, new Element(id));
        return nodes.get(id);
    };
    doc.createElement = tag => new Element(tag);
    doc.createElementNS = (_, tag) => new Element(tag);
    doc.getElementById('match-phase').append(new Element('.phase-inner'));
    return doc;
}
test('FFA and TDM share a centred clock, balanced sides and no individual score tiles', () => {
    const previous = globalThis.document;
    const doc = globalThis.document = fixture();
    const rows = Array.from({ length: 9 }, (_, n) => ({
        id: n, nick: n ? 'Bot '+n : '<img>', kills: 10-n, rank: n+1, team: n%2 ? 'red' : 'blue',
        ffa: { points: 555 }
    }));
    try {
        const state = { rows, color: () => '#88aaff', clock: '8:13', isSelf: p => !p.id,
            scores: { blue: 21, red: 23 }, tdm: false, limit: 50 };
        topScore(state);
        const lineup = doc.getElementById('participant-strip'), strip = doc.getElementById('match-strip');
        const left = lineup.firstElementChild;
        assert.deepEqual(lineup.children.map(n => n.children.length), [5,4]);
        assert.equal(strip.children.length, 1);
        assert.equal(strip.firstElementChild.textContent, '8:13');
        assert.ok(left.firstElementChild.className.includes('self'));
        assert.deepEqual(left.firstElementChild.children.map(c => c.tagName), ['svg','small']);
        const self = left.firstElementChild, other = lineup.lastElementChild.firstElementChild;
        assert.equal(self.lastElementChild.textContent, '10');
        assert.equal(other.lastElementChild.textContent, '5');
        assert.equal(self['aria-label'], 'VOCÊ · 10 abates');
        rows[0].kills++;
        rows[5].kills = 0;
        topScore({ ...state, clock: '8:12' });
        assert.equal(self.lastElementChild.textContent, '11');
        assert.equal(other.lastElementChild.textContent, '0');
        assert.equal(other['aria-label'], 'Bot 5 · 0 abates');
        assert.equal(lineup.firstElementChild, left);
        topScore({ ...state, tdm: true, clock: 'PRORR. 0:15' });
        assert.deepEqual(strip.children.map(c => c.textContent), [21, '0:15', 23]);
        assert.ok(!doc.getElementById('score-context').textContent.includes('PTS'));
        assert.equal(lineup.lastElementChild.firstElementChild.lastElementChild.textContent, 'Bot 1');
    } finally {
        globalThis.document = previous;
    }
});

test('advancing or cancelling the cinematic cannot duplicate a cue or reopen an old scoreboard', () => {
    const root = fixture(), events = [];
    const audio = { phase: (a,b) => events.push(b), showBoard: () => events.push('music') };
    for (const outcome of ['VITÓRIA','EMPATE','DERROTA']) {
        const model = resultModel({ mode: 'ffa', rows: [{ player: true, kills: 3, rank: 1 }], outcome });
        const show = () => presentResult(model, { audio, root, reduced: true, finish: () => events.push('board') });
        show();
        cancelResult();
        show();
        for (let i = 0; i < 2; i++) root.dispatchEvent(Object.assign(new Event('keydown'), { code: 'Enter' }));
        assert.deepEqual(events.splice(0), [outcome, 'board', 'music']);
        assert.equal(root.getElementById('match-phase').hidden, true);
    }
});

test('scoreboard music waits for the table, handles late decoding and stops on return to menu', async () => {
    const oldFetch = globalThis.fetch;
    try {
        for (const type of ['win','loss','tie']) {
            const a = new AudioManager(), started = [];
            const wav = file('public/music/board-' + type + '.wav');
            assert.equal(wav.readUInt32LE(24), 48000);
            assert.equal(wav.readUInt16LE(22), 2);
            assert.equal(wav.readUInt16LE(34), 16);
            assert.equal(wav.readUInt32LE(40), wav.length-44);
            assert.equal(wav.readInt32LE(44), wav.readInt32LE(wav.length-4));
            a.ctx = { state:'running', currentTime:0, decodeAudioData: async () => ({ duration: 16 }) };
            a.music = {};
            a.menu = false;
            a.startLoop = (id,key,pos,v,bus) => {
                assert.equal(bus, a.music);
                started.push(key);
                a.loops.set(id, {});
            };
            globalThis.fetch = async url => {
                assert.ok(url.includes('/board-' + type + '.wav'));
                return { ok: true, arrayBuffer: async () => new ArrayBuffer(44) };
            };
            await a.prepareBoard(type);
            assert.deepEqual(started, []);
            a.showBoard();
            a.showBoard();
            assert.deepEqual(started, ['board-'+type]);
            a.setMode(true);
            assert.ok(!a.loops.has('board') && !a.samples.has('board-'+type));
            a.setMode(false);
            const task = a.prepareBoard(type);
            a.showBoard();
            a.setMode(true);
            await task;
            assert.equal(started.length, 1);
        }
    } finally {
        globalThis.fetch = oldFetch;
    }
});

test('Windows workflow builds on main, tags and dispatch, and verifies both exe flavors', () => {
    const workflow = file('.github/workflows/desktop-windows.yml').toString();
    for (const literal of ['branches: [main]', "tags: ['v*']", 'workflow_dispatch:', 'contents: read',
        'npm ci', 'npm test', 'npm run dist:win', 'SHA256SUMS.txt', '-setup.exe', '-portable.exe']) {
        assert.ok(workflow.includes(literal), literal);
    }
    assert.ok(file('desktop/build.mjs').toString().includes('desktop/verify-package.mjs'));
});

test('editor captures a binding, swaps the existing key, cancels with Esc and resets only controls', async () => {
    const { setupKeys } = await import('../../../public/js/ui/key-editor.js');
    const old = { document: globalThis.document, window: globalThis.window };
    const doc = globalThis.document = fixture();
    const win = globalThis.window = new EventTarget();
    const root = doc.getElementById('bindings');
    root.getClientRects = () => [1];
    root.closest = () => new Element('div');
    doc.createTextNode = text => text;
    doc.querySelectorAll = () => [];
    doc.querySelector = () => null;
    const config = normalizeSettings({ sensitivity: 2.3 });
    const events = [];
    function key(code) {
        const e = Object.assign(new Event('keydown', { cancelable: true }), { code });
        win.dispatchEvent(e);
        return e.defaultPrevented;
    }
    try {
        setupKeys(config, () => events.push(config.bindings));
        const buttons = root.children.flatMap(group => group.children.slice(1).map(row => row.lastElementChild));
        assert.equal(buttons.length, 20);
        const reload = buttons.find(b => b.dataset.bind === 'reload');
        const inspect = buttons.find(b => b.dataset.bind === 'inspect');
        reload.dispatchEvent(new Event('click'));
        assert.ok(key('KeyF'));
        assert.equal(reload.textContent, 'F');
        assert.equal(inspect.textContent, 'R');
        reload.dispatchEvent(new Event('click'));
        assert.ok(key('Escape'));
        assert.equal(events.length, 1);
        assert.ok(!key('KeyX'));
        doc.getElementById('binding-defaults').onclick();
        assert.equal(config.sensitivity, 2.3);
        assert.equal(config.bindings, defaultBindings);
        assert.equal(reload.textContent, 'R');
    } finally {
        Object.assign(globalThis, old);
    }
});

test('session lab exercises both modes, eleven items and every result through the real presentation modules', async () => {
    const old = { document: globalThis.document, window: globalThis.window, Option: globalThis.Option };
    const doc = globalThis.document = fixture();
    const el = doc.getElementById;
    const modes = ['ffa', 'tdm'].map(mode => Object.assign(new Element('button'), { dataset: { mode } }));
    const outcomes = ['Vitória', 'Derrota', 'Empate'].map(textContent => Object.assign(new Element('button'), { textContent }));
    doc.querySelectorAll = s => s === '[data-mode]' ? modes : outcomes;
    doc.documentElement = new Element('html');
    el('weapon').add = option => el('weapon').append(option);
    el('gain').value = '48';
    el('close').focus = () => {};
    el('final-rows').closest = () => ({ querySelectorAll: () => [] });
    globalThis.window = new EventTarget();
    globalThis.Option = Element;
    const proto = AudioManager.prototype;
    const real = { unlock: proto.unlock, phase: proto.phase, showBoard: proto.showBoard };
    const events = [];
    proto.unlock = async () => {};
    proto.phase = (kind, outcome) => events.push([kind, outcome]);
    proto.showBoard = () => events.push('board');
    try {
        await import('../../../public/js/labs/session-preview.js');
        assert.equal(el('weapon').children.length, 11);
        for (const mode of modes) {
            mode.onclick();
            const ffa = mode.dataset.mode === 'ffa';
            assert.equal(el('match-strip').children.length, ffa ? 1 : 3);
            for (const button of outcomes) {
                await button.onclick();
                doc.dispatchEvent(Object.assign(new Event('keydown'), { code: 'Enter' }));
                assert.equal(el('match-end').hidden, false);
                assert.equal(el('final-rows').children.length, ffa ? 8 : 6);
                assert.deepEqual(events.splice(0), [['end', button.textContent.toUpperCase()], 'board']);
                el('close').onclick();
                assert.equal(el('match-end').hidden, true);
            }
        }
    } finally {
        cancelResult();
        Object.assign(proto, real);
        Object.assign(globalThis, old);
    }
});
