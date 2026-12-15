import { beginScoreRows, showFFAColumns, ffaColumns, killDeathRatio, scoreName } from './scoreboard-common.js';
import { actorColor } from '../../entities/solo.js';

export function renderRows(id, rows) {
    const sig = JSON.stringify(rows);
    const root = beginScoreRows(id, sig);
    if (!root)
        return;
    const ffa = showFFAColumns(root, rows);
    for (const p of rows) {
        const tr = document.createElement('tr');
        if (p.player)
            tr.className = 'you';
        for (const v of [p.rank, p.id, p.kills, p.deaths, ...ffaColumns(p, ffa), killDeathRatio(p)]) {
            const td = document.createElement('td');
            td.textContent = v;
            if (v === p.id) {
                scoreName(td, actorColor(p), p.player);
                if (p.team && id === 'score-rows') {
                    const team = document.createElement('small');
                    team.className = 'score-team';
                    team.textContent = p.team === 'blue' ? 'AZUL' : 'VERMELHA';
                    td.append(team);
                }
            }
            tr.append(td);
        }
        root.append(tr);
    }
}
