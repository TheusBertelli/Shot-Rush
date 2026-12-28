import { defaultBindings, keyName } from '../entities/bindings.js';
import { modelKey } from '../models/contract.js';
import { WEAPONS, KNIFE } from '../weapons/config.js';
const $ = id => document.getElementById(id);
let observedHeader = null, scoreObserver = null;
// Measure only when layout changes (roster, resolution, mode or visibility).
function updateScoreBounds() {
    const header = $('match-header'), hud = $('hud');
    if (!header || !hud)
        return;
    hud.style.setProperty('--score-bottom', `${header.offsetHeight ? header.offsetTop + header.offsetHeight : 76}px`);
    if (observedHeader !== header && typeof ResizeObserver !== 'undefined') {
        scoreObserver?.disconnect();
        observedHeader = header;
        scoreObserver = new ResizeObserver(updateScoreBounds);
        scoreObserver.observe(header);
    }
}
function node(tag, text = '', cls = '') {
    const el = document.createElement(tag);
    if (cls)
        el.className = cls;
    el.textContent = String(text);
    return el;
}
// Original, stylized game silhouettes. SVG paths are static, never from player input.
export const weaponGlyphs = {
    m4a1: 'M1 7h8l1-2h7v2h8l1-3h1v4h4v2h-6v1h-6l2 7-4 1-2-7h-2l-2 5H8l2-6H6l-5 3z',
    revolver: 'M5 6l3 1 3-2h6l2 2h9V5h1v6H18l-2 2h-4l-3 7H3l3-8 2-2z',
    laser: 'M2 8h6l3-3h13l2 3h5v3h-9l-3 4h-4l2 5h-4l-5-8H2z M12 8h9v2h-9z', smg: 'M3 7h7l2-2h11v2h5v3h-6l-1 3h-5v4h-4l-1-6H8l-5 3z', pistol: 'M7 5h21v5H17l-1 3-2 6H8l2-9H7z', sniper: 'M2 9h7l2-2h10l2 2h8v2H20l-2 3h-3l-1 4h-4l1-7H7l-5 4zM12 4h10v2H12z', lmg: 'M2 8h8l2-3h10v2h9v3H22l-2 4h-3v4H9v-5H7l-5 3z', launcher: 'M2 6h4V4h22l3 3v6l-3 3H6v-2H2zM12 16h4v4h-4z', shotgun: 'M2 8h8l4-2h16v3H20l-3 4h-5l-2 5H5l3-7-6 3z', rifle: 'M2 8h8l2-3h10v2h8v2h-7l-3 4h-3l3 6h-4l-5-7H8l-6 3z', knife: 'M3 16l6-6 3 2L26 3l4 0-2 5-13 8 1 3-3 2-3-4-4 4z' };
function icon(kind) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 32 24');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(svg.namespaceURI, 'path');
    p.setAttribute('d', weaponGlyphs[kind]);
    p.setAttribute('fill', 'currentColor');
    svg.append(p);
    return svg;
}
let slotLabels = ['1', '2', '3'];
export function setSlotBindings(keys = defaultBindings) {
    slotLabels = [keys.primary, keys.secondary, keys.knife].map(keyName);
    const slots = $('weapon-slots');
    if (slots) slots.dataset.key = '';
}
export function equipmentSlots(equipped, index) {
    const root = $('weapon-slots'), key = `${equipped.join(',')}:${index}`;
    if (root.dataset.key === key)
        return;
    root.dataset.key = key;
    root.replaceChildren();
    for (let n = 0; n < equipped.length; n++) {
        const id = equipped[n], w = WEAPONS[id], selected = id === index;
        if (!w)
            continue;
        const el = node('div', '', `weapon-slot${selected ? ' selected' : ''}`);
        el.dataset.weapon = id;
        el.title = `${slotLabels[id === KNIFE ? 2 : n]} · ${w.name}`;
        el.setAttribute('aria-label', `${el.title}${selected ? ' · equipado' : ''}`);
        el.append(node('kbd', slotLabels[id === KNIFE ? 2 : n], 'slot-key keycap'), icon(modelKey(w)), node('b', w.name, 'slot-name'));
        root.append(el);
    }
}
export function scoreboardModel(rows, isSelf) {
    return rows.map(p => ({ id: p.id, name: isSelf(p) ? 'VOCÊ' : (p.nick ?? p.id), rank: p.rank, kills: p.kills, deaths: p.deaths, team: p.team, self: isSelf(p), connected: p.connected !== false }));
}
// Fixed vector art. No markup comes from participant names or network data.
const helmet = [
    'M5 18 6 9 12 4 24 3 31 9 32 19 26 17 10 17Z',
    'M3 19 7 8 14 3 22 3 30 8 34 20 26 16 9 16Z',
    'M5 18 5 11 10 7 13 2 23 2 26 7 31 11 31 18Z'
];
const visor = [
    'M8 16 28 16 25 21 11 21Z',
    'M8 15 16 16 17 20 11 20Z M28 15 20 16 19 20 25 20Z',
    'M9 16 27 16 24 19 20 19 18 21 16 19 12 19Z'
];
function portrait(id) {
    let seed = 0;
    for (const c of String(id)) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 36 36');
    svg.setAttribute('aria-hidden', 'true');
    const layer = (d, fill) => {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill', fill);
        svg.append(path);
    };
    layer('M0 36 2 31 10 27 6 20 7 11 30 11 30 20 26 27 34 31 36 36Z', '#111a22');
    layer('M0 36 3 32 10 29 15 36Z M36 36 33 32 26 29 21 36Z', 'currentColor');
    layer(helmet[seed % 3], '#83909a');
    layer('M18 4 26 6 31 11 31 16 18 14Z M9 22 18 20 27 22 22 30 14 30Z', '#414d58');
    layer('M6 14 18 12 30 14 27 21 18 19 9 21Z', '#131c23');
    layer(visor[Math.floor(seed / 3) % 3], 'currentColor');
    layer('M11 9 14 5 18 5 16 10Z M12 23 17 22 17 27Z', '#d9e3e9');
    if (seed % 2) layer('M19 4 21 4 24 12 21 11Z', 'currentColor');
    return svg;
}

export function topScore({ rows, isSelf, color, clock, limit, tdm, scores }) {
    const strip = $('match-strip'), mini = $('participant-strip'), me = rows.find(isSelf);
    const extra = clock.startsWith('PRORR.');
    const mode = tdm ? 'team' : 'free';
    const key = JSON.stringify([mode, me?.id, rows.map(p => [p.id, p.nick, p.team, color(p), p.connected])]);
    const half = Math.ceil(rows.length / 2);
    if (mini.dataset.lineup !== key) {
        mini.dataset.lineup = key;
        strip.className = 'arena-clock';
        mini.className = 'arena-lineup';
        strip.replaceChildren();
        mini.replaceChildren();
        const side = (team, value) => {
            const el = node('b', value, 'team-total ' + team);
            const title = team === 'blue' ? 'Azul' : 'Vermelho';
            el.title = title + (me?.team === team ? ' · Sua equipe' : '');
            return el;
        };
        if (tdm) strip.append(side('blue', scores.blue));
        strip.append(node('time'));
        if (tdm) strip.append(side('red', scores.red));
        const groups = [node('div', '', 'lineup-left'), node('div', '', 'lineup-right')];
        for (const [i, p] of rows.entries()) {
            const self = isSelf(p), name = self ? 'VOCÊ' : p.nick ?? p.id;
            const index = tdm ? Number(p.team === 'red') : Number(i >= half);
            const card = node('div', '', 'pilot' + (self ? ' self' : '') + (p.connected === false ? ' offline' : ''));
            const tint = tdm ? (index ? '#ff8882' : '#8ed5ff') : color(p);
            card.style.setProperty('--tint', tint || '#d3c9bc');
            if (tdm) card.setAttribute('aria-label', String(name) + (p.connected === false ? ' desconectado' : ''));
            const label = tdm ? node('small', name) : node('small', '', 'pilot-kills');
            if (tdm && !self) label.setAttribute('translate', 'no');
            card.append(portrait(p.id), label);
            groups[index].append(card);
        }
        mini.append(...groups);
        updateScoreBounds();
    }
    const time = strip.querySelector('time');
    time.textContent = extra ? clock.slice(7) : clock;
    time.classList.toggle('overtime', extra);
    time.setAttribute('aria-label', extra ? 'Prorrogação ' + time.textContent : clock);
    if (tdm) {
        strip.firstElementChild.textContent = scores.blue;
        strip.lastElementChild.textContent = scores.red;
    } else {
        // A kill can leave the order unchanged. Keep the SVG and update just its counter.
        for (let i = 0; i < rows.length; i++) {
            const p = rows[i], side = i < half ? 0 : 1;
            const card = mini.children[side].children[i - side * half];
            const total = String(p.kills ?? 0);
            if (card.lastElementChild.textContent === total) continue;
            card.lastElementChild.textContent = total;
            const name = isSelf(p) ? 'VOCÊ' : p.nick ?? p.id;
            const label = total === '1' ? ' abate' : ' abates';
            card.setAttribute('aria-label', name + ' · ' + total + label + (p.connected === false ? ' · desconectado' : ''));
        }
    }
    const context = $('score-context');
    if (context) {
        const label = tdm ? 'EQUIPES · ' + scores.blue + ' × ' + scores.red : 'TODOS CONTRA TODOS';
        context.textContent = label + ' · ' + clock + ' · META ' + limit + ' · ' + (me?.rank ?? '—') + 'º DE ' + rows.length;
    }
}

export function appendKillFeedWeapon(line, attacker, w, victim, wallbang = false) {
    line.append(document.createTextNode(attacker + ' › '));
    if (w) {
        const glyph = icon(modelKey(w));
        glyph.classList.add('feed-glyph');
        glyph.removeAttribute('aria-hidden');
        glyph.setAttribute('role', 'img');
        glyph.setAttribute('aria-label', w.name);
        line.append(glyph);
    }
    if (wallbang) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 32 24');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Eliminação por penetração');
        svg.classList.add('feed-glyph', 'wallbang-glyph');
        const p = document.createElementNS(svg.namespaceURI, 'path');
        p.setAttribute('d', 'M13 3h5v7h-5z M13 14h5v7h-5z M2 11h24l-4-4 2-2 7 7-7 7-2-2 4-4H2z');
        p.setAttribute('fill', 'currentColor');
        svg.append(p);
        line.append(svg);
    }
    line.append(document.createTextNode(' › ' + victim));
    return line;
}
