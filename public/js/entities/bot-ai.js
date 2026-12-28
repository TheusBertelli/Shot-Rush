import { newFFA } from './ffa-performance.js';
import { matchOptions, tickBase } from './match-rules.js';
import { AI } from './ai-config.js';
import { newAdaptation, observeEncounter, adaptationBias } from './ai-adaptation.js';
import { roleFor, idealDistance, combatProfile, aimStep, newCombat, resetCombat, updateCombat, recordShot, shotPitch, acceptRadio, trackVisible, trackTime } from './ai-combat.js';
import { ACTIONS, confidence, inView, hearingRange, soundPosition, chooseAction } from './ai-foundation.js';
import { createPlayer, stepPlayer, RULES } from '../engine/physics.js';
import { navigationFor, traversable, navSurface } from '../world/navigation.js';
import { tacticalFor, reached, trackProgress } from '../world/tactical-navigation.js';
import { cast, worldOccluded } from '../weapons/ballistics.js';
import { equipArmor, recoverHealth, mobility } from '../weapons/survival.js';
import { motionAudio } from '../audio/motion.js';
import { Arsenal } from '../weapons/arsenal.js';
import { KNIFE, WEAPONS } from '../weapons/config.js';
export const DIFFICULTIES = Object.freeze(AI.difficulty);
const BOT_TIMERS = ['protect', 'memory', 'reaction', 'investigate', 'pause', 'burst', 'coverLeft', 'coverCooldown', 'shotWait', 'repath', 'weaponThink', 'moveThink', 'planWait', 'navAvoidLeft', 'radioWait', 'adaptWait'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const height = p => p.height ?? RULES.height;
const eye = p => [p.x, p.y + height(p) - RULES.eyeOffset, p.z];
const torso = p => [p.x, p.y + height(p) * .66, p.z];
const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const turn = (a, b, step) => a + Math.max(-step, Math.min(step, angle(a, b)));
const look = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);
const position = p => ({ x: p.x, y: p.y, z: p.z });
export function visible(map, from, to) {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], n = Math.hypot(dx, dy, dz);
    return n < .01 || !worldOccluded(map, from, [dx / n, dy / n, dz / n], n - .008);
}
export function safeSpawn(map, opponents = [], friends = [], team = null, history = [], rng = Math.random, deaths = [], actor = null, nav = null) {
    const group = (team ? (map.tdmSpawns ?? map.spawns) : map.spawns).filter(s => !team || s.team === team), occupied = [...opponents, ...friends].filter(p => p.hp !== 0), enemies = opponents.filter(p => p.hp !== 0);
    const clearance = s => Math.min(100, ...occupied.map(p => dist(s, p))), enemyDistance = s => Math.min(100, ...enemies.map(p => dist(s, p)));
    const safe = group.filter(s => clearance(s) >= 8 && enemyDistance(s) >= 12), free = group.filter(s => clearance(s) >= 3);
    let pool = safe.length ? safe : free.length ? free : group.filter(s => clearance(s) >= Math.max(...group.map(clearance)) - .01);
    const hot = enemies.filter(p => p.quiet < 6);
    const action = s => hot.length ? Math.min(...hot.map(p => dist(s, p))) : enemyDistance(s);
    if (!team && free.length) {
        const hidden = free.filter(s => !enemies.some(p => visible(map, [s.x, s.y + 1.5, s.z], eye(p))));
        if (hidden.length) pool = hidden;
        if (actor && history.length) {
            let far = pool.filter(s => dist(s, actor) >= 12);
            if (nav && (!far.length || !hidden.length)) {
                const reserves = [];
                for (let i = 0; i < nav.walkable.length && reserves.length < 8; i += 4) {
                    const n = nav.walkable[i];
                    if (n.y !== 0 || dist(n, actor) < 12 || clearance(n) < 8) continue;
                    if (!enemies.some(p => visible(map, [n.x, 1.5, n.z], eye(p))))
                        reserves.push({ x: n.x, z: n.z, y: 0, yaw: Math.atan2(n.x, n.z) });
                }
                if (reserves.length) far = reserves;
            }
            if (far.length) pool = far;
        }
        const distant = pool.filter(s => enemyDistance(s) >= 12);
        if (distant.length) pool = distant;
    }
    const score = s => !team ? Math.min(15, enemyDistance(s)) * 2 - Math.max(0, action(s) - 18)
        + (actor && history.length ? Math.min(20, dist(s, actor)) * .5 : 0)
        - deaths.reduce((n, p) => n + (dist(s, p) < 7 ? 10 : 0), 0)
        - enemies.reduce((n, p) => n + (visible(map, [s.x, s.y + 1.5, s.z], eye(p)) ? 30 : 0), 0)
        : Math.min(32, enemyDistance(s)) + Math.min(18, clearance(s)) - enemies.reduce((n, p) => n + (dist(s, p) < 40 && visible(map, [s.x, s.y + 1.5, s.z], eye(p)) ? 24 : 0) + (dist(s, p) < 12 ? 5 : 0), 0) - deaths.reduce((n, p) => n + (dist(s, p) < 7 ? 10 : 0), 0);
    const ranked = pool.map(s => ({ s, score: score(s) })).sort((a, b) => b.score - a.score);
    const good = ranked.filter(x => x.score >= ranked[0].score - 5);
    const fresh = good.filter(x => !history.some(p => dist(p, x.s) < .1));
    const candidates = (fresh.length ? fresh : good).slice(0, 4);
    return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))].s;
}
const kits = [[0, 1], [5, 1], [2, 0], [3, 0], [4, 1], [5, 0], [1, 2], [3, 1], [6, 1], [6, 0], [4], [8, 0], [9, 10], [10, 5]];
export const opponents = (a, b) => a !== b && (!a.team || a.team !== b.team);
export function preferredWeapon(a, d, role = 'adaptive') {
    const score = i => {
        const w = WEAPONS[i], s = a.slots[i];
        if (i === KNIFE)
            return d < 1.8 ? 5 : -12;
        if (!s.ammo && !s.reserve)
            return -100;
        const ideal = idealDistance(w, role);
        if (d > w.range || w.blast && d < 5)
            return -90;
        return 8 - Math.abs(d - ideal) / (w.kind === 'shotgun' ? 2 : 5) + (s.ammo ? 1 : -3) + (i === a.index ? 1.2 : 0);
    };
    return a.equipped.reduce((best, i) => score(i) > score(best) ? i : best, a.index);
}
export class BotSquad {
    constructor(map, count = 3, difficulty = 'medium', onEvent = () => {
    }, rng = Math.random, mode = 'ffa', options = {}) {
        Object.assign(this, { map, onEvent, rng, mode, duelSize: options.duelSize || 0, options: matchOptions({ ...options, mode }) });
        this.deathSpots = [];
        this.actorScratch = [];
        this.rankScratch = Array.from({ length: 9 }, () => ({ t: null, d: 0, score: 0 }));
        this.rules = DIFFICULTIES[difficulty] || DIFFICULTIES.medium;
        this.perception = AI.difficulty[difficulty] || AI.difficulty.medium;
        this.nav = navigationFor(map);
        this.tactical = tacticalFor(this.nav);
        this.navActors = [];
        this.friendlyScratch = [];
        this.visionCone = Math.cos(this.perception.fov / 2);
        this.items = Array.from({ length: this.duelSize ? this.duelSize * 2 - 1 : options.disabled ? 0 : Math.max(1, Math.min(8, mode === 'tdm' ? options.teamBots ?? 5 : count | 0)) }, (_, i) => ({ id: `BOT ${String(i + 1).padStart(2, '0')}`, number: i, team: mode === 'tdm' ? (this.duelSize ? (i < this.duelSize - 1 ? 'blue' : 'red') : (options.teamBots != null ? (i % 2 ? 'blue' : 'red') : i < 2 ? 'blue' : 'red')) : null, kit: kits[i % kits.length] }));
        this.reset();
    }
    spawnPoint(occupied, team = null, actor = null) {
        if (this.duelSize) {
            const seat = actor?.number == null ? 0 : actor.number - (team === 'red' ? this.duelSize - 1 : -1);
            const north = (team === 'blue') !== !!this.swap;
            return this.map.tdmSpawns[north ? seat : 3 - seat];
        }
        let s = safeSpawn(this.map, occupied.filter(p => !team || p.team !== team), occupied.filter(p => team && p.team === team), team, actor?.spawnHistory ?? [], this.rng, this.deathSpots, actor, this.nav);
        if (!team && occupied.some(p => dist(s, p) < 3)) {
            const nearby = this.nav.walkable.filter(n => n.y === 0 && (!team || (team === 'blue' ? n.z < 0 : n.z > 0)) && occupied.every(p => dist(n, p) >= 3));
            if (nearby.length) {
                const separation = n => Math.min(...occupied.map(p => dist(n, p)));
                const n = nearby.reduce((a, b) => separation(a) >= separation(b) ? a : b);
                s = { ...s, x: n.x, y: n.y, z: n.z };
            }
        }
        if (actor)
            actor.spawnHistory = [s, ...(actor.spawnHistory ?? [])].slice(0, 3);
        return s;
    }
    reset(player = null) {
        this.deathSpots = [];
        const used = [];
        for (const b of this.items) {
            b.kills = 0;
            b.deaths = 0;
            b.assists = 0;
            if (this.mode === 'ffa')
                b.ffa = newFFA();
            b.spawnHistory = [];
            this.spawn(b, player, used);
            used.push(b);
        }
    }
    spawn(b, player, others) {
        const occupied = [...others, ...(player && player.hp !== 0 ? [player] : [])];
        const s = this.spawnPoint(occupied, b.team, b);
        if (b.generation)
            b.kit = kits[(b.number + b.generation * 3) % kits.length];
        Object.assign(b, createPlayer(s), { hp: 100, fallX: 0, fallZ: 0, scaleY: 1, role: roleFor(b.number), adaptation: newAdaptation(), adaptWait: 0, adaptDistance: 1, adaptCover: 0, combatState: newCombat(), radioWait: 0, radioPoint: { x: 0, y: 0, z: 0 }, radioGoal: { x: 0, y: 0, z: 0 }, radioReceived: 0, respawn: 0, respawnSeconds: this.options.respawnSeconds, brain: 'PATROL', think: .05 + b.number * .035, scan: .03 + b.number * .019, reaction: 0, aimHead: false, seen: false, target: null, memory: 0, memoryTotal: 0, lastKnown: null, lastThreat: null, observed: null, observedGen: null, pendingTarget: null, pendingGen: null, observation: { x: 0, y: 0, z: 0, height: RULES.height }, heardPoint: { x: 0, y: 0, z: 0 }, stimulus: null, arrived: false, held: 0, threats: 0, utility: new Float64Array(ACTIONS.length), decision: {}, planWait: 0, path: [], goal: null, burst: 0, pause: 0, strafe: this.rng() < .5 ? -1 : 1, navProgress: { id: -1, elapsed: 0, best: Infinity }, navAvoid: null, navAvoidLeft: 0, navRecoveries: 0, navExpansions: 0, navCover: null, navRecent: [], navShortcut: 0, navDestination: null, stepSound: 0, audioMotion: {}, protect: this.options.spawnProtection, investigate: 0, coverLeft: 0, coverCooldown: 0, shotWait: 0, repath: 0, weaponThink: .35 + b.number * .08, moveThink: 0, cachedMove: null, movePoint: { x: 0, y: 0, z: 0 }, adjustedPoint: { x: 0, y: 0, z: 0 }, beforePoint: [0, 0], moveCommand: {}, attackCommand: {} });
        Object.assign(b, { baseZ: s.z, inSpawn: !!b.team && !this.duelSize, penalty: 0, contributors: null });
        equipArmor(b, Math.min(2, 8 - b.kit.reduce((n, i) => n + WEAPONS[i].cost, 0)));
        b.generation = (b.generation ?? 0) + 1;
        b.arsenal = new Arsenal(this.map, [], e => {
            this.stimulus(e, b);
            this.onEvent(b, e);
        }, this.rng, b.kit);
        b.arsenal.owner = b;
        b.arsenal.aiControlled = true;
        b.arsenal.noKillRefill = !!this.duelSize;
        b.arsenal.selfSplash = .65;
        b.arsenal.onDamage = e => {
            if (e.killed)
                this.noteDeath(e.target);
            this.onEvent(b, { type: 'damage', ...e });
        };
    }
    noteDeath(t) {
        this.deathSpots.push({ ...position(t), ttl: 10 });
        if (this.deathSpots.length > 24)
            this.deathSpots.shift();
    }
    // Independent of audio volume, only actual simulation events are accepted.
    stimulus(e, source) {
        const kind = e.type === 'impact' && e.weapon?.blast ? 'explosion' : e.type === 'step' && e.mode === 'crouch' ? 'crouch' : e.type === 'shot' && e.weapon?.kind === 'knife' ? 'melee' : e.type;
        if (!AI.soundRanges[kind] || source?.hp <= 0 && kind !== 'explosion')
            return;
        const origin = e.type === 'impact' ? e.hit?.point : e.origin ?? [source.x, source.y + 1.2, source.z];
        if (origin)
            this.hear(origin, source, kind, e.strength ?? 1);
    }
    hear(origin, source = null, kind = 'shot', strength = 1) {
        const range = hearingRange(kind, this.perception, false, strength);
        if (range <= 0)
            return;
        const blockedRange = range * AI.occludedHearing;
        for (const b of this.items) {
            if (b === source || source && b.team && source.team === b.team || b.hp <= 0 || b.seen)
                continue;
            const d = Math.hypot(b.x - origin[0], b.y + 1.2 - origin[1], b.z - origin[2]);
            if (d >= range)
                continue;
            if (d >= blockedRange && !visible(this.map, eye(b), origin))
                continue;
            const duration = this.perception.memory * .72;
            if (b.memory > duration && b.stimulus === 'vision')
                continue;
            soundPosition([origin[0], kind === 'explosion' ? origin[1] : source?.y ?? Math.max(0, origin[1] - 1.2), origin[2]], b.heardPoint);
            b.lastKnown = b.heardPoint;
            b.memory = b.memoryTotal = duration;
            b.stimulus = kind;
            b.arrived = false;
        }
    }
    // Other actors influence navigation only as nearby physical traffic or known teammates.
    traffic(b) {
        const out = this.navActors;
        out.length = 0;
        for (const o of this.actorScratch)
            if (o !== b && o.hp > 0 && (b.team && o.team === b.team || dist(b, o) < 1.25 && Math.abs(o.y - b.y) < 1))
                out.push(o);
        return out;
    }
    plan(b, target, threat = null) {
        if (!target)
            return false;
        b.goal = position(target);
        b.path = this.tactical.route(b, target, { actors: this.traffic(b), threat, avoid: b.navAvoidLeft > 0 ? b.navAvoid : null });
        b.navExpansions = this.tactical.expansions;
        b.navDestination = b.path.at(-1) ?? null;
        b.planWait = AI.pathRetrySeconds;
        return b.path.length > 0;
    }
    patrol(b) {
        const n = this.tactical.patrol(b, this.traffic(b), b.navRecent, this.rng);
        if (n && this.plan(b, n)) {
            b.navRecent.push(n);
            if (b.navRecent.length > AI.navigation.recentGoals)
                b.navRecent.shift();
        }
        else
            b.planWait = AI.pathRetrySeconds;
    }
    cover(b, target) {
        const result = this.tactical.cover(b, target, this.traffic(b), (n, t) => !visible(this.map, [n.x, n.y + 1.45, n.z], eye(t)), b.brain === 'RETREAT', b.navAvoidLeft > 0 ? b.navAvoid : null);
        b.navCover = result?.covered ?? null;
        if (result)
            this.plan(b, result.node, target);
        else {
            b.path.length = 0;
            b.goal = null;
            b.navDestination = null;
            b.planWait = AI.pathRetrySeconds;
        }
    }
    follow(b, dt, shortcut = false) {
        while (b.path.length && reached(b, b.path[0]))
            b.path.shift();
        b.navShortcut -= dt;
        if (shortcut && b.navShortcut <= 0 && b.path.length > 2) {
            b.navShortcut = AI.navigation.shortcutSeconds;
            const first = b.path[0], next = b.path[2];
            if (Math.abs(b.y - next.y) < .05 && Math.abs(first.y - next.y) < .05 && Math.abs(b.path[1].y - next.y) < .05 && dist(b, next) < AI.navigation.shortcutMax && traversable(this.map, b, next))
                b.path.splice(0, 2);
        }
        return b.path[0] ?? null;
    }
    recoverRoute(b, node) {
        b.navAvoid = node;
        b.navAvoidLeft = 4;
        b.navRecoveries++;
        b.path.length = 0;
        b.goal = null;
        b.navDestination = null;
        b.repath = 0;
        b.planWait = 0;
        b.think = 0;
    }
    chooseTarget(b, candidates) {
        const previous = b.target, rank = this.rankScratch, fx = -Math.sin(b.yaw), fz = -Math.cos(b.yaw), cone = this.visionCone, origin = eye(b);
        let count = 0;
        b.threats = 0;
        for (const t of candidates) {
            if (!opponents(b, t) || !(t.hp > 0) || t.protect > 0)
                continue;
            const d = dist(b, t);
            if (d >= this.perception.vision || fx * (t.x - b.x) + fz * (t.z - b.z) < d * cone)
                continue;
            let allies = 0;
            if (b.team)
                for (const o of this.items)
                    if (o !== b && o.team === b.team && o.target === t && o.hp > 0)
                        allies++;
            const score = d - (t === previous ? 4 : 0) + allies * 2.2;
            const entry = rank[count];
            let i = count++;
            while (i > 0 && rank[i - 1].score > score) {
                rank[i] = rank[i - 1];
                i--;
            }
            entry.t = t;
            entry.d = d;
            entry.score = score;
            rank[i] = entry;
        }
        let best = null;
        for (let i = 0; i < count; i++) {
            const { t } = rank[i];
            if (visible(this.map, origin, torso(t))) {
                b.threats++;
                if (!best)
                    best = t;
                if (b.threats >= AI.maxKnownThreats)
                    break;
            }
        }
        return best;
    }
    tick(dt, player, proxy, enabled = true) {
        for (let i = this.deathSpots.length - 1; i >= 0; i--)
            if ((this.deathSpots[i].ttl -= dt) <= 0)
                this.deathSpots.splice(i, 1);
        if (proxy) {
            proxy.height = height(player);
            if (!enabled && proxy.hp > 0)
                proxy.protect = Math.max(proxy.protect || 0, .001);
            else if (enabled && proxy.protect === .001)
                proxy.protect = 0;
        }
        const actors = this.actorScratch;
        actors.length = 0;
        if (proxy)
            actors.push(proxy);
        for (const b of this.items)
            actors.push(b);
        let scanBudget = 1, thinkBudget = 1, repathBudget = 1;
        for (const b of this.items) {
            const a = b.arsenal;
            a.targets.length = 0;
            for (const t of actors)
                if (t !== b)
                    a.targets.push(t);
            if (b.hp <= 0) {
                a.advanceProjectiles(dt);
                b.respawn = Math.max(this.duelSize ? 1e-4 : 0, b.respawn - dt);
                if (!this.duelSize && b.respawn <= 1e-8)
                    this.spawn(b, proxy, this.items.filter(t => t !== b && t.hp > 0));
                continue;
            }
            recoverHealth(b, dt);
            const exposed = Math.max(0, dt - b.protect);
            for (const k of BOT_TIMERS)
                b[k] = Math.max(0, b[k] - dt);
            if (b.protect < 1e-8) b.protect = 0;
            b.think -= dt;
            b.scan -= dt;
            b.trackAge = (b.trackAge ?? 0) + dt;
            b.held += dt;
            if (b.target && (b.target.hp <= 0 || b.target.protect > 0 || b.target.generation !== b.observedGen)) {
                b.target = null;
                b.observed = null;
                b.observedGen = null;
                b.pendingTarget = null;
                b.pendingGen = null;
                b.seen = false;
                b.scan = 0;
                b.think = 0;
                resetCombat(b.combatState);
            }
            if (b.memory <= 0) {
                b.lastKnown = null;
                b.stimulus = null;
                b.arrived = false;
            }
            // Damage conveys danger, never a live attacker coordinate. Sound is handled separately.
            if (b.lastThreat) {
                b.lastThreat = null;
                b.scan = Math.min(b.scan, 0);
            }
            if (scanBudget > 0 && (b.scan <= 0 || b.target?.hp <= 0 || b.target?.protect > 0)) {
                scanBudget--;
                b.scan = AI.scanSeconds;
                let next = this.chooseTarget(b, actors);
                if (next && next !== b.target) {
                    if (b.pendingTarget !== next || b.pendingGen !== next.generation) {
                        b.pendingTarget = next;
                        b.pendingGen = next.generation;
                        next = null;
                    }
                    else {
                        b.pendingTarget = null;
                        b.pendingGen = null;
                    }
                }
                else {
                    b.pendingTarget = null;
                    b.pendingGen = null;
                }
                if (next !== b.target) {
                    if (next) {
                        b.reaction = this.rules.reaction * (.85 + this.rng() * .3);
                        b.aimHead = this.rng() < this.rules.head;
                    }
                    resetCombat(b.combatState);
                    b.burst = 0;
                    b.pause = 0;
                    b.think = 0;
                }
                if (next) trackVisible(b, next, next === b.target && next.generation === b.observedGen);
                b.target = next;
                if (next) {
                    if (b.adaptWait <= 0) {
                        observeEncounter(b.adaptation, dist(b, next), b.threats);
                        b.adaptWait = AI.adaptation.interval;
                    }
                    Object.assign(b.observation, { x: next.x, y: next.y, z: next.z, height: height(next) });
                    b.observed = b.observation;
                    b.observedGen = next.generation;
                    b.lastKnown = b.observation;
                    b.memory = b.memoryTotal = this.perception.memory;
                    b.stimulus = 'vision';
                    b.arrived = false;
                    if (b.team && b.radioWait <= 0) {
                        b.radioWait = AI.combat.radioSeconds;
                        for (const ally of this.items)
                            if (acceptRadio(ally, b.observation, b)) {
                                ally.radioReceived++;
                                ally.think = 0;
                            }
                    }
                }
                else {
                    b.observed = null;
                    b.observedGen = null;
                }
            }
            const liveTarget = b.target, target = b.observed, sight = !!target && !!liveTarget && liveTarget.hp > 0 && liveTarget.generation === b.observedGen && !(liveTarget.protect > 0);
            b.seen = sight;
            if (!sight)
                b.adaptation.confidence = Math.max(0, b.adaptation.confidence - dt / AI.adaptation.decaySeconds);
            const d = sight ? dist(b, target) : Infinity;
            // Switch away from exhausted equipment, or use the lighter option when close to an enemy.
            let w = a.weapon;
            if (sight && b.weaponThink <= 0 && !a.drawLeft && !a.reloadLeft) {
                b.weaponThink = .65 + this.rng() * .35;
                a.select(preferredWeapon(a, d, b.role));
                w = a.weapon;
            }
            if (w.kind !== 'knife' && !a.slot.ammo && !a.slot.reserve) {
                const next = a.equipped.find(i => i !== a.index && (i === KNIFE || a.slots[i].ammo || a.slots[i].reserve));
                if (next != null)
                    a.select(next);
            }
            else if (sight && w.kind === 'launcher' && d < 5) {
                const next = a.equipped.find(i => i !== a.index && i !== KNIFE && (a.slots[i].ammo || a.slots[i].reserve));
                if (next != null)
                    a.select(next);
            }
            w = a.weapon;
            if (b.think <= 0 && thinkBudget > 0) {
                thinkBudget--;
                b.think = AI.decisionSeconds + b.number * .006;
                const old = b.brain;
                const bias = adaptationBias(b.adaptation, this.rules);
                b.adaptDistance = bias.distance;
                b.adaptCover = bias.cover;
                const slot = a.slot, knife = w.kind === 'knife', state = b.decision;
                Object.assign(state, { role: b.role, riskAwareness: this.rules.riskAwareness, adaptCover: b.adaptCover, hp: b.hp, armor: b.armor, ammo: knife ? 1 : slot.ammo / Math.max(1, w.mag), reserve: slot.reserve, usable: knife || slot.ammo > 0, reloading: a.reloadLeft > 0, visible: sight, threats: b.threats, memory: confidence(b.memory, b.memoryTotal), arrived: b.arrived, retreatReady: b.coverCooldown <= 0 });
                b.brain = chooseAction(state, old, b.held, b.utility);
                if (b.brain !== old)
                    b.held = 0;
                if (old !== b.brain) {
                    b.path.length = 0;
                    b.goal = null;
                    b.navDestination = null;
                    b.navCover = null;
                    b.navProgress.id = -1;
                    b.planWait = 0;
                }
                if (b.brain === 'RETREAT' || b.brain === 'COVER') {
                    if (!b.path.length && b.planWait <= 0 && sight) {
                        if (!b.navDestination || !reached(b, b.navDestination) || b.navCover !== true)
                            this.cover(b, target);
                        if (b.brain === 'RETREAT')
                            b.coverCooldown = 3;
                    }
                }
                else if (b.brain === 'INVESTIGATE' && b.lastKnown) {
                    const goal = b.stimulus === 'radio' ? b.radioGoal : b.lastKnown;
                    if (!b.path.length && b.navDestination && reached(b, b.navDestination) && b.goal && dist(b.goal, goal) <= 1.5)
                        b.arrived = true;
                    else if (b.planWait <= 0 && (!b.path.length || !b.goal || dist(b.goal, goal) > 1.5))
                        this.plan(b, goal);
                }
                else if (b.brain === 'SEARCH' && b.lastKnown) {
                    if (!b.path.length && b.planWait <= 0) {
                        const n = this.tactical.nearest({ x: b.lastKnown.x + (this.rng() - .5) * 6, y: b.lastKnown.y, z: b.lastKnown.z + (this.rng() - .5) * 6 });
                        if (n)
                            this.plan(b, n);
                        else
                            b.planWait = AI.pathRetrySeconds;
                    }
                }
                else if (b.brain === 'RELOAD') {
                    b.path.length = 0;
                }
                else if (b.brain === 'PATROL') {
                    if (!b.path.length && b.planWait <= 0)
                        this.patrol(b);
                }
                else if (old !== b.brain || this.rng() < .35)
                    b.strafe *= -1;
            }
            const lead = sight ? trackTime(b.trackAge, this.rules.reaction, w.kind) : 0;
            const dir = sight ? Math.atan2(b.x - target.x - (b.trackX ?? 0) * lead, b.z - target.z - (b.trackZ ?? 0) * lead) : b.yaw;
            if (sight) {
                const y = target.y + height(target) * (b.aimHead ? .92 : .65);
                b.yaw = aimStep(b.yaw, dir, this.rules.yawRate, dt);
                b.pitch = aimStep(b.pitch, Math.atan2(y - eye(b)[1], Math.max(.05, d)), this.rules.pitchRate, dt);
            }
            let move = null, crouch = false, pathNode = null;
            const combat = b.brain === 'ENGAGE' && sight;
            if (combat) {
                const desired = idealDistance(w, b.role) * (w.kind === 'knife' ? 1 : (b.adaptDistance ?? 1));
                const sign = w.kind === 'knife' ? (d > 1.25 ? 1 : 0) : d > desired + 3 ? 1 : d < desired - 1.5 ? -1 : 0;
                const sin = Math.sin(dir), cos = Math.cos(dir), strafe = w.kind === 'knife' ? .15 : w.kind === 'sniper' ? .32 : .7;
                const mx = -sin * sign + cos * b.strafe * strafe, mz = -cos * sign - sin * b.strafe * strafe;
                const next = b.movePoint;
                next.x = b.x + mx * .8;
                next.y = b.y;
                next.z = b.z + mz * .8;
                next.y = navSurface(this.map, next.x, next.z, b.y) ?? b.y;
                if (b.moveThink > 0 ? b.cachedMove === true : (b.moveThink = .045, b.cachedMove = traversable(this.map, b, next)))
                    move = next;
                else {
                    if (b.repath <= 0)
                        b.strafe *= -1;
                    if (repathBudget > 0 && b.repath <= 0 && (!b.path.length || !b.goal || dist(b.goal, target) > 2)) {
                        repathBudget--;
                        this.plan(b, target);
                        b.repath = .45;
                    }
                    move = pathNode = this.follow(b, dt);
                }
                crouch = w.kind === 'sniper' && d > 12 || w.kind === 'lmg' && d > 16;
            }
            else {
                move = pathNode = this.follow(b, dt, ['PATROL', 'INVESTIGATE', 'SEARCH'].includes(b.brain));
                if (!sight && move)
                    b.yaw = turn(b.yaw, look(b, move), dt * 5);
                else if (!sight && b.lastKnown)
                    b.yaw = turn(b.yaw, look(b, b.lastKnown), dt * 5);
            }
            const cp = combatProfile(w), cs = b.combatState, holdPosition = combat && cp[5] && b.reaction <= 0 && cs.rest <= 0 && d <= w.range;
            if (holdPosition)
                move = null;
            if (trackProgress(b.navProgress, b, pathNode, dt, !!move && b.grounded)) {
                this.recoverRoute(b, pathNode);
                move = null;
            }
            const yaw = b.yaw;
            if (move) {
                let sx = 0, sz = 0;
                for (const other of actors) {
                    if (other === b || other.hp <= 0 || Math.abs(other.y - b.y) > 1)
                        continue;
                    const dd = dist(b, other);
                    if (dd > .01 && dd < 1.25) {
                        sx += (b.x - other.x) / dd * (1.25 - dd);
                        sz += (b.z - other.z) / dd * (1.25 - dd);
                    }
                }
                const dx = move.x - b.x, dz = move.z - b.z, len = Math.hypot(dx, dz) || 1;
                if (sx || sz) {
                    const adjusted = b.adjustedPoint;
                    adjusted.x = b.x + dx / len + sx * .65;
                    adjusted.y = b.y;
                    adjusted.z = b.z + dz / len + sz * .65;
                    adjusted.y = navSurface(this.map, adjusted.x, adjusted.z, b.y);
                    if (adjusted.y !== null && Math.abs(adjusted.y - b.y) <= RULES.step && traversable(this.map, b, adjusted))
                        move = adjusted;
                }
                b.yaw = look(b, move);
            }
            const before = b.beforePoint;
            before[0] = b.x;
            before[1] = b.z;
            const braking = holdPosition && b.grounded && Math.hypot(b.vx, b.vz) > RULES.accuracyThreshold * RULES.sprint * mobility(w, true, b.vest);
            if (braking)
                b.yaw = Math.atan2(b.vx, b.vz);
            const cmd = b.moveCommand;
            cmd.forward = !!move || braking;
            cmd.crouch = crouch;
            cmd.shift = combat;
            cmd.sprint = false;
            cmd.speedScale = mobility(w, combat, b.vest) * this.rules.speed;
            stepPlayer(b, cmd, this.map, dt);
            if (b.inSpawn) tickBase(b, exposed, a);
            if (b.hp <= 0) continue;
            if (!b.team && b.protect > 0 && (!b.grounded || b.x !== before[0] || b.z !== before[1]))
                b.protect = 0;
            b.yaw = yaw;
            b.scaleY = b.height / RULES.height;
            for (const e of motionAudio(b.audioMotion, b, dt, cmd, before)) {
                e.origin = [b.x, b.y, b.z];
                this.stimulus(e, b);
                this.onEvent(b, e);
            }
            const desiredPitch = sight ? Math.atan2(target.y + height(target) * (b.aimHead ? .92 : .65) - eye(b)[1], Math.max(.05, d)) : 0;
            const aligned = sight && Math.abs(angle(b.yaw, dir)) < cp[4] && Math.abs(b.pitch - desiredPitch) < cp[4];
            const ready = combat && b.reaction <= 0 && d <= w.range && !(w.kind === 'launcher' && d < 5) && !a.reloadLeft && !a.drawLeft;
            const trigger = updateCombat(cs, w, b.role, this.rules, dt, ready, aligned, this.rng, d);
            let fire = trigger && a.slot.cooldown <= dt + 1e-8 && (w.kind === 'knife' || a.slot.ammo > 0) && (!cp[5] || Math.hypot(b.vx, b.vz) <= RULES.accuracyThreshold * RULES.sprint * mobility(w, true, b.vest)) && inView(b.yaw, liveTarget.x - b.x, liveTarget.z - b.z, this.perception.fov) && visible(this.map, eye(b), torso(liveTarget));
            const baseYaw = b.yaw, basePitch = b.pitch;
            if (fire) {
                b.yaw += cs.biasYaw;
                b.pitch += shotPitch(cs);
                if (b.team) {
                    const from = eye(b), v = [-Math.sin(b.yaw) * Math.cos(b.pitch), Math.sin(b.pitch), -Math.cos(b.yaw) * Math.cos(b.pitch)], friendly = this.friendlyScratch;
                    friendly.length = 0;
                    for (const t of actors)
                        if (t !== b && t.team === b.team && t.hp > 0)
                            friendly.push(t);
                    if (cast(this.map, friendly, from, v, Math.min(w.range, d + 1)).target || w.blast && friendly.some(t => dist(t, target) < w.blast))
                        fire = false;
                }
            }
            if (!fire)
                a.buffer = 0;
            const shots = a.shots;
            const attack = b.attackCommand;
            attack.fire = attack.press = fire;
            attack.ads = combat;
            attack.reload = !combat && (b.brain === 'RELOAD' || a.slot.ammo < a.weapon.mag * .3);
            a.tick(dt, attack, b, eye(b));
            if (a.shots > shots)
                recordShot(cs, w, b.role, this.rules);
            b.yaw = baseYaw;
            b.pitch = basePitch;
        }
    }
}
