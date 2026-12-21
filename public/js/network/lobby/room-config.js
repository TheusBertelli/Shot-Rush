import { text } from '../../ui/dom-elements.js';
import { enhanceControls } from '../../ui/native-controls.js?v=2.1.1';

export const configFields = [['mode', 'Modo', [['ffa', 'Todos contra todos'], ['tdm', 'Equipes 3v3']]], ['map', 'Mapa', [['foundry', 'Foundry'], ['oasis', 'Oasis'], ['metro', 'Metro / Neon'], ['outpost', 'Outpost'], ['courtyard', 'Courtyard'], ['industrial-zone', 'Industrial Zone'], ['maze', 'Maze TDM'], ['compound', 'Compound'], ['resoforge', 'Resoforge']]], ['maxPlayers', 'Vagas', [2, 3, 4, 5, 6, 7, 8, 9]], ['bots', 'Bots (total)', [0, 1, 2, 3, 4, 5, 6, 7, 8]], ['difficulty', 'Dificuldade', [['easy', 'Fácil'], ['medium', 'Médio'], ['hard', 'Difícil'], ['insane', 'Insano']]], ['limit', 'Meta de eliminações', [5, 15, 25, 30, 50, 75, 100, 150, 200]], ['seconds', 'Duração', [['60', '1 minuto'], ['180', '3 minutos'], ['300', '5 minutos'], ['600', '10 minutos'], ['900', '15 minutos'], ['1200', '20 minutos'], ['1800', '30 minutos']]], ['respawnSeconds', 'Respawn (s)', [1, 2, 3, 5]], ['spawnProtection', 'Proteção de respawn', [['true', '1,5 segundo'], ['false', 'Desligada'], ['null', '2 segundos (legado)']]], ['overtime', 'Prorrogação', [['true', 'Morte súbita (até 60 s)'], ['false', 'Desligada']]]];
const defaults = { mode: 'ffa', map: 'foundry', maxPlayers: 8, bots: 7, difficulty: 'medium', limit: 50, seconds: 600, respawnSeconds: 2, spawnProtection: true, overtime: true };
export function config(root, s = defaults, disabled = false, humans = 1) {
    root.replaceChildren();
    root.className = 'lan-config';
    for (const [key, label, options] of configFields) {
        const field = text('label', label), sel = document.createElement('select');
        sel.dataset.key = key;
        for (const opt of options) {
            const [v, n] = Array.isArray(opt) ? opt : [opt, opt];
            const o = text('option', n);
            o.value = v;
            sel.append(o);
        }
        if (![...sel.options].some(o => o.value === String(s[key]))) {
            const o = text('option', key === 'seconds' ? `${s[key]} segundos` : String(s[key]));
            o.value = s[key];
            sel.append(o);
        }
        sel.value = s[key];
        sel.disabled = disabled;
        field.append(sel);
        root.append(field);
    }
    const mode = root.querySelector('[data-key=mode]'), capacity = root.querySelector('[data-key=maxPlayers]'), bots = root.querySelector('[data-key=bots]');
    const shield = root.querySelector('[data-key=spawnProtection]');
    const labels = Array.from(shield.options, o => o.textContent);
    let ffaCapacity = Number(s.maxPlayers) || 8, previous = mode.value;
    const toggle = () => {
        const limit = root.querySelector('[data-key=limit]');
        if (previous === 'ffa' && mode.value === 'tdm' && limit.value === '50')
            limit.value = '75';
        else if (previous === 'tdm' && mode.value === 'ffa' && limit.value === '75')
            limit.value = '50';
        if (previous === 'ffa' && mode.value === 'tdm')
            ffaCapacity = Number(capacity.value);
        if (mode.value === 'tdm')
            capacity.value = '6';
        else if (previous === 'tdm')
            capacity.value = String(ffaCapacity);
        previous = mode.value;
        shield.disabled = disabled || mode.value === 'tdm';
        for (const [i, option] of Array.from(shield.options).entries())
            option.textContent = mode.value === 'tdm' ? '5 s ou até atacar' : labels[i];
        capacity.disabled = disabled || mode.value === 'tdm';
        for (const o of capacity.options)
            o.disabled = Number(o.value) < humans;
        bots.disabled = disabled;
        const max = Number(capacity.value) - 1, free = Math.max(0, Number(capacity.value) - humans);
        if (Number(bots.value) > max)
            bots.value = String(max);
        for (const o of bots.options) {
            const n = Number(o.value);
            o.disabled = n > max || (n > free && !o.selected);
            o.textContent = n > free && o.selected ? `${n} (${free} disponíveis)` : String(n);
        }
    };
    mode.addEventListener('change', toggle);
    capacity.addEventListener('change', toggle);
    bots.addEventListener('change', toggle);
    toggle();
    enhanceControls(root);
}
export function readConfig(root) {
    return Object.fromEntries([...root.querySelectorAll('select')].map(s => [s.dataset.key, ['maxPlayers', 'bots', 'limit', 'seconds', 'respawnSeconds'].includes(s.dataset.key) ? Number(s.value) : ['spawnProtection', 'overtime'].includes(s.dataset.key) ? (s.value === 'null' ? null : s.value === 'true') : s.value]));
}
