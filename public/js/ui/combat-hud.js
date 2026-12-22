import { RULES } from '../engine/movement-rules.js';
import { clearHitFeedback, presentAwards } from './hit-feedback.js';
import { regenGlow } from '../weapons/survival.js';
import { cast } from '../weapons/ballistics.js';
let last = 0, cache = null, gap = 3, lastGap = -1;
export function crosshairGap(previous, spread, dt, reduced = false) {
    const target = 3 + Math.min(22, Math.max(0, spread) * 260);
    return reduced ? target : target + (previous - target) * Math.exp(-Math.max(0, dt) * (target > previous ? 42 : 18));
}
export function movementCrosshair(spread, dt, reduced = false) {
    gap = crosshairGap(gap, spread, dt, reduced);
    const value = Math.round(gap * 20) / 20;
    if (value !== lastGap) {
        lastGap = value;
        document.documentElement.style.setProperty('--gap', `${value}px`);
    }
}
const NO_ALLIES = Object.freeze([]);
// Filter only when a radar redraw is due. Existing callers may supply prefiltered allies.
export function radar(map, player, allies = NO_ALLIES, now = performance.now(), team, excludeId, connectedOnly = false) {
    const c = document.getElementById('radar');
    if (!c || !map || !player || document.documentElement.classList.contains('radar-off') || now - last < 125)
        return;
    last = now;
    const ctx = c.getContext('2d'), w = c.width, h = c.height, s = Math.min((w - 12) / map.width, (h - 12) / map.depth), x = v => w / 2 + v * s, z = v => h / 2 + v * s;
    if (!cache || cache.map !== map || cache.w !== w || cache.h !== h || cache.team !== !!player.team) {
        const bg = document.createElement('canvas');
        bg.width = w;
        bg.height = h;
        const g = bg.getContext('2d');
        g.fillStyle = '#101720';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#73808a';
        g.strokeRect(x(-map.width / 2), z(-map.depth / 2), map.width * s, map.depth * s);
        for (const b of map.floorZones || []) {
            g.fillStyle = b.material === 'blue' ? '#37557b' : b.material === 'red' ? '#753f39' : '#38434a';
            g.fillRect(x(b.x - b.w / 2), z(b.z - b.d / 2), b.w * s, b.d * s);
        }
        g.fillStyle = '#485461';
        for (const b of map.blocks) {
            if (b.overhead && !b.roofShade)
                continue;
            if (b.overhead) {
                g.strokeStyle = "#73808a88";
                g.setLineDash([2, 2]);
                g.strokeRect(x(b.x - b.w / 2), z(b.z - b.d / 2), b.w * s, b.d * s);
                g.setLineDash([]);
            }
            else {
                g.fillStyle = b.walkable ? '#7a8792' : b.material === 'blue' ? '#527fae' : b.material === 'red' ? '#b36960' : '#485461';
                g.fillRect(x(b.x - b.w / 2), z(b.z - b.d / 2), b.w * s, b.d * s);
            }
        }
        g.fillStyle = '#697582';
        for (const r of map.ramps)
            g.fillRect(x(r.x - r.w / 2), z(r.z0), r.w * s, (r.z1 - r.z0) * s);
        for (const p of (player.team ? map.tdmSpawns ?? [] : [])) {
            g.fillStyle = p.team === 'blue' ? '#68b8f066' : '#ef716d66';
            g.fillRect(x(p.x) - 1, z(p.z) - 1, 2, 2);
        }
        g.fillStyle = '#c1cbd4';
        g.font = '9px monospace';
        g.textAlign = 'center';
        g.fillText('N', w / 2, 9);
        cache = { map, w, h, bg, team: !!player.team };
    }
    ctx.drawImage(cache.bg, 0, 0);
    for (const a of allies) {
        if (a.hp <= 0 || (team !== undefined && a.team !== team) ||
            (excludeId !== undefined && a.id === excludeId) || (connectedOnly && !a.connected))
            continue;
        ctx.fillStyle = '#68b8f0';
        ctx.beginPath();
        ctx.arc(x(a.x), z(a.z), 3, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.save();
    ctx.translate(x(player.x), z(player.z));
    ctx.rotate(-player.yaw);
    ctx.fillStyle = '#efb76b';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}
export function resetCombatHUD() {
    regenGlow(false);
    last = 0;
    cache = null;
    gap = 3;
    lastGap = -1;
    clearLifeFeedback();
    for (const id of ['spectator-notice', 'respawn-notice']) {
        const el = document.getElementById(id);
        if (el)
            el.hidden = true;
    }
}
export function clearLifeFeedback() {
    clearHitFeedback();
    clearTimeout(damageTimer);
    const el = document.getElementById('damage-dir');
    if (el)
        el.hidden = true;
}
let damageTimer;
export function damageDirection(player, source) {
    const el = document.getElementById('damage-dir');
    if (!el)
        return;
    const angle = Math.atan2(player.x - source.x, player.z - source.z) - player.yaw;
    el.style.transform = `translate(-50%,-50%) rotate(${-angle}rad)`;
    el.hidden = false;
    clearTimeout(damageTimer);
    damageTimer = setTimeout(() => el.hidden = true, 550);
}
export function presentFFAMedal(events, audio, detail = '') {
    presentAwards(events, audio, detail);
}
export function spawnProtectionHUD(seconds, visible, team = null, warning = false, round = null) {
    const el = document.getElementById('spawn-shield');
    if (!el)
        return;
    el.hidden = !visible || !(seconds > 0 || warning || round && (round.waiting || round.phase !== 'fight'));
    if (!el.hidden) {
        const text = round?.waiting ? 'AGUARDANDO JOGADORES' : round ? round.phase === 'equip' ? 'ARSENAL GRATUITO · ' + Math.ceil(round.timer) + 's' :
            !round.last ? 'EMPATE' : round.last === team ? 'RODADA VENCIDA' : 'RODADA PERDIDA' :
            warning ? 'SAIA DA BASE' : (team ? 'BASE PROTEGIDA' : 'PROTEGIDO ATÉ MOVER OU ATACAR') + ' · ' + Math.ceil(seconds * 10) / 10 + 's';
        if (el.textContent !== text)
            el.textContent = text;
    }
}
export function followAlly(map, ally) {
    const eye = ally.y + (ally.height ?? RULES.height) - RULES.eyeOffset, dir = [Math.sin(ally.yaw), .35, Math.cos(ally.yaw)], len = Math.hypot(...dir), d = dir.map(v => v / len), hit = cast(map, [], [ally.x, eye, ally.z], d, 2.1), back = Math.max(0, hit.distance - .25);
    return { ...ally, x: ally.x + d[0] * back, y: eye + d[1] * back, z: ally.z + d[2] * back, pitch: -.23 };
}
export function deathNotice(dead, seconds, duel = false) {
    const el = document.getElementById('respawn-notice'), time = document.getElementById('respawn-time');
    if (!el || !time)
        return;
    el.hidden = !dead;
    if (dead) {
        const value = duel ? 'Aguarde a próxima rodada' : `Renascendo em ${Math.max(0, Math.ceil(seconds))} s...`;
        if (time.textContent !== value)
            time.textContent = value;
    }
}
export function spectatorNotice(ally) {
    const el = document.getElementById('spectator-notice');
    if (!el)
        return;
    el.hidden = !ally;
    if (ally) {
        document.getElementById('spectator-name').textContent = ally.nick ?? ally.id;
        document.getElementById('spectator-hp').style.width = `${Math.max(0, Math.min(100, ally.hp))}%`;
    }
}
