import { actorPixels, modelDetail, FULL } from '../models/model-detail.js';
import { OperatorMotion, fallProgress, refineHandling, smoothPhase } from '../models/vanguard-motion.js';
import { OperatorBatch } from '../models/operator-batch.js';
import { modelKey, OPERATOR_ARM, OPERATOR_CAPACITY, uniformColor } from '../models/contract.js';
import * as THREE from '/vendor/three.module.js';
import { bloomMode, glowTexture, glowSprite } from '../engine/bloom-mode.js';
import { bevelBox } from '../engine/forms.js';
import { actorColor } from './solo.js';
import { choreography, createChoreography } from '../weapons/choreography.js';
import { legPose, LEG, ANKLE, HIP_X } from './leg-pose.js';
import { motionPose } from './character-pose.js';
import { solveTwoBone } from '../weapons/visual-ik.js';
import { WorldArsenalBatch } from '../models/world-arsenal-batch.js';
import { WORLD_BINDINGS, WORLD_WEAPONS } from '../weapons/world-model.js';
// The roster owns two rigid skin layers and the instanced equipment batches.
const MAX_PARTS = OPERATOR_CAPACITY, color = new THREE.Color(), delta = new THREE.Vector3(), mid = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
const segX = new THREE.Vector3(), segY = new THREE.Vector3(), segZ = new THREE.Vector3(), handPalm = new THREE.Vector3(), handDir = new THREE.Vector3();
const WORLD_STANCE = Object.freeze({
    revolver: { aim: [.092,.114,-.295], rot: [0,.035,0], right: [.015,-.062,.022], left: [-.018,-.066,-.018], poleX: .22, poleZ: .12, palmL: [.92,.34,-.18] },
    m4a1:     { aim: [.145,.113,-.254], rot: [0,.082,0], right: [.018,-.062,.02], left: [-.022,-.034,-.355], poleX: .25, poleZ: .14, palmL: [.62,.78,-.1] },
    pistol:   { aim: [.092, .114, -.295], rot: [0, .035, 0], right: [.015, -.062, .022], left: [-.018, -.066, -.018], poleX: .22, poleZ: .12, palmL: [.92, .34, -.18] },
    smg:      { aim: [.14, .115, -.262], rot: [0, .075, 0], right: [.018, -.062, .02], left: [-.022, -.03, -.285], poleX: .24, poleZ: .14, palmL: [.64, .76, -.1] },
    rifle:    { aim: [.145, .113, -.254], rot: [0, .082, 0], right: [.018, -.062, .02], left: [-.022, -.034, -.355], poleX: .25, poleZ: .14, palmL: [.62, .78, -.1] },
    laser:    { aim: [.145, .113, -.254], rot: [0, .082, 0], right: [.018, -.062, .02], left: [-.022, -.03, -.355], poleX: .25, poleZ: .14, palmL: [.62, .78, -.1] },
    shotgun:  { aim: [.145, .113, -.24], rot: [0, .088, 0], right: [.018, -.062, .02], left: [-.02, -.046, -.425], poleX: .25, poleZ: .14, palmL: [.6, .8, -.08] },
    sniper:   { aim: [.145, .115, -.248], rot: [0, .082, 0], right: [.018, -.062, .02], left: [-.022, -.042, -.365], poleX: .25, poleZ: .14, palmL: [.62, .78, -.1] },
    lmg:      { aim: [.15, .108, -.244], rot: [0, .08, 0], right: [.02, -.062, .02], left: [-.026, -.05, -.395], poleX: .27, poleZ: .14, palmL: [.62, .78, -.1] },
    launcher: { aim: [.158, .146, -.208], rot: [0, .062, 0], right: [.02, -.068, .02], left: [-.018, -.086, -.385], poleX: .28, poleZ: .15, palmL: [.88, .46, -.1] },
    knife:    { aim: [.158, .052, -.272], rot: [.12, .24, -.15], right: [.01, -.01, -.014], left: [-.152, .012, -.242], guard: true, poleX: .24, poleZ: .14, palmL: [.86, .25, .44] }
});
function basisQuaternion(q, xx, xy, xz, yx, yy, yz, zx, zy, zz) {
    const tr = xx + yy + zz;
    if (tr > 0) {
        const s = 2 * Math.sqrt(tr + 1);
        return q.set((yz - zy) / s, (zx - xz) / s, (xy - yx) / s, .25 * s).normalize();
    }
    if (xx > yy && xx > zz) {
        const s = 2 * Math.sqrt(1 + xx - yy - zz);
        return q.set(.25 * s, (yx + xy) / s, (zx + xz) / s, (yz - zy) / s).normalize();
    }
    if (yy > zz) {
        const s = 2 * Math.sqrt(1 + yy - xx - zz);
        return q.set((yx + xy) / s, .25 * s, (zy + yz) / s, (zx - xz) / s).normalize();
    }
    const s = 2 * Math.sqrt(1 + zz - xx - yy);
    return q.set((zx + xz) / s, (zy + yz) / s, .25 * s, (xy - yx) / s).normalize();
}
function orientedSegment(node, a, b, pole) {
    segY.subVectors(b, a);
    const len = segY.length();
    node.position.copy(mid.addVectors(a, b).multiplyScalar(.5));
    if (len < 1e-6) {
        node.quaternion.set(0, 0, 0, 1);
        return;
    }
    segY.multiplyScalar(1 / len);
    segX.set(pole.y * segY.z - pole.z * segY.y, pole.z * segY.x - pole.x * segY.z, pole.x * segY.y - pole.y * segY.x);
    let xLen = segX.length();
    if (xLen < 1e-5) {
        segX.set(segY.z, 0, -segY.x);
        xLen = segX.length();
        if (xLen < 1e-5) {
            segX.set(1, 0, 0);
            xLen = 1;
        }
    }
    segX.multiplyScalar(1 / xLen);
    segZ.set(segX.y * segY.z - segX.z * segY.y, segX.z * segY.x - segX.x * segY.z, segX.x * segY.y - segX.y * segY.x);
    basisQuaternion(node.quaternion, segX.x, segX.y, segX.z, segY.x, segY.y, segY.z, segZ.x, segZ.y, segZ.z);
}
function orientHand(arm, aimQuat, shellQuat, stance, handBlend) {
    arm.hand.position.copy(arm.end);
    segY.subVectors(arm.end, arm.elbow);
    const len = segY.length();
    if (len < 1e-6) {
        arm.hand.quaternion.copy(aimQuat);
        return;
    }
    segY.multiplyScalar(1 / len);
    const frame = stance.guard && arm.sign === -1 ? shellQuat : aimQuat;
    handDir.set(0, arm.sign === 1 ? .14 : .04, -.99).applyQuaternion(frame);
    segY.lerp(handDir, .24);
    const yLen = segY.length() || 1;
    segY.multiplyScalar(1 / yLen);
    if (arm.sign === 1) {
        handPalm.set(-.94, .22, -.24).applyQuaternion(aimQuat);
    } else {
        handPalm.set(stance.palmL[0], stance.palmL[1], stance.palmL[2]);
        if (handBlend > 0) handPalm.lerp(handDir.set(.92, .25, -.3), handBlend);
        handPalm.applyQuaternion(frame);
    }
    segX.set(segY.y * handPalm.z - segY.z * handPalm.y, segY.z * handPalm.x - segY.x * handPalm.z, segY.x * handPalm.y - segY.y * handPalm.x);
    let xLen = segX.length();
    if (xLen < 1e-5) {
        segX.set(segY.z, 0, -segY.x);
        xLen = segX.length();
        if (xLen < 1e-5) {
            segX.set(1, 0, 0);
            xLen = 1;
        }
    }
    segX.multiplyScalar(1 / xLen);
    segZ.set(segX.y * segY.z - segX.z * segY.y, segX.z * segY.x - segX.x * segY.z, segX.x * segY.y - segX.y * segY.x);
    basisQuaternion(arm.hand.quaternion, segX.x, segX.y, segX.z, segY.x, segY.y, segY.z, segZ.x, segZ.y, segZ.z);
}
function operatorResources(reference1h) {
    return {
        box: new THREE.BoxGeometry(1, 1, 1),
        weapon: bevelBox(1, 1, 1, .09),
        round: reference1h ? new THREE.CylinderGeometry(.5, .5, 1, 10).rotateX(Math.PI / 2) : null
    };
}
export function operatorPalette(actor) {
    // A stable slot selects trim only. Teams and FFA keep the scoreboard color.
    const slot = actor.colorIndex ?? ((actor.number ?? 0) + 1);
    const variant = Math.abs(slot) % 3;
    const accent = actor.id === 'PREVIEW' && !actor.team && actor.colorIndex == null ? '#ef8b42' : actorColor(actor) || '#ef8b42';
    return {
        accent, variant, shirt: uniformColor(actor.team),
        crown: [0x515e69, 0x5b6976, 0x414e59][variant],
        mask: [0x52606e, 0x394655, 0x586572][variant],
        panel: [0x536171, 0x485662, 0x566371][variant],
        band: [0x334253, accent, 0x9b805e][variant]
    };
}
export class BotVisuals {
    constructor(scene, items, { reference1h = false, reference1i = false, reference1j = false, legacyFall = false, respawnSeconds = 2 } = {}) {
        this.respawnSeconds = respawnSeconds;
        this.legacyFall = legacyFall;
        this.items = items;
        this.scene = scene;
        this.counts = { matte: 0, metal: 0, round: 0, flash: 0, energy: 0 };
        const resources = operatorResources(reference1h);
        this.batches = {};
        const finishes = {
            flash: new THREE.MeshBasicMaterial({ color: 0xffffff }),
            energy: new THREE.MeshBasicMaterial({ color: 0xffffff })
        };
        if (reference1h) {
            finishes.matte = new THREE.MeshStandardMaterial({ roughness: .88, metalness: .02 });
            finishes.metal = new THREE.MeshStandardMaterial({ roughness: .42, metalness: .53 });
            finishes.round = new THREE.MeshStandardMaterial({ roughness: .52, metalness: .38 });
        }
        for (const [name, mat] of Object.entries(finishes)) {
            const geometry = name === 'round' ? resources.round : name === 'energy' ? resources.box : resources.weapon;
            const limit = name === 'flash' ? 1 : reference1h ? MAX_PARTS : WORLD_BINDINGS.laser.parts.length;
            const m = new THREE.InstancedMesh(geometry, mat, Math.max(1, items.length * limit));
            m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            m.frustumCulled = false;
            m.count = 0;
            scene.add(m);
            this.batches[name] = m;
        }
        this.batchEntries = Object.entries(this.batches);
        const shadowCanvas = document.createElement('canvas');
        shadowCanvas.width = shadowCanvas.height = 64;
        const sc = shadowCanvas.getContext('2d'), grad = sc.createRadialGradient(32, 32, 2, 32, 32, 31);
        grad.addColorStop(0, 'rgba(0,0,0,.38)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        sc.fillStyle = grad;
        sc.fillRect(0, 0, 64, 64);
        this.shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), Math.max(1, items.length));
        this.shadows.count = 0;
        this.shadows.frustumCulled = false;
        this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.shadowPose = new THREE.Object3D();
        this.shadowPose.rotation.x = -Math.PI / 2;
        scene.add(this.shadows);
        for (const b of items) {
            const root = new THREE.Group(), body = new THREE.Group();
            root.add(body);
            const palette = operatorPalette(b), team = palette.accent;
            const pivot = (parent, x = 0, y = 0, z = 0) => {
                const n = new THREE.Group();
                n.position.set(x, y, z);
                parent.add(n);
                return n;
            };
            const hips = pivot(body), belt = pivot(body);
            const chest = pivot(body), shell = pivot(chest);
            const neck = pivot(body), head = pivot(body), helmet = pivot(head);
            const legs = [];
            for (const sign of [-1, 1]) {
                const hip = pivot(hips, sign * HIP_X, -.06, 0), knee = pivot(hips, sign * HIP_X, -.06 - LEG, 0), ankle = pivot(hips, sign * HIP_X, -.06 - 2 * LEG, 0);
                legs.push({ hip, knee, ankle, sign, pose: {}, target: new THREE.Vector3(), joint: new THREE.Vector3(), end: new THREE.Vector3(), pole: new THREE.Vector3(0, 0, -1) });
            }
            const aim = pivot(chest, .15, .12, -.16), gun = pivot(aim);
            const weapons = {}, weaponGroups = {};
            for (const [kind, spec] of Object.entries(WORLD_WEAPONS)) {
                const group = new THREE.Group();
                weaponGroups[kind] = group;
                const binding = WORLD_BINDINGS[kind];
                const pieces = reference1h ? spec.parts : binding.parts;
                weapons[kind] = pieces.map(d => {
                    const node = new THREE.Object3D();
                    node.position.set(d.x, d.y, d.z);
                    node.rotation.x = d.rx;
                    if (reference1h || d.finish === 'energy') node.scale.set(d.w, d.h, d.d);
                    group.add(node);
                    return { node, ...d };
                });
                if (binding.lower) weapons[kind].lower = weapons[kind][pieces.indexOf(binding.lower)];
                weapons[kind].anchor = weapons[kind].find(d => d.move === 'mag' || d.move === 'shell');
                weapons[kind].mechanism = weapons[kind].find(d => d.move === 'slide' || d.move === 'pump');
            }
            const flash = pivot(gun);
            flash.scale.set(.085, .085, .15);
            const flashPiece = { node: flash, c: 0xffda91, finish: 'flash' };
            const arms = [];
            for (const sign of [-1, 1]) {
                const shoulder = new THREE.Vector3(sign * OPERATOR_ARM.shoulderX, OPERATOR_ARM.shoulderY, OPERATOR_ARM.shoulderZ);
                const upper = pivot(chest), lower = pivot(chest), hand = pivot(chest);
                arms.push({ sign, shoulder, upper, lower, hand, grip: new THREE.Vector3(), start: new THREE.Vector3(), elbow: new THREE.Vector3(), end: new THREE.Vector3(), pole: new THREE.Vector3(sign * .49, -1, .08), reachError: 0 });
            }
            const canvas = document.createElement('canvas');
            canvas.width = 192;
            canvas.height = 48;
            const ctx = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
            label.scale.set(1.15, .29, 1);
            scene.add(label);
            const shield = new THREE.Mesh(new THREE.CapsuleGeometry(.47, 1, 3, 10),
                new THREE.MeshBasicMaterial({ transparent: true, opacity: .24, depthWrite: false,
                    color: 0x73eaff, side: THREE.BackSide }));
            shield.name = 'spawn-immunity';
            shield.visible = false;
            scene.add(shield);
            b.visual = { shield, root, body, hips, belt, chest, shell, neck, head, helmet, legs, arms, aim, gun, weapons, weaponGroups, flash, flashPiece, label, ctx, texture, palette, last: '', flashLeft: 0, team, motion: createChoreography(), pose: {}, pelvisPose: {}, magAnchor: new THREE.Vector3(), magTarget: new THREE.Vector3(), magRotation: new THREE.Quaternion(), magEuler: new THREE.Euler(), handTarget: new THREE.Vector3(), mechTarget: new THREE.Vector3() };
            b.visual.movement = reference1j ? null : new OperatorMotion();
            if (Math.max(...Object.values(weapons).map(w => w.length)) > MAX_PARTS)
                throw Error('Limite de peças do personagem excedido');
        }
        this.operators = new OperatorBatch(scene, items, !reference1h && !reference1i);
        this.equipment = reference1h ? null : new WorldArsenalBatch(scene, items, !reference1i);
    }
    muzzle(b) {
        const v = b.visual;
        if (!v || v.poseCurrent === false || !v.kind || v.kind !== modelKey(b.arsenal.weapon))
            return null;
        v.root.updateMatrixWorld(true);
        const spec = WORLD_WEAPONS[v.kind];
        return v.gun.localToWorld(delta.set(...spec.tip)).toArray();
    }
    setBloomMode(mode) {
        const next = bloomMode(mode);
        if (next === this.glowMode)
            return;
        this.glowMode = next;
        if (next === 'local') {
            this.localGlowTexture ??= glowTexture(THREE);
            for (const b of this.items) {
                const v = b.visual;
                if (v.localGlow)
                    continue;
                const flash = glowSprite(THREE, this.localGlowTexture, 0xffad55), energy = glowSprite(THREE, this.localGlowTexture, 0x42eaff);
                this.scene.add(flash, energy);
                v.localGlow = { flash, energy };
            }
        }
        for (const b of this.items)
            if (b.visual.localGlow) {
                b.visual.localGlow.flash.visible = false;
                b.visual.localGlow.energy.visible = false;
            }
    }
    fire(b, w = b.arsenal.weapon) {
        if (b.visual && w.kind !== 'knife') {
            b.visual.flashLeft = .075;
            b.visual.flashWeapon = w.id;
        }
    }
    submit({ node, c, finish }) {
        const counts = this.counts;
        const batch = this.batches[finish], index = counts[finish]++;
        batch.setMatrixAt(index, node.matrixWorld);
        if (finish === 'flash' || finish === 'energy') {
            batch.setColorAt(index, color.set(c).multiplyScalar(finish === 'flash' ? 2.5 : 2));
            return;
        }
        batch.setColorAt(index, color.set(c));
    }
    tick(dt, player = null, bloom = false, camera = null, viewportHeight = 0, previewPixels = 0) {
        if (camera) {
            this.cullFrustum ??= new THREE.Frustum();
            this.cullMatrix ??= new THREE.Matrix4();
            this.cullSphere ??= new THREE.Sphere(new THREE.Vector3(), 2.2);
            this.cullFrustum.setFromProjectionMatrix(this.cullMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        }
        this.setBloomMode(bloom);
        const counts = this.counts;
        counts.matte = counts.metal = counts.round = counts.flash = counts.energy = 0;
        let shadowIndex = 0;
        this.operators.visible.fill(0);
        const levels = this.operators.levels;
        for (let index = 0; index < this.items.length; index++) {
            const b = this.items[index];
            const v = b.visual, dead = b.hp <= 0;
            if (v.localGlow) {
                v.localGlow.flash.visible = false;
                v.localGlow.energy.visible = false;
            }
            v.label.visible = !b.awaitingEntry && !dead && b.connected !== false && (!player || Math.hypot(b.x - player.x, b.z - player.z) < 26);
            v.shield.visible = !dead && b.protect > 0 && b.connected !== false && !b.awaitingEntry;
            if (v.shield.visible) {
                const h = b.height || 1.8;
                v.shield.position.set(b.x, b.y + h / 2, b.z);
                v.shield.scale.y = (h + .18) / 1.94;
                v.shield.material.opacity = .28 + .075 * Math.sin(6 * b.protect);
            }
            const movement = v.movement;
            if (b.awaitingEntry || b.connected === false || (dead && !(b.respawn > 0))) {
                v.poseCurrent = false;
                v.flashLeft = 0;
                movement?.reset();
                levels[index] = FULL;
                continue;
            }
            if (v.gen !== (b.gen ?? b.generation) || (v.dead && !dead)) {
                movement?.reset();
                levels[index] = FULL;
            }
            const pose = motionPose(v, b, dt);
            const directed = dead && movement && !this.legacyFall && (b.fallX || b.fallZ);
            const eased = !dead ? 0 : directed ? smoothPhase(((b.respawnSeconds ?? this.respawnSeconds) - b.respawn) / .78) : movement ? fallProgress(b.respawn, b.respawnSeconds ?? this.respawnSeconds) :
                smoothPhase((2 - b.respawn) / .48);
            if (movement && !movement.settled) movement.update(b, pose, dt, eased);
            const inView = !camera || this.cullFrustum.intersectsSphere(this.cullSphere.set(this.cullSphere.center.set(b.x, b.y + .9, b.z), 2.2));
            v.label.visible &&= inView;
            v.poseCurrent = inView || v.flashLeft > 0;
            if (!v.poseCurrent) {
                v.flashLeft = Math.max(0, v.flashLeft - dt);
                continue;
            }
            if (inView) {
                const pixels = camera ? actorPixels(camera, viewportHeight, b) : previewPixels;
                levels[index] = modelDetail(pixels, levels[index]);
            }
            this.outlineVisible = inView && (!player || Math.hypot(b.x - player.x, b.z - player.z) < 40);
            const { headY, torsoY, neckY, crouch, speed, phase, breath, flinch } = pose;
            if (inView) {
                const center = movement ? -.72 * movement.side * eased : 0;
                if (directed)
                    this.shadowPose.position.set(b.x + .77 * eased * b.fallX, b.y + .025, b.z + .77 * eased * b.fallZ);
                else this.shadowPose.position.set(b.x + center * Math.cos(b.yaw), b.y + .025, b.z - center * Math.sin(b.yaw));
                this.shadowPose.scale.set(1 + .62 * eased, 1 - .24 * eased, 1);
                this.shadowPose.rotation.z = directed ? Math.atan2(-b.fallZ, b.fallX) : b.yaw + (movement?.turnOut ?? 0) * .21;
                this.shadowPose.updateMatrix();
                this.shadows.setMatrixAt(shadowIndex++, this.shadowPose.matrix);
            }
            if (movement?.settled && dead && eased === 1 && v.kind === modelKey(b.arsenal.weapon)) {
                if (!inView) continue;
                this.operators.visible[index] = this.outlineVisible ? 3 : 1;
                for (const part of v.weapons[v.kind]) {
                    if (this.equipment ? part.finish === 'energy' : part.move !== 'shell' || v.motion.shell)
                        this.submit(part);
                }
                continue;
            }
            v.root.position.set(b.x, b.y + (movement ? 0 : .27 * eased), b.z);
            v.body.rotation.order = 'YXZ';
            v.body.rotation.set(0, b.yaw, dead ? (b.number % 2 === 0 ? 1 : -1) * Math.PI * .5 * eased : 0);
            v.chest.position.set(0, torsoY, 0);
            v.neck.position.set(0, neckY, 0);
            v.head.position.set(0, headY, 0);
            const pelvis = v.pelvisPose;
            const strideNorm = movement ? 1 : Math.max(.001, Math.hypot(pose.side, pose.forward));
            if (!movement) {
                legPose(crouch, phase, speed, 1, pelvis);
                v.hips.position.set(0, pelvis.pelvisY, pelvis.pelvisZ);
                v.belt.position.set(0, pelvis.pelvisY + .045, pelvis.pelvisZ * .4);
                v.shell.rotation.set(-Math.min(.11, speed * .014) - crouch * .075 + breath * .016 - flinch * .10, Math.sin(phase) * Math.min(.105, speed * .017), Math.sin(phase) * Math.min(.065, speed * .009) - Math.max(-.09, Math.min(.09, pose.side * .014)));
                v.head.rotation.set(Math.max(-.11, Math.min(.11, (b.pitch ?? 0) * .15 - flinch * .075)), 0, 0);
                v.hips.rotation.y = Math.sin(phase) * Math.min(.06, speed * .009);
            } else {
                movement.pelvis(v, crouch);
                const live = 1 - eased;
                const pitch = Math.max(-1.5, Math.min(1.5, b.pitch ?? 0));
                const tuck = movement.buckle;
                const load = movement.pace;
                // Only the shell and limbs rotate. Keep living head and chest anchors on corePose.
                v.shell.rotation.set((pitch * .105 - load * .151 - crouch * .132 + breath * .021
                    - flinch * .10) * live - movement.dip * 1.3 - .15 * tuck,
                    -movement.turn * .94 + movement.side * .13 * tuck,
                    (-.033 * movement.contact * movement.gait - Math.max(-.103, Math.min(.103, pose.side * .019)))
                        * live + movement.side * .11 * tuck);
                v.head.rotation.set((pitch * .21 - flinch * .08) * live - .16 * tuck,
                    -.24 * movement.turn, movement.side * .11 * eased);
                if (dead) {
                    const sink = (.126 - .071 * crouch) * tuck;
                    v.chest.position.y -= sink;
                    v.head.position.y -= sink;
                    v.neck.position.y -= sink;
                    if (!this.legacyFall) {
                        movement.collapsePose(v, b, b.respawnSeconds ?? this.respawnSeconds, crouch);
                    }
                }
            }
            for (const limb of v.legs) {
                const { hip, knee, ankle, sign } = limb;
                if (movement) {
                    movement.foot(limb, v.hips, crouch, HIP_X, ANKLE);
                } else {
                    const leg = legPose(crouch, phase, speed, sign, limb.pose);
                    limb.target.set(sign * HIP_X - leg.footZ * pose.side / strideNorm, ANKLE + leg.lift - pelvis.pelvisY, leg.footZ * pose.forward / strideNorm - pelvis.pelvisZ);
                    ankle.rotation.set(0, 0, 0);
                }
                solveTwoBone(hip.position, limb.target, limb.pole, LEG, LEG, limb.joint, limb.end);
                knee.position.copy(limb.joint);
                ankle.position.copy(limb.end);
                hip.quaternion.setFromUnitVectors(DOWN, delta.subVectors(knee.position, hip.position).multiplyScalar(1 / LEG));
                knee.quaternion.setFromUnitVectors(DOWN, delta.subVectors(ankle.position, knee.position).multiplyScalar(1 / LEG));
            }
            const a = b.arsenal, w = a.weapon, p = choreography(a, 0, false, v.motion), kind = w.kind, modelKind = modelKey(w), spec = WORLD_WEAPONS[modelKind], knife = kind === 'knife', kick = Math.min(1.5, a.recoil ?? 0), r = p.root, mag = p.mag, mech = p.mechanism;
            if (movement) refineHandling(p, kind);
            if (v.kind !== modelKind) {
                if (v.kind)
                    v.gun.remove(v.weaponGroups[v.kind]);
                v.gun.add(v.weaponGroups[modelKind]);
                v.kind = modelKind;
            }
            // Keep hitbox-aligned chest and head anchors. Only limbs and held prop move.
            const stance = WORLD_STANCE[modelKind] || WORLD_STANCE.rifle;
            const pitchClamped = Math.max(-1.55, Math.min(1.55, b.pitch ?? 0));
            let sway = 0;
            if (!movement) {
                v.aim.position.set(.15 + r[0] * .54, .12 + r[1] * .65, -.16);
                v.aim.rotation.set((b.pitch ?? 0) * .9 + r[3] * .75 - kick * .035 - flinch * .12 + breath * .012, r[4] * .75, r[5] * .8 + Math.sin(phase) * Math.min(.055, speed * .008));
            } else {
                const pitchPull = 1 - Math.cos(pitchClamped);
                const live = 1 - eased;
                sway = movement.gait * movement.contact;
                v.aim.position.set(stance.aim[0] + r[0] * .54 + .021 * sway - .09 * eased,
                    stance.aim[1] + r[1] * .65 - pitchClamped * .018 * live
                        - (.016 * movement.swing * movement.swing * movement.gait * live + movement.dip * .74 + .033 * movement.air + .15 * eased + .014 * crouch * live),
                    stance.aim[2] + .038 * pitchPull * live + .016 * crouch * live);
                const rx = stance.rot[0] + (b.pitch ?? 0) * .9 + r[3] * .75 - kick * .035 - flinch * .12 + breath * .012;
                const ry = stance.rot[1] + r[4] * .75;
                v.aim.rotation.set(rx * live - .23 * eased - .07 * movement.air,
                    ry * live - .22 * movement.turn,
                    (stance.rot[2] + r[5] * .8 - .048 * sway) * live + .22 * movement.side * eased);
            }
            if (dead && movement && !this.legacyFall) {
                const brace = movement.collapse;
                v.aim.position.y += .045 * movement.shock - .113 * brace;
                v.aim.position.z += .038 * brace;
                v.aim.position.x += movement.side * (.077 * brace - .032 * movement.contactPulse);
                v.aim.rotation.x += .19 * movement.shock - .32 * brace + .086 * movement.contactPulse;
                v.aim.rotation.z -= .41 * movement.turnOut;
                if (directed) {
                    // The support hand lets go. Fold the barrel across the chest
                    // on a back fall, or outside the shoulder on a forward fall.
                    const swing = smoothPhase((eased - .23) / .69);
                    const front = Math.abs(movement.downZ);
                    v.aim.rotation.y += (movement.axis.x < 0 ? -1 : 1) * 1.55 * swing * front;
                    v.aim.position.x += (movement.axis.x < 0 ? .25 : .11) * swing * front;
                    v.aim.position.z += (movement.axis.x < 0 ? .14 : -.04) * swing * front;
                    const rest = movement.rest;
                    const x = movement.downZ < 0 ? .34 : movement.downZ > 0 ? .16 : .025;
                    const z = movement.downZ < 0 ? -.025 : -.205;
                    v.aim.position.lerp(v.handTarget.set(x, -.17, z), rest);
                    v.aim.rotation.z *= 1 - rest;
                    v.aim.rotation.y += ((movement.downZ * Math.PI / 2) - v.aim.rotation.y) * rest;
                    v.aim.rotation.x -= .52 * swing * (1 - front);
                }
            }
            v.gun.position.set(0, 0, kick * .045 + r[2] * .6);
            const parts = v.weapons[modelKind], anchor = parts.anchor, mechanism = parts.mechanism;
            v.magEuler.set(mag[3], mag[4], mag[5]);
            v.magRotation.setFromEuler(v.magEuler);
            if (anchor) {
                v.magAnchor.set(anchor.x, anchor.y, anchor.z);
                v.magTarget.copy(v.magAnchor).add(v.handTarget.set(mag[0], mag[1], mag[2]));
            }
            for (const d of parts) {
                const n = d.node;
                n.position.set(d.x, d.y, d.z);
                n.rotation.set(d.rx, 0, 0);
                if (d.move === 'mag' || d.move === 'shell') {
                    n.position.sub(v.magAnchor).applyQuaternion(v.magRotation).add(v.magTarget);
                    n.quaternion.premultiply(v.magRotation);
                }
                else if (d.move === 'slide' || d.move === 'pump') {
                    n.position.x += mech[0];
                    n.position.z += mech[2];
                    n.rotation.z = mech[5];
                }
            }
            v.flash.position.set(spec.tip[0], spec.tip[1], spec.tip[2] - .075);
            v.flashPiece.c = w.id === 'laser' ? 0x79efff : 0xffda91;
            const flashVisible = !dead && !knife && v.flashLeft > 0 && v.flashWeapon === w.id;
            v.flashLeft = dead ? 0 : Math.max(0, v.flashLeft - dt);
            for (const arm of v.arms) {
                const { sign, grip, start, elbow } = arm;
                if (stance.guard && sign === -1) {
                    const live = 1 - eased;
                    grip.set(
                        stance.left[0] - .015 * sway * live,
                        stance.left[1] + pitchClamped * .055 * live - .09 * eased,
                        stance.left[2] - Math.abs(pitchClamped) * .025 * live + .08 * eased
                    ).applyQuaternion(v.shell.quaternion);
                } else {
                    const base = sign === 1 ? stance.right : stance.left;
                    grip.set(base[0], base[1], base[2]);
                    if (sign === -1) {
                        if (kind !== 'launcher' && anchor && p.hand > 0) {
                            v.handTarget.set(...p.grip).applyQuaternion(v.magRotation).add(v.magTarget);
                            grip.lerp(v.handTarget, p.hand);
                        }
                        if (kind === 'shotgun')
                            grip.z += mech[2] * (1 - p.hand);
                        else if (mechanism && p.actionHand > 0)
                            grip.lerp(v.mechTarget.copy(mechanism.node.position).add(v.handTarget.set(-.015, -.025, .015)), p.actionHand);
                    }
                    else if (kind === 'launcher' && anchor && p.hand > 0) {
                        v.handTarget.set(...p.grip).applyQuaternion(v.magRotation).add(v.magTarget);
                        grip.lerp(v.handTarget, p.hand);
                    }
                    else if (mechanism && p.rightHand > 0) {
                        grip.lerp(v.mechTarget.copy(mechanism.node.position).add(v.handTarget.set(.035, -.025, .015)), p.rightHand);
                        const arc = 4 * p.rightHand * (1 - p.rightHand);
                        grip.x += .060 * arc;
                        grip.y -= .028 * arc;
                    }
                    grip.add(v.gun.position).applyQuaternion(v.aim.quaternion).add(v.aim.position);
                }
                start.copy(arm.shoulder).applyQuaternion(v.shell.quaternion);
                if (directed && sign === -1) {
                    const release = smoothPhase((eased - .16) / .66);
                    const x = movement.downX ? -.105 : -.43;
                    grip.lerp(v.handTarget.set(x, -.32 + movement.contactPulse * .07, movement.downX ? -.32 : -.04), release);
                }
                // A small clavicle glide keeps the upper arm seated in the shoulder
                // through long reaches. The wrist target and segment lengths stay fixed.
                const distance = delta.subVectors(grip, start).length();
                const excess = distance - (OPERATOR_ARM.upper + OPERATOR_ARM.lower - .045);
                if (excess > 0) {
                    const glide = Math.min(OPERATOR_ARM.clavicle, excess * excess / (excess + .032));
                    start.add(delta.multiplyScalar(glide / distance));
                }
                const relaxed = directed ? movement.rest : 0;
                arm.pole.set(sign * stance.poleX * (1 - relaxed), -1, stance.poleZ - relaxed * (movement?.downX ? .65 : stance.poleZ));
                arm.reachError = solveTwoBone(start, grip, arm.pole, OPERATOR_ARM.upper, OPERATOR_ARM.lower, elbow, arm.end);
                orientedSegment(arm.upper, start, elbow, arm.pole);
                orientedSegment(arm.lower, elbow, arm.end, arm.pole);
                orientHand(arm, v.aim.quaternion, v.shell.quaternion, stance, sign === -1 ? p.hand : 0);
            }
            v.root.updateMatrixWorld(true);
            if (movement && eased > 0) {
                const low = Math.min(this.operators.lowestY(index), this.equipment?.lowestY(v) ?? Infinity);
                if (Number.isFinite(low)) {
                    v.root.position.y += b.y - low;
                    v.root.updateMatrixWorld(true);
                }
                movement.settled = eased === 1;
            }
            if (!inView)
                continue;
            if (this.glowMode === 'local' && !dead && this.outlineVisible && (flashVisible || w.id === 'laser')) {
                const g = v.localGlow;
                g.flash.visible = flashVisible;
                v.flash.getWorldPosition(g.flash.position);
                g.flash.scale.set(.32, .32, 1);
                g.flash.material.color.setHex(w.id === 'laser' ? 0x45eaff : 0xffad55);
                g.flash.material.opacity = .62;
                g.energy.visible = w.id === 'laser';
                v.gun.localToWorld(g.energy.position.set(0, .045, -.45));
                g.energy.scale.set(.36, .24, 1);
                g.energy.material.opacity = .14;
            }
            this.operators.visible[index] = this.outlineVisible ? 3 : 1;
            if (flashVisible)
                this.submit(v.flashPiece);
            for (const d of parts) {
                if (this.equipment ? d.finish === 'energy' : d.move !== 'shell' || p.shell) this.submit(d);
            }
            v.label.position.set(b.x, b.y + headY + .32, b.z);
            const hp = Math.ceil(b.hp), armor = Math.ceil(b.armor ?? 0);
            if (v.label.visible && (hp !== v.lastHp || armor !== v.lastArmor || b.id !== v.lastId)) {
                v.lastHp = hp;
                v.lastArmor = armor;
                v.lastId = b.id;
                const c = v.ctx;
                c.clearRect(0, 0, 192, 48);
                c.fillStyle = '#191715e8';
                c.fillRect(0, 0, 192, 48);
                c.fillStyle = v.team;
                c.textAlign = 'center';
                c.font = 'bold 17px monospace';
                c.fillText(`${b.id} · ${Math.ceil(b.hp)}`, 96, 21, 180);
                c.fillStyle = '#46514a';
                c.fillRect(6, 30, 180, 10);
                c.fillStyle = v.team;
                c.fillRect(6, 30, 180 * b.hp / 100, 10);
                v.texture.needsUpdate = true;
            }
        }
        this.operators.commit(this.glowMode);
        this.equipment?.commit(this.operators.visible, levels);
        this.shadows.count = shadowIndex;
        if (shadowIndex)
            this.shadows.instanceMatrix.needsUpdate = true;
        for (const [name, batch] of this.batchEntries) {
            batch.count = counts[name];
            if (batch.count) {
                batch.instanceMatrix.needsUpdate = true;
                if (batch.instanceColor)
                    batch.instanceColor.needsUpdate = true;
            }
        }
    }
    reset() {
        this.operators.levels.fill(FULL);
        for (const b of this.items) {
            const v = b.visual;
            v.gait = v.phase = v.flinch = v.flashLeft = 0;
            v.movement?.reset();
            v.idle = 0;
            v.lastTotal = undefined;
            v.handlingPose = undefined;
            v.handlingIndex = undefined;
        }
        this.tick(0);
    }
}
