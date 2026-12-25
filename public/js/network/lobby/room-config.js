import { matchPicker, botSwitch, numberField } from '../../ui/match-picker.js';
import { text } from '../../ui/dom-elements.js';
import { enhanceControls } from '../../ui/native-controls.js?v=2.3.1';

export const configFields = [['mode', 'Modo', [['ffa', 'Todos contra todos'], ['tdm', 'Equipes 3v3']]], ['duelSize', '', null], ['map', 'Mapa', null], ['maxPlayers', 'Vagas', [2, 3, 4, 5, 6, 7, 8, 9]], ['bots', 'Bots (total)', [0, 1, 2, 3, 4, 5, 6, 7, 8]], ['difficulty', 'Dificuldade', [['easy', 'Fácil'], ['medium', 'Médio'], ['hard', 'Difícil'], ['insane', 'Insano']]], ['limit', 'Meta de eliminações', [5, 15, 25, 30, 50, 75, 100, 150, 200]], ['seconds', 'Duração', [['60', '1 minuto'], ['180', '3 minutos'], ['300', '5 minutos'], ['600', '10 minutos'], ['900', '15 minutos'], ['1200', '20 minutos'], ['1800', '30 minutos']]], ['overtime', 'Prorrogação', [['true', 'Morte súbita (até 60 s)'], ['false', 'Desligada']]]];
const defaults = { mode: 'ffa', map: 'foundry', maxPlayers: 8, bots: 7, difficulty: 'medium', limit: 50, seconds: 600, duelSize: 0, overtime: true, duelRounds: 10, roundSeconds: 120 };
export function config(root, s = defaults, disabled = false, humans = 1) {
    s = { ...defaults, ...s };
    root.querySelector('.playlist-dialog')?.close();
    root.replaceChildren();
    root.className = 'lan-config';
    for (const [key, label, options] of configFields) {
        // Map selection lives on the card. Preserve it when rebuilding a host's draft.
        if (!options) {
            const map = document.createElement('input');
            map.type = 'hidden';
            map.dataset.key = key;
            map.value = s[key];
            map.disabled = disabled;
            root.append(map);
            continue;
        }
        const field = text('label', label), sel = document.createElement('select');
        if (key === 'mode')
            field.hidden = true;
        sel.dataset.key = key;
        for (const opt of options) {
            const [v, n] = Array.isArray(opt) ? opt : [opt, opt];
            const o = text('option', n);
            o.value = v;
            sel.append(o);
        }
        const value = s.duelSize && ['seconds', 'limit', 'overtime'].includes(key) ? defaults[key] : s[key];
        if (![...sel.options].some(o => o.value === String(value))) {
            const o = text('option', key === 'seconds' ? `${s[key]} segundos` : String(value));
            o.value = s[key];
            sel.append(o);
        }
        sel.value = value;
        sel.disabled = disabled;
        field.append(sel);
        root.append(field);
    }
    for (const [key, label, opts] of [
        ['duelRounds', 'Rodadas para vencer', [3, 5, 7, 10, 13, 15, 20, 25, 30]],
        ['roundSeconds', 'Tempo por rodada', [['60', '1 minuto'], ['120', '2 minutos'], ['180', '3 minutos'], ['240', '4 minutos'], ['300', '5 minutos']]]
    ]) {
        const field = text('label', label), sel = document.createElement('select');
        sel.dataset.key = key;
        for (const opt of opts) {
            const [v, n] = Array.isArray(opt) ? opt : [opt, opt];
            const o = text('option', n);
            o.value = v;
            sel.append(o);
        }
        const val = s[key] ?? defaults[key];
        if (![...sel.options].some(o => o.value === String(val))) {
            const o = text('option', String(val));
            o.value = val;
            sel.append(o);
        }
        sel.value = val;
        sel.disabled = disabled;
        field.append(sel);
        root.append(field);
    }
    for (const [key, min, max] of [['maxPlayers', Math.max(2, humans), 9], ['bots', 0, 8], ['limit', 5, 200], ['seconds', 1, 30], ['duelRounds', 1, 30], ['roundSeconds', 1, 10]]) {
        const factor = key === 'seconds' || key === 'roundSeconds' ? 60 : 1;
        const input = numberField(root.querySelector('[data-key=' + key + ']'), min, max, factor, key === 'roundSeconds' ? 'Tempo da rodada (min)' : '');
        input.closest('label').classList.add('numeric-label');
    }
    const mode = root.querySelector('[data-key=mode]'), capacity = root.querySelector('[data-key=maxPlayers]'), bots = root.querySelector('[data-key=bots]');
    const size = root.querySelector('[data-key=duelSize]'), map = root.querySelector('[data-key=map]');
    const difficulty = root.querySelector('[data-key=difficulty]');
    const duelRounds = root.querySelector('[data-key=duelRounds]'), roundSeconds = root.querySelector('[data-key=roundSeconds]');
    matchPicker(root, mode, size, map, false, humans);
    let lastCount = Number(s.bots) || 1;
    const toggleBots = botSwitch(root, Number(s.bots) > 0, disabled, on => {
        bots.min = on ? "1" : "0";
        bots.value = String(on ? Math.min(lastCount, Number(capacity.value) - 1) : 0);
        bots.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const rule = text('p', '', 'duel-rule');
    root.append(rule);
    root.append(toggleBots, bots.closest('label'), difficulty.closest('label'));
    let ffaCapacity = s.mode === 'ffa' ? (Number(s.maxPlayers) || 8) : Math.max(8, humans);
    let previous = mode.value, previousSize = Number(size.value) || 0;
    const updateRule = () => {
        const r = Math.max(1, Number(duelRounds.value) || 10);
        const m = Math.max(1, Number(roundSeconds.value) || 2);
        rule.textContent = `Primeiro a ${r} ${r === 1 ? 'rodada' : 'rodadas'} (melhor de ${r * 2 - 1}) · ${m} min/rodada · Arsenal gratuito`;
    };
    const toggle = () => {
        const limit = root.querySelector('[data-key=limit]');
        const nextSize = mode.value === 'tdm' ? (Number(size.value) || 0) : 0;
        if (previous === 'ffa' && mode.value === 'tdm' && limit.value === '50')
            limit.value = '75';
        else if (previous === 'tdm' && mode.value === 'ffa' && limit.value === '75')
            limit.value = '50';
        const prevCap = Number(capacity.value) || 8;
        const fill = Number(bots.value) > 0 && Number(bots.value) === prevCap - 1;
        if (previous === 'ffa' && mode.value === 'tdm')
            ffaCapacity = Math.max(2, prevCap);
        if (mode.value === 'tdm') {
            capacity.min = '2';
            capacity.value = String(nextSize * 2 || 6);
        } else {
            capacity.min = String(Math.max(2, humans));
            if (previous === 'tdm' || previousSize !== nextSize)
                capacity.value = String(Math.max(2, humans, Math.min(9, ffaCapacity)));
            else
                capacity.value = String(Math.max(2, humans, Math.min(9, Number(capacity.value) || 8)));
        }
        if (fill) bots.value = String(Math.max(1, Number(capacity.value) - 1));
        previous = mode.value;
        previousSize = nextSize;
        const duel = nextSize > 0;
        rule.hidden = !duel;
        duelRounds.closest('label').hidden = !duel;
        roundSeconds.closest('label').hidden = !duel;
        for (const key of ['seconds', 'limit', 'overtime', 'maxPlayers'])
            root.querySelector('[data-key=' + key + ']').closest('label').hidden = duel;
        capacity.disabled = disabled || mode.value === 'tdm';
        const on = Number(bots.value) > 0;
        if (on) lastCount = Number(bots.value);
        toggleBots.setAttribute('aria-checked', String(on));
        difficulty.disabled = bots.disabled = disabled || !on;
        const max = Math.max(0, Number(capacity.value) - 1);
        if (Number(bots.value) > max)
            bots.value = String(max);
        bots.max = String(max);
        bots.min = on && max > 0 ? '1' : '0';
        toggleBots.dataset.available = String(Math.max(0, Math.min(Number(bots.value), Number(capacity.value) - humans)));
        updateRule();
    };
    mode.addEventListener('change', toggle);
    capacity.addEventListener('change', toggle);
    bots.addEventListener('change', toggle);
    duelRounds.addEventListener('change', updateRule);
    roundSeconds.addEventListener('change', updateRule);
    toggle();
    enhanceControls(root);
}
export function readConfig(root) {
    const numeric = ['maxPlayers', 'bots', 'limit', 'seconds', 'duelSize', 'duelRounds', 'roundSeconds'];
    const values = Object.fromEntries([...root.querySelectorAll('[data-key]')].map(s => [s.dataset.key,
        numeric.includes(s.dataset.key) ? Number(s.value) * Number(s.dataset.factor || 1) :
            s.dataset.key === 'overtime' ? s.value === 'true' : s.value]));
    if (values.duelSize) {
        const rounds = Math.max(1, Math.min(30, Number(values.duelRounds) || 10));
        const rSec = Math.max(60, Math.min(600, Number(values.roundSeconds) || 120));
        Object.assign(values, { duelRounds: rounds, roundSeconds: rSec, limit: rounds, seconds: 0, overtime: false });
    }
    return values;
}
