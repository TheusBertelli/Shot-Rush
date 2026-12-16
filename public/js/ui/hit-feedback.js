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
export function killPresentation(streak) {
    const stage = Math.min(5, Math.max(1, streak));
    const label = streak > 5 ? `${streak} ABATES` : labels[stage - 1];
    return { stage, label, duration: durations[stage - 1], count: streak };
}
// Distinct compositor-only entrance motions; a fresh animation on every confirmed kill.
export const killMotions = [
    [{ opacity: 0, transform: 'scale(.48)' }, { opacity: 1, transform: 'scale(1.12)', offset: .56 }, { opacity: 1, transform: 'scale(1)' }],
    [{ opacity: 0, transform: 'scale(.8) rotate(-36deg)' }, { opacity: 1, transform: 'scale(1.09) rotate(5deg)', offset: .68 }, { opacity: 1, transform: 'scale(1) rotate(0)' }],
    [{ opacity: 0, transform: 'translateY(15px) scale(.65)' }, { opacity: 1, transform: 'translateY(-6px) scale(1.15)', offset: .55 }, { opacity: 1, transform: 'translateY(0) scale(1)' }],
    [{ opacity: 0, transform: 'scaleX(.25) scaleY(1.25)' }, { opacity: 1, transform: 'scaleX(1.2) scaleY(.92)', offset: .5 }, { opacity: 1, transform: 'scale(1)' }],
    [{ opacity: 0, transform: 'scale(.35) rotate(30deg)' }, { opacity: 1, transform: 'scale(1.28) rotate(-5deg)', offset: .42 }, { opacity: 1, transform: 'scale(.96)', offset: .75 }, { opacity: 1, transform: 'scale(1)' }]
];
// A medal is a secondary glyph. It never has a kill stage or a skull animation.
const awardStyles = {
    'streak-3': ['#ffc98b', 'M60 40 76 60 60 80 44 60Z M60 48v24'],
    'streak-5': ['#79cbd5', 'M60 38 75 55 69 76 51 76 45 55Z M50 65 60 49 70 65'],
    'streak-7': ['#ffac67', 'M60 36 75 56 70 77 50 77 45 57Z M60 48 53 65h14Z'],
    'streak-10': ['#ff936c', 'M41 49 50 62 60 39 70 62 79 49 74 77H46Z'],
    'streak-15': ['#ffe49b', 'M60 36 66 51 82 53 70 64 73 81 60 72 47 81 50 64 38 53 54 51Z'],
    revenge: ['#f59184', 'M60 41v12m0 14v12M41 60h12m14 0h12 M46 60a14 14 0 1 0 28 0 14 14 0 1 0-28 0'],
    domination: ['#ffac67', 'M42 48 60 59 78 48 72 77H48Z M48 40 60 48 72 40'],
    interruption: ['#78cbd8', 'M65 38 47 62h13l-5 20 19-28H61Z'],
    leader: ['#ffe49b', 'M41 49 50 64 60 43 70 64 79 49 75 77H45Z'],
    comeback: ['#a4d39b', 'M42 72 54 60 62 66 77 45M62 45h15v15'],
    assist: ['#9ed4e3', 'M46 51h10V41h8v10h10v8H64v12h-8V59H46Z'],
};
const priority = { 'streak-15': 9, 'streak-10': 8, 'streak-7': 7, 'streak-5': 6, 'streak-3': 5, domination: 4, revenge: 4, interruption: 4, leader: 3, comeback: 3, assist: 2 };
export function awardView(key, count = 1, detail = '') {
    if (!Object.hasOwn(awardStyles, key))
        return null;
    const [color, glyph] = awardStyles[key];
    let label = FFA_LABELS[key];
    if (key === 'assist') {
        label = count > 1 ? `${count} ASSISTÊNCIAS` : 'ASSISTÊNCIA';
        detail = `+${count * 50} PTS`;
    }
    else if (key === 'leader')
        detail = 'LIDERANÇA ISOLADA';
    else if (key === 'comeback')
        detail = 'METADE SUPERIOR DO PLACAR';
    else if (key.startsWith('streak-'))
        detail = 'ELIMINAÇÕES SEM MORRER';
    return { key, color, glyph, label, detail, count, priority: priority[key] };
}

// Rapid kills are a separate statistic. They can expire while the player is still alive.
export function rapidKillCount(e, victims = 1) {
    const n = Number(e.multi);
    return Math.max(1, victims, Number.isFinite(n) ? Math.floor(n) : 1);
}

export function multiView(e, names) {
    // Use the final confirmed life count even for a multi-victim impact. No local increment
    // or HUD timeout can change it. Old events without streak still carry multi or victims.
    const streak = Number(e.streak);
    const count = Number.isSafeInteger(streak) && streak > 0
        ? Math.max(streak, names.length)
        : rapidKillCount(e, names.length);
    const detail = names.join(' · ') + (e.wallbangKill ? ' · WALLBANG' : '');
    return { ...killPresentation(count), detail };
}

export const NOTICE_POLICY = Object.freeze({ maxPending: 4, groupDelay: 60, secondaryDuration: 1900 });
const entranceMs = [230, 330, 380, 440, 620];
const animations = [];
let state = null, markerTimer, markerEpoch = 0;
let killTimer, killEpoch = 0, activeKill = null;
let groupTimer, awardTimer, awardEpoch = 0;
const pending = [];
let assistTimer, assistEpoch = 0, assists = 0;

function stopAnimation() {
    for (const animation of animations)
        animation.cancel();
    animations.length = 0;
}

function animateKill(notice, stage) {
    const reduced = document.documentElement?.classList.contains('reduced-motion')
        || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced)
        return;
    const emblem = notice.querySelector('.kc-emblem');
    const orbit = notice.querySelector('.kc-orbit');
    const rays = notice.querySelector('.kc-rays');
    const duration = entranceMs[stage - 1];
    if (emblem?.animate)
        animations.push(emblem.animate(killMotions[stage - 1], { duration, easing: 'cubic-bezier(.16,.8,.25,1)' }));
    if (orbit?.animate) {
        const angle = (stage % 2 ? -1 : 1) * stage * 24;
        animations.push(orbit.animate([
            { opacity: 0, transform: `rotate(${angle}deg) scale(1.35)` },
            { opacity: .7, transform: 'rotate(0) scale(1)' }
        ], { duration: duration + 100, easing: 'ease-out' }));
    }
    if (stage >= 3 && rays?.animate) {
        animations.push(rays.animate([
            { opacity: 0, transform: 'scale(.6)' },
            { opacity: 1, transform: 'scale(1)', offset: .3 },
            { opacity: 0, transform: 'scale(1.45)' }
        ], { duration: duration + 280, easing: 'ease-out' }));
    }
}

function hide(id) {
    const el = document.getElementById(id);
    if (el)
        el.hidden = true;
}

function cancelAwardTimers() {
    clearTimeout(groupTimer);
    clearTimeout(awardTimer);
    awardEpoch++;
}

export function clearHitFeedback() {
    clearTimeout(markerTimer);
    clearTimeout(killTimer);
    clearTimeout(assistTimer);
    markerEpoch++;
    killEpoch++;
    assistEpoch++;
    state = null;
    activeKill = null;
    assists = 0;
    stopAnimation();
    cancelAwardTimers();
    pending.length = 0;
    hide('award-confirm');
    hide('hitmarker');
    hide('kill-confirm');
    hide('assist-confirm');
}

function paintAwards(items, kill) {
    const row = document.getElementById('award-confirm');
    if (!row || !items.length)
        return;
    const first = items[0];
    row.dataset.award = first.key;
    row.style.setProperty('--award-color', first.color);
    row.querySelector('.kc-award-glyph').setAttribute('d', first.glyph);
    const labels = items.map(item => {
        // The primary title already states the count. Keep rival details for group kills.
        if (kill && item.key.startsWith('streak-'))
            return item.label.split(' · ')[0];
        const showDetail = !kill || (kill.victims > 1 && !['leader', 'comeback'].includes(item.key));
        return showDetail && item.detail ? `${item.label} · ${item.detail}` : item.label;
    });
    row.querySelector('.kc-award-label').textContent = labels.join('  /  ');
    row.hidden = false;
}

// Solo damage and LAN kill events precede their shot/impact confirmation. Collect just
// that group, then consume it once. Nothing is queued to replace the emblem afterwards.
export function presentAwards(events, audio, detail = '') {
    for (const key of events ?? []) {
        const item = awardView(key, 1, detail);
        if (item && !pending.some(other => other.key === key && other.detail === item.detail))
            pending.push(item);
    }
    if (!pending.length)
        return;
    pending.sort((a, b) => b.priority - a.priority);
    if (pending.length > NOTICE_POLICY.maxPending)
        pending.length = NOTICE_POLICY.maxPending;
    cancelAwardTimers();
    const epoch = awardEpoch;
    groupTimer = setTimeout(() => {
        if (epoch !== awardEpoch)
            return;
        const first = pending[0];
        // A late medal may only update the secondary row. Standalone medals have
        // their own expiry and sound, independent of the lifetime of the skull.
        paintAwards(pending, activeKill);
        pending.length = 0;
        if (!activeKill) {
            audio?.award?.(first.key);
            awardTimer = setTimeout(() => {
                if (epoch === awardEpoch)
                    hide('award-confirm');
            }, NOTICE_POLICY.secondaryDuration);
        }
    }, NOTICE_POLICY.groupDelay);
}

function showKill(view, victims) {
    const notice = document.getElementById('kill-confirm');
    if (!notice)
        return;
    clearTimeout(killTimer);
    stopAnimation();
    cancelAwardTimers();
    hide('award-confirm');
    const epoch = ++killEpoch;
    activeKill = { victims };
    notice.dataset.stage = String(view.stage);
    notice.dataset.streak = String(view.count);
    notice.querySelector('.kc-label').textContent = view.label;
    notice.querySelector('strong').textContent = view.detail;
    notice.hidden = false;
    paintAwards(pending, activeKill);
    pending.length = 0;
    animateKill(notice, view.stage);
    killTimer = setTimeout(() => {
        if (epoch !== killEpoch)
            return;
        stopAnimation();
        activeKill = null;
        notice.hidden = true;
        hide('award-confirm');
    }, view.duration);
}

export function presentAssist(count, audio) {
    const row = document.getElementById('assist-confirm');
    if (!row || !(count > 0))
        return;
    if (!assists && !activeKill)
        audio?.award?.('assist');
    assists += count;
    const item = awardView('assist', assists);
    row.textContent = `${item.label} · ${item.detail}`;
    row.hidden = false;
    clearTimeout(assistTimer);
    const epoch = ++assistEpoch;
    assistTimer = setTimeout(() => {
        if (epoch !== assistEpoch)
            return;
        assists = 0;
        row.hidden = true;
    }, NOTICE_POLICY.secondaryDuration);
}

export function assistDelta(previous, current) {
    return Math.max(0, (current ?? 0) - (previous ?? 0));
}

function showMarker(kind) {
    const marker = document.getElementById('hitmarker');
    const now = performance.now();
    const prior = state;
    state = markerState(state, kind, now);
    if (!marker || state === prior)
        return;
    marker.dataset.kind = state.kind;
    marker.hidden = false;
    clearTimeout(markerTimer);
    const epoch = ++markerEpoch;
    markerTimer = setTimeout(() => {
        if (epoch !== markerEpoch)
            return;
        marker.hidden = true;
        state = null;
    }, Math.max(0, state.until - now));
}

export function presentConfirmation(e, audio) {
    const c = confirmation(e);
    if (!c)
        return;
    showMarker(c.kind);
    if (c.kind !== 'kill') {
        audio.confirm(c.kind);
        return;
    }
    const view = multiView(e, c.names);
    const victims = c.names.length || 1;
    audio.interruptAward?.();
    audio.confirm('kill', e.headKill === true, rapidKillCount(e, victims), view.count, victims);
    showKill(view, victims);
}

// A posthumous confirmed kill keeps its audio cue but never reopens the HUD.
// LAN callers must validate actor generation and match state before calling.
export function presentActorConfirmation(e, audio, alive) {
    if (alive)
        presentConfirmation(e, audio);
    else if (confirmation(e)?.kind === 'kill') {
        const count = e.eliminated?.length || 1, multi = rapidKillCount(e, count);
        audio.confirm('kill', e.headKill === true, multi, multi, count);
    }
}
