// Local prediction of presentation only. No raycasts, damage, hit markers, or network authority.
import { advanceShellReload, reloadDuration } from '../weapons/shell-reload.js';
import { WEAPONS, KNIFE } from '../weapons/config.js';
import { drawTime } from '../weapons/arsenal.js';
import { decayBloom, addBloom, expireChain, resumeChain } from '../weapons/handling.js';
import { cadence } from '../weapons/survival.js';
import { FIXED_DT as dt } from '../engine/physics.js';
export class FireFeedback {
    constructor() {
        this.clear();
    }
    clear() {
        this.state = null;
        this.played = new Set();
    }
    sync(me, slots, pending = []) {
        this.state = { ...me, slots: slots.map(s => ({ ...s })), buffer: me.buffer ?? 0 };
        for (const cmd of pending)
            this.advance(cmd);
        for (const key of this.played) {
            const [gen, seq] = key.split(':').map(Number);
            if (gen !== me.gen || seq < me.ack - 120)
                this.played.delete(key);
        }
    }
    advance(cmd) {
        const a = this.state;
        if (!a || a.hp <= 0)
            return [];
        const shots = [];
        for (let k = 0; k < 4; k++) {
            const c = k ? { ...cmd, press: false, reload: false, select: null, cycle: 0 } : cmd;
            for (let j = 0; j < a.slots.length; j++) {
                const s = a.slots[j];
                s.cooldown = Math.max(j === a.weapon && WEAPONS[j].kind === 'lmg' && c.fire ? -dt : 0, s.cooldown - dt);
            }
            a.drawLeft = Math.max(0, a.drawLeft - dt);
            a.attackAge += dt;
            a.recoil *= Math.exp(-15 * dt);
            a.bloom = decayBloom(WEAPONS[a.weapon], a.bloom, dt);
            a.buffer = Math.max(0, a.buffer - dt);
            const eq = [...a.kit, KNIFE];
            let next = c.select != null ? (c.select >= 2 ? KNIFE : a.kit[c.select]) : a.weapon;
            if (c.cycle)
                next = eq[(eq.indexOf(next) + c.cycle + eq.length) % eq.length];
            if (eq.includes(next) && next !== a.weapon)
                Object.assign(a, { weapon: next, drawLeft: drawTime(WEAPONS[next]), reloadLeft: 0, bloom: 0, buffer: 0, held: 0, chain: 0, recoil: 0, attackAge: 10 });
            const i = a.weapon, w = WEAPONS[i], s = a.slots[i];
            a.chain = expireChain(w, a.chain, a.attackAge);
            a.held = c.fire && !a.reloadLeft && !a.drawLeft ? a.held + dt : Math.max(0, a.held - dt * 3);
            if (a.reloadLeft > 0 && w.reloadPerShell) {
                advanceShellReload(a, w, s, dt, c);
            }
            else if (a.reloadLeft > 0) {
                a.reloadLeft = Math.max(0, a.reloadLeft - dt);
                if (!a.reloadLeft) {
                    const n = Math.min(w.mag - s.ammo, s.reserve);
                    s.ammo += n;
                    s.reserve -= n;
                }
            }
            if ((c.reload || c.auto !== false && !s.ammo && s.cooldown <= 0) && !a.reloadLeft && !a.drawLeft && s.reserve && s.ammo < w.mag) {
                a.reloadLeft = a.reloadTotal = reloadDuration(w, s);
                a.buffer = 0;
            }
            if (!w.auto && c.press && s.cooldown > 0 && s.cooldown <= .10 && !a.reloadLeft && !a.drawLeft)
                a.buffer = .11;
            if (a.reloadLeft || a.drawLeft || s.cooldown > 1e-8 || !(w.auto ? (c.fire || c.press) : (c.press || a.buffer > 0)))
                continue;
            a.buffer = 0;
            if (i !== KNIFE && !s.ammo) {
                s.cooldown = .24;
                continue;
            }
            if (i !== KNIFE)
                s.ammo--;
            const shotBloom = a.bloom;
            a.chain = resumeChain(w, a.chain, a.attackAge) + 1;
            s.cooldown = (w.kind === 'lmg' ? Math.min(0, s.cooldown) : 0) + cadence(w, a.held, c.ads);
            a.attackAge = 0;
            a.attackVariant = 1 - a.attackVariant;
            a.recoil = Math.min(1, a.recoil + .6);
            a.bloom = addBloom(w, a.bloom);
            shots.push({ key: `${a.gen}:${cmd.seq}:${w.id}`, weapon: w, chain: a.chain, held: a.held, bloom: shotBloom, ads: !!c.ads });
        }
        return shots;
    }
    mark(shot) {
        this.played.add(shot.key);
        if (this.played.size > 256)
            this.played.delete(this.played.values().next().value);
    }
    confirmed(e) {
        const key = `${e.actorGen}:${e.inputSeq}:${e.weapon}`;
        return this.played.delete(key);
    }
}
