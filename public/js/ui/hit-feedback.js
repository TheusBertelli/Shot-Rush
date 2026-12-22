import { killStage } from '../audio/cues.js';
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
const durations = [1450, 1650, 1800, 2050, 2500, 2550, 2600, 2700, 2800, 3000];
export function killPresentation(streak) {
    const stage = killStage(streak);
    const label = streak > labels.length ? `${streak} ABATES` : labels[stage - 1];
    return { stage, label, duration: durations[stage - 1], count: streak };
}
// Impact, counter-motion and rest. Only the composite layers move during play.
function strike(start, hit, settle, beat) {
    return [
        { opacity: 0, transform: start },
        { opacity: 1, transform: hit, offset: beat },
        { opacity: 1, transform: settle, offset: .73 },
        { opacity: 1, transform: 'none' }
    ];
}
export const killMotions = [
    strike('scale(1.38)', 'scale(.93)', 'scale(1.025)', .36),
    strike('translateY(12px) scale(.63)', 'translateY(-3px) scale(1.09)', 'translateY(1px)', .43),
    strike('scale(.72) rotate(-15deg)', 'scale(1.11) rotate(3deg)', 'scale(.98)', .38),
    strike('translateY(-13px) scale(1.22)', 'translateY(3px) scale(.91)', 'scale(1.04)', .32),
    strike('scale(.58)', 'scale(1.18)', 'scale(.95)', .39),
    strike('translateY(17px) rotate(9deg)', 'translateY(-4px) rotate(-2deg)', 'scale(1.05)', .3),
    strike('translateY(-6px) scale(1.55)', 'scale(.87)', 'translateY(-2px) scale(1.04)', .28),
    strike('scale(.56) rotate(21deg)', 'scale(1.12) rotate(-5deg)', 'rotate(2deg)', .35),
    strike('translateY(18px) scale(.81)', 'translateY(-6px) scale(1.16)', 'translateY(2px) scale(.97)', .34),
    strike('translateY(-14px) scale(1.52)', 'translateY(4px) scale(.88)', 'translateY(-2px) scale(1.08)', .25)
];
// One half of each insignia, reflected around the central shield in the SVG.
const fins = [
    'M71 51h15v6H75Z',
    'M57 44l30 4v10L64 52ZM68 58l18 4v7Z',
    'M51 35l36 10v10L60 46ZM61 51l25 9v11L69 61ZM73 68l15 8v8Z',
    'M37 43h44l8 10H47ZM48 57h37v8H58ZM60 69h26l6 9H71Z',
    'M28 23l58 18v12L43 39ZM44 45l42 13v9L55 57ZM58 63l29 9 7 12-23-9Z',
    'M23 46l20-15 42 9v9L47 41ZM32 51l16-6 39 9v11L52 56ZM48 61l38 9 9 16-23-8Z',
    'M17 24l66 15 5 12-53-12ZM35 44l51 12v10L49 57ZM51 62l36 9 5 12-27-9ZM70 80l23 8 5 9Z',
    'M13 36h42l32 10v10L53 46H26ZM30 51h22l34 10v9L49 60H41ZM49 65l39 11 9 13-32-12ZM32 21l42 12 6 8-32-9Z',
    'M9 18l72 19 6 12-57-15ZM22 37l64 17v10L38 51ZM39 56l48 13 5 12-38-12ZM54 74l37 12 8 11-27-8ZM51 18l26 7 5 8-19-6Z',
    'M3 20l38 6 39 12 7 12-53-14ZM14 36l72 19v10L34 52ZM35 57l52 13 5 12-41-12ZM53 76l39 11 9 12-30-10ZM34 11l42 13 5 10-30-10Z'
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
const entranceMs = [245, 280, 305, 330, 365, 395, 420, 460, 485, 530];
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

function reducedMotion() {
    return document.documentElement?.classList.contains('reduced-motion')
        || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function animateKill(notice, stage) {
    const index = stage - 1;
    notice.querySelector('#kc-fin')?.setAttribute?.('d', fins[index]);
    if (reducedMotion())
        return;
    const duration = entranceMs[index];
    function play(selector, frames, ms, delay = 0, fill = 'backwards') {
        const layer = selector ? notice.querySelector(selector) : notice;
        if (layer?.animate)
            animations.push(layer.animate(frames, { duration: ms, delay, fill, easing: 'cubic-bezier(.25,.7,.3,1)' }));
    }
    play('.kc-emblem', killMotions[index], duration);
    const angle = (stage % 2 ? -1 : 1) * (20 + stage * 6);
    play('.kc-orbit', [
        { opacity: 0, transform: 'rotate(' + angle + 'deg) scale(1.4)' },
        { opacity: 1, transform: 'none' }
    ], duration + 55);
    play('.kc-wings', [
        { opacity: 0, transform: 'scaleX(.26) scaleY(.7)' },
        { opacity: 1, transform: 'scaleX(1.06)', offset: .62 },
        { opacity: 1, transform: 'none' }
    ], duration * .83, duration * .24);
    play('.kc-rays', [
        { opacity: 0, transform: 'scale(.6)' },
        { opacity: .88, transform: 'scale(1)', offset: .32 },
        { opacity: 0, transform: 'scale(1.36)' }
    ], duration, 45);
    play('.kc-title', [
        { opacity: 0, transform: 'translateY(-5px) scaleX(.76)' },
        { opacity: 1, transform: 'none' }
    ], 165, 42);
    play('strong', [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], 155, 95);
    play('.kc-glint', [{ transform: 'translateX(-120%)' }, { transform: 'translateX(120%)' }], 295, 95);
    if (stage >= 5)
        play('.kc-crown', [
            { opacity: 0, transform: 'translateY(9px) scale(.55)' },
            { opacity: 1, transform: 'none' }
        ], 190, duration * .55);
    play('', [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(5px)' }],
        165, durations[index] - 165, 'forwards');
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
    const text = labels.join('  /  ');
    row.dataset.expanded = String(text.length > 24);
    row.querySelector('.kc-award-label').textContent = text;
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
