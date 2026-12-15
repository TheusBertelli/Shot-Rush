import { FFA_LABELS } from '../entities/ffa-performance.js';
// Combat confirmation is independent of predicted muzzle effects. One event per trigger/impact.
export function confirmation(e) {
    if (!e || !(e.damage > 0) || !['shot', 'impact'].includes(e.type))
        return null;
    const kind = e.confirmedKind ?? (e.hit?.target ? (e.killed ? 'kill' : e.weapon?.kind !== 'knife' && e.hit?.part?.zone === 'head' ? 'head' : 'body') : null);
    if (!['body', 'head', 'kill'].includes(kind))
        return null;
    return { kind, names: (e.eliminated ?? (kind === 'kill' && e.hit?.target ? [e.hit.target.nick ?? e.hit.target.id] : [])).filter(n => typeof n === 'string') };
}
const rank = { body: 1, head: 2, kill: 3 };
export function markerState(previous, kind, now) {
    const duration = { body: 145, head: 215, kill: 390 };
    if (previous && previous.until > now && rank[previous.kind] > rank[kind])
        return previous;
    return { kind, until: now + duration[kind] };
}
const labels = ['ABATE CONFIRMADO', 'ABATE DUPLO', 'TRIPLO ABATE', 'QUATRO ABATES', 'CINCO ABATES'];
const durations = [1450, 1650, 1800, 2050, 2500];
export function killPresentation(streak, stage = Math.min(5, Math.max(1, streak))) {
    return { stage, label: labels[stage - 1], duration: durations[stage - 1], count: streak };
}
// Distinct compositor-only entrance motions; a fresh animation on every confirmed kill.
export const killMotions = [
    [{ opacity: 0, transform: 'scale(.48)' }, { opacity: 1, transform: 'scale(1.12)', offset: .56 }, { opacity: 1, transform: 'scale(1)' }],
    [{ opacity: 0, transform: 'scale(.8) rotate(-36deg)' }, { opacity: 1, transform: 'scale(1.09) rotate(5deg)', offset: .68 }, { opacity: 1, transform: 'scale(1) rotate(0)' }],
    [{ opacity: 0, transform: 'translateY(15px) scale(.65)' }, { opacity: 1, transform: 'translateY(-6px) scale(1.15)', offset: .55 }, { opacity: 1, transform: 'translateY(0) scale(1)' }],
    [{ opacity: 0, transform: 'scaleX(.25) scaleY(1.25)' }, { opacity: 1, transform: 'scaleX(1.2) scaleY(.92)', offset: .5 }, { opacity: 1, transform: 'scale(1)' }],
    [{ opacity: 0, transform: 'scale(.35) rotate(30deg)' }, { opacity: 1, transform: 'scale(1.28) rotate(-5deg)', offset: .42 }, { opacity: 1, transform: 'scale(.96)', offset: .75 }, { opacity: 1, transform: 'scale(1)' }]
];
// One presentation lane, shared by all confirmed events. Pending awards are bounded;
// rapid kills update the current kill banner without deleting queued achievements.
const awardStyles = {
    'streak-3': [1, '#ffc98b', 'M60 40 76 60 60 80 44 60Z M60 48v24'],
    'streak-5': [2, '#79cbd5', 'M60 38 75 55 69 76 51 76 45 55Z M50 65 60 49 70 65'],
    'streak-7': [3, '#ffac67', 'M60 36 75 56 70 77 50 77 45 57Z M60 48 53 65h14Z'],
    'streak-10': [4, '#ff936c', 'M41 49 50 62 60 39 70 62 79 49 74 77H46Z'],
    'streak-15': [5, '#ffe49b', 'M60 36 66 51 82 53 70 64 73 81 60 72 47 81 50 64 38 53 54 51Z'],
    revenge: [2, '#f59184', 'M60 41v12m0 14v12M41 60h12m14 0h12 M46 60a14 14 0 1 0 28 0 14 14 0 1 0-28 0'],
    domination: [3, '#ffac67', 'M42 48 60 59 78 48 72 77H48Z M48 40 60 48 72 40'],
    interruption: [3, '#78cbd8', 'M65 38 47 62h13l-5 20 19-28H61Z'],
    leader: [2, '#ffe49b', 'M41 49 50 64 60 43 70 64 79 49 75 77H45Z'],
    comeback: [2, '#a4d39b', 'M42 72 54 60 62 66 77 45M62 45h15v15'],
    assist: [1, '#9ed4e3', 'M46 51h10V41h8v10h10v8H64v12h-8V59H46Z'],
};
const priority = { 'streak-15': 9, 'streak-10': 8, 'streak-7': 7, 'streak-5': 6, 'streak-3': 5, domination: 4, revenge: 4, interruption: 4, leader: 3, comeback: 3, assist: 2 };
export function awardView(key, count = 1, detail = '') {
    const style = awardStyles[key];
    if (!style)
        return null;
    return { kind: 'award', key, stage: style[0], color: style[1], glyph: style[2], label: key === 'assist' ? (count > 1 ? `${count} ASSISTÊNCIAS` : 'ASSISTÊNCIA') : FFA_LABELS[key], detail: key === 'assist' ? `+${count * 50} PTS` : key === 'leader' ? 'LIDERANÇA ISOLADA' : key === 'comeback' ? 'METADE SUPERIOR DO PLACAR' : key.startsWith('streak-') ? 'ELIMINAÇÕES SEM MORRER' : detail, count, duration: 1900, priority: priority[key] };
}
export function multiView(e, names) {
    const n = Math.max(1, Number(e.multi ?? e.streak) || 1), view = killPresentation(n);
    return { ...view, kind: 'kill', key: 'kill', label: n > 5 ? `${n} ABATES RÁPIDOS` : view.label, detail: names.join(' · ') + (e.wallbangKill ? ' · WALLBANG' : ''), priority: 10 };
}
let state = null, markerTimer, noticeTimer, startTimer, active = null, killBurstAt = 0, queue = [], animations = [];
function stopAnimation() {
    for (const a of animations)
        a.cancel();
    animations.length = 0;
}
function cancelNotice() {
    clearTimeout(noticeTimer);
    clearTimeout(startTimer);
    startTimer = null;
    stopAnimation();
    queue.length = 0;
    active = null;
    killBurstAt = 0;
}
export function clearHitFeedback() {
    clearTimeout(markerTimer);
    cancelNotice();
    state = null;
    for (const id of ['hitmarker', 'kill-confirm']) {
        const el = document.getElementById(id);
        if (el)
            el.hidden = true;
    }
}
function showNext(afterKill = false) {
    if (active || !queue.length)
        return;
    queue.sort((a, b) => b.priority - a.priority);
    const i = afterKill ? queue.findIndex(v => v.kind === 'award') : -1;
    showView(queue.splice(i < 0 ? 0 : i, 1)[0]);
}
function showView(view) {
    const notice = document.getElementById('kill-confirm');
    if (!notice)
        return;
    clearTimeout(startTimer);
    startTimer = null;
    clearTimeout(noticeTimer);
    stopAnimation();
    if (view.kind === 'kill' && active?.kind !== 'kill')
        killBurstAt = performance.now();
    active = view;
    notice.dataset.stage = String(view.stage);
    notice.dataset.streak = String(view.count ?? 0);
    notice.dataset.kind = view.kind;
    notice.dataset.award = view.key;
    notice.style?.setProperty('--award-color', view.color ?? '');
    const glyph = notice.querySelector('.kc-award-glyph');
    if (glyph)
        glyph.setAttribute('d', view.glyph ?? '');
    notice.querySelector('.kc-label').textContent = view.label;
    notice.querySelector('strong').textContent = view.detail || ' ';
    notice.hidden = false;
    const reduced = document.documentElement?.classList.contains('reduced-motion') || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (!reduced) {
        const emblem = notice.querySelector('.kc-emblem'), orbit = notice.querySelector('.kc-orbit'), rays = notice.querySelector('.kc-rays');
        const speed = [230, 330, 380, 440, 620][view.stage - 1];
        if (emblem?.animate)
            animations.push(emblem.animate(killMotions[view.stage - 1], { duration: speed, easing: 'cubic-bezier(.16,.8,.25,1)' }));
        if (orbit?.animate)
            animations.push(orbit.animate([{ opacity: 0, transform: `rotate(${view.stage % 2 ? '-' : '+'}${view.stage * 24}deg) scale(1.35)` }, { opacity: 1, transform: 'rotate(0) scale(1)' }], { duration: speed + 100, easing: 'ease-out' }));
        if (view.stage >= 3 && rays?.animate)
            animations.push(rays.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)', offset: .3 }, { opacity: 0, transform: 'scale(1.45)' }], { duration: speed + 280, easing: 'ease-out' }));
    }
    if (view.kind === 'award')
        view.audio?.award?.(view.key);
    noticeTimer = setTimeout(() => {
        active = null;
        notice.hidden = true;
        showNext(view.kind === 'kill');
    }, view.duration);
}
function enqueue(view) {
    if (!view)
        return;
    if (view.kind === 'kill' && (!active || active.kind === 'kill' && (!queue.some(v => v.kind === 'award') || performance.now() - killBurstAt < 1800))) {
        showView(view);
        return;
    }
    // At most one pending notice per kind; latest detail wins. Awards cannot stack visually.
    const prior = queue.findIndex(v => v.key === view.key);
    if (prior >= 0) {
        if (view.key === 'assist')
            view = { ...awardView('assist', queue[prior].count + view.count), audio: view.audio };
        queue.splice(prior, 1);
    }
    queue.push(view);
    if (queue.length > 12) {
        queue.sort((a, b) => b.priority - a.priority);
        queue.length = 12;
    }
    if (!active && !startTimer)
        startTimer = setTimeout(() => {
            startTimer = null;
            showNext();
        }, 60);
}
export function presentAwards(events, audio, detail = '') {
    for (const key of new Set(events ?? [])) {
        const v = awardView(key, 1, detail);
        if (v)
            enqueue({ ...v, audio });
    }
}
export function presentAssist(count, audio) {
    if (count > 0)
        enqueue({ ...awardView('assist', count), audio });
}
export function assistDelta(previous, current) {
    return Math.max(0, (current ?? 0) - (previous ?? 0));
}
export function presentConfirmation(e, audio) {
    const c = confirmation(e);
    if (!c)
        return;
    const marker = document.getElementById('hitmarker'), now = performance.now();
    const prior = state;
    state = markerState(state, c.kind, now);
    if (marker && state !== prior) {
        marker.dataset.kind = state.kind;
        marker.hidden = false;
        clearTimeout(markerTimer);
        markerTimer = setTimeout(() => {
            marker.hidden = true;
            state = null;
        }, Math.max(0, state.until - now));
    }
    const multi = e.multi ?? e.streak ?? 1;
    audio.confirm(c.kind, e.headKill === true, multi, multi, c.names.length || 1);
    if (c.kind === 'kill' && c.names.length)
        enqueue(multiView(e, c.names));
}

// A posthumous confirmed kill keeps its audio cue but never reopens the HUD.
// LAN callers must validate actor generation and match state before calling.
export function presentActorConfirmation(e, audio, alive) {
    if (alive)
        presentConfirmation(e, audio);
    else if (e.confirmedKind === 'kill')
        audio.confirm('kill', e.headKill === true, e.multi ?? 1, e.multi ?? 1, e.eliminated?.length || 1);
}
