export class ProceduralAudio {
    constructor() {
        this.volume = .55;
        this.ctx = null;
        this.step = 0;
        this.voices = 0;
        this.listenerPos = null;
        this.samples = new Map();
        this.loadingSamples = false;
    }
    sample() {
        return false;
    }
    uiFallback(key, level) {
        const cue = key.slice(3);
        this.noiseBurst(cue === 'hover' ? .035 : .055, cue === 'cancel' || cue === 'deny' ? 900 : 1900, .045 * level);
        if (cue === 'deny')
            this.noiseBurst(.04, 800, .025 * level, null, .075);
    }
    explosion(pos) {
        if (this.sample('explosion', pos, .65))
            return;
        this.noiseBurst(.48, 1150, .45, pos);
        this.tone(83, 25, .45, .24, 0, pos);
        this.noiseBurst(.09, 4800, .22, pos);
        this.noiseBurst(.52, 480, .12, pos, .08);
    }
    footstep(pos = null, quiet = false) {
        if (this.sample('step', pos, quiet ? .13 : .27))
            return;
        this.noiseBurst(.075, 700, quiet ? .035 : .09, pos);
        this.noiseBurst(.024, 2300, quiet ? .012 : .035, pos);
    }
    impact(pos) {
        if (!this.sample('impact', pos, .28))
            this.noiseBurst(.065, 3300, .12, pos);
    }
    death(pos = null) {
        if (!this.sample('death', pos, .38)) {
            this.noiseBurst(.17, 480, .20, pos);
            this.tone(120, 45, .16, .08, 0, pos);
        }
    }
    setVolume(v) {
        this.volume = Math.max(0, Math.min(1, v));
        if (this.master)
            this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, .03);
    }
    listener(p, eye) {
        if (!this.ctx)
            return;
        this.listenerPos = [p.x, p.y + eye, p.z];
        const l = this.ctx.listener, t = this.ctx.currentTime;
        const f = [-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)];
        if (l.positionX) {
            for (const [a, v] of [[l.positionX, p.x], [l.positionY, p.y + eye], [l.positionZ, p.z], [l.forwardX, f[0]], [l.forwardY, f[1]], [l.forwardZ, f[2]], [l.upX, 0], [l.upY, 1], [l.upZ, 0]])
                a.setValueAtTime(v, t);
        }
        else {
            l.setPosition(p.x, p.y + eye, p.z);
            l.setOrientation(...f, 0, 1, 0);
        }
    }
    out(pos) {
        if (!pos)
            return this.master;
        const n = this.ctx.createPanner();
        n.panningModel = 'equalpower';
        n.distanceModel = 'inverse';
        n.refDistance = 2;
        n.maxDistance = 80;
        n.rolloffFactor = 1.25;
        n.setPosition(...pos);
        n.connect(this.master);
        return n;
    }
    noiseBurst(dur, hz, amp, pos = null, delay = 0) {
        if (this.ctx?.state !== 'running' || pos && this.listenerPos && Math.hypot(...pos.map((v, i) => v - this.listenerPos[i])) > 42 || this.voices >= (pos ? 36 : 48))
            return;
        this.voices++;
        this.updatePolyphony?.();
        const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), out = this.out(pos);
        s.buffer = this.noise;
        f.type = 'lowpass';
        f.frequency.value = hz;
        g.gain.setValueAtTime(amp, t);
        g.gain.exponentialRampToValueAtTime(.001, t + dur);
        s.connect(f);
        f.connect(g);
        g.connect(out);
        s.start(t, Math.random() * .4, dur);
        this.sources?.add(s);
        s.onended = () => {
            this.sources?.delete(s);
            this.voices = Math.max(0, this.voices - 1);
            this.updatePolyphony?.();
            s.disconnect();
            f.disconnect();
            g.disconnect();
            if (pos)
                out.disconnect();
        };
    }
    tone(hz, end, dur, amp, delay = 0, pos = null) {
        if (this.ctx?.state !== 'running' || pos && this.listenerPos && Math.hypot(...pos.map((v, i) => v - this.listenerPos[i])) > 42 || this.voices >= (pos ? 36 : 48))
            return;
        this.voices++;
        this.updatePolyphony?.();
        const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(), out = this.out(pos);
        o.frequency.setValueAtTime(hz, t);
        o.frequency.exponentialRampToValueAtTime(end, t + dur);
        g.gain.setValueAtTime(amp, t);
        g.gain.exponentialRampToValueAtTime(.001, t + dur);
        o.connect(g);
        g.connect(out);
        o.start(t);
        o.stop(t + dur);
        this.sources?.add(o);
        o.onended = () => {
            this.sources?.delete(o);
            this.voices = Math.max(0, this.voices - 1);
            this.updatePolyphony?.();
            o.disconnect();
            g.disconnect();
            if (pos)
                out.disconnect();
        };
    }
    shot(w, pos = null) {
        if (w.id === 'laser') {
            this.noiseBurst(.12, 3400, .22, pos, .32);
            return;
        }
        if (w.kind === 'shotgun') {
            this.noiseBurst(.055, 1800, .14, pos, .19);
            this.noiseBurst(.04, 4200, .12, pos, .43);
        }
        if (w.kind !== 'knife' && (this.sample(w.kind, pos, .48) || this.sample('gunshot', pos, .42, ({ smg: 1.18, pistol: 1.10, rifle: 1, lmg: .90, sniper: .81, shotgun: .85, launcher: .72 })[w.kind] ?? 1)))
            return;
        const [d, f, a, b] = ({ rifle: [.16, 3300, .32, 110], smg: [.10, 4800, .25, 150], sniper: [.30, 2100, .43, 65], pistol: [.12, 5600, .28, 155], dmr: [.19, 2900, .33, 95], lmg: [.19, 2500, .36, 85], shotgun: [.32, 2100, .49, 85], launcher: [.32, 900, .34, 58], knife: [.11, 1600, .12, 220] })[w.kind];
        const variation = .92 + Math.random() * .16;
        this.noiseBurst(d, f * variation, a, pos);
        this.tone(b * variation, 35, d, .18, 0, pos);
        this.noiseBurst(.024, 8500 * variation, .22, pos);
        if (!pos) {
            this.noiseBurst(.045, 2600, .065, pos, .045);
            this.noiseBurst(d * .85, 850, .07, pos, .095);
        }
    }
    event(e) {
        switch (e.type) {
            case 'launch':
                this.shot(e.weapon);
                break;
            case 'impact':
                this.explosion(e.hit.point);
                break;
            case 'shot':
                if (e.weapon.kind === 'knife') {
                    this.noiseBurst(.12, 2400, .16);
                    this.noiseBurst(.045, 5800, .065);
                    if (e.hit.target)
                        this.tone(230, 85, .09, .11);
                }
                else
                    this.shot(e.weapon);
                if (e.hit.world || e.hit.target)
                    this.impact(e.hit.point);
                break;
            case 'reload':
                if (!this.sample('reload', null, .32))
                    this.noiseBurst(.08, 2400, .13);
                break;
            case 'reload-stage':
                this.noiseBurst(.055, e.stage === 2 ? 1900 : 3700, .15);
                this.tone(e.stage === 2 ? 220 : 420, 110, .055, .07);
                break;
            case 'loaded':
            case 'equip':
                this.noiseBurst(.06, 3500, .10);
                this.tone(420, 190, .035, .06);
                break;
            case 'empty':
                this.tone(170, 100, .045, .075);
                break;
        }
    }
    confirm(kind, stage = 1) {
        if (kind === 'kill') {
            const f = 146.83 * 2 ** ([0, 3, 5, 7, 10, 12, 14, 15, 17, 19][Math.max(0, Math.min(9, stage - 1))] / 12);
            this.tone(f, f, .095, .19);
            this.tone(f * 2, f * 2, .13, .12, .045);
            this.noiseBurst(.035, 3400, .08);
        }
        else if (kind === 'head') {
            this.tone(1750, 1100, .075, .18);
            this.noiseBurst(.025, 5600, .08);
        }
        else {
            this.tone(970, 630, .055, .17);
            this.noiseBurst(.025, 3200, .07);
        }
    }
    footsteps(dt, p, wasGrounded) {
        if (p.grounded && !wasGrounded)
            this.noiseBurst(.13, 620, .18);
        const speed = Math.hypot(p.vx, p.vz);
        if (!p.grounded || speed < .45) {
            this.step = 0;
            return;
        }
        this.step += dt * speed;
        if (this.step > 2.1) {
            this.step -= 2.1;
            this.footstep(null, p.height < 1.4);
        }
    }
}
