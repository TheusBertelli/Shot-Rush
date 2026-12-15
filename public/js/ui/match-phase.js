import { cancelResult, RESULT_SECONDS } from './match-result.js';
export { RESULT_SECONDS };
const $ = id => document.getElementById(id);
const write = (id, value) => {
    const n = $(id);
    if (n.textContent !== value)
        n.textContent = value;
};
let phaseAudio = null;
export function bindPhaseAudio(audio) {
    phaseAudio = audio;
}
export const PREP_SECONDS = 3;
export function phaseView(kind, value = 0, locked = true) {
    cancelResult();
    const p = $('match-phase');
    if (!p)
        return;
    p.hidden = !kind;
    if (!kind)
        return;
    phaseAudio?.phase(kind, value);
    p.dataset.kind = kind;
    write('phase-kicker', kind === 'end' ? 'PARTIDA ENCERRADA' : kind === 'go' ? 'PARTIDA INICIADA' : 'PREPARE-SE');
    write('phase-title', kind === 'end' ? value : kind === 'go' ? 'VAI!' : kind === 'prepare' ? String(Math.max(1, Math.ceil(value - 1e-8))) : 'PRONTO?');
    write('phase-note', kind === 'end' ? 'Calculando resultados…' : kind === 'go' ? 'Bom jogo.' : locked ? 'Prepare-se para jogar.' : 'Clique para entrar na partida.');
    $('phase-enter').hidden = locked || kind === 'end';
}
export function resultStyle(id, outcome) {
    const el = $(id);
    el.dataset.outcome = outcome === 'VITÓRIA' ? 'win' : outcome === 'EMPATE' ? 'tie' : 'loss';
}
export function resultMetrics(id, values) {
    const el = $(id), sig = JSON.stringify(values);
    if (!el || el.dataset.sig === sig)
        return;
    el.dataset.sig = sig;
    el.replaceChildren();
    for (const [label, value] of values) {
        const card = document.createElement('div'), title = document.createElement('small'), number = document.createElement('b');
        title.textContent = label;
        number.textContent = value;
        card.append(title, number);
        el.append(card);
    }
}
