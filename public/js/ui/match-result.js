// Presentation only: derives labels from the final authoritative/local scoreboard.
export const RESULT_SECONDS = 3.8;

export function resultModel({ mode, duelSize = 0, map, rows = [], scores = {}, self, team, outcome }) {
    const me = rows.find(p => (self != null && p.id === self) || p.player), other = rows.find(p => p !== me);
    const label = duelSize ? `Duelo ${duelSize}v${duelSize}` : mode === 'tdm' ? 'TDM' : 'FFA';
    return {
        context: `${label} · ${map || 'ARENA'}`.toUpperCase(),
        outcome,
        leftLabel: mode === 'tdm' ? 'ALIADOS' : `SEU PLACAR · #${me?.rank ?? '—'}`,
        left: mode === 'tdm' ? scores[team] ?? 0 : me?.kills ?? 0,
        rightLabel: mode === 'tdm' ? 'INIMIGOS' : outcome === 'VITÓRIA' ? '2º LUGAR' : 'LÍDER',
        right: mode === 'tdm' ? scores[team === 'red' ? 'blue' : 'red'] ?? 0 : other?.kills ?? 0
    };
}

function buildCrest(kind) {
    if (kind === 'win') {
        return `<svg class="result-crest" viewBox="0 0 320 116" aria-hidden="true">
            <defs>
                <linearGradient id="rc-win-core" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#fff6e0"/>
                    <stop offset="45%" stop-color="#ffbe68"/>
                    <stop offset="100%" stop-color="#d97b29"/>
                </linearGradient>
                <linearGradient id="rc-win-wing" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#ffe1b0"/>
                    <stop offset="100%" stop-color="#e99948" stop-opacity=".35"/>
                </linearGradient>
            </defs>
            <g class="crest-rays" stroke="currentColor" stroke-opacity=".38" stroke-width="1.4">
                <line x1="160" y1="4" x2="160" y2="20"/>
                <line x1="118" y1="16" x2="128" y2="28"/>
                <line x1="202" y1="16" x2="192" y2="28"/>
                <line x1="68" y1="58" x2="24" y2="58"/>
                <line x1="252" y1="58" x2="296" y2="58"/>
            </g>
            <g class="crest-halo" fill="none" stroke="currentColor">
                <polygon points="160,12 206,58 160,104 114,58" stroke-opacity=".35" stroke-width="1.3"/>
                <circle cx="160" cy="58" r="38" stroke-opacity=".24" stroke-dasharray="18 8" stroke-width="1.4"/>
            </g>
            <g class="crest-wing crest-wing-l">
                <polygon fill="url(#rc-win-wing)" points="46,44 122,52 132,66 68,62"/>
                <polygon fill="currentColor" fill-opacity=".55" points="72,68 128,71 120,80 86,77"/>
            </g>
            <g class="crest-wing crest-wing-r">
                <polygon fill="url(#rc-win-wing)" points="274,44 198,52 188,66 252,62"/>
                <polygon fill="currentColor" fill-opacity=".55" points="248,68 192,71 200,80 234,77"/>
            </g>
            <g class="crest-core">
                <polygon fill="#111821" stroke="url(#rc-win-core)" stroke-width="2.4" points="160,18 188,48 160,98 132,48"/>
                <polygon fill="url(#rc-win-core)" points="160,26 179,48 160,86 141,48"/>
                <polygon fill="#121820" points="160,40 168,50 160,68 152,50"/>
                <polygon fill="#fff8ea" points="160,45 164,50 160,61 156,50"/>
            </g>
        </svg>`;
    }
    if (kind === 'loss') {
        return `<svg class="result-crest" viewBox="0 0 320 116" aria-hidden="true">
            <defs>
                <linearGradient id="rc-loss-core" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#ffb1a8"/>
                    <stop offset="55%" stop-color="#ef6660"/>
                    <stop offset="100%" stop-color="#7c2326"/>
                </linearGradient>
            </defs>
            <g class="crest-halo" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="1.3">
                <polygon points="160,14 204,58 160,102 116,58"/>
                <line x1="36" y1="58" x2="104" y2="58"/>
                <line x1="216" y1="58" x2="284" y2="58"/>
            </g>
            <g class="crest-shard crest-shard-l">
                <polygon fill="#151319" stroke="url(#rc-loss-core)" stroke-width="2" points="156,20 128,46 136,78 153,94 157,62"/>
                <polygon fill="currentColor" fill-opacity=".34" points="76,50 122,54 116,66 88,63"/>
            </g>
            <g class="crest-shard crest-shard-r">
                <polygon fill="#151319" stroke="url(#rc-loss-core)" stroke-width="2" points="165,24 192,50 184,82 163,98 161,64"/>
                <polygon fill="currentColor" fill-opacity=".34" points="244,50 198,54 204,66 232,63"/>
            </g>
            <line class="crest-fracture" x1="165" y1="12" x2="153" y2="104" stroke="#ffd2cc" stroke-width="1.8" stroke-opacity=".85"/>
        </svg>`;
    }
    return `<svg class="result-crest" viewBox="0 0 320 116" aria-hidden="true">
        <g class="crest-halo" fill="none" stroke="currentColor" stroke-opacity=".32" stroke-width="1.4">
            <polygon points="138,22 182,22 204,58 182,94 138,94 116,58"/>
            <line x1="38" y1="58" x2="106" y2="58"/>
            <line x1="214" y1="58" x2="282" y2="58"/>
        </g>
        <g class="crest-wing crest-wing-l">
            <polygon fill="currentColor" fill-opacity=".75" points="118,58 148,34 154,43 135,58 154,73 148,82"/>
        </g>
        <g class="crest-wing crest-wing-r">
            <polygon fill="currentColor" fill-opacity=".75" points="202,58 172,34 166,43 185,58 166,73 172,82"/>
        </g>
        <g class="crest-core">
            <polygon fill="#dfeef8" points="160,46 172,58 160,70 148,58"/>
        </g>
    </svg>`;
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
        if (txt !== '')
            n.textContent = txt;
        return n;
    };
    const kind = model.outcome === 'VITÓRIA' ? 'win' : model.outcome === 'EMPATE' ? 'tie' : 'loss';
    const scene = el('section', 'result-cinema');
    scene.setAttribute('aria-label', model.outcome);
    scene.dataset.outcome = kind;
    if (reduced)
        scene.classList.add('result-reduced');

    const backdrop = el('div', 'result-backdrop');
    backdrop.setAttribute('aria-hidden', 'true');

    const banner = el('div', 'result-banner');
    const topAxis = el('div', 'result-axis axis-top');
    topAxis.setAttribute('aria-hidden', 'true');

    const insignia = el('div', 'result-insignia');
    insignia.setAttribute('aria-hidden', 'true');
    insignia.innerHTML = buildCrest(kind);

    const side = (cls, label, value) => {
        const n = el('div', 'result-side ' + cls);
        n.append(el('small', '', label), el('b', '', String(value)));
        return n;
    };

    const titleWrap = el('div', 'result-title-wrap');
    const title = el('h2', 'result-heading', model.outcome);
    const underline = el('i', 'result-underline');
    underline.setAttribute('aria-hidden', 'true');
    titleWrap.append(title, underline);

    const row = el('div', 'result-scoreline');
    row.append(side('result-left', model.leftLabel, model.left), titleWrap, side('result-right', model.rightLabel, model.right));

    const bottomAxis = el('div', 'result-axis axis-bottom');
    bottomAxis.setAttribute('aria-hidden', 'true');
    const progress = el('i', 'result-progress-fill');
    bottomAxis.append(progress);

    const skip = el('button', 'result-skip', 'AVANÇAR  ·  ENTER');
    skip.type = 'button';

    banner.append(topAxis, insignia, el('p', 'result-context', model.context), row, bottomAxis);
    scene.append(backdrop, banner, skip);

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
        audio?.showBoard?.();
    };
    const key = e => {
        if (done) return;
        if (['Enter', 'Escape', 'Space'].includes(e.code) && !e.repeat) {
            e.preventDefault();
            e.stopImmediatePropagation();
            complete();
        }
    };
    root.addEventListener('keydown', key, true);
    skip.addEventListener('click', complete);
    const soundTimer = setTimeout(cue, reduced ? 0 : 320), endTimer = setTimeout(complete, reduced ? 1250 : RESULT_SECONDS * 1000);
    cleanup = () => {
        done = true;
        clearTimeout(soundTimer);
        clearTimeout(endTimer);
        root.removeEventListener('keydown', key, { capture: true });
        scene.remove();
        inner.hidden = false;
        overlay.hidden = true;
    };
}
