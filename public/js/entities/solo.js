import { rankRows } from '../gameplay/modes/ranking.js';
import { newFFA, ffaStats } from './ffa-performance.js';
export const FFA_COLORS = ['#d5e46e', '#ef855f', '#68b8f0', '#d3a5ff', '#f1c66c', '#6ad9a6', '#ed90c2', '#9ca8ff', '#a9dbed'];
export const teamColor = t => t === 'blue' ? '#68b8f0' : '#ef716d';
export const actorColor = (p) => p.team ? teamColor(p.team) : FFA_COLORS[p.colorIndex ?? (p.player || p.id === 'VOCÊ' ? 0 : (p.number ?? 0) + 1)];
export function teamScores(kills, bots) {
    return { blue: kills + bots.filter(b => b.team === 'blue').reduce((s, b) => s + b.kills, 0), red: bots.filter(b => b.team === 'red').reduce((s, b) => s + b.kills, 0) };
}
import { armorCap, equipArmor, recoverHealth } from '../weapons/survival.js';
import { matchOptions, matchDecision, OVERTIME_SECONDS } from './match-rules.js';
import { RULES } from '../engine/physics.js';
// Stable ranking: kills first, fewer deaths second, equal statistics are ties.
const byName = (a, b) => a.id.localeCompare(b.id);
export function standings(kills, deaths, bots = [], killsOnly = false, proxy = null) {
    return rankRows([{ id: 'VOCÊ', kills, deaths, player: true, team: bots.some(b => b.team) ? 'blue' : null, ...(proxy?.ffa ? { assists: proxy.assists ?? 0, ffa: ffaStats(proxy) } : {}) }, ...bots.map(b => ({ id: b.id, kills: b.kills ?? 0, deaths: b.deaths ?? 0, player: false, team: b.team, number: b.number, ...(b.ffa ? { assists: b.assists ?? 0, ffa: ffaStats(b) } : {}) }))], killsOnly, byName);
}
export class SoloMatch {
    constructor({ seconds = 300, limit = 15, mode = 'ffa', vest = 0, ...options } = {}) {
        this.options = matchOptions(options);
        this.vest = vest;
        this.mode = mode;
        this.duration = seconds;
        this.limit = limit;
        this.reset();
    }
    reset() {
        this.left = this.duration;
        this.extra = false;
        this.elapsed = 0;
        this.deaths = 0;
        this.startLife();
        this.hp = 100;
        this.respawn = 0;
        this.protection = 1.5;
        this.ended = false;
        this.reason = '';
        this.results = [];
        this.scores = { blue: 0, red: 0 };
        this.winner = null;
        this.proxy = { team: this.mode === 'tdm' ? 'blue' : null, id: 'VOCÊ', generation: 1, x: 0, y: 0, z: 0, hp: 100, scaleY: 1, height: RULES.height, respawnSeconds: this.options.respawnSeconds, protect: 0 };
        if (this.mode === 'ffa')
            Object.assign(this.proxy, { kills: 0, assists: 0, ffa: newFFA() });
        equipArmor(this.proxy, this.vest);
        this.protection = this.options.spawnProtection;
        this.proxy.protect = this.protection;
    }
    sync(p) {
        this.baseZ ??= p.z;
        Object.assign(this.proxy, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, height: p.height, scaleY: p.height / RULES.height, hp: this.hp, protect: this.protection, ...(!this.proxy.tagPending ? { tagLeft: p.tagLeft, tagStrength: p.tagStrength } : {}), ...(!this.proxy.impulsePending ? { vx: p.vx, vy: p.vy, vz: p.vz, grounded: p.grounded, coyote: p.coyote } : {}) });
        return this.proxy;
    }
    get vulnerable() {
        return this.hp > 0 && this.protection <= 0 && !this.ended;
    }
    damage(hp) {
        if (!this.vulnerable)
            return false;
        const old = this.hp;
        this.hp = Math.max(0, Math.min(old, hp));
        if (this.hp === 0) {
            this.deaths++;
            this.respawn = this.options.respawnSeconds;
        }
        this.proxy.hp = this.hp;
        return this.hp < old;
    }
    startLife() {
        this.attacked = false;
        this.armorSpent = 0;
        this.baseZ = null;
    }
    shopStatus(z) {
        if (this.hp <= 0) return 'respawn';
        if (this.attacked) return 'locked';
        if (this.mode === 'tdm' && Math.abs(z - this.baseZ) > 5) return 'base';
        return 'open';
    }
    changeVest(vest) {
        const body = this.proxy;
        this.vest = vest;
        if (this.hp <= 0 || body.vest === vest) return;
        this.armorSpent = Math.max(this.armorSpent, body.armorMax - body.armor);
        body.vest = vest;
        body.armorMax = armorCap(vest);
        body.armor = Math.max(0, body.armorMax - this.armorSpent);
    }
    unprotect() {
        this.attacked = true;
        this.protection = 0;
        this.proxy.protect = 0;
    }
    tick(dt, kills, onRespawn, bots = []) {
        if (this.ended)
            return;
        this.elapsed += dt;
        this.left = Math.max(0, this.left - dt);
        if (this.hp > 0) {
            recoverHealth(this.proxy, dt);
            this.hp = this.proxy.hp;
        }
        this.protection = Math.max(0, this.protection - dt);
        this.proxy.protect = this.protection;
        this.scores = teamScores(kills, bots);
        const decision = matchDecision({ scores: this.mode === 'tdm' ? Object.values(this.scores) : [kills, ...bots.map(b => b.kills ?? 0)], left: this.left, limit: this.limit, overtime: this.options.overtime, extra: this.extra });
        if (decision.extra) {
            this.extra = true;
            this.left = OVERTIME_SECONDS;
        }
        if (decision.end) {
            this.ended = true;
            this.reason = decision.reason;
            this.results = standings(kills, this.deaths, bots, this.options.overtime && this.mode === 'ffa', this.proxy);
            if (this.mode === 'tdm')
                this.winner = this.scores.blue === this.scores.red ? 'tie' : this.scores.blue > this.scores.red ? 'blue' : 'red';
            return;
        }
        if (!this.hp) {
            this.respawn -= dt;
            if (this.respawn <= 0) {
                this.hp = 100;
                this.protection = this.options.spawnProtection;
                this.proxy.protect = this.protection;
                this.startLife();
                this.proxy.generation++;
                equipArmor(this.proxy, this.vest);
                this.proxy.tagPending = false;
                this.proxy.impulsePending = false;
                onRespawn();
            }
        }
    }
    get outcome() {
        if (this.mode === 'tdm')
            return this.winner === 'tie' ? 'EMPATE' : this.winner === 'blue' ? 'VITÓRIA' : 'DERROTA';
        const first = this.results.filter(p => p.rank === 1);
        return !first.some(p => p.player) ? 'DERROTA' : first.length > 1 ? 'EMPATE' : 'VITÓRIA';
    }
}
