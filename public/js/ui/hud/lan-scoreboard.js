import { rankRows } from '../../gameplay/modes/ranking.js';
import { beginScoreRows, showFFAColumns, ffaColumns, killDeathRatio, scoreName } from './scoreboard-common.js';
import { text } from '../dom-elements.js';

const byColor = (a, b) => a.color - b.color;

export function rankPlayers(players, matchSettings) {
    return rankRows(players, matchSettings?.mode === 'ffa' && matchSettings?.overtime, byColor);
}

export function tableRows(id, rows, myId, ping, color) {
    const sig = JSON.stringify(rows.map(p => [p.id, p.nick, p.team, p.rank, p.kills, p.deaths, p.assists, p.ffa, p.bot, p.id === myId ? ping : p.ping]));
    const root = beginScoreRows(id, sig);
    if (!root)
        return;
    const ffa = showFFAColumns(root, rows);
    for (const p of rows) {
        const tr = document.createElement('tr');
        if (p.id === myId)
            tr.className = 'you';
        for (const [i, v] of [p.rank, p.id === myId ? `${p.nick} (você)` : p.nick, p.team ? (p.team === 'blue' ? 'Azul' : 'Vermelha') : '—', p.kills, p.deaths, ...ffaColumns(p, ffa), killDeathRatio(p), p.bot ? 'BOT' : `${p.id === myId ? ping : p.ping || 0} ms`].entries()) {
            const td = text('td', v);
            if (i === 1) {
                scoreName(td, color(p), p.id === myId);
            }
            tr.append(td);
        }
        root.append(tr);
    }
}
