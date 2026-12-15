// Presentation only: derives labels from the final authoritative/local scoreboard.
export const RESULT_SECONDS = 3.8;
export function resultModel({ mode, map, rows = [], scores = {}, self, team, outcome }) {
    const me = rows.find(p => p.id === self || p.player), other = rows.find(p => p !== me);
    return { context: `${mode === 'tdm' ? 'TDM' : 'FFA'} · ${map || 'ARENA'}`.toUpperCase(), outcome,
        leftLabel: mode === 'tdm' ? 'ALIADOS' : `SEU PLACAR · #${me?.rank ?? '—'}`,
        left: mode === 'tdm' ? scores[team] ?? 0 : me?.kills ?? 0,
        rightLabel: mode === 'tdm' ? 'INIMIGOS' : outcome === 'VITÓRIA' ? '2º LUGAR' : 'LÍDER',
        right: mode === 'tdm' ? scores[team === 'red' ? 'blue' : 'red'] ?? 0 : other?.kills ?? 0 };
}
let cleanup = null;
export function cancelResult() {
    cleanup?.();
    cleanup = null;
}
export function presentResult(model, { audio, finish, root = document, reduced = root.documentElement.classList.contains('reduced-motion') || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches } = {}) {
    cancelResult();
    const overlay = root.getElementById('match-phase'), inner = overlay.querySelector('.phase-inner');
    const el = (tag, cls, txt = '') => {
        const n = root.createElement(tag);
        n.className = cls;
        n.textContent = txt;
        return n;
    };
    const scene = el('section', 'result-cinema');
    scene.setAttribute('aria-label', model.outcome);
    scene.dataset.outcome = model.outcome === 'VITÓRIA' ? 'win' : model.outcome === 'EMPATE' ? 'tie' : 'loss';
    if (reduced)
        scene.classList.add('result-reduced');
    const frame = el('div', 'result-frame');
    frame.setAttribute('aria-hidden', 'true');
    const emblem = el('div', 'result-emblem', '');
    emblem.setAttribute('aria-hidden', 'true');
    const atmosphere = el('div', 'result-atmosphere');
    atmosphere.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 7; i++) {
        const line = el('i', 'result-beam');
        line.style.setProperty('--i', i);
        atmosphere.append(line);
    }
    const side = (cls, label, value) => {
        const n = el('div', 'result-side ' + cls);
        n.append(el('small', '', label), el('b', '', String(value)));
        return n;
    };
    const title = el('h2', 'result-heading', model.outcome), row = el('div', 'result-scoreline');
    row.append(side('result-left', model.leftLabel, model.left), title, side('result-right', model.rightLabel, model.right));
    const skip = el('button', 'result-skip', 'AVANÇAR  /  ENTER');
    skip.type = 'button';
    scene.append(atmosphere, frame, emblem, el('p', 'result-context', model.context), row, skip);
    inner.hidden = true;
    overlay.append(scene);
    overlay.dataset.kind = 'cinema';
    overlay.hidden = false;
    let done = false, played = false;
    const cue = () => {
        if (!played) {
            played = true;
            audio?.phase('end', model.outcome);
        }
    };
    const complete = () => {
        if (done)
            return;
        done = true;
        cue();
        cancelResult();
        finish?.();
    };
    const key = e => {
        if (['Enter', 'Escape', 'Space'].includes(e.code) && !e.repeat) {
            e.preventDefault();
            e.stopImmediatePropagation();
            complete();
        }
    };
    root.addEventListener('keydown', key, true);
    skip.addEventListener('click', complete);
    const soundTimer = setTimeout(cue, reduced ? 0 : 900), endTimer = setTimeout(complete, reduced ? 1250 : RESULT_SECONDS * 1000);
    cleanup = () => {
        done = true;
        clearTimeout(soundTimer);
        clearTimeout(endTimer);
        root.removeEventListener('keydown', key, true);
        scene.remove();
        inner.hidden = false;
        overlay.hidden = true;
    };
}
