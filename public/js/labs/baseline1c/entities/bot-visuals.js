import * as THREE from '/vendor/three.module.js';
import { bloomMode, glowTexture, glowSprite } from '../engine/bloom-mode.js';
import { bevelBox } from '../engine/forms.js';
import { actorColor } from '../../../entities/solo.js';
import { choreography, createChoreography } from '../weapons/choreography.js';
import { legPose, LEG, ANKLE } from './leg-pose.js';
import { motionPose } from './character-pose.js';
import { solveTwoBone } from '../weapons/visual-ik.js';
import { WORLD_WEAPONS } from '../weapons/world-model.js';
// Fixed render budget: instanced operator/weapon/face/flash and outline batches.
const MAX_PARTS = 96, color = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), delta = new THREE.Vector3(), mid = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
function segment(node, a, b, w, d) {
    delta.subVectors(b, a);
    const len = delta.length();
    node.position.copy(mid.addVectors(a, b).multiplyScalar(.5));
    node.quaternion.setFromUnitVectors(up, delta.multiplyScalar(1 / Math.max(.00001, len)));
    node.scale.set(w, Math.max(.001, len + .018), d);
}
// Shared operator resources: generated once, not on respawn or per actor.
let sharedFaceCanvas;
function operatorResources() {
    // GPU resources belong to this roster: disposeGroup can release them safely.
    if (!sharedFaceCanvas) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 32;
        const ctx = canvas.getContext('2d');
        const rect = (c, x, y, w, h) => {
            ctx.fillStyle = c;
            ctx.fillRect(x, y, w, h);
        };
        rect('#e9b47e', 0, 0, 32, 32);
        rect('#f4c491', 3, 1, 26, 19);
        // Determined block eyebrows, square eyes, angular beard and moustache.
        rect('#30251e', 3, 4, 11, 3);
        rect('#30251e', 5, 6, 9, 2);
        rect('#30251e', 18, 6, 9, 2);
        rect('#30251e', 18, 4, 11, 3);
        rect('#211f1e', 8, 9, 5, 7);
        rect('#211f1e', 20, 9, 5, 7);
        rect('#d39b67', 14, 12, 4, 7);
        rect('#bd8357', 1, 19, 5, 8);
        rect('#bd8357', 26, 19, 5, 8);
        rect('#95643e', 5, 21, 22, 11);
        rect('#95643e', 9, 18, 14, 3);
        rect('#e9b47e', 10, 23, 12, 6);
        rect('#63412d', 12, 24, 8, 2);
        rect('#b17d50', 13, 29, 6, 3);
        sharedFaceCanvas = canvas;
    }
    const face = new THREE.CanvasTexture(sharedFaceCanvas);
    face.colorSpace = THREE.SRGBColorSpace;
    face.magFilter = THREE.NearestFilter;
    face.minFilter = THREE.NearestMipmapLinearFilter;
    face.generateMipmaps = true;
    return { box: new THREE.BoxGeometry(1, 1, 1), weapon: bevelBox(1, 1, 1, .09), round: new THREE.CylinderGeometry(.5, .5, 1, 10).rotateX(Math.PI / 2), facePlane: new THREE.PlaneGeometry(1, 1), face };
}
export function operatorPalette(actor) {
    const accent = actor.team ? actorColor(actor) : (actor.colorIndex === 0 || actor.player || actor.id === 'PREVIEW' || actor.id === 'VOCÊ' ? '#ef8b42' : actorColor(actor) || '#ef8b42');
    return { accent, shirt: actor.team === 'blue' ? 0x304e68 : actor.team === 'red' ? 0x673a3d : 0x344451, cloth: 0x343e48, armor: 0x242a2e, boot: 0x202529, skin: 0xe0a573, hair: 0x302922, trim: 0x4e565d };
}
export class BotVisuals {
    constructor(scene, items) {
        this.items = items;
        this.scene = scene;
        this.counts = { matte: 0, metal: 0, round: 0, flash: 0, energy: 0, voxel: 0, face: 0 };
        this.outlineCounts = { box: 0, round: 0, voxel: 0 };
        const resources = operatorResources(), geometry = resources.weapon, round = resources.round;
        this.batches = {};
        for (const [name, mat] of Object.entries({ matte: new THREE.MeshStandardMaterial({ roughness: .88, metalness: .02 }), metal: new THREE.MeshStandardMaterial({ roughness: .42, metalness: .53 }), round: new THREE.MeshStandardMaterial({ roughness: .52, metalness: .38 }), flash: new THREE.MeshBasicMaterial({ color: 0xffffff }), energy: new THREE.MeshBasicMaterial({ color: 0xffffff }), voxel: new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 }), face: new THREE.MeshStandardMaterial({ map: resources.face, roughness: 1, metalness: 0 }) })) {
            const m = new THREE.InstancedMesh(name === 'round' ? round : (name === 'voxel' || name === 'energy') ? resources.box : name === 'face' ? resources.facePlane : geometry, mat, Math.max(1, items.length * (name === 'flash' ? 1 : MAX_PARTS)));
            m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            m.frustumCulled = false;
            m.count = 0;
            scene.add(m);
            this.batches[name] = m;
        }
        this.outlines = {};
        this.outlineMatrix = new THREE.Matrix4();
        for (const [name, g] of [['box', geometry], ['round', round], ['voxel', resources.box]]) {
            const mat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthTest: true, depthWrite: false, toneMapped: false });
            const batch = new THREE.InstancedMesh(g, mat, Math.max(1, items.length * MAX_PARTS));
            batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            batch.frustumCulled = false;
            batch.count = 0;
            batch.renderOrder = 2;
            scene.add(batch);
            this.outlines[name] = batch;
        }
        this.batchEntries = Object.entries(this.batches);
        this.outlineEntries = Object.entries(this.outlines);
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
            const pieces = [], palette = operatorPalette(b), team = palette.accent, { cloth, boot, armor, skin, hair, shirt, trim: steel } = palette;
            const part = (parent, x, y, z, w, h, d, c, finish = 'voxel') => {
                const node = new THREE.Object3D();
                node.position.set(x, y, z);
                node.scale.set(w, h, d);
                parent.add(node);
                pieces.push({ node, c, finish });
                return node;
            };
            const pivot = (parent, x = 0, y = 0, z = 0) => {
                const n = new THREE.Group();
                n.position.set(x, y, z);
                parent.add(n);
                return n;
            };
            const hips = pivot(body);
            part(hips, 0, 0, 0, .43, .15, .28, cloth);
            const waist = part(body, 0, 0, 0, .36, .16, .25, cloth);
            const belt = part(body, 0, 0, 0, .45, .055, .29, boot);
            part(hips, 0, .005, -.15, .085, .055, .035, steel);
            // Body core and helmet are independent of limb animation, anchored to ballistics.PARTS.
            const chest = pivot(body), shell = pivot(chest);
            part(shell, 0, 0, 0, .50, .57, .22, shirt);
            part(shell, 0, .02, -.105, .43, .40, .060, armor).name = 'operator-vest';
            part(shell, 0, .03, .114, .41, .37, .066, armor);
            part(shell, 0, .105, -.138, .32, .065, .012, boot);
            part(shell, 0, .105, -.146, .13, .018, .006, team);
            for (const x of [-.137, 0, .137]) {
                part(shell, x, -.105, -.136, .116, .145, .046, boot).name = 'operator-pouch';
                part(shell, x, -.047, -.159, .116, .036, .002, steel);
            }
            for (const x of [-.145, .145]) {
                part(shell, x, .205, -.088, .075, .15, .10, armor);
                part(shell, x, .15, .150, .09, .045, .012, team);
            }
            const neck = part(body, 0, 0, 0, .13, .085, .13, skin), head = pivot(body), helmet = pivot(head);
            // Head accessories fit the neutral .34 m hitbox envelope; front is -Z.
            const headCore = part(helmet, 0, -.008, 0, .29, .29, .30, skin);
            headCore.name = 'operator-head';
            const hairTop = part(helmet, 0, .137, .008, .296, .061, .30, hair);
            hairTop.name = 'operator-hair';
            part(helmet, 0, .030, .127, .29, .18, .049, hair);
            const band = part(helmet, 0, .082, 0, .303, .052, .314, team);
            band.name = 'operator-headband';
            const face = part(helmet, 0, -.035, -.151, .282, .208, 1, 0xffffff, 'face');
            face.rotation.y = Math.PI;
            face.name = 'operator-face';
            const arch = part(helmet, 0, .157, .02, .32, .022, .080, boot);
            arch.name = 'operator-headset';
            for (const x of [-.152, .152]) {
                part(helmet, x, .084, .018, .032, .14, .080, boot);
                part(helmet, x, -.003, .016, .034, .126, .129, armor);
                part(helmet, x, -.003, .016, .036, .080, .085, steel);
            }
            const legs = [];
            for (const sign of [-1, 1]) {
                const hip = pivot(hips, sign * .13, -.06, 0), knee = pivot(hips, sign * .13, -.06 - LEG, 0), ankle = pivot(hips, sign * .13, -.06 - 2 * LEG, 0);
                part(hip, 0, -.15, 0, .20, .34, .22, cloth);
                part(hip, sign * .071, -.05, .005, .055, .13, .19, boot);
                part(hip, sign * .095, -.105, .008, .024, .09, .14, team);
                part(knee, 0, -.15, 0, .18, .34, .19, cloth);
                part(knee, 0, -.025, -.095, .16, .12, .055, armor);
                part(ankle, 0, 0, -.055, .21, .13, .30, boot);
                part(ankle, 0, -.043, -.055, .218, .038, .306, steel);
                legs.push({ hip, knee, ankle, sign, pose: {}, target: new THREE.Vector3(), joint: new THREE.Vector3(), end: new THREE.Vector3(), pole: new THREE.Vector3(0, 0, -1) });
            }
            const aim = pivot(chest, .15, .12, -.16), gun = pivot(aim);
            const weapons = {}, weaponGroups = {};
            for (const [kind, spec] of Object.entries(WORLD_WEAPONS)) {
                const group = new THREE.Group();
                weaponGroups[kind] = group;
                weapons[kind] = spec.parts.map(d => {
                    const node = new THREE.Object3D();
                    node.position.set(d.x, d.y, d.z);
                    node.rotation.x = d.rx;
                    node.scale.set(d.w, d.h, d.d);
                    group.add(node);
                    return { node, ...d };
                });
                weapons[kind].anchor = weapons[kind].find(d => d.move === 'mag' || d.move === 'shell');
                weapons[kind].mechanism = weapons[kind].find(d => d.move === 'slide' || d.move === 'pump');
            }
            const flash = part(gun, 0, 0, 0, .085, .085, .15, 0xffda91, 'flash');
            const arms = [];
            for (const sign of [-1, 1]) {
                const shoulder = new THREE.Vector3(sign * .28, .15, 0), upper = part(chest, 0, 0, 0, .16, .27, .17, shirt), lower = part(chest, 0, 0, 0, .135, .245, .135, skin), hand = part(chest, 0, 0, 0, .108, .108, .122, boot), pad = part(chest, 0, 0, 0, .175, .13, .18, armor), stripe = part(chest, 0, 0, 0, .178, .045, .183, team), fingers = part(chest, 0, 0, 0, .098, .046, .058, skin);
                fingers.name = "operator-fingers";
                arms.push({ sign, shoulder, upper, lower, hand, pad, stripe, fingers, grip: new THREE.Vector3(), start: new THREE.Vector3(), elbow: new THREE.Vector3(), end: new THREE.Vector3(), pole: new THREE.Vector3(sign * .8, -1, .12), reachError: 0 });
            }
            const canvas = document.createElement('canvas');
            canvas.width = 192;
            canvas.height = 48;
            const ctx = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
            label.scale.set(1.15, .29, 1);
            scene.add(label);
            b.visual = { root, body, hips, waist, belt, chest, shell, neck, head, helmet, legs, arms, aim, gun, weapons, weaponGroups, flash, flashPiece: pieces.find(d => d.node === flash), label, ctx, texture, pieces, last: '', flashLeft: 0, team, motion: createChoreography(), pose: {}, pelvisPose: {}, magAnchor: new THREE.Vector3(), magTarget: new THREE.Vector3(), magRotation: new THREE.Quaternion(), magEuler: new THREE.Euler(), handTarget: new THREE.Vector3(), mechTarget: new THREE.Vector3() };
            if (pieces.length + Math.max(...Object.values(weapons).map(w => w.length)) > MAX_PARTS)
                throw Error('Limite de peças do personagem excedido');
        }
    }
    muzzle(b) {
        const v = b.visual;
        if (!v || v.poseCurrent === false || !v.kind || v.kind !== (b.arsenal.weapon.id === 'laser' ? 'laser' : b.arsenal.weapon.kind))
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
    submit({ node, c, finish }, teamColor) {
        const counts = this.counts, outlineCounts = this.outlineCounts;
        const batch = this.batches[finish], index = counts[finish]++;
        batch.setMatrixAt(index, node.matrixWorld);
        if (finish === 'flash' || finish === 'energy') {
            batch.setColorAt(index, color.set(c).multiplyScalar(finish === 'flash' ? 2.5 : 2));
            return;
        }
        if (finish !== 'flash') {
            batch.setColorAt(index, color.set(c));
            if (this.outlineVisible === false || finish === 'face' || (finish === 'voxel' && Math.min(node.scale.x, node.scale.y, node.scale.z) < .085))
                return;
            const key = finish === 'round' ? 'round' : finish === 'voxel' ? 'voxel' : 'box', out = this.outlines[key], i = outlineCounts[key]++, m = this.outlineMatrix.copy(node.matrixWorld), e = m.elements;
            for (let k = 0; k < 12; k += 4) {
                const len = Math.hypot(e[k], e[k + 1], e[k + 2]);
                const factor = 1 + (this.glowMode === 'local' ? .034 : .024) / Math.max(.04, len);
                for (let j = 0; j < 3; j++)
                    e[k + j] *= factor;
            }
            out.setMatrixAt(i, m);
            out.setColorAt(i, color.set(teamColor).multiplyScalar(this.glowMode === 'full' ? 1.8 : this.glowMode === 'local' ? 1.16 : 1));
        }
    }
    tick(dt, player = null, bloom = false, camera = null) {
        if (camera) {
            this.cullFrustum ??= new THREE.Frustum();
            this.cullMatrix ??= new THREE.Matrix4();
            this.cullSphere ??= new THREE.Sphere(new THREE.Vector3(), 2.2);
            this.cullFrustum.setFromProjectionMatrix(this.cullMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        }
        this.setBloomMode(bloom);
        const counts = this.counts, outlineCounts = this.outlineCounts;
        counts.matte = counts.metal = counts.round = counts.flash = counts.energy = counts.voxel = counts.face = outlineCounts.box = outlineCounts.round = outlineCounts.voxel = 0;
        let shadowIndex = 0;
        let teamColor;
        for (const b of this.items) {
            const v = b.visual, dead = b.hp <= 0;
            if (v.localGlow) {
                v.localGlow.flash.visible = false;
                v.localGlow.energy.visible = false;
            }
            teamColor = v.team;
            v.label.visible = !dead && b.connected !== false && (!player || Math.hypot(b.x - player.x, b.z - player.z) < 26);
            if (b.connected === false || (dead && !(b.respawn > 0)))
                continue;
            const pose = motionPose(v, b, dt);
            const inView = !camera || this.cullFrustum.intersectsSphere(this.cullSphere.set(this.cullSphere.center.set(b.x, b.y + .9, b.z), 2.2));
            v.label.visible &&= inView;
            v.poseCurrent = inView || v.flashLeft > 0;
            if (!v.poseCurrent) {
                v.flashLeft = Math.max(0, v.flashLeft - dt);
                continue;
            }
            this.outlineVisible = inView && (!player || Math.hypot(b.x - player.x, b.z - player.z) < 40);
            const { headY, torsoY, neckY, crouch, speed, phase, breath, flinch } = pose;
            const fall = dead ? Math.max(0, Math.min(1, (2 - b.respawn) / .48)) : 0, eased = fall * fall * (3 - 2 * fall);
            if (inView) {
                this.shadowPose.position.set(b.x, b.y + .025, b.z);
                this.shadowPose.updateMatrix();
                this.shadows.setMatrixAt(shadowIndex++, this.shadowPose.matrix);
            }
            v.root.position.set(b.x, b.y + .27 * eased, b.z);
            v.body.rotation.order = 'YXZ';
            v.body.rotation.set(0, b.yaw, dead ? (b.number % 2 === 0 ? 1 : -1) * Math.PI * .5 * eased : 0);
            const pelvis = legPose(crouch, phase, speed, 1, v.pelvisPose);
            v.hips.position.set(0, pelvis.pelvisY, pelvis.pelvisZ);
            v.waist.position.set(0, pelvis.pelvisY + .065, pelvis.pelvisZ * .45);
            v.belt.position.set(0, pelvis.pelvisY + .045, pelvis.pelvisZ * .4);
            v.chest.position.set(0, torsoY, 0);
            v.shell.rotation.set(-Math.min(.11, speed * .014) - crouch * .075 + breath * .016 - flinch * .10, Math.sin(phase) * Math.min(.105, speed * .017), Math.sin(phase) * Math.min(.065, speed * .009) - Math.max(-.09, Math.min(.09, pose.side * .014)));
            v.neck.position.set(0, neckY, 0);
            v.head.position.set(0, headY, 0);
            v.head.rotation.set(Math.max(-.11, Math.min(.11, (b.pitch ?? 0) * .15 - flinch * .075)), 0, 0);
            // The foot trajectory follows smoothed local velocity, but knees face
            // forward rather than rotating the whole leg sideways on strafe.
            const strideNorm = Math.max(.001, Math.hypot(pose.side, pose.forward));
            v.hips.rotation.y = Math.sin(phase) * Math.min(.06, speed * .009);
            for (const limb of v.legs) {
                const { hip, knee, ankle, sign } = limb;
                const leg = legPose(crouch, phase, speed, sign, limb.pose);
                limb.target.set(sign * .13 - leg.footZ * pose.side / strideNorm, ANKLE + leg.lift - pelvis.pelvisY, leg.footZ * pose.forward / strideNorm - pelvis.pelvisZ);
                solveTwoBone(hip.position, limb.target, limb.pole, LEG, LEG, limb.joint, limb.end);
                knee.position.copy(limb.joint);
                ankle.position.copy(limb.end);
                hip.quaternion.setFromUnitVectors(DOWN, delta.subVectors(knee.position, hip.position).multiplyScalar(1 / LEG));
                knee.quaternion.setFromUnitVectors(DOWN, delta.subVectors(ankle.position, knee.position).multiplyScalar(1 / LEG));
                ankle.rotation.set(0, 0, 0);
            }
            const a = b.arsenal, w = a.weapon, p = choreography(a, 0, false, v.motion), kind = w.kind, modelKind = w.id === 'laser' ? 'laser' : kind, spec = WORLD_WEAPONS[modelKind], knife = kind === 'knife', kick = Math.min(1.5, a.recoil ?? 0), r = p.root, mag = p.mag, mech = p.mechanism;
            if (v.kind !== modelKind) {
                if (v.kind)
                    v.gun.remove(v.weaponGroups[v.kind]);
                v.gun.add(v.weaponGroups[modelKind]);
                v.kind = modelKind;
            }
            // Keep hitbox-aligned chest and head anchors. Only limbs and held prop move.
            v.aim.position.set(.15 + r[0] * .54, .12 + r[1] * .65, -.16);
            v.aim.rotation.set((b.pitch ?? 0) * .9 + r[3] * .75 - kick * .035 - flinch * .12 + breath * .012, r[4] * .75, r[5] * .8 + Math.sin(phase) * Math.min(.055, speed * .008));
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
                grip.set(sign === 1 ? .03 : -.04, -.055, sign === 1 ? .018 : spec.support);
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
                start.copy(arm.shoulder).applyQuaternion(v.shell.quaternion);
                arm.reachError = solveTwoBone(start, grip, arm.pole, .39, .38, elbow, arm.end);
                segment(arm.upper, start, elbow, .16, .16);
                segment(arm.lower, elbow, arm.end, .135, .135);
                arm.hand.position.copy(arm.end);
                arm.hand.quaternion.copy(v.aim.quaternion);
                arm.fingers.position.set(0, -.026, -.035).applyQuaternion(arm.hand.quaternion).add(arm.end);
                arm.fingers.quaternion.copy(arm.hand.quaternion);
                arm.pad.position.copy(start).lerp(elbow, .17);
                arm.pad.quaternion.copy(arm.upper.quaternion);
                arm.stripe.position.copy(start).lerp(elbow, .41);
                arm.stripe.quaternion.copy(arm.upper.quaternion);
            }
            v.root.updateMatrixWorld(true);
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
            for (const d of v.pieces)
                if (d.node !== v.flash || flashVisible)
                    this.submit(d, teamColor);
            for (const d of v.weapons[modelKind])
                if (d.move !== 'shell' || p.shell)
                    this.submit(d, teamColor);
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
        for (const [key, batch] of this.outlineEntries) {
            batch.count = outlineCounts[key];
            if (batch.count) {
                batch.instanceMatrix.needsUpdate = true;
                batch.instanceColor.needsUpdate = true;
            }
        }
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
        for (const b of this.items) {
            const v = b.visual;
            v.gait = v.phase = v.flinch = v.flashLeft = 0;
            v.lastTotal = undefined;
            v.handlingPose = undefined;
            v.handlingIndex = undefined;
        }
        this.tick(0);
    }
}
