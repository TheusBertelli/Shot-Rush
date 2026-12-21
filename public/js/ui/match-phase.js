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
// Let the browser paint feedback before building textures or uploading the map.
export function paintBarrier() {
    return new Promise(resolve => {
        if (document.hidden) return resolve();
        let timer = setTimeout(resolve, 120);
        requestAnimationFrame(() => requestAnimationFrame(() => {
            clearTimeout(timer);
            resolve();
        }));
    });
}
export function phaseView(kind, value = 0, locked = true) {
    const p = $('match-phase');
    if (!p) return;
    const seconds = kind === 'prepare' ? Math.max(1, Math.min(3, Math.ceil(value - 1e-8))) : 0;
    if (kind && !p.hidden && p.dataset.kind === kind && p.dataset.second === String(seconds) &&
        (kind === 'prepare' || kind === 'ready' || kind === 'loading')) return;
    cancelResult();
    p.hidden = !kind;
    if (!kind) return;
    if (kind !== 'loading') phaseAudio?.phase(kind, value);
    p.dataset.kind = kind;
    p.dataset.second = seconds;
    const label = kind === 'loading' ? 'PREPARANDO ARENA' : kind === 'ready' ? 'ARENA PRONTA' :
        kind === 'end' ? 'PARTIDA ENCERRADA' : kind === 'go' ? 'PARTIDA INICIADA' : 'PREPARE-SE';
    write('phase-kicker', label);
    write('phase-title', kind === 'end' ? value : kind === 'go' ? 'VAI!' : seconds ? String(seconds) : '');
    write('phase-note', kind === 'ready' ? (location.pathname.includes('lan') ?
        'Você está protegido até entrar.' : 'Clique para entrar na partida.') : kind === 'end' ? 'Calculando resultados…' : '');
    $('phase-enter').hidden = kind !== 'ready' || locked;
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
