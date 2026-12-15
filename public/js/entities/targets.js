import * as THREE from '/vendor/three.module.js';
import { bevelBox } from '../engine/forms.js';
import { restoreTarget, targetMotion } from './training-options.js';
import { exerciseConfig, nextTargetIndex } from './training-session.js';
import { PARTS } from '../weapons/ballistics.js';
export class Targets {
    constructor(scene, map, moving = false) {
        this.map = map;
        this.moving = moving;
        this.vest = 0;
        this.time = 0;
        this.pool = map.trainingTargets.map((p, i) => ({ ...p, homeX: p.x, homeZ: p.z, phase: i * 1.8, motionAxis: p.motionAxis ?? (i % 2 === 0 ? 'x' : 'z'), hp: 100, respawn: 0, flash: 0 }));
        const mat = new THREE.MeshStandardMaterial({ color: 0xe89b54 });
        const head = new THREE.MeshStandardMaterial({ color: 0xf1d3a5 });
        const dark = new THREE.MeshStandardMaterial({ color: 0x374446 });
        for (const t of this.pool) {
            const g = new THREE.Group();
            g.position.set(t.x, t.y, t.z);
            for (const p of PARTS) {
                const mesh = new THREE.Mesh(bevelBox(p.w, p.h, p.d, .028), p.zone === 'head' ? head : p.zone === 'torso' ? mat : dark);
                mesh.position.set(p.x, p.y, p.z);
                mesh.castShadow = false;
                mesh.receiveShadow = true;
                g.add(mesh);
            }
            const base = new THREE.Mesh(new THREE.CylinderGeometry(.42, .48, .07, 12), dark);
            base.position.y = .035;
            g.add(base);
            const plate = new THREE.Mesh(new THREE.BoxGeometry(.28, .19, .012), dark);
            plate.position.set(0, 1.17, .168);
            g.add(plate);
            const plate2 = plate.clone();
            plate2.position.z = -.168;
            g.add(plate2);
            const canvas = document.createElement('canvas');
            canvas.width = 128;
            canvas.height = 32;
            const ctx = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            const hp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
            hp.scale.set(.72, .18, 1);
            hp.position.y = 1.98;
            hp.visible = false;
            g.add(hp);
            t.hpBar = hp;
            t.hpCanvas = canvas;
            t.hpContext = ctx;
            t.hpTexture = texture;
            t.lastHp = 100;
            t.lastArmor = -1;
            restoreTarget(t, this.vest);
            scene.add(g);
            t.mesh = g;
        }
        this.items = [];
        this.configure({ moving });
    }
    configure(value) {
        this.config = exerciseConfig(value, this.pool.length);
        this.moving = this.config.movement !== 'static';
        this.vest = this.config.vest;
        this.reset();
    }
    activate(index) {
        this.items.length = 0;
        for (let i = 0; i < this.config.count; i++)
            this.items.push(this.pool[(index + i) % this.pool.length]);
        for (const t of this.pool) {
            const active = this.items.includes(t);
            t.mesh.visible = active;
            if (!active)
                t.hp = 0;
        }
    }
    resetTarget(t) {
        t.x = t.homeX;
        t.z = t.homeZ;
        t.mesh.position.set(t.x, t.y, t.z);
        restoreTarget(t, this.vest);
        t.mesh.rotation.set(0, 0, 0);
        t.hpBar.visible = false;
        t.lastHp = 100;
        t.lastArmor = -1;
        t.firstHit = false;
        t.yaw = 0;
        t.counter = null;
        t.counterWait = 0;
    }
    recordHit(t) {
        if ((this.config.exercise === 'flick' || this.config.exercise === 'reaction') && this.items.includes(t) && !t.firstHit) {
            t.firstHit = true;
            this.reactionTotal += Math.max(0, this.time - this.appearedAt);
            this.reactionCount++;
        }
    }
    reset() {
        this.time = 0;
        this.index = 0;
        this.wait = 0;
        this.pendingIndex = 0;
        this.reactionTotal = 0;
        this.reactionCount = 0;
        this.appearedAt = 0;
        for (const t of this.pool)
            this.resetTarget(t);
        this.activate(0);
        if (this.config.exercise === 'reaction') {
            this.items[0].hp = 0;
            this.items[0].mesh.visible = false;
            this.items.length = 0;
            this.wait = .6 + Math.random() * 1.2;
        }
    }
    tick(dt) {
        this.time += dt;
        const sequence = this.config.exercise === 'flick' || this.config.exercise === 'reaction';
        if (sequence && this.wait > 0) {
            this.wait -= dt;
            if (this.wait <= 0) {
                this.resetTarget(this.pool[this.pendingIndex]);
                this.activate(this.pendingIndex);
                this.index = this.pendingIndex;
                this.appearedAt = this.time;
            }
            return;
        }
        if (sequence && this.items[0]?.hp <= 0) {
            this.items[0].mesh.visible = false;
            this.items.length = 0;
            this.pendingIndex = nextTargetIndex(this.index, this.pool.length);
            this.wait = this.config.exercise === 'reaction' ? .6 + Math.random() * 1.2 : .35;
            return;
        }
        for (const t of this.items) {
            if (this.moving && t.hp > 0 && targetMotion(this.map, t, this.time, this.config.speed, this.config.movement === 'evasive'))
                t.mesh.position.set(t.x, t.y, t.z);
            if (t.hp <= 0) {
                t.mesh.visible = true;
                t.hpBar.visible = false;
                t.mesh.rotation.z = Math.PI * .5 * Math.min(1, Math.max(0, (2 - t.respawn) / .35));
                t.mesh.position.y = t.y + .26 * Math.sin(t.mesh.rotation.z);
                t.respawn -= dt;
                if (t.respawn <= 0) {
                    this.resetTarget(t);
                    t.mesh.visible = true;
                    t.lastHp = 100;
                    t.lastArmor = -1;
                }
                continue;
            }
            if (t.hp !== t.lastHp || t.armor !== t.lastArmor) {
                t.lastHp = t.hp;
                t.lastArmor = t.armor;
                const c = t.hpContext;
                c.clearRect(0, 0, 128, 32);
                c.fillStyle = 'rgba(17,26,25,.9)';
                c.fillRect(0, 0, 128, 32);
                c.fillStyle = '#3e4946';
                c.fillRect(4, 18, 120, 9);
                c.fillStyle = t.hp > 40 ? '#d5e46e' : '#e88d62';
                c.fillRect(4, 18, 120 * t.hp / 100, 9);
                c.fillStyle = '#ffffff';
                c.font = 'bold 13px monospace';
                c.textAlign = 'center';
                c.fillText(`${Math.ceil(t.hp)} HP${t.armorMax ? ` / ${Math.ceil(t.armor)} E` : ""}`, 64, 14);
                t.hpTexture.needsUpdate = true;
                t.hpBar.visible = t.hp < 100 || t.armorMax > 0;
            }
        }
    }
}
