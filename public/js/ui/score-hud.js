import { WEAPONS, KNIFE, KNIFE_KEY } from '../weapons/config.js';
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
export const weaponGlyphs = { laser: 'M2 8h6l3-3h13l2 3h5v3h-9l-3 4h-4l2 5h-4l-5-8H2z M12 8h9v2h-9z', smg: 'M3 7h7l2-2h11v2h5v3h-6l-1 3h-5v4h-4l-1-6H8l-5 3z', pistol: 'M7 5h21v5H17l-1 3-2 6H8l2-9H7z', sniper: 'M2 9h7l2-2h10l2 2h8v2H20l-2 3h-3l-1 4h-4l1-7H7l-5 4zM12 4h10v2H12z', lmg: 'M2 8h8l2-3h10v2h9v3H22l-2 4h-3v4H9v-5H7l-5 3z', launcher: 'M2 6h4V4h22l3 3v6l-3 3H6v-2H2zM12 16h4v4h-4z', shotgun: 'M2 8h8l4-2h16v3H20l-3 4h-5l-2 5H5l3-7-6 3z', rifle: 'M2 8h8l2-3h10v2h8v2h-7l-3 4h-3l3 6h-4l-5-7H8l-6 3z', knife: 'M3 16l6-6 3 2L26 3l4 0-2 5-13 8 1 3-3 2-3-4-4 4z' };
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
        el.title = `${id === KNIFE ? KNIFE_KEY : n + 1} · ${w.name}`;
        el.setAttribute('aria-label', `${el.title}${selected ? ' · equipado' : ''}`);
        el.append(node('kbd', id === KNIFE ? KNIFE_KEY : n + 1, 'slot-key keycap'), icon(w.id === 'laser' ? 'laser' : w.kind), node('b', w.name, 'slot-name'));
        root.append(el);
    }
}
export function scoreboardModel(rows, isSelf) {
    return rows.map(p => ({ id: p.id, name: isSelf(p) ? 'VOCÊ' : (p.nick ?? p.id), rank: p.rank, kills: p.kills, deaths: p.deaths, team: p.team, self: isSelf(p), connected: p.connected !== false }));
}
export function topScore({ rows, isSelf, color, clock, limit, tdm, scores }) {
    const strip = $('match-strip'), mini = $('participant-strip'), me = rows.find(isSelf);
    const list = scoreboardModel(rows, isSelf);
    strip.className = tdm ? 'command-team' : 'command-ffa';
    mini.className = tdm ? 'command-team-grid' : 'command-ffa-grid';
    strip.replaceChildren();
    mini.replaceChildren();
    const extra = clock.startsWith('PRORR.');
    const time = node('div', '', `command-time${extra ? ' overtime' : ''}`);
    time.append(node('small', extra ? 'MORTE SÚBITA' : `META ${limit}`), node('strong', extra ? clock.slice(7) : clock));
    const team = (name, score, c, own) => {
        const el = node('div', '', `command-team-score${own ? ' own-team' : ''}`);
        el.style.setProperty('--side', c);
        el.append(node('small', name + (own ? ' · SUA EQUIPE' : '')), node('b', score));
        return el;
    };
    if (tdm)
        strip.append(team('AZUL', scores.blue, '#83bff1', me?.team === 'blue'), time, team('VERMELHO', scores.red, '#f18a84', me?.team === 'red'));
    else {
        const pos = node('div', '', 'command-position');
        pos.append(node('small', 'SUA POSIÇÃO'), node('b', `${me?.rank ?? '—'}º / ${rows.length}`));
        strip.append(pos, time);
        if (me?.ffa) {
            const stats = node('div', '', 'command-ffa-stats');
            stats.setAttribute('aria-label', 'Desempenho FFA');
            stats.append(node('small', 'PONTOS DE DESEMPENHO'), node('b', `${me.ffa.points} PTS`, 'ffa-points'), node('small', `ASS. ${me.assists ?? 0} · SEQ. ${me.ffa.streak ?? 0} · REC. ${me.ffa.bestStreak ?? 0}`, 'ffa-detail'));
            strip.append(stats);
        }
    }
    const make = (p) => {
        const orig = rows.find(r => r.id === p.id), card = node('div', '', `command-player${p.self ? ' you' : ''}${p.connected ? '' : ' offline'}`);
        card.style.setProperty('--side', color(orig) || '#d0c5bc');
        card.title = `${orig.nick ?? orig.id} · ${p.rank}º · ${p.kills} eliminações · ${p.deaths} mortes`;
        card.append(node('small', `#${p.rank}${p.self ? ' · VOCÊ' : ''}`, 'command-rank'), node('strong', p.name, 'command-name'), node('b', p.kills, 'command-kills'));
        return card;
    };
    if (tdm) {
        for (const t of ['blue', 'red']) {
            const g = node('div', '', 'command-team-group');
            for (const p of list.filter(p => p.team === t))
                g.append(make(p));
            mini.append(g);
        }
    }
    else
        for (const p of list)
            mini.append(make(p));
    const context = $('score-context');
    if (context)
        context.textContent = `${tdm ? 'MATA-MATA EM EQUIPE · ' + scores.blue + ' × ' + scores.red : 'TODOS CONTRA TODOS'} · ${clock} · META ${limit} · SUA POSIÇÃO GERAL ${me?.rank ?? '—'}º DE ${rows.length}${!tdm && me?.ffa ? ` · ${me.ffa.points} PTS · ${me.assists ?? 0} ASS. · ${Math.max(0, (rows[0]?.kills ?? 0) - me.kills)} ABATES ATRÁS DO LÍDER` : ''}`;
    updateScoreBounds();
}
export function appendKillFeedWeapon(line, attacker, w, victim, wallbang = false) {
    line.append(document.createTextNode(attacker + ' › '));
    if (w) {
        const glyph = icon(w.id === 'laser' ? 'laser' : w.kind);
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
