import { loadCustomPack, loadSlot } from './custom-bank.js';
import { obstructed, roomAmount, spatialProfile } from './acoustics.js';
import { PhaseCues, cuePriority, killCue, killStages, KILL_STAGE_GAP_MS } from './cues.js';
import { ProceduralAudio } from './fallback.js';
import { footMaterial, impactMaterial } from '../world/surfaces.js';
import { motionAudio, voicePitch, sampleKey, closestOnSegment, audioDistance } from './motion.js';
import { acousticProfile, category, impulseResponse, decodeSample, BUS_GAINS, polyphonyGain } from './mix.js';
import { loadRoundVoices, startMenuTrack } from './session-tracks.js';
const priority = n => n === 'ag-menu.wav' ? -2 : /^(ag-confirm-|ag-count-|ag-result-|ag-ui-)/.test(n) ? -1 : n.startsWith('ag-shot-') ? 0 : 1;
// One context, one compressor, bounded spatial voices. All WAVs are local.
export class AudioManager extends ProceduralAudio {
    constructor() {
        super();
        this.motion = {};
        this.hurtTimes = new Map();
        this.loops = new Map();
        this.sources = new Set();
        this.activeSamples = new Map();
        this.lastVariant = new Map();
        this.stepVariants = new Map();
        this.menu = true;
        this.musicVolume = .22;
        this.effectsVolume = 1;
        this.uiVolume = 1;
        this.phaseCues = new PhaseCues();
        this.resultUntil = 0;
        this.duckUntil = 0;
        this.lastUI = new Map();
        this.resultTimer = 0;
        this.ready = null;
        this.map = null;
        this.lastWhiz = -Infinity;
        this.loadingSamples = false;
        this.boundRoots = new WeakSet();
        this.musicTarget = null;
        this.resultEpoch = 0;
        this.boardKey = null;
        this.boardOpen = false;
        this.boardLoad = null;
        this.lastConfirm = { body: -Infinity, head: -Infinity };
    }
    bindGestures(root = document) {
        if (this.boundRoots.has(root))
            return;
        this.boundRoots.add(root);
        const unlock = () => {
            void this.unlock();
        };
        const gestureRoot = root.defaultView || root;
        gestureRoot.addEventListener('pointerdown', unlock, { capture: true, passive: true });
        gestureRoot.addEventListener('keydown', unlock, { capture: true });
        gestureRoot.addEventListener('click', unlock, { capture: true, passive: true });
        gestureRoot.addEventListener('touchend', unlock, { capture: true, passive: true });
        this.bindUI(root); // The host owns music; a child page must never stop it on navigation.
        if (typeof window !== 'undefined' && root.defaultView === window && window === window.top)
            window.addEventListener('pagehide', e => {
                if (!e.persisted)
                    this.shutdown();
            });
    }
    initGraph(c) {
        this.ctx = c;
        this.master = c.createGain();
        this.master.gain.value = this.volume * .80;
        this.buses = {};
        this.combatGain = c.createGain();
        this.combatGain.gain.value = 1;
        this.combatGain.connect(this.master);
        for (const [k, v] of Object.entries({ ...BUS_GAINS, music: this.musicVolume })) {
            const g = c.createGain();
            g.gain.value = v;
            g.connect(k === 'ui' || k === 'music' || k === 'feedback' || k === 'movement' ? this.master : this.combatGain);
            this.buses[k] = g;
        }
        this.music = this.buses.music;
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -3;
        limiter.knee.value = 2;
        limiter.ratio.value = 16;
        limiter.attack.value = .001;
        limiter.release.value = .12;
        this.master.connect(limiter);
        this.limiter = limiter;
        const output = c.createGain();
        output.gain.value = .82;
        limiter.connect(output);
        output.connect(c.destination);
        this.output = output;
        this.convolver = c.createConvolver();
        this.convolver.buffer = impulseResponse(c);
        this.convolver.normalize = false;
        this.wet = c.createGain();
        this.wet.gain.value = .24 * this.effectsVolume;
        this.convolver.connect(this.wet);
        this.wet.connect(this.combatGain);
        this.applyMix();
        this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++)
            data[i] = Math.random() * 2 - 1;
    }
    async unlock() {
        try {
            if (!this.ctx) {
                const C = window.AudioContext || window.webkitAudioContext;
                if (!C)
                    return;
                this.initGraph(new C());
                this.ctx.addEventListener?.('statechange', () => this.syncMusic());
            }
            if (!this.ready)
                this.ready = this.loadSamples();
            const resumed = this.ctx.state === 'running' ? Promise.resolve() : this.ctx.resume();
            await resumed;
            this.syncMusic();
            return this.ready;
        }
        catch (e) {
            console.warn('Áudio indisponível', e);
        }
    }
    async loadSamples() {
        try {
            const r = await fetch('./audio/manifest.json');
            if (!r.ok)
                throw Error('manifest');
            const names = await r.json();
            const queue = Array.isArray(names) ? [...new Set(names.filter(n => typeof n === 'string' && sampleKey(n)))] : [];
            queue.sort((a, b) => priority(a) - priority(b));
            const custom = await loadCustomPack(queue);
            const load = async (name) => {
                const key = sampleKey(name);
                try {
                    const b = await loadSlot(name, custom, bytes => decodeSample(this.ctx, bytes));
                    if (!b)
                        return;
                    if (!this.samples.has(key))
                        this.samples.set(key, []);
                    b.afterglowName = name;
                    this.samples.get(key).push(b);
                    if (key.startsWith('step-')) {
                        b.afterglowName = name;
                        this.samples.get(key).sort((a, b) => a.afterglowName.localeCompare(b.afterglowName));
                    }
                    if (key === 'menu')
                        this.syncMusic();
                }
                catch {
                }
            };
            const music = queue.indexOf('ag-menu.wav');
            const musicTask = music >= 0 ? load(queue.splice(music, 1)[0]) : Promise.resolve();
            let cursor = 0;
            await Promise.all([musicTask, loadRoundVoices(this), ...Array.from({ length: 3 }, async () => {
                    while (cursor < queue.length) {
                        await load(queue[cursor++]);
                        await new Promise(resolve => setTimeout(resolve, 0));
                    }
                })]);
        }
        catch (e) {
            console.warn('Banco de áudio indisponível; usando fallback.', e);
        }
        this.loadingSamples = true;
    }
    setMode(menu, map = null) {
        this.lastConfirm.body = this.lastConfirm.head = -Infinity;
        const changed = this.menu !== menu;
        this.menu = menu;
        this.map = map;
        if (changed || !menu) {
            this.stopAll(menu);
            this.motion = {};
            this.hurtTimes.clear();
            this.listenerPos = null;
            this.lastWhiz = -Infinity;
        }
        if (!menu) {
            this.phaseCues.reset();
            this.resultUntil = 0;
            clearTimeout(this.resultTimer);
            this.resultEpoch++;
        }
        this.duckUntil = 0;
        this.applyMix();
        this.syncMusic();
    }
    setVolume(v) {
        this.volume = Math.max(0, Math.min(1, v));
        this.smooth(this.master?.gain, this.volume * .80, .04);
    }
    setMix(effects, ui) {
        this.effectsVolume = Math.max(0, Math.min(1, effects));
        this.uiVolume = Math.max(0, Math.min(1, ui));
        this.applyMix();
    }
    smooth(param, target, tau = .035) {
        if (!param || !this.ctx)
            return;
        const t = this.ctx.currentTime;
        if (param.cancelAndHoldAtTime)
            param.cancelAndHoldAtTime(t);
        else {
            const old = param.value;
            param.cancelScheduledValues(t);
            param.setValueAtTime(old, t);
        }
        param.setTargetAtTime(target, t, tau);
        param.setValueAtTime(target, t + tau * 6);
    }
    applyMix() {
        if (!this.buses)
            return;
        const t = this.ctx.currentTime, duck = this.resultUntil > t ? .68 : this.duckUntil > t ? .76 : 1;
        for (const [k, v] of Object.entries(BUS_GAINS))
            this.smooth(this.buses[k].gain, v * (k === 'ui' || k === 'feedback' ? this.uiVolume : this.effectsVolume * (k === 'movement' ? 1 : duck)));
        this.smooth(this.wet?.gain, roomAmount(this.map) * this.effectsVolume * duck);
        this.updatePolyphony();
    }
    updatePolyphony() {
        if (!this.combatGain)
            return;
        const loops = [...this.loops.keys()].filter(k => k !== 'menu' && k !== 'board').length;
        const target = polyphonyGain(this.voices + loops);
        if (this.polyTarget !== target) {
            this.polyTarget = target;
            this.smooth(this.combatGain.gain, target, target < (this.combatGain.gain.value ?? 1) ? .008 : .14);
        }
    }
    phase(kind, value) {
        const key = this.phaseCues.next(kind, value);
        if (!key)
            return;
        if (kind === 'prepare' || kind === 'go') {
            this.menu = false;
            this.syncMusic();
        }
        if (kind === 'end') {
            this.menu = false;
            this.syncMusic();
            this.rockets([]);
            const duration = this.samples.get(key)?.[0]?.duration ?? 3.76;
            this.resultUntil = (this.ctx?.currentTime ?? 0) + duration + .12;
            this.applyMix();
            this.playCue(key, .87);
            this.prepareBoard(key.slice(7));
            clearTimeout(this.resultTimer);
            const epoch = ++this.resultEpoch;
            this.resultTimer = setTimeout(() => {
                if (epoch !== this.resultEpoch)
                    return;
                this.resultUntil = 0;
                this.applyMix();
                this.syncMusic();
            }, (duration + .15) * 1000);
        }
        else
            this.playCue(key, .8);
    }
    playCue(key, level = .55) {
        if (this.sample(key, null, level))
            return; // fallback routed through UI, never through combat
        if (this.ctx?.state === 'running' && this.uiVolume > 0) {
            this.fallbackBus = 'ui';
            try {
                if (key.startsWith('ui-')) {
                    this.uiFallback(key, level);
                    return;
                }
                if (key.startsWith('result-')) {
                    const root = key === 'result-win' ? 98 : key === 'result-loss' ? 65.41 : 73.42;
                    this.tone(root * 1.28, root, .68, .145 * level);
                    this.tone(root * 2, root * 1.5, .94, .074 * level, .052);
                    return;
                }
                const f = ({ 'count-three': 370, 'count-two': 440, 'count-one': 554, 'count-go': 659 })[key] ?? 740;
                this.tone(f, key === 'count-go' ? 880 : f * .9, .10, .13 * level);
            }
            finally {
                this.fallbackBus = null;
            }
        }
    }
    ui(name) {
        if (this.ctx?.state !== 'running')
            return;
        const now = this.ctx.currentTime, delay = name === 'hover' ? .055 : name === 'chat' ? .20 : name === 'test' ? .3 : .045;
        if (now - (this.lastUI.get(name) ?? -Infinity) < delay)
            return;
        this.lastUI.set(name, now);
        this.playCue('ui-' + name, name === 'hover' ? .16 : .43);
    }
    bindUI(root) {
        root.addEventListener('afterglow:ui-sound', e => this.ui(e.detail));
        const target = e => e.target?.closest?.('button, .ev-sidebar a, .shop-card, .game-option');
        root.addEventListener('pointerover', e => {
            const b = target(e);
            if (b && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !b.contains(e.relatedTarget))
                this.ui('hover');
        });
        root.addEventListener('click', e => {
            const b = target(e);
            if (!b || b.disabled || b.matches('.game-select,.game-color,.game-option,.game-color-chip,.game-dialog button,.game-popup button,.shop-card,.armory-card,.slot-remove,#shop-armor button,#shop-default'))
                return;
            this.ui(b.matches('.ev-sidebar a,.ev-sidebar button,[data-settings-tab],[data-room-panel]') ? 'tab' : 'click');
        }, true);
        for (const id of ['effectsVolume', 'uiVolume']) {
            let last = -Infinity;
            root.addEventListener('input', e => {
                if (e.target.id !== id)
                    return;
                const now = this.ctx?.currentTime ?? 0;
                if (now - last < .35)
                    return;
                last = now;
                queueMicrotask(() => {
                    if (id === 'uiVolume')
                        this.ui('test');
                    else
                        this.sample('impact-stone', null, .40);
                });
            });
        }
    }
    setMusicVolume(v) {
        this.musicVolume = Math.max(0, Math.min(1, v));
        this.smooth(this.music?.gain, this.musicVolume, .05);
        this.syncMusic();
    }
    // Decode only this match's score. A navigation or restart invalidates pending work.
    async prepareBoard(outcome) {
        if (!this.ctx || !['win', 'loss', 'tie'].includes(outcome)) return;
        const ticket = this.boardLoad = new AbortController();
        const key = this.boardKey = 'board-' + outcome;
        try {
            const response = await fetch('./music/' + key + '.wav?v=2.5.2', { signal: ticket.signal });
            if (!response.ok) return;
            const buffer = await decodeSample(this.ctx, await response.arrayBuffer());
            if (this.boardLoad !== ticket || this.menu) return;
            this.samples.set(key, [buffer]);
            this.syncMusic();
        } catch {
            // The result and the next round remain usable if the optional loop is unavailable.
        }
    }
    showBoard() {
        if (!this.boardKey || this.menu || this.boardOpen) return;
        this.boardOpen = true;
        // On skip, let the stinger tail fade instead of playing over the next phrase.
        for (const voice of this.activeSamples.values()) {
            if (voice.key.startsWith('result-')) this.smooth(voice.gain?.gain, 0, .12);
        }
        this.syncMusic();
    }
    clearBoard() {
        this.boardLoad?.abort();
        this.boardLoad = null;
        if (this.loops.has('board')) this.stopLoop('board');
        if (this.boardKey) this.samples.delete(this.boardKey);
        this.boardKey = null;
        this.boardOpen = false;
    }
    // Keep a single looping source alive, even while muted in a match. No delayed stop callbacks.
    syncMusic() {
        if (this.ctx?.state !== 'running')
            return;
        if (!this.menu && this.boardOpen && this.samples.has(this.boardKey) && !this.loops.has('board'))
            this.startLoop('board', this.boardKey, null, .71, this.music);
        const wanted = this.menu && this.resultUntil <= this.ctx.currentTime;
        if (!this.loops.has('menu') && wanted && this.samples.has('menu')) {
            if (!startMenuTrack(this)) this.startLoop('menu', 'menu', null, 0, this.music);
            this.musicTarget = null;
        }
        const loop = this.loops.get('menu'), target = wanted ? (loop?.media ? .44 : .72) : 0;
        if (loop && this.musicTarget !== target) {
            this.musicTarget = target;
            this.smooth(loop.gain.gain, target, wanted ? .083 : .067);
        }
    }
    stopAll(preserveResult = false) {
        this.clearBoard();
        for (const id of [...this.loops.keys()])
            if (id !== 'menu')
                this.stopLoop(id);
        for (const s of [...this.sources]) {
            if (preserveResult && this.activeSamples.get(s)?.key?.startsWith('result-'))
                continue;
            try {
                s.stop();
            }
            catch {
            }
        }
        if (!preserveResult) {
            clearTimeout(this.resultTimer);
            this.resultEpoch++;
            clearTimeout(this.duckTimer);
            this.resultUntil = 0;
            this.duckUntil = 0;
            this.applyMix();
        }
        this.motion = {};
        this.stepVariants.clear();
        this.syncMusic();
    }
    // Clear only local confirmation samples; leave spatial audio, music and result cues intact.
    resetConfirmations() {
        this.lastConfirm.body = this.lastConfirm.head = -Infinity;
        for (const v of this.activeSamples.values())
            if (v.key.startsWith('confirm-'))
                v.stop();
    }
    shutdown() {
        this.stopAll();
        this.stopLoop('menu');
        this.musicTarget = null;
    }
    out(pos) {
        const dest = this.buses?.[this.fallbackBus || 'world'] || this.master;
        if (!pos)
            return dest;
        const n = this.ctx.createPanner();
        n.panningModel = 'HRTF';
        n.distanceModel = 'inverse';
        n.refDistance = 2.4;
        n.maxDistance = 80;
        n.rolloffFactor = 1.35;
        n.setPosition(...pos);
        n.connect(dest);
        return n;
    }
    audible(pos, range = 55) {
        return !pos || !this.listenerPos || audioDistance(pos, this.listenerPos) < range;
    }
    // Stereo for first-person and music; explicit mono downmix before spatial panning.
    route(key, pos, gain, bus = null) {
        const c = this.ctx, group = category(key), dest = bus || this.buses[group];
        const kind = key === 'explosion' ? 'explosion' : key.startsWith('impact-') ? 'impact' : key.startsWith('shot-') && key !== 'shot-knife' ? 'weapons' : 'world';
        const nodes = [];
        let end = gain, panner = null, filter = null, send = null;
        if (pos) {
            filter = c.createBiquadFilter();
            filter.type = 'lowpass';
            filter.Q.value = .55;
            filter.channelCount = 1;
            filter.channelCountMode = 'explicit';
            filter.channelInterpretation = 'speakers';
            gain.connect(filter);
            panner = c.createPanner();
            panner.panningModel = 'HRTF';
            panner.distanceModel = 'inverse';
            panner.refDistance = 2.4;
            panner.maxDistance = 80;
            panner.rolloffFactor = 1.35;
            panner.setPosition(...pos);
            filter.connect(panner);
            end = panner;
            nodes.push(filter, panner);
        }
        end.connect(dest);
        const d = audioDistance(pos, this.listenerPos);
        const a = acousticProfile(d, kind);
        if (filter) {
            const spatial = spatialProfile(d, obstructed(this.map, this.listenerPos, pos));
            filter.frequency.value = spatial.cutoff;
            gain.gain.value *= spatial.gain;
        }
        if (a.wet) {
            send = c.createGain();
            send.gain.value = a.wet;
            end.connect(send);
            send.connect(this.convolver);
            nodes.push(send);
        }
        return { out: panner || dest, filter, send, kind, nodes };
    }
    sample(key, pos = null, volume = .45, pitch = 1, delay = 0, variant = null, accent = false) {
        const bank = this.samples.get(key);
        if (!bank?.length)
            return false;
        if (this.ctx?.state !== 'running' || !this.audible(pos))
            return true;
        const d = audioDistance(pos, this.listenerPos);
        const pri = cuePriority(key);
        if (category(key) === 'ui' || category(key) === 'feedback') {
            const ui = [...this.activeSamples.values()].filter(v => category(v.key) === category(key));
            if (ui.length >= 6) {
                const candidate = ui.filter(v => v.priority <= pri).sort((a, b) => a.priority - b.priority)[0];
                if (!candidate || (!pri && candidate.priority))
                    return true;
                candidate.stop();
            }
        }
        if (this.voices >= (pos ? 30 : pri ? 44 : 40)) {
            const candidate = [...this.activeSamples.values()].filter(v => pri ? v.priority < pri : v.spatial && v.priority === 0 && (!pos || v.distance > d + 5)).sort((a, b) => a.priority - b.priority || b.distance - a.distance)[0];
            if (!candidate)
                return true;
            candidate.stop();
        }
        const c = this.ctx, src = c.createBufferSource(), gain = c.createGain();
        let index = variant !== null ? variant % bank.length : Math.floor(Math.random() * bank.length);
        if (variant === null && bank.length > 1 && index === this.lastVariant.get(key))
            index = (index + 1) % bank.length;
        this.lastVariant.set(key, index);
        src.buffer = bank[index];
        src.playbackRate.value = pitch * (key.startsWith('count-') || key.startsWith('result-') || key.startsWith('confirm-') ? 1 : .97 + Math.random() * .06);
        gain.gain.value = volume * (key.startsWith('confirm-') || key.startsWith('result-') || key.startsWith('count-') ? 1 : .96 + Math.random() * .08);
        src.connect(gain);
        const route = this.route(key, pos, gain);
        this.voices++;
        this.updatePolyphony();
        this.sources.add(src);
        const cleanup = () => {
            if (!this.activeSamples.delete(src))
                return;
            this.sources.delete(src);
            this.voices = Math.max(0, this.voices - 1);
            this.updatePolyphony();
            src.disconnect();
            gain.disconnect();
            for (const n of route.nodes)
                n.disconnect();
        };
        const start = c.currentTime + delay;
        this.activeSamples.set(src, { key, gain, start, priority: pri, spatial: !!pos, distance: d, stop: () => {
                try {
                    src.stop();
                }
                catch {
                }
                cleanup();
            } });
        src.onended = cleanup;
        src.start(start);
        if (accent) {
            // Preserve the transient. Only the final victim gets the complete phrase.
            const end = start + KILL_STAGE_GAP_MS / 1000;
            gain.gain.setValueAtTime(volume * .8, start);
            gain.gain.setValueAtTime(volume * .8, end - .08);
            gain.gain.linearRampToValueAtTime(0, end);
            src.stop(end);
        }
        return true;
    }
    startLoop(id, key, pos, volume, bus = null) {
        if (this.ctx?.state !== 'running' || !this.samples.has(key) || this.loops.has(id) || this.loops.size >= 12)
            return;
        const c = this.ctx, src = c.createBufferSource(), gain = c.createGain();
        src.buffer = this.samples.get(key)[0];
        src.loop = true;
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(volume, c.currentTime, id === 'menu' || id === 'board' ? .18 : .035);
        src.connect(gain);
        const route = this.route(key, pos, gain, bus);
        this.loops.set(id, { src, gain, ...route, spatial: !!pos });
        this.updatePolyphony();
        src.onended = () => {
            if (this.loops.get(id)?.src === src) {
                this.loops.delete(id);
                this.updatePolyphony();
                if (id === 'menu')
                    this.musicTarget = null;
            }
            src.disconnect();
            gain.disconnect();
            for (const n of route.nodes)
                n.disconnect();
        };
        src.start();
    }
    stopLoop(id) {
        const l = this.loops.get(id);
        if (!l)
            return;
        this.loops.delete(id);
        this.updatePolyphony();
        try {
            const t = this.ctx.currentTime;
            l.gain.gain.setTargetAtTime(0, t, id === 'menu' ? .14 : .025);
            l.src.stop(t + (id === 'menu' ? .65 : .09));
        }
        catch {
        }
    }
    rocket(id, pos) {
        id = 'rocket:' + id;
        if (!this.audible(pos, 60)) {
            this.stopLoop(id);
            return;
        }
        if (!this.loops.has(id))
            this.startLoop(id, 'rocket-loop', pos, .32);
        const l = this.loops.get(id);
        if (l) {
            l.out.setPosition(...pos);
            const d = audioDistance(pos, this.listenerPos);
            const a = acousticProfile(d, l.kind);
            l.filter?.frequency.setTargetAtTime(a.cutoff, this.ctx.currentTime, .05);
            l.send?.gain.setTargetAtTime(a.wet, this.ctx.currentTime, .05);
        }
    }
    rockets(items) {
        if (!items.length) {
            for (const k of this.loops.keys())
                if (k.startsWith('rocket:'))
                    this.stopLoop(k);
            return;
        }
        const ids = new Set(items.map(q => 'rocket:' + q.id));
        for (const k of this.loops.keys())
            if (k.startsWith('rocket:') && !ids.has(k))
                this.stopLoop(k);
        for (const q of items)
            this.rocket(q.id, q.pos);
    }
    explosion(pos) {
        if (this.ctx?.state === 'running' && audioDistance(pos, this.listenerPos) < 8) {
            this.duckUntil = this.ctx.currentTime + .25;
            this.applyMix();
            clearTimeout(this.duckTimer);
            this.duckTimer = setTimeout(() => this.applyMix(), 270);
        }
        if (!this.sample('explosion', pos, .88))
            super.explosion(pos);
    }
    shot(w, pos = null) {
        const level = ({ pistol: .61, smg: .49, rifle: .68, shotgun: .83, sniper: .85, lmg: .62, launcher: .72, knife: .44 })[w.kind] ?? .55;
        // The carbine and the six-shot sidearm reuse the offline bank with distinct tunings.
        const pitch = w.id === 'm4a1' ? 1.085 : w.id === 'revolver' ? .81 : 1;
        if (!this.sample('shot-' + (w.id === 'laser' ? 'laser' : w.kind), pos, level, pitch))
            super.shot(w, pos);
    }
    footstep(pos = null, mode = 'walk', material = 'stone', actor = 'local') {
        if (typeof mode === 'boolean')
            mode = mode ? 'crouch' : 'walk';
        const vol = (pos ? { crouch: .09, walk: 0, run: .33 } : { crouch: .045, walk: 0, run: .23 })[mode] ?? .22;
        if (vol <= 0)
            return;
        const key = actor + ':' + material, last = this.stepVariants.get(key), size = this.samples.get('step-' + material)?.length || 4, variant = last === undefined ? Math.floor(Math.random() * size) : (last + 1 + Math.floor(Math.random() * Math.max(1, size - 1))) % size;
        this.stepVariants.set(key, variant);
        if (!this.sample('step-' + material, pos, vol, mode === 'crouch' ? .98 : 1, 0, variant))
            this.noiseBurst(.085, 750, vol * .20, pos);
    }
    land(pos, material, strength) {
        if (!this.sample('land-' + material, pos, .16 + .43 * strength, .98))
            this.noiseBurst(.13, 620, .18 * strength, pos);
    }
    movement(dt, p, map = this.map, landing = true, movement = null, before = null) {
        const events = motionAudio(this.motion, p, dt, movement, before);
        for (const e of events) {
            const mat = footMaterial(map, p);
            if (e.type === 'land') {
                if (landing)
                    this.land(null, mat, e.strength);
            }
            else
                this.footstep(null, e.mode, mat);
        }
        return events;
    }
    impact(pos, material = 'stone', knife = false, flesh = false) {
        const key = knife ? (flesh ? 'knife-flesh' : 'knife-wall') : 'impact-' + material;
        if (!this.sample(key, pos, .34))
            super.impact(pos);
    }
    impacts(e, own) {
        const hits = e.pelletHits?.map(r => r.hit) || [e.hit];
        let count = 0;
        const seen = new Set(), passed = new Set();
        for (const h of hits) {
            for (const p of h?.penetrations || []) {
                const mat = impactMaterial(this.map, p), key = mat + ':' + p.entry.map(v => Math.round(v * 2)).join(',');
                if (passed.has(key) || passed.size >= 2)
                    continue;
                passed.add(key);
                this.sample('impact-' + mat, p.entry, .21, .88) || this.impact(p.entry, mat);
                this.sample('impact-' + mat, p.exit, .19, mat === 'wood' ? .72 : .82, .025) || this.impact(p.exit, mat);
            }
        }
        for (const h of hits) {
            if (!h?.point)
                continue;
            if (h.target && e.weapon.kind === 'knife') {
                this.impact(h.point, 'stone', true, true);
                break;
            }
            if (!h.world)
                continue;
            const material = impactMaterial(this.map, h);
            if (seen.has(material) || count >= 2)
                continue;
            seen.add(material);
            count++;
            this.impact(h.point, material, e.weapon.kind === 'knife');
            if (material === 'metal' && Math.random() < .18)
                this.sample('whiz', h.point, .15);
        }
        if (!own && e.origin && e.hit?.point && e.weapon.kind !== 'knife' && this.listenerPos) {
            const q = closestOnSegment(e.origin, e.hit.point, this.listenerPos), now = this.ctx?.currentTime ?? 0;
            if (q && q.t > .06 && q.t < .96 && Math.hypot(...q.point.map((v, i) => v - this.listenerPos[i])) < 1.35 && now - this.lastWhiz > .22 && Math.random() < .42) {
                this.lastWhiz = now;
                this.sample('whiz', q.point, .26);
            }
        }
    }
    damage(id, pos, { health = 0, shield = 0, armorBreak = false, killed = false } = {}) {
        if (this.ctx?.state !== 'running')
            return;
        if (armorBreak && !this.sample('armor-break', pos, .66))
            this.noiseBurst(.12, 1900, .18, pos);
        if (killed)
            return;
        const now = this.ctx.currentTime;
        if (now - (this.hurtTimes.get(id) ?? -Infinity) < .30)
            return;
        this.hurtTimes.set(id, now);
        if (shield > 0 && !this.sample('armor', pos, .44))
            this.noiseBurst(.07, 950, .14, pos);
        if (health > 0 && !this.sample('hurt', pos, .52, voicePitch(id)))
            this.noiseBurst(.10, 550, .14, pos);
    }
    death(pos = null, id = 'self') {
        if (!this.sample('death', pos, .63, voicePitch(id)))
            super.death(pos);
        if (!this.sample('body', pos, .46, 1, .28))
            this.noiseBurst(.13, 420, .14, pos, .28);
    }
    interruptAward() {
        for (const voice of this.activeSamples.values())
            if (voice.key.startsWith('confirm-award-'))
                voice.stop();
    }
    award(kind) {
        const notes = ({ 'streak-3': [440, 554, 659], 'streak-5': [392, 523, 784], 'streak-7': [440, 659, 880, 988], 'streak-10': [330, 494, 659, 990], 'streak-15': [392, 523, 659, 784, 1047], revenge: [660, 392, 523], domination: [330, 330, 660], interruption: [784, 392], leader: [523, 659, 784], comeback: [392, 494, 659], assist: [659, 880] })[kind];
        if (!notes || this.ctx?.state !== 'running' || this.uiVolume <= 0)
            return;
        const key = 'confirm-award-' + kind;
        if (!this.samples.has(key)) {
            const sr = this.ctx.sampleRate, step = .105, dur = notes.length * step + .13, b = this.ctx.createBuffer(2, Math.ceil(sr * dur), sr);
            for (let ch = 0; ch < 2; ch++) {
                const data = b.getChannelData(ch);
                for (let n = 0; n < notes.length; n++) {
                    const start = Math.floor(n * step * sr), f = notes[n];
                    for (let j = 0; j < Math.floor(.19 * sr) && start + j < data.length; j++) {
                        const t = j / sr, env = Math.min(1, t / .012) * Math.exp(-t / .055) * Math.min(1, (.19 - t) / .025);
                        data[start + j] += .34 * env * (Math.sin(2 * Math.PI * f * t) + .22 * Math.sin(4 * Math.PI * f * t + ch * .12));
                    }
                }
            }
            this.samples.set(key, [b]);
        }
        this.sample(key, null, .66, 1);
    }
    confirm(kind, headKill = false, multi = 1, streak = 1, count = 1) {
        const kill = kind === 'kill', now = this.ctx?.state === 'running' ? this.ctx.currentTime : null;
        if (!kill && now !== null) {
            if (now - this.lastConfirm[kind] < .035)
                return;
            this.lastConfirm[kind] = now;
        }
        if (kill && now !== null) {
            this.duckUntil = now + .24;
            this.applyMix();
            clearTimeout(this.duckTimer);
            this.duckTimer = setTimeout(() => this.applyMix(), 260);
        }
        const fallback = (k, stage = 1) => {
            this.fallbackBus = 'feedback';
            try {
                super.confirm(k, stage);
            }
            finally {
                this.fallbackBus = null;
            }
        };
        if (!kill) {
            if (!this.sample('confirm-' + kind, null, .62))
                fallback(kind);
            return;
        }
        // A new impact takes priority over notes still playing or scheduled.
        if (now !== null) {
            for (const [src, voice] of this.activeSamples) {
                if (!/^confirm-kill-[0-9]+$/.test(voice.key))
                    continue;
                if (voice.start > now) {
                    voice.stop();
                    continue;
                }
                this.smooth(voice.gain.gain, 0, .012);
                src.stop(now + .075);
            }
        }
        if (headKill && !this.sample('confirm-head', null, .40))
            fallback('head');
        // Multiple confirmed victims in one impact: play the consecutive stages, bounded by the roster.
        const stages = killStages(streak, count);
        for (let i = 0; i < stages.length; i++) {
            const { streak: step, delay } = stages[i], key = killCue(step);
            if (!this.sample(key, null, headKill ? .56 : .72, 1, delay / 1000, null, i < stages.length - 1) && i === stages.length - 1) {
                fallback('kill', step);
            }
        }
    }
    event(e, pos = null, id = 'self', own = true) {
        const w = e.weapon;
        if (!w)
            return;
        switch (e.type) {
            case 'launch':
                this.shot(w, pos);
                this.rocket(e.projectileId, e.origin);
                break;
            case 'flight':
                this.rocket(e.projectileId, e.hit.point);
                break;
            case 'impact':
                this.stopLoop('rocket:' + e.projectileId);
                this.explosion(e.hit.point);
                break;
            case 'shot':
                this.shot(w, pos);
                this.impacts(e, own);
                break;
            case 'reload':
            case 'reload-stage':
            case 'loaded':
            case 'equip':
            case 'empty':
                {
                    const key = (e.type === 'reload-stage' ? 'stage' + e.stage : e.type) + '-' + (w.id === 'laser' ? 'laser' : w.kind);
                    const draw = e.type === 'equip';
                    if (draw && !pos && this.ctx) {
                        const now = this.ctx.currentTime;
                        if (now - (this.lastDraw ?? -1) < .105) break;
                        this.lastDraw = now;
                    }
                    if (!this.sample(key, pos, draw ? .26 : .34, draw ? 1 + .026 * (Math.random() - .5) : 1)) {
                        if (draw) break;
                        if (pos)
                            this.noiseBurst(.055, 2400, .13, pos);
                        else
                            super.event(e);
                    }
                    break;
                }
        }
    }
}
