import { AudioManager } from '../audio/audio.js';
import { actorColor } from '../entities/solo.js';
import { topScore } from '../ui/score-hud.js';
import { resultMetrics, resultStyle } from '../ui/match-phase.js';
import { cancelResult, presentResult, resultModel } from '../ui/match-result.js';
import { renderRows } from '../ui/hud/solo-scoreboard.js';
import { WEAPONS } from '../weapons/config.js';

const $ = id => document.getElementById(id);
const sound = new AudioManager();
const modes = document.querySelectorAll('[data-mode]');
const names = ['VOCÊ', 'Mel', 'Trovão', 'Lince', 'Puma', 'Téo', 'Nina', 'Iris'];
let mode = 'ffa', generation = 0;

function fixture(outcome = 'VITÓRIA') {
    const tdm = mode === 'tdm';
    const kills = [outcome === 'VITÓRIA' ? 24 : outcome === 'EMPATE' ? 21 : 18, 21, 17, 14, 13, 10, 8, 6];
    const rows = names.slice(0, tdm ? 6 : 8).map((id, i) => ({
        id, player: !i, kills: kills[i], deaths: 8 + Math.max(0, i - 1), colorIndex: i,
        team: tdm ? (i % 2 ? 'red' : 'blue') : null,
        assists: 3, ffa: tdm ? null : { bestStreak: 5 }
    }));
    if (tdm) rows[3].kills = 20;
    // Order by eliminations, keeping tied leaders together in the draw fixture.
    rows.sort((a, b) => b.kills - a.kills);
    rows.forEach((p, i) => { p.rank = p.kills === rows[i - 1]?.kills ? rows[i - 1].rank : i + 1; });
    const scores = { blue: 0, red: 0 };
    if (tdm) for (const p of rows) scores[p.team] += p.kills;
    return { rows, scores, tdm };
}
function select(value) {
    mode = value;
    for (const btn of modes) btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
    topScore({ ...fixture(), clock: '1:17', limit: 75, isSelf: p => p.player, color: actorColor });
}
function result(outcome) {
    const { rows, scores } = fixture(outcome);
    const me = rows.find(p => p.player);
    const model = resultModel({ mode, map: 'Foundry', rows, scores, team: 'blue', outcome });
    resultStyle('match-end', outcome);
    presentResult(model, { audio: sound, finish() {
        $('match-reason').textContent = outcome;
        $('match-summary').textContent = model.context;
        resultMetrics('result-metrics', [['Eliminações', me.kills], ['Mortes', me.deaths], ['Dano', 2240],
            ['Assistências', me.assists], ['Melhor sequência', 5], ['Precisão', '41%']]);
        renderRows('final-rows', rows);
        $('match-end').hidden = false;
        $('close').focus();
    } });
}
function stop() {
    generation++;
    cancelResult();
    $('match-end').hidden = true;
    sound.setMode(false);
    $('status').textContent = 'Reprodução encerrada.';
}
async function play(label, start) {
    stop();
    const current = generation;
    $('status').textContent = 'Carregando áudio local…';
    await sound.unlock();
    if (current !== generation) return;
    $('status').textContent = sound.ctx?.state === 'running' ? label : 'Áudio indisponível neste navegador.';
    start();
}
for (const btn of modes) btn.onclick = () => select(btn.dataset.mode);
for (const btn of document.querySelectorAll('[data-outcome]')) {
    btn.onclick = () => play(btn.textContent, () => result(btn.textContent.toUpperCase()));
}
for (const [index, weapon] of WEAPONS.entries()) $('weapon').add(new Option(weapon.name, index));
$('gain').oninput = () => sound.setVolume(Number($('gain').value) / 100);
$('gain').oninput();
$('shot').onclick = () => {
    const weapon = WEAPONS[$('weapon').value];
    play(weapon.name, () => sound.shot(weapon));
};
$('music').onclick = () => play('Trilha do menu', () => sound.setMode(true));
$('stop').onclick = $('close').onclick = stop;
document.addEventListener('keydown', e => {
    if (e.code === 'Escape' && !$('match-end').hidden) stop();
});
window.addEventListener('pagehide', stop);
select(mode);
