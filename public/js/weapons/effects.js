import * as THREE from '/vendor/three.module.js';
import { bloomMode, glowTexture, glowSprite } from '../engine/bloom-mode.js';
import { blastVisual } from './blast-visual.js';
import { impactStyle, impactNormal } from './impact-style.js';
import { makeDecalBatch, decalIndex, decalDiameter, ATLAS_COLUMNS, ATLAS_ROWS } from './impact-decals.js';
const UP = new THREE.Vector3(0, 1, 0), normalVector = new THREE.Vector3(), DECAL_NORMAL = new THREE.Vector3(0, 0, 1), decalRoll = new THREE.Quaternion();
// One soft, irregular density field shared by all 24 smoke sprites of this scene.
function smokeTexture() {
    const n = 64, data = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
        const x = (i % n - 31.5) / 32, y = (Math.floor(i / n) - 31.5) / 32;
        const density = .78 + .12 * Math.cos(9 * x + Math.sin(y * 7)) + .10 * Math.sin(13 * y - 5 * x);
        data[4 * i] = data[4 * i + 1] = data[4 * i + 2] = 255;
        data[4 * i + 3] = 255 * density * Math.max(0, 1 - x * x - y * y) ** 2;
    }
    const texture = new THREE.DataTexture(data, n, n);
    texture.magFilter = texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
}

function launchFragment(p, kind, size, normal, point) {
    p.duration = p.life;
    p.kind = kind;
    p.size = size;
    p.spin = (Math.random() - .5) * 31;
    p.m.rotation.set(0, 0, 0);
    p.m.visible = true;
    p.m.scale.setScalar(size);
    // Keep debris on the air side of its source plane, including sloped ramps.
    p.normal.set(normal[0], normal[1], normal[2]);
    p.plane = normal[0] * point[0] + normal[1] * point[1] + normal[2] * point[2];
    const speed = p.v.dot(p.normal);
    if (speed < .12) p.v.addScaledVector(p.normal, .12 - speed);
}

function advanceFragment(p, dt, dir) {
    p.life -= dt;
    if (p.life <= 0) {
        p.m.visible = false;
        return;
    }
    const streak = p.kind === 'spark' || p.kind === 'energy';
    const soft = p.kind === 'powder';
    const f = p.life / p.duration;
    const radius = p.size * Math.min(1, f * 2.8);
    p.v.multiplyScalar(Math.exp(-dt * (soft ? 6.2 : streak ? 3.1 : 1.1)));
    p.v.y -= (soft ? 2.1 : streak ? 5.2 : 9.8) * dt;
    p.m.position.addScaledVector(p.v, dt);
    if (p.m.position.y < 0 || p.m.position.dot(p.normal) < p.plane - .001) {
        p.life = 0;
        p.m.visible = false;
    } else if (streak) {
        const width = radius * (p.kind === 'energy' ? .46 : .32);
        p.m.quaternion.setFromUnitVectors(UP, dir.copy(p.v).normalize());
        p.m.scale.set(width, radius * Math.min(4.7, .6 + .89 * p.v.length()), width);
    } else {
        p.m.rotation.z += p.spin * dt;
        p.m.rotation.x += p.spin * dt * .63;
        p.m.scale.set(radius * (soft ? .55 : .76), radius * (p.kind === 'splinter' ? 1.96 : .82), radius * .48);
    }
}

const floorNormal = [0, 1, 0], floorOrigin = [0, 0, 0];

export class Effects {
    constructor(scene) {
        this.localPellets = [];
        this.localTraces = [];
        this.remoteTraces = [];
        this.shakeEvents = [];
        this.scene = scene;
        this.cursor = 0;
        this.beamDirection = new THREE.Vector3();
        this.beamGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
        this.pc = 0;
        this.dc = 0;
        this.tracers = Array.from({ length: 32 }, () => {
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
            const m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffdb91, transparent: true, opacity: .85 }));
            m.frustumCulled = false;
            m.visible = false;
            scene.add(m);
            const halo = new THREE.Mesh(this.beamGeo, new THREE.MeshBasicMaterial({ color: 0x39dfff, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
            halo.visible = false;
            scene.add(halo);
            return { m, halo, life: 0 };
        });
        const geo = new THREE.BoxGeometry(.035, .035, .035);
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.sparkColor = new THREE.Color(0xffc675);
        this.woodChipColor = new THREE.Color(0xc19a68);
        this.metalSparkColor = new THREE.Color(0xffe2ab);
        this.stoneChipColor = new THREE.Color(0xb2aaa1);
        this.impactColors = new Map([[0xffc675, this.sparkColor], [0xc19a68, this.woodChipColor], [0xffe2ab, this.metalSparkColor], [0xb2aaa1, this.stoneChipColor], [0xd9b77c, new THREE.Color(0xd9b77c)], [0xdcecf5, new THREE.Color(0xdcecf5)]]);
        this.fragmentAxis = new THREE.Vector3();
        this.energyColor = new THREE.Color(0x78edff).multiplyScalar(1.4);
        this.particles = Array.from({ length: 96 }, () => {
            const m = new THREE.Object3D();
            m.visible = false;
            return { m, life: 0, v: new THREE.Vector3(), normal: new THREE.Vector3(), duration: 0, plane: 0, size: 1, spin: 0, kind: null };
        });
        this.decals = Array.from({ length: 48 }, () => {
            const m = new THREE.Object3D();
            m.visible = false;
            return { m, life: 0, anchor: null, offset: new THREE.Vector3() };
        });
        this.particleBatch = new THREE.InstancedMesh(geo, mat, this.particles.length);
        const decals = makeDecalBatch(THREE, this.decals.length);
        this.decalBatch = decals.batch;
        this.decalTiles = decals.tiles;
        for (const batch of [this.particleBatch, this.decalBatch]) {
            batch.count = 0;
            batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            batch.frustumCulled = false;
            scene.add(batch);
        }
        this.limit = 6;
        this.blasts = Array.from({ length: 6 }, () => {
            const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb552, transparent: true, opacity: .4, depthWrite: false }));
            m.visible = false;
            scene.add(m);
            return { m, life: 0, radius: 1 };
        });
        this.bc = 0;
        const rocketGeo = new THREE.CapsuleGeometry(.0495, .198, 4, 8), rocketMat = new THREE.MeshBasicMaterial({ color: 0xffdc85 });
        const ringGeo = new THREE.RingGeometry(.92, 1, 40), tailGeo = new THREE.ConeGeometry(.065, .38, 8), tailMat = new THREE.MeshBasicMaterial({ color: 0xffb65e, transparent: true, opacity: .75, depthWrite: false });
        this.rockets = Array.from({ length: 12 }, () => {
            const m = new THREE.Mesh(rocketGeo, rocketMat);
            const tail = new THREE.Mesh(tailGeo, tailMat);
            tail.rotation.x = Math.PI;
            tail.position.y = -.27;
            m.add(tail);
            m.visible = false;
            scene.add(m);
            return { m, id: null, life: 0, target: new THREE.Vector3(), offset: new THREE.Vector3(), next: new THREE.Vector3(), lastTrail: new THREE.Vector3(), dir: new THREE.Vector3(), smokeClock: 0 };
        });
        this.rings = Array.from({ length: 6 }, () => {
            const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
            m.visible = false;
            scene.add(m);
            return { m, life: 0, radius: 1 };
        });
        this.rc = 0;
        this.ringCursor = 0;
        const puff = smokeTexture();
        this.smoke = Array.from({ length: 24 }, (_, i) => {
            const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, rotation: i * 2.4,
                color: 0x545052, transparent: true, opacity: 0, depthWrite: false }));
            m.visible = false;
            scene.add(m);
            return { m, life: 0, v: new THREE.Vector3(), duration: 1 };
        });
        this.blastLight = new THREE.PointLight(0xffb76a, 0, 12, 2);
        this.blastLight.castShadow = false;
        scene.add(this.blastLight);
        this.lightLife = 0;
        this.flashes = Array.from({ length: 4 }, () => {
            const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshBasicMaterial({ color: 0xffefb1, transparent: true, depthWrite: false, opacity: 0 }));
            m.visible = false;
            scene.add(m);
            return { m, life: 0 };
        });
    }
    setBloomMode(mode) {
        const next = bloomMode(mode);
        if (next === this.glowMode)
            return;
        this.glowMode = next;
        if (next === 'local' && !this.localGlowTexture) {
            this.localGlowTexture = glowTexture(THREE);
            for (const f of this.flashes) {
                f.glow = glowSprite(THREE, this.localGlowTexture, 0xffb45c);
                this.scene.add(f.glow);
            }
        }
        for (const f of this.flashes)
            if (f.glow)
                f.glow.visible = false;
        for (const t of this.tracers) {
            if (t.halo.visible) {
                t.halo.scale.x = t.halo.scale.z = next === 'local' ? .038 : next === 'full' ? .025 : .012;
            }
        }
    }
    updateLocalGlow() {
        if (this.glowMode !== 'local')
            return;
        for (const f of this.flashes) {
            const g = f.glow;
            if (!g)
                continue;
            g.visible = f.life > 0 && f.m.visible;
            if (g.visible) {
                g.position.copy(f.m.position);
                const size = Math.min(7, Math.max(.10, f.m.scale.x * 4.5));
                g.scale.set(size, size, 1);
                g.material.opacity = Math.min(.65, Math.max(0, f.life / .14) * .65);
            }
        }
    }
    reset() {
        this.localPellets.length = 0;
        this.localTraces.length = 0;
        this.remoteTraces.length = 0;
        this.shakeEvents.length = 0;
        this.lightLife = 0;
        this.blastLight.intensity = 0;
        for (const a of [...this.tracers, ...this.particles, ...this.decals, ...this.blasts, ...this.rockets, ...this.rings, ...this.smoke, ...this.flashes]) {
            a.life = 0;
            a.m.visible = false;
            if (a.halo)
                a.halo.visible = false;
            if (a.glow)
                a.glow.visible = false;
            if ('id' in a)
                a.id = null;
        }
        this.flush();
    }
    clearRockets(owner) {
        for (const r of this.rockets)
            if (owner === 'player' ? typeof r.id === 'number' : String(r.id).startsWith(owner)) {
                r.id = null;
                r.life = 0;
                r.m.visible = false;
            }
    }
    queueLocalPellets(points) {
        this.localPellets.push(...points);
        if (this.localPellets.length > 27)
            this.localPellets.splice(0, this.localPellets.length - 27);
    }
    trace(start, end, laser = false, local = false) {
        const t = this.tracers[this.cursor++ % this.tracers.length], attr = t.m.geometry.attributes.position;
        attr.array.set(start, 0);
        attr.array.set(end, 3);
        attr.needsUpdate = true;
        const dx = end[0] - start[0], dy = end[1] - start[1], dz = end[2] - start[2], length = Math.hypot(dx, dy, dz);
        t.duration = laser ? .16 : local ? .055 : .075;
        t.life = length > .12 ? t.duration : 0;
        t.m.visible = t.life > 0;
        t.localFrame = false;
        t.m.material.opacity = .85;
        t.m.material.color.setHex(laser ? 0xd0ffff : 0xffdb91);
        if (laser)
            t.m.material.color.multiplyScalar(3);
        t.halo.visible = laser && t.m.visible;
        if (t.halo.visible) {
            t.halo.material.opacity = .40;
            t.halo.material.color.setHex(0x39dfff).multiplyScalar(2);
            t.halo.position.set((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2);
            const width = this.glowMode === 'local' ? .038 : this.glowMode === 'full' ? .025 : .012;
            t.halo.scale.set(width, length, width);
            t.halo.quaternion.setFromUnitVectors(UP, this.beamDirection.set(dx / length, dy / length, dz / length));
        }
    }
    flushLocalPellets(muzzle, weaponId) {
        for (const point of this.localPellets)
            if (muzzle)
                this.trace(muzzle, point, false, true);
        this.localPellets.length = 0;
        for (const t of this.localTraces)
            this.trace((!weaponId || weaponId === t.weapon ? muzzle : null) ?? t.origin, t.point, t.laser, true);
        this.localTraces.length = 0;
    }
    flushRemoteTraces(visuals) {
        for (const t of this.remoteTraces) {
            const muzzle = t.actor?.arsenal?.weapon?.id === t.weapon ? visuals?.muzzle(t.actor) : null;
            this.trace(muzzle ?? t.origin, t.point, t.laser);
        }
        this.remoteTraces.length = 0;
    }
    shot(e) {
        if (!e.pellet && e.confirmedImpacts)
            for (const point of e.confirmedImpacts.slice(0, 3))
                this.targetSpark(point);
        if (e.pelletHits) {
            if (e.localShot && !e.skipTracer)
                this.queueLocalPellets(e.pelletHits.map(ray => ray.hit.point));
            for (const ray of e.pelletHits)
                this.shot({ ...e, ...ray, pelletHits: null, pellet: true, skipTracer: e.skipTracer || e.localShot });
            return;
        }
        if (e.type === 'launch') {
            const r = this.rockets.find(r => r.id === null) || this.rockets[this.rc++ % this.rockets.length];
            r.id = e.projectileId;
            r.life = 3;
            r.target.set(...e.origin);
            r.m.position.copy(r.target);
            r.lastTrail.copy(r.target);
            r.offset.set(0, 0, 0);
            r.dir.set(...e.direction);
            r.m.quaternion.setFromUnitVectors(UP, r.dir);
            r.localMuzzle = !!e.localShot;
            r.smokeClock = 0;
            r.m.visible = true;
            return;
        }
        if (e.type === 'flight') {
            const r = this.rockets.find(r => r.id === e.projectileId);
            if (r) {
                r.life = 3;
                r.target.set(...e.hit.point);
                r.m.visible = true;
            }
            return;
        }
        if (e.type === 'impact') {
            const r = this.rockets.find(r => r.id === e.projectileId);
            if (r) {
                r.id = null;
                r.m.visible = false;
            }
            const b = this.blasts[this.bc++ % this.blasts.length];
            b.life = .32;
            b.radius = e.weapon.blast;
            const n = e.hit.normal || [0, 1, 0], center = e.hit.point.map((v, i) => v + n[i] * .025);
            b.m.position.set(...center);
            b.m.scale.setScalar(b.radius * .04);
            b.m.visible = true;
            b.m.material.color.setHex(0xfff1a6);
            this.lightLife = .20;
            this.blastLight.position.set(...center);
            this.blastLight.distance = b.radius * 1.8;
            this.blastLight.intensity = 95;
            this.shakeEvents.push({ point: center, radius: b.radius, age: 0 });
            if (this.shakeEvents.length > 6)
                this.shakeEvents.shift();
            const flash = this.flashes.find(f => f.life <= 0) || this.flashes[0];
            flash.life = .14;
            flash.size = e.weapon.blast / 5.4;
            flash.m.position.set(...center);
            flash.m.visible = true;
            flash.m.scale.setScalar(.3 * flash.size);
            flash.m.material.opacity = 1;
            flash.m.material.color.setHex(0xffefb1).multiplyScalar(3);
            for (let j = 0; j < Math.min(8, this.limit + 2); j++) {
                const s = this.smoke.find(p => p.life <= 0) || this.smoke[j];
                s.small = false;
                s.trail = false;
                s.m.material.color.setHex(0x545052);
                s.size = e.weapon.blast / 5.4;
                s.duration = 1 + Math.random() * .55;
                s.life = s.duration;
                s.m.position.set(...center);
                s.m.visible = true;
                s.m.scale.setScalar(.15);
                s.m.material.opacity = .32;
                s.v.set((Math.random() - .5) * 2, .7 + Math.random() * 1.8, (Math.random() - .5) * 2);
            }
            const ring = this.rings[this.ringCursor++ % this.rings.length];
            ring.life = .42;
            ring.radius = e.weapon.blast;
            ring.m.position.set(...center);
            ring.m.quaternion.setFromUnitVectors(DECAL_NORMAL, normalVector.set(...n).normalize());
            ring.m.scale.setScalar(ring.radius * .04);
            ring.m.visible = true;
            for (let j = 0; j < this.limit * 2; j++) {
                const p = this.particles[this.pc++ % this.particles.length];
                p.color = this.sparkColor;
                p.m.scale.setScalar(1);
                p.life = .22 + Math.random() * .35;
                p.m.position.set(...center);
                p.v.set((Math.random() - .5) * 10 + n[0] * 4, Math.random() * 5 + n[1] * 3, (Math.random() - .5) * 10 + n[2] * 4);
                launchFragment(p, j % 3 ? 'spark' : 'chip', j % 3 ? 1 : 1.6, n, center);
            }
            return;
        }
        if (e.weapon.kind === 'knife')
            return;
        const { origin, direction, hit } = e;
        for (const p of hit.penetrations || []) {
            this.penetrationMark(p.entry, p.normal, false, p.material);
            this.penetrationMark(p.exit, p.exitNormal, true, p.material);
        }
        if (!e.skipTracer) {
            const laser = e.weapon.id === 'laser';
            if (e.localShot && !e.pellet) {
                this.localTraces.push({ origin, point: hit.point, laser, weapon: e.weapon.id });
                if (this.localTraces.length > 32)
                    this.localTraces.shift();
            }
            else {
                const start = e.visualOrigin ?? origin.map((v, i) => v + direction[i] * .65);
                if (e.visualActor) {
                    this.remoteTraces.push({ actor: e.visualActor, weapon: e.weapon.id, origin: start, point: hit.point, laser });
                    if (this.remoteTraces.length > 64)
                        this.remoteTraces.shift();
                }
                else
                    this.trace(start, hit.point, laser, false);
            }
        }
        if (!hit.world && !hit.target)
            return;
        const normal = impactNormal(hit.normal, direction), style = impactStyle(hit);
        if (!hit.world && hit.target?.hpBar && hit.target.hp > 0 && hit.part) {
            const a = hit.target, p = hit.part, dx = hit.point[0] - a.x - p.x, dy = hit.point[1] - a.y - p.y, dz = hit.point[2] - a.z - p.z;
            const ex = Math.abs(Math.abs(dx) - p.w / 2), ey = Math.abs(Math.abs(dy) - p.h / 2), ez = Math.abs(Math.abs(dz) - p.d / 2);
            normalVector.set(ex <= ey && ex <= ez ? Math.sign(dx) : 0, ey < ex && ey <= ez ? Math.sign(dy) : 0, ez < ex && ez < ey ? Math.sign(dz) : 0);
            const d = this.markSurface(hit.point, normalVector.toArray(), decalDiameter(e.weapon.kind), 'target');
            if (p.zone === 'torso' && normalVector.z !== 0 && Math.abs(dx) <= .14 && Math.abs(hit.point[1] - a.y - 1.17) <= .095)
                d.m.position.z = a.z + normalVector.z * .1755;
            d.anchor = a;
            d.offset.copy(d.m.position).sub(a.mesh.position);
        }
        if (hit.world && e.weapon.id === 'laser') {
            const flash = this.flashes.find(f => f.life <= 0) || this.flashes[0];
            flash.life = .14;
            flash.size = .15;
            flash.m.position.set(...hit.point);
            flash.m.visible = true;
            flash.m.scale.setScalar(.045);
            flash.m.material.opacity = 1;
            flash.m.material.color.setHex(0x64eaff).multiplyScalar(2.5);
        }
        if (hit.world) {
            this.markSurface(hit.point, normal, decalDiameter(e.weapon.kind) * (e.weapon.id === 'laser' ? .68 : .86), e.weapon.id === 'laser' ? 'laser' : hit.material);
            if (!e.pellet && this.limit >= 4) {
                const s = this.smoke.find(p => p.life <= 0);
                if (s) {
                    s.duration = style.life * 1.65;
                    s.life = s.duration;
                    s.m.position.set(hit.point[0] + normal[0] * .045, hit.point[1] + normal[1] * .045,
                        hit.point[2] + normal[2] * .045);
                    s.m.visible = true;
                    s.m.scale.setScalar(.045);
                    s.puffAlpha = style.puffAlpha;
                    s.m.material.opacity = s.puffAlpha;
                    s.v.set(normal[0] * .38, .25 + normal[1] * .38, normal[2] * .38);
                    s.small = true;
                    s.trail = false;
                    s.m.material.color.setHex(style.puff);
                }
            }
        }
        // Confirmed target hits already emitted a small burst, even for multiple pellets.
        if (!hit.world && e.confirmedImpacts?.length) return;
        const energy = e.weapon.id === 'laser';
        const kind = energy ? 'energy' : style.kind;
        const count = e.pellet ? Math.min(2, this.limit) : hit.world ? this.limit : Math.min(3, this.limit);
        const dot = direction[0] * normal[0] + direction[1] * normal[1] + direction[2] * normal[2];
        const glance = kind === 'spark' || energy ? .78 : .22;
        for (let i = 0; i < count; i++) {
            const p = this.particles[this.pc++ % this.particles.length];
            p.color = energy ? this.energyColor : this.impactColors.get(style.color) ?? this.sparkColor;
            p.life = (energy ? .125 : style.life) * (.78 + Math.random() * .56);
            p.m.position.set(hit.point[0] + normal[0] * .026, hit.point[1] + normal[1] * .026,
                hit.point[2] + normal[2] * .026);
            const speed = style.speed * (.61 + .57 * Math.random());
            const outward = .55 - dot * glance;
            p.v.set(direction[0] * glance + normal[0] * outward + Math.random() - .5,
                direction[1] * glance + normal[1] * outward + Math.random() - .26,
                direction[2] * glance + normal[2] * outward + Math.random() - .5).multiplyScalar(speed);
            launchFragment(p, kind, style.size, normal, hit.point);
        }
    }
    markSurface(point, n, size, material) {
        const d = this.decals[this.dc++ % this.decals.length];
        d.m.position.set(point[0] + n[0] * .0015, point[1] + n[1] * .0015, point[2] + n[2] * .0015);
        d.m.quaternion.setFromUnitVectors(DECAL_NORMAL, normalVector.set(n[0], n[1], n[2]));
        decalRoll.setFromAxisAngle(DECAL_NORMAL, Math.random() * Math.PI * 2);
        d.m.quaternion.multiply(decalRoll);
        d.m.scale.setScalar(size * (.9 + Math.random() * .2));
        d.tile = decalIndex(material, this.dc);
        d.anchor = null;
        d.life = 10;
        d.m.visible = true;
        return d;
    }
    penetrationMark(point, normal, exit, material) {
        const n = impactNormal(normal);
        this.markSurface(point, n, exit ? .125 : .10, material);
        for (let i = 0; i < Math.min(exit ? 4 : 2, this.limit); i++) {
            const p = this.particles[this.pc++ % this.particles.length];
            const style = impactStyle({ world: true, material });
            p.color = this.impactColors.get(style.color) ?? this.stoneChipColor;
            p.life = style.life * (exit ? 1.15 : .79);
            p.m.position.set(point[0] + n[0] * .023, point[1] + n[1] * .023, point[2] + n[2] * .023);
            const speed = style.speed * (exit ? 1.12 : .61);
            p.v.set(n[0] * speed + Math.random() * 2 - 1, n[1] * speed + Math.random() * 2 - 1,
                n[2] * speed + Math.random() * 2 - 1);
            launchFragment(p, style.kind, style.size * (exit ? 1.15 : .85), n, point);
        }
    }
    targetSpark(point) {
        for (let i = 0; i < Math.min(3, this.limit); i++) {
            const p = this.particles[this.pc++ % this.particles.length];
            p.color = this.sparkColor;
            p.life = .10 + i * .025;
            p.m.position.set(...point);
            p.m.scale.setScalar(i === 0 ? 2 : 1.25);
            p.v.set((Math.random() - .5) * 1.8, .5 + Math.random(), (Math.random() - .5) * 1.8);
            launchFragment(p, 'spark', i === 0 ? 1.2 : .88, floorNormal, floorOrigin);
        }
    }
    flush() {
        let n = 0;
        for (const p of this.particles)
            if (p.m.visible) {
                p.m.updateMatrix();
                this.particleBatch.setMatrixAt(n, p.m.matrix);
                this.particleBatch.setColorAt(n, p.color || this.sparkColor);
                n++;
            }
        this.particleBatch.count = n;
        if (n) {
            this.particleBatch.instanceMatrix.needsUpdate = true;
            this.particleBatch.instanceColor.needsUpdate = true;
        }
        n = 0;
        for (const d of this.decals)
            if (d.m.visible) {
                d.m.updateMatrix();
                this.decalBatch.setMatrixAt(n, d.m.matrix);
                this.decalTiles.setXYZ(n, d.tile % ATLAS_COLUMNS, ATLAS_ROWS - 1 - Math.floor(d.tile / ATLAS_COLUMNS), Math.min(1, d.life / .9));
                n++;
            }
        this.decalBatch.count = n;
        if (n) {
            this.decalBatch.instanceMatrix.needsUpdate = true;
            this.decalTiles.needsUpdate = true;
        }
    }
    // Cosmetic convergence only: never move the authoritative collision origin.
    alignLocalRocket(muzzle) {
        for (const r of this.rockets)
            if (r.id !== null && r.localMuzzle) {
                r.localMuzzle = false;
                if (muzzle) {
                    r.offset.set(...muzzle).sub(r.target);
                    if (r.offset.length() < 3) {
                        r.m.position.set(...muzzle);
                        r.lastTrail.copy(r.m.position);
                    }
                    else
                        r.offset.set(0, 0, 0);
                }
            }
    }
    cameraShake(p, dt, reduced = false) {
        let x = 0, y = 0;
        for (const a of this.shakeEvents) {
            a.age += dt;
            const d = Math.hypot(p.x - a.point[0], p.y + (p.height ?? 1.72) - .12 - a.point[1], p.z - a.point[2]), f = Math.max(0, 1 - d / (a.radius * 2.2)) * Math.max(0, 1 - a.age / .30) ** 2;
            if (!reduced) {
                x += Math.sin(a.age * 87) * f * .012;
                y += Math.cos(a.age * 107) * f * .015;
            }
        }
        this.shakeEvents = this.shakeEvents.filter(a => a.age < .30);
        return { x: Math.max(-.018, Math.min(.018, x)), y: Math.max(-.022, Math.min(.022, y)) };
    }
    tick(dt) {
        this.lightLife = Math.max(0, this.lightLife - dt);
        this.blastLight.intensity = 95 * (this.lightLife / .20) ** 2;
        for (const s of this.smoke)
            if (s.life > 0) {
                s.life -= dt;
                s.m.visible = s.life > 0;
                s.v.multiplyScalar(Math.exp(-dt * (s.trail ? .7 : 1.55)));
                s.m.position.addScaledVector(s.v, dt);
                s.m.material.rotation += dt * .42;
                s.m.scale.setScalar(s.trail ? .16 + .58 * (1 - s.life / s.duration) : s.small ? .14 + .48 * (1 - s.life / s.duration) : (.55 + 2.8 * (1 - s.life / s.duration)) * (s.size ?? 1));
                s.m.material.opacity = (s.trail ? .22 : s.small ? (s.puffAlpha ?? .13) : .32) * Math.max(0, s.life / s.duration);
            }
        for (const f of this.flashes)
            if (f.life > 0) {
                f.life -= dt;
                f.m.visible = f.life > 0;
                f.m.scale.setScalar((.3 + 1.6 * (1 - f.life / .14)) * (f.size ?? 1));
                f.m.material.opacity = Math.max(0, f.life / .14);
            }
        for (const r of this.rockets)
            if (r.id !== null) {
                r.life -= dt;
                if (r.life <= 0) {
                    r.id = null;
                    r.m.visible = false;
                    continue;
                }
                r.offset.multiplyScalar(Math.exp(-dt * 19));
                const next = r.next.copy(r.target).add(r.offset);
                r.m.position.lerp(next, 1 - Math.exp(-dt * 65));
                r.smokeClock += dt;
                const gap = r.lastTrail.distanceTo(r.m.position);
                if (gap > .12 && r.smokeClock >= .025) {
                    const count = Math.min(3, Math.max(1, Math.ceil(gap / .42)));
                    for (let j = 1; j <= count; j++) {
                        const s = this.smoke.find(p => p.life <= 0);
                        if (!s)
                            break;
                        s.trail = true;
                        s.small = false;
                        s.duration = .44;
                        s.life = s.duration;
                        s.m.position.copy(r.lastTrail).lerp(r.m.position, j / count);
                        s.m.visible = true;
                        s.m.scale.setScalar(.065);
                        s.m.material.color.setHex(0x9c9995);
                        s.m.material.opacity = .22;
                        s.v.set(0, .32, 0);
                    }
                    r.lastTrail.copy(r.m.position);
                    r.smokeClock = 0;
                }
            }
        for (const r of this.rings)
            if (r.life > 0) {
                r.life -= dt;
                r.m.visible = r.life > 0;
                const v = blastVisual(r.radius, r.life, .42);
                r.m.scale.setScalar(v.radius);
                r.m.material.opacity = v.opacity * .85;
            }
        for (const b of this.blasts)
            if (b.life > 0) {
                b.life -= dt;
                b.m.visible = b.life > 0;
                const v = blastVisual(b.radius, b.life, .32);
                b.m.scale.setScalar(v.radius);
                b.m.material.opacity = v.opacity * .54;
                const t = 1 - b.life / .32;
                b.m.material.color.setHex(t < .22 ? 0xffe396 : t < .55 ? 0xff9a36 : 0xb64e22);
            }
        for (const t of this.tracers)
            if (t.life > 0) {
                t.life -= dt;
                t.m.visible = t.life > 0;
                t.m.material.opacity = Math.max(0, t.life / (t.duration || .075)) * .85;
                if (t.halo.visible) {
                    t.halo.visible = t.life > 0;
                    t.halo.material.opacity = Math.max(0, t.life / t.duration) * .40;
                }
            }
        for (const p of this.particles)
            if (p.life > 0) advanceFragment(p, dt, this.fragmentAxis);
        for (const d of this.decals)
            if (d.life > 0) {
                d.life -= dt;
                if (d.anchor) {
                    if (d.anchor.hp <= 0)
                        d.life = 0;
                    else
                        d.m.position.copy(d.anchor.mesh.position).add(d.offset);
                }
                d.m.visible = d.life > 0;
            }
    }
}
