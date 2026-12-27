import { ffaDeath } from '../entities/ffa-performance.js';
import { advanceShellReload, reloadDuration } from './shell-reload.js';
import { aimAngles, weaponKick, recoverAim, resetAim } from './camera-recoil.js';
import { applySpray, decayBloom, addBloom, expireChain, resumeChain } from './handling.js';
import { applyTag } from '../engine/physics.js';
import { WEAPONS, recoilStance, shotSpread, KNIFE, DEFAULT_LOADOUT, validLoadout, KNIFE_KEY } from './config.js';
import { absorb, cadence, impulse, eliminationAmmo } from './survival.js';
import { cast, castShot, shotDirection, damageFor, splashDamage, pelletDirections, ROCKET_RADIUS } from './ballistics.js';
export const drawTime = w => ({ knife: .20, pistol: .19, smg: .22, rifle: .24, dmr: .27, shotgun: .27, sniper: .30, lmg: .34, launcher: .34 })[w.kind] ?? .26;
export class Arsenal {
    constructor(map, targets, onEvent = () => {
    }, rng = Math.random, loadout = DEFAULT_LOADOUT) {
        Object.assign(this, { map, targets, onEvent, rng });
        this.autoReload = true;
        this.trainingRefill = false;
        this.loadout = validLoadout(loadout) ? [...loadout] : [...DEFAULT_LOADOUT];
        this.reset();
    }
    reset() {
        this.index = this.loadout[0];
        this.slots = WEAPONS.map(w => ({ ammo: w.mag, reserve: w.reserve, cooldown: 0 }));
        this.reloadLeft = 0;
        this.reloadStage = 0;
        this.drawLeft = drawTime(this.weapon);
        this.bloom = 0;
        this.recoil = 0;
        resetAim(this);
        this.shots = 0;
        this.hits = 0;
        this.kills = 0;
        this.damageDone = 0;
        this.streak = 0;
        this.bestStreak = 0;
        this.chain = 0;
        this.held = 0;
        this.projectiles = [];
        this.projectileId = 0;
        this.buffer = 0;
        this.attackVariant = 0;
        this.attackAge = Infinity;
        this.killAge = Infinity;
        this.multi = 0;
    }
    setLoadout(ids) {
        if (!validLoadout(ids, 0, this.free))
            return false;
        this.loadout = [...ids];
        if (!this.equipped.includes(this.index))
            this.select(this.loadout[0]);
        return true;
    }
    get equipped() {
        return [...this.loadout, KNIFE];
    }
    get weapon() {
        return WEAPONS[this.index];
    }
    get slot() {
        return this.slots[this.index];
    }
    select(index) {
        if (!this.equipped.includes(index) || index === this.index)
            return;
        this.index = index;
        this.reloadLeft = 0;
        this.reloadStage = 0;
        this.drawLeft = drawTime(this.weapon);
        this.bloom = 0;
        this.chain = 0;
        this.held = 0;
        this.recoil = 0;
        this.attackAge = Infinity;
        this.buffer = 0;
        this.onEvent({ type: 'equip', weapon: this.weapon });
    }
    reload() {
        if (this.reloadLeft || this.drawLeft || this.slot.ammo === this.weapon.mag || !this.slot.reserve || !this.weapon.mag)
            return false;
        this.reloadLeft = this.reloadTotal = reloadDuration(this.weapon, this.slot);
        this.reloadStage = 0;
        this.buffer = 0;
        this.onEvent({ type: 'reload', weapon: this.weapon });
        return true;
    }
    hurt(target, damage, weapon = this.weapon, self = false, wallbang = false, impact = null) {
        if (target.hp <= 0 || target.protect > 0 || damage <= 0 || (!self && this.owner?.team && this.owner.team === target.team))
            return false;
        const before = target.hp, shield = target.armor ?? 0;
        absorb(target, Math.max(1, Math.round(damage * (self ? 1 : (this.damageScale ?? 1)))));
        if (this.owner)
            this.owner.quiet = 0;
        const dealt = before - target.hp + shield - (target.armor ?? 0);
        if (!self)
            this.damageDone += dealt;
        const killed = target.hp === 0;
        if (!self && !killed && dealt > 0)
            applyTag(target, weapon);
        if (this.owner && !self) {
            target.contributors ??= new Map();
            const t = target.combatTime ?? 0, prior = target.contributors.get(this.owner);
            target.contributors.set(this.owner, { damage: dealt + (prior && t - prior.at <= 8 ? prior.damage : 0), at: t });
        }
        if (this.owner && !self)
            target.lastThreat = { id: this.owner.id, x: this.owner.x, y: this.owner.y, z: this.owner.z };
        let ffaEvents = [];
        if (killed) {
            // Record the lethal origin once. Rockets push away from the explosion.
            const dx = target.x - (impact?.[0] ?? this.owner?.x ?? target.x);
            const dz = target.z - (impact?.[2] ?? this.owner?.z ?? target.z);
            const d = Math.hypot(dx, dz);
            target.fallX = d > .001 ? dx / d : Math.sin(target.yaw || 0);
            target.fallZ = d > .001 ? dz / d : Math.cos(target.yaw || 0);
            target.respawn = target.respawnSeconds ?? 2;
            if (Number.isFinite(target.deaths))
                target.deaths++;
            if (!self) {
                if (this.owner?.team)
                    for (const [helper, c] of target.contributors ?? []) {
                        if (helper !== this.owner && helper.team === this.owner.team && c.damage >= 20 && (target.combatTime ?? 0) - c.at <= 8)
                            helper.assists = (helper.assists ?? 0) + 1;
                    }
                this.kills++;
                this.multi = this.killAge <= 3 ? this.multi + 1 : 1;
                this.killAge = 0;
                this.streak++;
                this.bestStreak = Math.max(this.bestStreak, this.streak);
                this.rewardElimination();
                if (Number.isFinite(this.owner?.kills))
                    this.owner.kills++;
            }
            if (target.ffa)
                ffaEvents = ffaDeath(self ? target : this.owner, target, target.contributors, target.combatTime ?? 0);
        }
        this.onDamage?.({ target, damage: dealt, health: before - target.hp, shield: shield - (target.armor ?? 0), armorBreak: shield > 0 && target.armor === 0, killed, weapon, self, wallbang, ffaEvents });
        return killed;
    }
    rewardElimination() {
        if (this.owner?.hp <= 0 || this.noKillRefill)
            return;
        if (this.trainingRefill) {
            this.refill();
            return;
        }
        if (eliminationAmmo(this.slots, WEAPONS, this.loadout, this.index)) {
            this.reloadLeft = 0;
            this.reloadStage = 0;
            this.reloadTotal = 0;
        }
    }
    refill() {
        for (const [i, s] of this.slots.entries()) {
            s.ammo = WEAPONS[i].mag;
            s.reserve = WEAPONS[i].reserve;
        }
        this.reloadLeft = 0;
        this.reloadStage = 0;
    }
    impact(q, hit) {
        const w = q.weapon;
        let damage = 0, killed = false, best = null, bestAmount = 0, eliminations = 0;
        const affected = [];
        if (this.owner?.hp > 0 && this.selfSplash) {
            const amount = splashDamage(this.map, { ...hit, target: null }, this.owner, w) * this.selfSplash;
            const before = this.owner.hp + (this.owner.armor ?? 0);
            this.hurt(this.owner, amount, w, true, false, hit.point);
            if (before > this.owner.hp + (this.owner.armor ?? 0))
                impulse(this.owner, hit.point, amount, w);
        }
        for (const t of this.targets) {
            if (t === this.owner || t.hp <= 0)
                continue;
            const amount = splashDamage(this.map, hit, t, w);
            if (amount <= 0)
                continue;
            const before = t.hp + (t.armor ?? 0), dead = this.hurt(t, amount, w, false, false, hit.point), actual = before - t.hp - (t.armor ?? 0);
            if (actual)
                impulse(t, hit.point, amount, w);
            if (!actual)
                continue;
            affected.push({ target: t, damage: actual, killed: dead });
            damage += actual;
            if (dead)
                eliminations++;
            if (!best || dead && !killed || dead === killed && actual > bestAmount) {
                best = t;
                bestAmount = actual;
                killed = dead;
            }
        }
        if (affected.length)
            this.hits++;
        this.onEvent({ type: 'impact', projectileId: q.id, weapon: w, origin: q.origin, direction: q.direction, hit: { ...hit, target: best, part: best ? { zone: 'torso' } : null }, damage, killed: eliminations > 0, eliminations, affected, confirmedKind: eliminations ? 'kill' : damage ? 'body' : null, multi: this.multi, streak: this.streak, eliminated: affected.filter(a => a.killed).map(a => a.target.id), confirmedImpacts: affected.map(a => [a.target.x, a.target.y + (a.target.height ?? 1.72) * .60, a.target.z]) });
    }
    advanceProjectiles(dt) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const q = this.projectiles[i], step = Math.min(q.remaining, dt * q.weapon.projectileSpeed), hit = cast(this.map, this.targets.filter(t => t !== this.owner), q.pos, q.direction, step, ROCKET_RADIUS);
            q.remaining -= step;
            if (hit.world || hit.target || q.remaining <= 1e-6) {
                this.impact(q, hit);
                this.projectiles.splice(i, 1);
            }
            else {
                this.onEvent({ type: 'flight', projectileId: q.id, weapon: q.weapon, origin: q.pos, direction: q.direction, hit });
                q.pos = hit.point;
            }
        }
    }
    tick(dt, action, p, origin) {
        this.advanceProjectiles(dt);
        if (this.owner?.hp <= 0)
            return;
        for (const slot of this.slots)
            slot.cooldown = Math.max(slot === this.slot && this.weapon.kind === 'lmg' && action.fire ? -dt : 0, slot.cooldown - dt);
        this.drawLeft = Math.max(0, this.drawLeft - dt);
        this.attackAge += dt;
        this.killAge += dt;
        this.buffer = Math.max(0, this.buffer - dt);
        this.bloom = decayBloom(this.weapon, this.bloom, dt);
        this.recoil *= Math.exp(-dt * 15);
        recoverAim(this, dt);
        if (action.select != null)
            this.select(action.select === KNIFE_KEY - 1 || action.select === 3 ? KNIFE : this.loadout[action.select]);
        if (action.cycle) {
            const eq = this.equipped;
            this.select(eq[(eq.indexOf(this.index) + action.cycle + eq.length) % eq.length]);
        }
        this.chain = expireChain(this.weapon, this.chain, this.attackAge);
        this.held = action.fire && !this.reloadLeft && !this.drawLeft ? this.held + dt : Math.max(0, this.held - dt * 3);
        if (this.reloadLeft && this.weapon.reloadPerShell) {
            advanceShellReload(this, this.weapon, this.slot, dt, action, stage => this.onEvent({ type: stage ? 'reload-stage' : 'loaded', stage, weapon: this.weapon }));
        }
        else if (this.reloadLeft) {
            this.reloadLeft = Math.max(0, this.reloadLeft - dt);
            const progress = 1 - this.reloadLeft / this.weapon.reload;
            for (const [i, at] of [.28, .68, .88].entries())
                if (progress >= at && this.reloadStage <= i) {
                    this.reloadStage = i + 1;
                    this.onEvent({ type: 'reload-stage', stage: i + 1, weapon: this.weapon });
                }
            if (!this.reloadLeft) {
                const n = Math.min(this.weapon.mag - this.slot.ammo, this.slot.reserve);
                this.slot.ammo += n;
                this.slot.reserve -= n;
                this.onEvent({ type: 'loaded', weapon: this.weapon });
            }
        }
        if (action.reload)
            this.reload();
        const w = this.weapon, s = this.slot, knife = w.kind === 'knife';
        if (!knife && this.autoReload && !s.ammo && s.reserve && s.cooldown <= 1e-8)
            this.reload();
        // Short click buffer prevents a semi-auto click just before readiness being lost.
        if (!w.auto && action.press && !this.reloadLeft && !this.drawLeft && s.cooldown > 1e-8 && s.cooldown <= .10)
            this.buffer = .11;
        if (this.reloadLeft || this.drawLeft || s.cooldown > 1e-8 || !(w.auto ? (action.fire || action.press) : (action.press || this.buffer > 0)))
            return;
        this.buffer = 0;
        if (!knife && !s.ammo) {
            s.cooldown = .24;
            this.onEvent({ type: 'empty', weapon: w });
            return;
        }
        if (this.owner)
            this.owner.quiet = 0;
        if (!knife)
            s.ammo--;
        s.cooldown = (w.kind === 'lmg' ? Math.min(0, s.cooldown) : 0) + cadence(w, this.held, action.ads);
        this.shots++;
        if (this.owner && !this.owner.team && this.owner.protect > 0)
            this.owner.protect = 0;
        this.chain = resumeChain(w, this.chain, this.attackAge);
        this.attackAge = 0;
        this.attackVariant = (this.attackVariant + 1) % 2;
        const { yaw, pitch } = applySpray(aimAngles(p, this), w, this.chain, recoilStance(p), action.ads);
        const spread = shotSpread(w, p, action.ads, this.bloom, this.held), direction = shotDirection(yaw, pitch, w.kind === 'shotgun' ? 0 : spread, this.rng);
        let hit = castShot(this.map, this.targets, origin, direction, w), killed = false, damage = 0;
        if (w.blast) {
            const id = ++this.projectileId;
            this.projectiles.push({ id, weapon: w, origin: [...origin], pos: [...origin], direction, remaining: w.range });
            this.onEvent({ type: 'launch', projectileId: id, weapon: w, origin, direction });
        }
        else {
            let representative = hit;
            // A small arcade melee sweep, still requiring unobstructed line of sight.
            if (knife && !hit.target) {
                for (const offset of [-.14, .14, -.26, .26]) {
                    const d = shotDirection(yaw + offset, pitch, 0, this.rng), h = cast(this.map, this.targets, origin, d, w.range);
                    if (h.target && (!hit.target || h.distance < hit.distance))
                        hit = h;
                }
                representative = hit;
            }
            const rays = w.kind === 'shotgun' ? pelletDirections(yaw, pitch, spread).map(d => ({ direction: d, hit: castShot(this.map, this.targets, origin, d, w) })) : [{ direction, hit }];
            const groups = new Map();
            for (const { hit: h } of rays) {
                if (!h.target || h.target.hp <= 0)
                    continue;
                const prev = groups.get(h.target) || { amount: 0, hit: h, wallbang: false };
                const amount = damageFor(w, h);
                prev.wallbang ||= !!h.penetrations?.length && amount > 0;
                prev.amount += amount;
                if (h.part.zone === 'head')
                    prev.hit = h;
                groups.set(h.target, prev);
            }
            let head = false, headKill = false, wallbangKill = false;
            const eliminated = [], confirmedImpacts = [];
            for (const [target, g] of groups) {
                const before = target.hp + (target.armor ?? 0), dead = this.hurt(target, g.amount, w, false, g.wallbang), actual = before - target.hp - (target.armor ?? 0);
                if (!actual)
                    continue;
                damage += actual;
                confirmedImpacts.push(g.hit.point.map((v, i) => v + (origin[i] - v) * .035 / Math.max(.035, g.hit.distance)));
                head ||= !knife && g.hit.part.zone === 'head';
                if (dead) {
                    wallbangKill ||= g.wallbang;
                    eliminated.push(target.id);
                    headKill ||= !knife && g.hit.part.zone === 'head';
                }
                if (dead || !killed)
                    representative = g.hit;
                killed = dead || killed;
            }
            if (damage)
                this.hits++;
            this.onEvent({ type: 'shot', weapon: w, hit: representative, origin, direction, killed, damage, confirmedKind: killed ? 'kill' : damage ? (head ? 'head' : 'body') : null, eliminated, headKill, wallbangKill, multi: this.multi, streak: this.streak, confirmedImpacts, ...(w.kind === 'shotgun' ? { pelletHits: rays } : {}) });
        }
        this.chain++;
        this.bloom = addBloom(w, this.bloom);
        this.recoil = Math.min(1, this.recoil + .6);
        if (!this.aiControlled)
            weaponKick(p, this, w, action.ads, this.chain, this.held);
    }
}
