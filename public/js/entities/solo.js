import { rankRows } from '../gameplay/modes/ranking.js';
import { newFFA, ffaStats } from './ffa-performance.js';
export const FFA_COLORS = ['#d5e46e', '#ef855f', '#68b8f0', '#d3a5ff', '#f1c66c', '#6ad9a6', '#ed90c2', '#9ca8ff', '#a9dbed'];
export const teamColor = t => t === 'blue' ? '#68b8f0' : '#ef716d';
export const actorColor = (p) => p.team ? teamColor(p.team) : FFA_COLORS[p.colorIndex ?? (p.player || p.id === 'VOCÊ' ? 0 : (p.number ?? 0) + 1)];
export function teamScores(kills, bots) {
    return { blue: kills + bots.filter(b => b.team === 'blue').reduce((s, b) => s + b.kills, 0), red: bots.filter(b => b.team === 'red').reduce((s, b) => s + b.kills, 0) };
}
import { armorCap, equipArmor, recoverHealth } from '../weapons/survival.js';
import { matchOptions, tickBase, matchDecision, OVERTIME_SECONDS } from './match-rules.js';
import { RULES } from '../engine/physics.js';
// Stable ranking: kills first, fewer deaths second, equal statistics are ties.
const byName = (a, b) => a.id.localeCompare(b.id);
export function standings(kills, deaths, bots = [], killsOnly = false, proxy = null) {
    return rankRows([{ id: 'VOCÊ', kills, deaths, player: true, team: bots.some(b => b.team) ? 'blue' : null, ...(proxy?.ffa ? { assists: proxy.assists ?? 0, ffa: ffaStats(proxy) } : {}) }, ...bots.map(b => ({ id: b.id, kills: b.kills ?? 0, deaths: b.deaths ?? 0, player: false, team: b.team, number: b.number, ...(b.ffa ? { assists: b.assists ?? 0, ffa: ffaStats(b) } : {}) }))], killsOnly, byName);
}
export class SoloMatch {
    constructor({ seconds = 300, limit = 15, mode = 'ffa', vest = 0, ...options } = {}) {
        this.duelSize = mode === 'tdm' ? options.duelSize || 0 : 0;
        this.options = matchOptions({ ...options, mode });
        this.vest = vest;
        this.mode = mode;
        this.duration = seconds;
        this.duelRounds = Math.max(1, Math.min(30, Math.round(Number(options.duelRounds) || 10)));
        this.roundSeconds = Math.max(60, Math.min(600, Math.round(Number(options.roundSeconds) || 120)));
        this.limit = this.duelSize ? this.duelRounds : limit;
        this.reset();
    }
    reset() {
        this.duel = this.duelSize ? { number: 1, phase: 'equip', timer: 8, fightTimer: this.roundSeconds, last: null, target: this.duelRounds, roundSeconds: this.roundSeconds } : null;
        this.left = this.duel ? this.roundSeconds : this.duration;
        this.extra = false;
        this.elapsed = 0;
        this.deaths = 0;
        this.startLife();
        this.hp = 100;
        this.respawn = 0;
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
        if (this.baseZ == null) {
            this.baseZ = p.z;
            Object.assign(this.proxy, { baseZ: p.z, inSpawn: !!this.proxy.team && !this.duel, penalty: 0 });
        } else if (this.protection && (this.proxy.team ? Math.abs(p.z - this.baseZ) > 5 :
            p.x !== this.proxy.x || p.z !== this.proxy.z || p.grounded === false)) {
            this.protection = 0;
            this.proxy.inSpawn = false;
        }
        Object.assign(this.proxy, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, height: p.height, scaleY: p.height / RULES.height, hp: this.hp, protect: this.protection, ...(!this.proxy.tagPending ? { tagLeft: p.tagLeft, tagStrength: p.tagStrength } : {}), ...(!this.proxy.impulsePending ? { vx: p.vx, vy: p.vy, vz: p.vz, grounded: p.grounded, coyote: p.coyote } : {}) });
        return this.proxy;
    }
    get vulnerable() {
        return this.hp > 0 && this.protection <= 0 && !this.ended && (!this.duel || this.duel.phase === 'fight');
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
        if (this.duel) return this.duel.phase === 'equip' ? 'open' : 'locked';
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
        if (this.proxy.team) return;
        this.protection = 0;
        this.proxy.protect = 0;
    }
    resetLife(onRespawn) {
        this.startLife();
        this.hp = this.proxy.hp = 100;
        this.respawn = 0;
        this.protection = this.proxy.protect = this.options.spawnProtection;
        this.proxy.generation++;
        equipArmor(this.proxy, this.vest);
        this.proxy.tagPending = this.proxy.impulsePending = false;
        this.proxy.contributors = null;
        onRespawn();
    }
    tickDuel(dt, kills, onRespawn, bots) {
        const round = this.duel;
        this.respawn = this.hp <= 0 && this.respawn > 0 ? Math.max(1e-4, this.respawn - dt) : 0;
        if (round.phase !== 'fight') {
            if (round.phase === 'result') {
                for (const b of bots) {
                    if (b.hp <= 0 && b.respawn > 0)
                        b.respawn = Math.max(1e-4, b.respawn - dt);
                    b.arsenal?.advanceProjectiles?.(dt);
                }
            }
            round.timer = Math.max(0, round.timer - dt);
            if (round.timer > 1e-8) return;
            if (round.phase === 'equip') {
                round.phase = 'fight';
                round.fightTimer = this.roundSeconds;
                round.timer = this.roundSeconds;
                this.left = this.roundSeconds;
            } else {
                round.number = 1 + this.scores.blue + this.scores.red;
                round.phase = 'equip';
                round.timer = 8;
                round.fightTimer = this.roundSeconds;
                this.resetLife(onRespawn);
            }
            return;
        }
        round.fightTimer = Math.max(0, round.fightTimer - dt);
        round.timer = round.fightTimer;
        this.left = round.fightTimer;
        let blueCount = this.hp > 0 ? 1 : 0, redCount = 0;
        let blueVital = this.hp > 0 ? this.hp + (this.proxy.armor ?? 0) : 0, redVital = 0;
        for (const b of bots) {
            if (b.hp <= 0) continue;
            if (b.team === 'blue') {
                blueCount++;
                blueVital += b.hp + (b.armor ?? 0);
            } else {
                redCount++;
                redVital += b.hp + (b.armor ?? 0);
            }
        }
        if (blueCount > 0 && redCount > 0 && round.fightTimer > 1e-8) return;
        let winner = null;
        if (blueCount === 0 || redCount === 0) {
            winner = blueCount > 0 ? 'blue' : redCount > 0 ? 'red' : null;
        } else if (blueCount !== redCount) {
            winner = blueCount > redCount ? 'blue' : 'red';
        } else {
            const bV = Math.round(blueVital * 100), rV = Math.round(redVital * 100);
            winner = bV === rV ? null : bV > rV ? 'blue' : 'red';
        }
        round.phase = 'result';
        round.timer = 2.5;
        round.last = winner;
        if (round.last && ++this.scores[round.last] >= this.duelRounds) {
            this.ended = true;
            this.winner = round.last;
            this.reason = `${this.duelRounds} ${this.duelRounds === 1 ? 'RODADA' : 'RODADAS'}`;
            this.results = standings(kills, this.deaths, bots, false, this.proxy);
        }
    }
    tick(dt, kills, onRespawn, bots = [], arsenal = null) {
        if (this.ended)
            return;
        this.elapsed += dt;
        if (this.duel) return this.tickDuel(dt, kills, onRespawn, bots);
        this.left = Math.max(0, this.left - dt);
        if (this.hp > 0) {
            recoverHealth(this.proxy, dt);
            this.hp = this.proxy.hp;
        }
        const exposed = Math.max(0, dt - this.protection);
        this.protection = this.protection <= dt + 1e-8 ? 0 : this.protection - dt;
        this.proxy.protect = this.protection;
        if (this.hp && arsenal && this.proxy.inSpawn) {
            tickBase(this.proxy, exposed, arsenal);
            this.protection = this.proxy.protect;
        }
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
            if (this.respawn <= 1e-8) this.resetLife(onRespawn);
        }
    }
    get outcome() {
        if (this.mode === 'tdm')
            return this.winner === 'tie' ? 'EMPATE' : this.winner === 'blue' ? 'VITÓRIA' : 'DERROTA';
        const first = this.results.filter(p => p.rank === 1);
        return !first.some(p => p.player) ? 'DERROTA' : first.length > 1 ? 'EMPATE' : 'VITÓRIA';
    }
}
