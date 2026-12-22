import { matchPicker, botSwitch, numberField } from '../../ui/match-picker.js';
import { text } from '../../ui/dom-elements.js';
import { enhanceControls } from '../../ui/native-controls.js?v=2.2.0';

export const configFields = [['mode', 'Modo', [['ffa', 'Todos contra todos'], ['tdm', 'Equipes 3v3']]], ['duelSize', '', null], ['map', 'Mapa', null], ['maxPlayers', 'Vagas', [2, 3, 4, 5, 6, 7, 8, 9]], ['bots', 'Bots (total)', [0, 1, 2, 3, 4, 5, 6, 7, 8]], ['difficulty', 'Dificuldade', [['easy', 'Fácil'], ['medium', 'Médio'], ['hard', 'Difícil'], ['insane', 'Insano']]], ['limit', 'Meta de eliminações', [5, 15, 25, 30, 50, 75, 100, 150, 200]], ['seconds', 'Duração', [['60', '1 minuto'], ['180', '3 minutos'], ['300', '5 minutos'], ['600', '10 minutos'], ['900', '15 minutos'], ['1200', '20 minutos'], ['1800', '30 minutos']]], ['overtime', 'Prorrogação', [['true', 'Morte súbita (até 60 s)'], ['false', 'Desligada']]]];
const defaults = { mode: 'ffa', map: 'foundry', maxPlayers: 8, bots: 7, difficulty: 'medium', limit: 50, seconds: 600, duelSize: 0, overtime: true };
export function config(root, s = defaults, disabled = false, humans = 1) {
    s = { ...defaults, ...s };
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
    for (const [key, min, max] of [['maxPlayers', Math.max(2, humans), 9], ['bots', 0, 8], ['limit', 5, 200], ['seconds', 1, 30]]) {
        const input = numberField(root.querySelector('[data-key=' + key + ']'), min, max, key === 'seconds' ? 60 : 1);
        input.closest('label').classList.add('numeric-label');
    }
    const mode = root.querySelector('[data-key=mode]'), capacity = root.querySelector('[data-key=maxPlayers]'), bots = root.querySelector('[data-key=bots]');
    const size = root.querySelector('[data-key=duelSize]'), map = root.querySelector('[data-key=map]');
    const difficulty = root.querySelector('[data-key=difficulty]');
    matchPicker(root, mode, size, map, false, humans);
    let lastCount = Number(s.bots) || 1;
    const toggleBots = botSwitch(root, Number(s.bots) > 0, disabled, on => {
        bots.min = on ? "1" : "0";
        bots.value = String(on ? Math.min(lastCount, Number(capacity.value) - 1) : 0);
        bots.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const rule = text('p', 'Primeiro a 10 rodadas · Arsenal gratuito', 'duel-rule');
    root.append(rule);
    root.append(toggleBots, bots.closest('label'), difficulty.closest('label'));
    let ffaCapacity = Number(s.maxPlayers) || 8, previous = mode.value;
    const toggle = () => {
        const limit = root.querySelector('[data-key=limit]');
        if (previous === 'ffa' && mode.value === 'tdm' && limit.value === '50')
            limit.value = '75';
        else if (previous === 'tdm' && mode.value === 'ffa' && limit.value === '75')
            limit.value = '50';
        // Keep a full bot lobby full when moving between 1v1, 2v2 and 3v3.
        const fill = Number(bots.value) === Number(capacity.value) - 1;
        if (previous === 'ffa' && mode.value === 'tdm')
            ffaCapacity = Number(capacity.value);
        if (mode.value === 'tdm')
            capacity.value = String(Number(size.value) * 2 || 6);
        else if (previous === 'tdm')
            capacity.value = String(ffaCapacity);
        if (fill) bots.value = String(Number(capacity.value) - 1);
        previous = mode.value;
        const duel = Number(size.value) > 0;
        rule.hidden = !duel;
        for (const key of ['seconds', 'limit', 'overtime', 'maxPlayers'])
            root.querySelector('[data-key=' + key + ']').closest('label').hidden = duel;
        capacity.disabled = disabled || mode.value === 'tdm';
        capacity.min = String(Math.max(2, humans));
        const on = Number(bots.value) > 0;
        if (on) lastCount = Number(bots.value);
        toggleBots.setAttribute('aria-checked', String(on));
        difficulty.disabled = bots.disabled = disabled || !on;
        const max = Number(capacity.value) - 1;
        if (Number(bots.value) > max)
            bots.value = String(max);
        bots.max = String(max);
        bots.min = on ? '1' : '0';
        toggleBots.dataset.available = String(Math.min(Number(bots.value), Number(capacity.value) - humans));
    };
    mode.addEventListener('change', toggle);
    capacity.addEventListener('change', toggle);
    bots.addEventListener('change', toggle);
    toggle();
    enhanceControls(root);
}
export function readConfig(root) {
    const values = Object.fromEntries([...root.querySelectorAll('[data-key]')].map(s => [s.dataset.key,
        ['maxPlayers', 'bots', 'limit', 'seconds', 'duelSize'].includes(s.dataset.key) ? Number(s.value) * Number(s.dataset.factor || 1) :
            s.dataset.key === 'overtime' ? s.value === 'true' : s.value]));
    if (values.duelSize) Object.assign(values, { limit: 10, seconds: 0, overtime: false });
    return values;
}
