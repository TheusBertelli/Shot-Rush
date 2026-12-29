import { CameraMotion, refineHandling, smoothPhase } from '../models/vanguard-motion.js';
import { cameraTile } from '../models/vanguard-surfaces.js';
import { CAMERA_ARM, FABRIC, modelKey } from '../models/contract.js';
import { FirstPersonRig, KNIFE_GRIP, orientFirstPersonArm } from '../models/first-person-forms.js';
import { AK_SIGHT_HEIGHT, ArsenalForms } from '../models/arsenal-forms.js';
import * as THREE from '/vendor/three.module.js';
import { bloomMode, glowTexture, glowSprite } from '../engine/bloom-mode.js';
import { WEAPONS, isScoped } from './config.js';
import { animationPose, smoothHandling, damp, shotPresentation, presentationKickScale, strafeRoll } from './animation.js';
import { choreography, createChoreography, applyOffset, attachedHand } from './choreography.js';
import { solveTwoBone, spring, springState } from './visual-ik.js';
import { projectedMuzzle } from './tracer-origin.js';
import { WORLD_WEAPONS } from './world-model.js';
import { bevelBox } from '../engine/forms.js';
const FORWARD = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0), PISTOL_HANDLE = [0, .045, -.07], RIFLE_HANDLE = [.065, .04, -.09], OTHER_HANDLE = [.01, .025, .015], BOLT_GRIP = [.035, -.025, .015];
const ZERO_OFFSET = Object.freeze([0, 0, 0, 0, 0, 0]), EMPTY_POSE = Object.freeze({ reload: 0, draw: 0, mag: 0, chamber: 0, cycle: 0, slash: 0, lift: 0, knifeRoll: 0, shell: 0 });
const materials = { walnut: new THREE.MeshStandardMaterial({ color: 0x67402b, roughness: .56 }), woodHighlight: new THREE.MeshStandardMaterial({ color: 0xb17b4d, roughness: .62 }), blued: new THREE.MeshStandardMaterial({ color: 0x333d43, metalness: .72, roughness: .33 }), steelEdge: new THREE.MeshStandardMaterial({ color: 0x69777e, metalness: .70, roughness: .42 }), wood: new THREE.MeshStandardMaterial({ color: 0x98613b, roughness: .72 }), dark: new THREE.MeshStandardMaterial({ color: 0x242b30, roughness: .62 }), metal: new THREE.MeshStandardMaterial({ color: 0x566269, roughness: .40, metalness: .65 }), grip: new THREE.MeshStandardMaterial({ color: 0x393c36, roughness: .95 }), glove: new THREE.MeshStandardMaterial({ color: 0x323c38, roughness: 1 }), sleeve: new THREE.MeshStandardMaterial({ color: 0x59635b, roughness: 1 }), accent: new THREE.MeshStandardMaterial({ color: 0xb9ca72, roughness: .7 }) };
// Merge immutable detail meshes by material within each animated subassembly.
// Moving parts keep their own transforms, and no WebGL extension is required.
function compact(g) {
    for (const child of [...g.children])
        if (child.isGroup)
            compact(child);
    const buckets = new Map();
    for (const m of g.children) {
        if (!m.isMesh || Array.isArray(m.material) || m.material.transparent || !m.geometry.attributes.normal || !m.geometry.attributes.uv)
            continue;
        const key = m.material;
        if (!buckets.has(key))
            buckets.set(key, []);
        buckets.get(key).push(m);
    }
    for (const [material, list] of buckets) {
        if (list.length < 2)
            continue;
        const data = { position: [], normal: [], uv: [] };
        for (const m of list) {
            m.updateMatrix();
            const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
            geo.applyMatrix4(m.matrix);
            for (const k of Object.keys(data)) {
                const src = geo.attributes[k].array;
                for (let i = 0; i < src.length; i++)
                    data[k].push(src[i]);
            }
            geo.dispose();
            m.geometry.dispose();
            g.remove(m);
        }
        const geo = new THREE.BufferGeometry();
        for (const [k, v] of Object.entries(data))
            geo.setAttribute(k, new THREE.Float32BufferAttribute(v, k === 'uv' ? 2 : 3));
        geo.computeBoundingSphere();
        g.add(new THREE.Mesh(geo, material));
    }
}
function box(g, w, h, d, x, y, z, mat = 'dark', rot = 0) {
    const m = new THREE.Mesh((Math.min(w, h, d) > .025 ? bevelBox(w, h, d) : new THREE.BoxGeometry(w, h, d)), materials[mat]);
    m.position.set(x, y, z);
    m.rotation.x = rot;
    g.add(m);
    return m;
}
function tube(g, r, len, x, y, z, mat = 'metal', end = r) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, end, len, 16), materials[mat]);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    g.add(m);
    return m;
}
// Dedicated fabric palette. Cloth uses low specular response and a subtle
// matching fill, independent of the map environment and metal reflections.
const fabric = (color, emissive) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: .22, roughness: 1, metalness: 0, envMapIntensity: .05 });
materials.sleeve = fabric(FABRIC.sleeve, FABRIC.sleeve);
materials.skin = fabric(FABRIC.skin, FABRIC.skin);
materials.glove = fabric(FABRIC.glove, FABRIC.glove);
materials.cuff = fabric(FABRIC.cuff, FABRIC.cuff);
materials.palm = fabric(FABRIC.palm, FABRIC.palm);
function makeArm(g, h, sign) {
    const sleeve = h.userData.sleeve;
    if (sleeve)
        h.remove(sleeve);
    const upper = box(g, .145, CAMERA_ARM.upper, .15, 0, 0, 0, 'sleeve'), lower = box(g, .115, CAMERA_ARM.lower, .12, 0, 0, 0, 'skin');
    const cuff = box(g, .119, .065, .125, 0, 0, 0, 'cuff');
    return { h, upper, lower, cuff, shoulder: new THREE.Vector3(sign * CAMERA_ARM.shoulderX, CAMERA_ARM.shoulderY, CAMERA_ARM.shoulderZ), pole: new THREE.Vector3(sign * .85, -1, .2), start: new THREE.Vector3(), elbow: new THREE.Vector3(), end: new THREE.Vector3(), target: new THREE.Vector3(), localPole: new THREE.Vector3(), inv: new THREE.Quaternion(), reachError: 0 };
}
function aimSegment(node, a, b, scratch) {
    node.position.copy(a).lerp(b, .5);
    scratch.subVectors(b, a);
    node.quaternion.setFromUnitVectors(UP, scratch.multiplyScalar(1 / Math.max(1e-8, scratch.length())));
}
function updateArm(arm, g, scratch) {
    const q = g.quaternion;
    arm.inv.set(-q.x, -q.y, -q.z, q.w);
    arm.start.copy(arm.shoulder).sub(g.position).applyQuaternion(arm.inv);
    arm.localPole.copy(arm.pole).applyQuaternion(arm.inv);
    // The back of the firing hand lies outside the grip, not on its central axis.
    if (arm.sign > 0 && !arm.tool) {
        arm.target.set(CAMERA_ARM.triggerX, CAMERA_ARM.triggerY, CAMERA_ARM.triggerZ);
    } else {
        arm.target.set(0, CAMERA_ARM.wristY, CAMERA_ARM.wristZ);
    }
    arm.target.applyQuaternion(arm.h.quaternion).add(arm.h.position);
    if (arm.tool)
        arm.target.applyQuaternion(arm.tool.quaternion).add(arm.tool.position);
    arm.reachError = solveTwoBone(arm.start, arm.target, arm.localPole, CAMERA_ARM.upper, CAMERA_ARM.lower, arm.elbow, arm.end);
    if (arm.sign) {
        orientFirstPersonArm(arm);
        return;
    }
    aimSegment(arm.upper, arm.start, arm.elbow, scratch);
    aimSegment(arm.lower, arm.elbow, arm.end, scratch);
    arm.cuff.position.copy(arm.elbow).lerp(arm.end, .94);
    arm.cuff.quaternion.copy(arm.lower.quaternion);
}
const scopeLens = new THREE.MeshStandardMaterial({ color: 0x263c46, metalness: .45, roughness: .23, emissive: 0x162630, emissiveIntensity: .12 });
materials.lens = scopeLens;
const bladeSteel = new THREE.MeshStandardMaterial({ color: 0xb7c4c8, metalness: .85, roughness: .27, side: THREE.DoubleSide });
const bladeEdge = new THREE.MeshStandardMaterial({ color: 0xe2edf0, metalness: .72, roughness: .20, side: THREE.DoubleSide });
// Original stylized virtual knife: a broad readable blade with distinct facets and guard.
function knifeModel(g) {
    const tool = new THREE.Group();
    g.add(tool);
    const grip = box(tool, .053, .048, .16, 0, 0, -.025, 'grip');
    for (let i = 0; i < 6; i++)
        box(tool, .057, .051, .010, 0, 0, .035 - i * .022, 'dark');
    box(tool, .065, .053, .025, 0, 0, .062, 'metal');
    box(tool, .055, .044, .014, 0, 0, .081, 'dark');
    box(tool, .105, .038, .027, 0, 0, -.112, 'metal');
    // Width along X, length along -Z. Ridge and bevel are non-coplanar, mirrored on both faces.
    const outline = [[-.035, -.126], [-.046, -.216], [-.043, -.315], [-.012, -.408], [.026, -.344], [.047, -.272], [.039, -.178], [.032, -.126]];
    const inner = [[-.021, -.135], [-.029, -.215], [-.024, -.308], [-.010, -.373], [.015, -.335], [.028, -.269], [.025, -.180], [.018, -.135]];
    const parts = [[], []];
    function tri(a, b, c, mat, sign) {
        const normalY = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
        parts[mat].push(...a, ...(normalY * sign < 0 ? c : b), ...(normalY * sign < 0 ? b : c));
    }
    const pt = (q, y) => [q[0], y, q[1]];
    for (const sign of [-1, 1]) {
        const center = [.002, sign * .011, -.245];
        for (let i = 0; i < outline.length; i++) {
            const j = (i + 1) % outline.length;
            const a = pt(outline[i], 0), b = pt(outline[j], 0), c = pt(inner[i], sign * .008), d = pt(inner[j], sign * .008);
            tri(a, b, d, 1, sign);
            tri(a, d, c, 1, sign);
            tri(c, d, center, 0, sign);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(parts.flat(), 3));
    geo.computeVertexNormals();
    geo.addGroup(0, parts[0].length / 3, 0);
    geo.addGroup(parts[0].length / 3, parts[1].length / 3, 1);
    tool.add(new THREE.Mesh(geo, [bladeSteel, bladeEdge]));
    return bindKnife(g, tool);
}
function bindKnife(g, tool) {
    // Roll the knife toward the camera, so the broad face is visible rather than edge-on.
    tool.rotation.set(.70, .70, -.45);
    tool.position.set(-.015, .04, -.02);
    const hand = new THREE.Group();
    tool.add(hand);
    hand.position.set(.01, -.035, .035);
    hand.rotation.set(-.12, .10, -.15);
    const rig = g.userData.rig;
    if (rig) {
        if (!g.userData.historical) {
            // Seat the handle across the knuckles. The hand and blade share one rigid pivot.
            const grip = KNIFE_GRIP;
            hand.rotation.set(0, grip.angle - Math.PI / 2, grip.roll, 'ZXY');
            hand.position.set(0, grip.pad, grip.depth).applyQuaternion(hand.quaternion);
            hand.position.z += grip.across;
            tool.position.set(.009, .055, .049);
        }
        rig.populateHand(hand, false, true);
    }
    else {
        box(hand, .095, .088, .103, .008, -.018, 0, 'glove');
        for (let i = 0; i < 4; i++)
            box(hand, .029, .023, .062, .047, -.047 + i * .022, -.018, 'skin');
        box(hand, .034, .047, .065, -.036, .016, -.018, 'skin', -.27);
        box(hand, .11, .10, .048, .015, -.053, .075, 'grip');
        hand.userData.sleeve = box(hand, .12, .115, .27, .055, -.10, .19, 'sleeve', -.30);
    }
    compact(g);
    tool.userData.home = tool.position.clone();
    tool.userData.angle = tool.rotation.clone();
    return { g, flash: { visible: false }, tool, knifeHand: hand, sockets: { grip: hand, foregrip: null, magazine: null, mechanism: null, muzzle: null } };
}
// The blade and fist turn together. The free hand is posed in camera space
// before both elbows are solved, so it can counter the stride and clear a cut.
function poseKnife(view, m, motion, dt, reduced, bob, breath) {
    const { g, tool, guard, knifeHand } = m;
    const stride = reduced ? 0 : (view.movement?.stride.value ?? 0);
    const phase = view.movement?.phase ?? 0;
    const step = stride * Math.sin(phase - .31);
    const swing = stride * Math.cos(phase - .31);
    const time = view.idleTime;
    const pulse = reduced ? 0 : Math.sin(time * 2.1 - .33);
    const cut = motion.state === 'attack' ? Math.abs(motion.knifeTool) : 0;
    const tilt = spring(m.tilt, motion.knifeTool * (reduced ? .30 : 1), dt, 54);
    const pressure = spring(m.pressure, cut, dt, 44);
    const tension = reduced ? pressure * .25 : pressure;
    const retreat = Math.max(Math.abs(tilt), tension);
    const rest = reduced ? 0 : (1 - stride) * (1 - retreat);
    const flex = rest * smoothPhase((Math.sin(time * 1.43) - .52) / .48);
    const follow = rest * smoothPhase((Math.sin(time * 1.43 - .29) - .52) / .48);
    const draw = smoothPhase(-m.rootBlend[1] * 5);
    const lift = .031 * pulse + .037 * step + .032 * flex;

    // Two disjoint shape channels per glove. The middle, ring and little
    // fingers curl first. The thumb and index finger follow a little later.
    const free = guard.children[0].morphTargetInfluences;
    const grip = knifeHand.children[0].morphTargetInfluences;
    free[0] = .09 + .052 * pulse + .39 * flex + .14 * stride + .29 * tension;
    free[1] = .07 + .034 * pulse + .26 * follow + .10 * stride + .19 * tension;
    grip[0] = .16 + .093 * pulse + .19 * follow + .37 * tension;
    grip[1] = .11 + .052 * pulse + .14 * flex + .18 * tension;

    // Breathe into the grip, then settle the blade slightly after the finger curl.
    g.position.y += .005 * follow;
    tool.rotation.set(.395 + lift + .15 * tilt,
        1.135 + .34 * tilt + .018 * swing, .61 + .37 * tilt + .045 * pulse - .076 * follow);
    const q = g.quaternion;
    view.armRotation.set(-q.x,-q.y,-q.z,q.w);
    guard.position.set(
        -.177 + .66 * view.swayX - .028 * retreat + .010 * swing + .005 * flex,
        -.222 + bob + breath + .46 * view.swayY - .048 * retreat - .052 * draw + .010 * step + .011 * flex,
        -.499 + .026 * retreat - .025 * step + .005 * pulse + .010 * follow
    ).sub(g.position).applyQuaternion(view.armRotation);
    guard.rotation.set(.35 + .025 * pulse + .056 * step + .095 * flex - .11 * retreat,
        -.76 + .074 * retreat - .044 * swing, -.36 + .035 * pulse + .15 * follow - .10 * step);
    guard.quaternion.premultiply(view.armRotation);
}

// Each model has an independent silhouette and moving subassemblies.
function ring(g, outer, inner, z, y, mat = 'metal', length = .035) {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, outer, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: length, bevelEnabled: false, curveSegments: 16 });
    const m = new THREE.Mesh(geo, materials[mat]);
    m.position.set(0, y, z - length / 2);
    g.add(m);
    return m;
}
function sideProfile(g, points, width, mat = 'dark') {
    const sh = new THREE.Shape();
    points.forEach(([z, y], i) => i ? sh.lineTo(z, y) : sh.moveTo(z, y));
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, steps: 1 });
    geo.translate(0, 0, -width / 2);
    const m = new THREE.Mesh(geo, materials[mat]);
    m.rotation.y = -Math.PI / 2;
    g.add(m);
    return m;
}
function hand(g, x, y, z, left = false) {
    const h = new THREE.Group();
    if (!left)
        g.userData.rightHand = h;
    h.position.set(x, y, z);
    g.add(h);
    const rig = g.userData.rig;
    if (rig) {
        rig.populateHand(h, left, false);
    }
    else {
        box(h, .080, .083, .105, 0, 0, 0, 'glove', -.16);
        for (let i = 0; i < 4; i++)
            box(h, .025, .019, .058, (left ? -.043 : .043), .023 - i * .019, -.016, 'skin', -.22);
        box(h, .032, .046, .070, left ? .033 : -.033, .020, -.010, 'skin', -.35);
        box(h, .107, .108, .037, 0, -.035, .075, 'cuff', -.28);
        box(h, .064, .016, .065, 0, .042, 0, 'palm');
        h.userData.sleeve = box(h, .11, .12, .30, left ? -.06 : .036, -.10, .19, 'sleeve', -.35);
    }
    return h;
}
// First-person hand and animation anchors are deliberately distinct from the
// third-person descriptors, whose local origin and scale differ from the camera.
const cameraMounts = {
    m4a1:     [[.013,-.096,.018], [-.023,-.048,-.335], [0,-.103,-.174], [0,.049,.028], [0,.017,-.678]],
    revolver: [[.014,-.100,.021], [-.039,-.094,.015], [0,.015,-.062], [0,.015,-.112], [0,.040,-.353]],
    smg:      [[.016,-.098,.012], [-.022,-.048,-.294], [0,-.09,-.19], [-.051,.055,-.24], [0,.024,-.5375]],
    pistol:   [[.016,-.099,.016], [-.043,-.098,.012], [0,-.17,.006], [0,0,0], [0,.042,-.283]],
    sniper:   [[.015,-.12,.025], [-.045,-.071,-.34], [0,-.08,-.16], [.055,.031,-.08], [0,.034,-.85]],
    lmg:      [[.018,-.097,.019], [-.030,-.062,-.378], [.022,-.12,-.20], [.071,.045,-.16], [0,.012,-.8375]],
    launcher: [[.015,-.087,-.067], [-.015,-.078,-.329], [0,.045,.09], null, [0,.045,-.6775]],
    shotgun:  [[.016,-.055,.048], [-.022,-.060,-.401], [0,-.072,-.16], [0,-.03,-.43], [0,.033,-.81]],
    rifle:    [[.015,-.10,.015], [-.035,-.05,-.36], [0,-.04,-.15], [0,0,0], [0,.045,-.700]],
    laser:    [[.015,-.10,.015], [-.042,-.055,-.36], [0,-.115,-.15], [0,.045,-.51], [0,.045,-.7075]]
};

function cameraModel(w, rig, forms) {
    const g = new THREE.Group();
    g.userData.rig = rig;
    function pivot(position) {
        const group = new THREE.Group();
        group.position.set(...position);
        g.add(group);
        return group;
    }
    const [right, left, insert, moving, muzzle] = cameraMounts[modelKey(w)];
    const magazine = pivot(insert);
    magazine.visible = w.kind !== 'shotgun';
    const part = moving && pivot(moving);
    forms.attach(w, g, part, magazine, muzzle);
    const support = hand(g, ...left, true);
    hand(g, ...right);
    const slide = w.kind === 'pistol' ? part : null;
    return bindModel(w, g, false, rig, slide, magazine, slide ? null : part, support, muzzle);
}

function model(w, legacy = false, rig = null, forms = null, historical = false) {
    // These two have no historical box mesh in the reference viewer.
    if (!forms && rig && (w.id === 'revolver' || w.id === 'm4a1')) forms = new ArsenalForms(THREE);
    if (forms && w.kind !== 'knife') return cameraModel(w, rig, forms);
    const g = new THREE.Group();
    g.userData.rig = rig;
    g.userData.historical = historical;
    if (w.kind === 'knife') {
        let m;
        if (forms) {
            const tool = new THREE.Group();
            g.add(tool);
            forms.attach(w, tool, null, null);
            m = bindKnife(g, tool);
        } else {
            m = knifeModel(g);
        }
        if (!legacy) {
            m.arms = [rig ? rig.makeArm(g, m.knifeHand, 1) : makeArm(g, m.knifeHand, 1)];
            m.arms[0].tool = m.tool;
            if (rig && !historical) {
                const guard = hand(g, 0, 0, 0, true);
                rig.setGrip(guard, 'gloveGuard');
                m.guard = guard;
                m.tilt = springState();
                m.pressure = springState();
                m.arms.push(rig.makeArm(g, guard, -1));
                // Tuck both elbows back to align each wrist with its knuckles.
                m.arms[0].pole.set(.30, -1, .12);
                m.arms[1].pole.set(-.54, -1, .94);
            }
        }
        delete g.userData.rig;
        return m;
    }
    let slide = null, magazine = null, mechanism = null, support = null, muzzle = [0, .04, -.4];
    const group = () => {
        const a = new THREE.Group();
        g.add(a);
        return a;
    };
    const accent = new THREE.MeshStandardMaterial({ color: w.color, roughness: .45, metalness: .35 });
    const badge = (x, y, z, h = .015, d = .12) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(.003, h, d), accent);
        m.position.set(x, y, z);
        g.add(m);
    };
    if (w.kind === 'pistol') {
        // Compact slide over a sculpted polymer frame; independent slide and magazine.
        sideProfile(g, [[.045, -.025], [-.28, -.025], [-.28, .023], [-.04, .023], [.045, .007]], .070, 'grip');
        sideProfile(g, [[.032, -.018], [-.063, -.018], [-.035, -.185], [.048, -.168]], .066, 'grip');
        slide = group();
        box(slide, .078, .056, .30, 0, .048, -.12, 'metal');
        box(slide, .065, .014, .28, 0, .081, -.12, 'dark');
        for (let i = 0; i < 6; i++)
            for (const x of [-.040, .040])
                box(slide, .005, .032, .008, x, .049, .004 - i * .014, 'dark');
        tube(g, .018, .275, 0, .042, -.13, 'dark');
        ring(g, .025, .014, -.274, .042, 'metal', .018);
        for (const x of [-.023, .023])
            box(slide, .013, .014, .018, x, .089, .006, 'dark');
        box(slide, .010, .016, .016, 0, .09, -.25, 'accent');
        box(g, .060, .012, .08, 0, -.045, -.10, 'dark');
        box(g, .014, .049, .013, 0, -.066, -.139, 'dark');
        box(g, .06, .012, .075, 0, -.093, -.102, 'dark');
        magazine = group();
        magazine.position.set(0, -.17, .006);
        box(magazine, .052, .105, .057, 0, .040, 0, 'metal');
        box(magazine, .065, .018, .070, 0, -.012, 0, 'dark');
        support = hand(g, -.057, -.11, -.005, true);
        hand(g, .015, -.12, .015);
        muzzle = [0, .042, -.283];
    }
    else if (w.kind === 'smg') {
        sideProfile(g, [[.09, -.045], [-.35, -.045], [-.42, -.018], [-.42, .060], [-.04, .084], [.09, .047]], .088, 'dark');
        box(g, .095, .034, .36, 0, .066, -.15, 'metal');
        sideProfile(g, [[.09, .04], [.26, .035], [.29, -.045], [.25, -.075], [.09, -.045]], .052, 'grip');
        box(g, .081, .112, .034, 0, -.012, .28, 'dark');
        sideProfile(g, [[.025, -.045], [-.055, -.045], [-.022, -.19], [.057, -.17]], .067, 'grip');
        magazine = group();
        magazine.position.set(0, -.09, -.19);
        box(magazine, .061, .17, .075, 0, -.059, 0, 'metal', -.12);
        box(magazine, .073, .018, .087, 0, -.145, .016, 'dark');
        for (let i = 0; i < 7; i++) {
            box(g, .096, .012, .022, 0, .091, -.07 - i * .045, 'metal');
            for (const x of [-.047, .047])
                box(g, .006, .025, .018, x, .001, -.23 - i * .026, 'grip');
        }
        tube(g, .021, .12, 0, .024, -.46, 'metal');
        ring(g, .027, .016, -.52, .024, 'dark', .035);
        box(g, .045, .036, .028, 0, .103, -.33, 'dark');
        box(g, .012, .022, .018, 0, .124, -.33, 'accent');
        badge(.046, .02, -.13);
        badge(-.046, .02, -.13);
        if (!legacy) {
            mechanism = group();
            mechanism.position.set(-.051, .055, -.24);
            box(mechanism, .028, .022, .055, -.012, 0, 0, 'metal');
        }
        hand(g, .016, -.12, .012);
        support = hand(g, -.049, -.065, -.30, true);
        muzzle = [0, .024, -.5375];
    }
    else if (modelKey(w) === 'laser') {
        const spec = WORLD_WEAPONS[modelKey(w)], energy = new THREE.MeshBasicMaterial({ color: 0x62eeff });
        energy.color.multiplyScalar(2.0);
        g.userData.laserEnergy = energy;
        // Shared silhouette in both perspectives. Cell and regulator remain separate animated assemblies.
        magazine = group();
        magazine.position.set(0, -.115, -.15);
        mechanism = group();
        mechanism.position.set(0, .045, -.51);
        for (const d of spec.parts) {
            const parent = d.move === 'mag' ? magazine : d.move === 'slide' ? mechanism : g;
            const x = d.x - parent.position.x, y = d.y - parent.position.y, z = d.z - parent.position.z;
            if (d.finish === 'energy') {
                const mesh = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, d.d), energy);
                mesh.position.set(x, y, z);
                parent.add(mesh);
            }
            else if (d.finish === 'round') {
                if (d.profile === 'rim')
                    ring(parent, d.w / 2, .018, z, y, 'steelEdge', d.d);
                else
                    tube(parent, d.w / 2, d.d, x, y, z, 'metal');
            }
            else if (d.profile === 'chassis')
                sideProfile(parent, [[.04, -.033], [-.24, -.04], [-.28, -.01], [-.28, .053], [.015, .063], [.04, .033]], d.w, 'dark');
            else
                box(parent, d.w, d.h, d.d, x, y, z, d.finish === 'metal' ? 'steelEdge' : d.c === 0x20282f ? 'grip' : 'dark', d.rx);
        }
        // Additional first-person detail: stepped stock, rail teeth and engraved-style index marks.
        for (let i = 0; i < 8; i++)
            box(g, .083, .009, .012, 0, .093, -.025 - i * .031, 'dark');
        for (const x of [-.061, .061])
            for (let i = 0; i < 3; i++)
                box(g, .006, .035, .012, x, -.006, -.342 - i * .035, 'metal');
        for (const x of [-.044, .044])
            for (let i = 0; i < 3; i++)
                box(magazine, .005, .010, .024, x, .012 - i * .021, .027, 'steelEdge');
        support = hand(g, -.042, -.055, spec.support, true);
        hand(g, .015, -.10, .015);
        muzzle = spec.tip;
    }
    else if (w.kind === 'rifle') {
        // Original stylized wood-and-steel rifle skin, separate animated magazine and mechanism.
        sideProfile(g, [[.055, -.035], [-.282, -.035], [-.304, .025], [-.268, .079], [.04, .079], [.065, .047]], .091, 'blued');
        sideProfile(g, [[.048, .073], [-.252, .073], [-.237, .102], [.014, .105], [.048, .091]], .088, 'dark');
        for (const x of [-.047, .047]) {
            box(g, .004, .047, .252, x, .023, -.109, 'metal');
            box(g, .006, .009, .258, x, .051, -.111, 'steelEdge');
            for (const z of [.021, -.053, -.244]) {
                const rivet = new THREE.Mesh(new THREE.SphereGeometry(.005, 8, 5), materials.steelEdge);
                rivet.scale.x = .45;
                rivet.position.set(x * 1.06, .012, z);
                g.add(rivet);
            }
        }
        sideProfile(g, [[.058, .053], [.17, .039], [.305, .014], [.336, -.064], [.30, -.084], [.133, -.042], [.058, -.027]], .077, 'wood');
        box(g, .087, .105, .018, 0, -.033, .328, 'dark', -.20);
        sideProfile(g, [[-.278, -.036], [-.495, -.035], [-.514, -.005], [-.495, .036], [-.278, .037]], .094, 'walnut');
        sideProfile(g, [[-.283, .038], [-.48, .038], [-.492, .069], [-.473, .085], [-.293, .082]], .066, 'wood');
        // Subtle wood inlays, contrasting banding and sculpted top silhouette.
        for (const x of [-.049, .049])
            for (let i = 0; i < 3; i++) {
                const line = box(g, .002, .003, .145, x, -.017 + i * .012, -.386, i === 1 ? 'woodHighlight' : 'wood');
                line.rotation.x = .035 * (i - 1);
            }
        for (const x of [-.039, .039]) {
            box(g, .002, .003, .13, x, .001, .192, 'woodHighlight', .12);
            box(g, .002, .003, .12, x, -.014, .192, 'walnut', .12);
        }
        box(g, .102, .078, .021, 0, .003, -.505, 'blued');
        box(g, .101, .078, .02, 0, .005, -.285, 'dark');
        tube(g, .017, .204, 0, .045, -.592, 'blued');
        ring(g, .023, .012, -.689, .045, 'steelEdge', .022);
        box(g, .039, .024, .060, 0, .071, -.636, 'dark');
        box(g, .012, .034, .016, 0, .101, -.644, 'steelEdge');
        box(g, .038, .015, .044, 0, .092, -.263, 'blued');
        sideProfile(g, [[.035, -.037], [-.031, -.037], [-.014, -.157], [.069, -.145]], .063, 'walnut');
        for (let i = 0; i < 3; i++)
            box(g, .065, .009, .045, 0, -.087 - i * .019, .017 + i * .006, 'wood');
        magazine = group();
        magazine.position.set(0, -.04, -.15);
        sideProfile(magazine, [[.044, 0], [-.062, 0], [-.073, -.077], [-.108, -.137], [-.156, -.174], [-.108, -.216], [-.045, -.181], [.001, -.104]], .069, 'blued');
        for (const x of [-.036, .036]) {
            sideProfile(magazine, [[.013, -.025], [-.012, -.025], [-.034, -.095], [-.085, -.167], [-.072, -.177], [-.018, -.102]], .003, 'steelEdge').position.x = x;
        }
        box(magazine, .073, .012, .060, 0, -.190, -.115, 'dark', -.55);
        mechanism = group();
        box(mechanism, .018, .026, .076, .052, .054, -.125, 'dark');
        box(mechanism, .030, .014, .028, .064, .056, -.10, 'steelEdge');
        support = hand(g, -.035, -.05, -.36, true);
        hand(g, .015, -.10, .015);
        muzzle = [0, .045, -.700];
    }
    else if (w.kind === 'sniper') {
        sideProfile(g, [[.23, -.08], [.23, .030], [.04, .062], [-.37, .037], [-.48, -.015], [-.48, -.053], [-.17, -.066], [-.02, -.11], [.10, -.13]], .078, 'grip');
        box(g, .085, .09, .30, 0, .01, -.115, 'metal');
        tube(g, .026, .42, 0, .034, -.47, 'metal');
        tube(g, .019, .18, 0, .034, -.72, 'dark');
        ring(g, .031, .015, -.82, .034, 'metal', .06);
        tube(g, .040, .23, 0, .147, -.20, 'dark');
        tube(g, .058, .071, 0, .147, -.36, 'metal');
        tube(g, .050, .058, 0, .147, -.07, 'metal');
        ring(g, .050, .035, -.399, .147, 'dark', .023);
        ring(g, .043, .030, -.033, .147, 'dark', .018);
        box(g, .060, .065, .047, 0, .089, -.10, 'metal');
        box(g, .060, .065, .047, 0, .089, -.29, 'metal');
        const turret = box(g, .034, .038, .035, 0, .202, -.21, 'metal');
        tube(g, .012, .06, .054, .03, -.01, 'metal');
        mechanism = group();
        mechanism.position.set(.055, .031, -.08);
        box(mechanism, .041, .026, .065, .017, 0, 0, 'metal');
        box(mechanism, .027, .047, .025, .039, -.017, 0, 'grip');
        magazine = group();
        magazine.position.set(0, -.08, -.16);
        box(magazine, .06, .096, .11, 0, -.020, 0, 'metal');
        badge(.044, .012, -.13);
        hand(g, .015, -.12, .025);
        support = hand(g, -.045, -.071, -.34, true);
        muzzle = [0, .034, -.85];
    }
    else if (w.kind === 'lmg') {
        sideProfile(g, [[.12, -.07], [.12, .058], [-.26, .072], [-.49, .04], [-.49, -.055], [-.11, -.071]], .12, 'metal');
        box(g, .132, .045, .32, 0, .084, -.11, 'dark');
        box(g, .11, .09, .19, 0, -.005, .19, 'grip');
        box(g, .126, .135, .045, 0, -.019, .29, 'dark');
        box(g, .073, .16, .08, 0, -.11, .02, 'grip', -.19);
        tube(g, .044, .30, 0, .012, -.45, 'dark');
        tube(g, .025, .24, 0, .012, -.68, 'metal');
        ring(g, .038, .019, -.81, .012, 'dark', .055);
        for (let i = 0; i < 6; i++)
            for (const x of [-.062, .062])
                box(g, .007, .024, .026, x, .02, -.24 - i * .037, 'dark');
        magazine = group();
        magazine.position.set(.022, -.12, -.20);
        box(magazine, .19, .17, .20, 0, -.035, 0, 'grip');
        box(magazine, .198, .023, .208, 0, .060, 0, 'metal');
        for (let i = 0; i < 5; i++)
            box(magazine, .20, .012, .012, 0, -.04, .085 - i * .041, 'dark');
        mechanism = group();
        mechanism.position.set(.071, .045, -.16);
        box(mechanism, .039, .022, .055, 0, 0, 0, 'dark');
        for (let i = 0; i < 6; i++)
            box(g, .125, .012, .019, 0, .113, -.04 - i * .038, 'metal');
        badge(.065, .034, -.10, .023, .16);
        hand(g, .02, -.12, .012);
        support = hand(g, -.061, -.087, -.41, true);
        muzzle = [0, .012, -.8375];
    }
    else if (w.kind === 'shotgun') {
        sideProfile(g, [[.23, -.075], [.23, .022], [.07, .057], [-.25, .057], [-.30, -.045], [-.05, -.065]], .083, 'metal');
        box(g, .09, .12, .20, 0, -.017, .20, 'grip');
        box(g, .10, .135, .036, 0, -.018, .315, 'dark');
        tube(g, .025, .51, 0, .033, -.53, 'metal');
        tube(g, .022, .38, 0, -.027, -.47, 'dark');
        ring(g, .031, .018, -.79, .033, 'dark', .04);
        box(g, .065, .15, .08, 0, -.10, .02, 'grip', -.18);
        mechanism = group();
        mechanism.position.set(0, -.03, -.43);
        box(mechanism, .10, .085, .22, 0, 0, 0, 'grip');
        for (let i = 0; i < 7; i++)
            box(mechanism, .105, .089, .009, 0, 0, .09 - i * .03, 'dark');
        box(g, .012, .016, .025, 0, .065, -.72, 'accent');
        magazine = group();
        magazine.position.set(0, -.072, -.16);
        tube(magazine, .012, .063, 0, 0, 0, 'accent');
        ring(magazine, .014, .012, .032, 0, 'metal', .013);
        magazine.visible = false;
        hand(g, .018, -.12, .014);
        support = hand(g, -.055, -.062, -.43, true);
        muzzle = [0, .033, -.81];
    }
    else if (w.kind === 'launcher') {
        // Wide cylindrical fictional launcher; no reused rifle receiver.
        tube(g, .063, .63, 0, .045, -.27, 'grip');
        for (const z of [.037, -.17, -.46, -.60])
            ring(g, .075, .052, z, .045, 'metal', .042);
        ring(g, .082, .055, -.64, .045, 'dark', .075);
        ring(g, .079, .054, .07, .045, 'dark', .06);
        box(g, .11, .04, .35, 0, -.056, -.23, 'dark');
        box(g, .07, .16, .08, 0, -.13, -.10, 'grip', -.18);
        box(g, .07, .13, .075, 0, -.11, -.39, 'grip', .13);
        box(g, .064, .045, .10, .041, .116, -.21, 'dark');
        box(g, .027, .022, .025, .041, .149, -.22, 'accent');
        for (const x of [-.064, .064])
            badge(x, .045, -.30, .025, .12);
        magazine = group();
        magazine.position.set(0, .045, .09);
        tube(magazine, .046, .13, 0, 0, .01, 'metal');
        ring(magazine, .052, .035, .08, 0, 'grip', .025);
        hand(g, .022, -.14, -.085);
        support = hand(g, -.052, -.10, -.40, true);
        muzzle = [0, .045, -.6775];
    }
    // Small contrasting cosmetic details remain in the existing silhouette.
    if (w.kind === 'pistol') {
        for (const x of [-.036, .036])
            box(g, .004, .013, .074, x, -.016, -.19, 'steelEdge');
    }
    if (['smg', 'lmg', 'sniper', 'shotgun'].includes(w.kind)) {
        for (const x of [-.044, .044]) {
            box(g, .004, .018, .11, x, .008, -.13, 'steelEdge');
            box(g, .006, .019, .026, x, -.018, -.07, 'dark');
        }
    }
    if (w.kind === 'launcher') {
        for (const x of [-.064, .064]) {
            box(g, .006, .018, .13, x, .015, -.30, 'metal');
            box(g, .006, .009, .07, x, .065, -.30, 'accent');
        }
    }
    // Refinement details are attached to their moving subassembly and compacted below.
    if (w.kind === 'pistol') {
        box(slide, .005, .022, .082, .041, .053, -.075, 'dark');
        box(slide, .006, .006, .084, .044, .065, -.075, 'steelEdge');
        for (let i = 0; i < 4; i++)
            box(g, .072, .004, .009, 0, -.033, -.17 - i * .019, 'dark');
        box(magazine, .057, .006, .057, 0, -.023, 0, 'steelEdge');
    }
    if (w.kind === 'smg') {
        for (let i = 0; i < 4; i++)
            box(magazine, .064, .008, .077, 0, -.015 - i * .037, 0, 'dark');
        box(g, .058, .018, .15, 0, .034, .20, 'steelEdge');
    }
    if (w.kind === 'rifle' && w.id !== 'laser') {
        tube(g, .014, .17, 0, .073, -.565, 'blued');
        for (let i = 0; i < 3; i++)
            box(magazine, .072, .009, .065, 0, -.06 - i * .036, -.018 - i * .025, 'steelEdge', .30 + i * .12);
    }
    if (w.kind === 'lmg') {
        box(magazine, .045, .018, .013, .057, .043, .107, 'metal');
        for (const x of [-.051, .051])
            box(g, .021, .025, .17, x, -.071, -.46, 'metal', .12);
        box(g, .08, .025, .035, 0, .12, -.12, 'steelEdge');
    }
    if (w.kind === 'sniper') {
        for (const z of [-.29, -.10])
            ring(g, .047, .039, z, .147, 'steelEdge', .018);
        tube(g, .034, .005, 0, .147, -.405, 'lens');
        tube(g, .029, .005, 0, .147, -.030, 'lens');
        for (const x of [-.032, .032])
            box(g, .006, .021, .05, x, .034, -.785, 'dark');
    }
    if (w.kind === 'shotgun') {
        box(g, .063, .004, .092, 0, -.067, -.16, 'dark');
        for (const x of [-.046, .046])
            box(g, .005, .011, .085, x, -.049, -.15, 'steelEdge');
    }
    return bindModel(w, g, legacy, rig, slide, magazine, mechanism, support, muzzle);
}

function bindModel(w, g, legacy, rig, slide, magazine, mechanism, support, muzzle) {
    const right = g.userData.rightHand;
    if (rig && !g.userData.historical) {
        const [trigger, fore] = cameraMounts[modelKey(w)];
        support.position.set(...fore);
        right.position.set(...trigger);
        if (w.kind === 'launcher') {
            rig.setGrip(support, 'gloveVertical');
        } else if (w.kind === 'smg' || w.kind === 'shotgun' || w.kind === 'lmg' || w.id === 'm4a1') {
            rig.setGrip(support, 'gloveCradle');
        }
    }
    const arms = [];
    compact(g); // only immutable detail meshes are merged; arm segments stay independent.
    if (!legacy) {
        if (support)
            arms.push(rig ? rig.makeArm(g, support, -1) : makeArm(g, support, -1));
        if (right)
            arms.push(rig ? rig.makeArm(g, right, 1) : makeArm(g, right, 1));
    }
    delete g.userData.rig;
    const flash = new THREE.Group();
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), new THREE.MeshBasicMaterial({ color: 0xffaa46, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
    const glowSize = w.id === 'laser' ? [.045, .045, .10] : ({ pistol: [.042, .042, .09], smg: [.05, .05, .11], rifle: [.07, .07, .15], lmg: [.075, .075, .16], sniper: [.08, .08, .18], shotgun: [.11, .085, .10], launcher: [.12, .09, .19] })[w.kind];
    glow.scale.set(...glowSize);
    glow.position.z = -glowSize[2];
    flash.add(glow);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 7, 4), new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: .92, depthWrite: false }));
    core.scale.set(glowSize[0] * .48, glowSize[1] * .48, glowSize[2] * .58);
    core.position.z = -glowSize[2] * .58;
    flash.add(core);
    core.material.color.multiplyScalar(2.4);
    if (w.id === 'laser') {
        core.material.color.setHex(0xbaffff).multiplyScalar(3);
        glow.material.color.setHex(0x38e9ff).multiplyScalar(1.8);
    }
    flash.position.set(...muzzle);
    flash.visible = false;
    g.add(flash);
    for (const part of [slide, magazine, mechanism, support, right])
        if (part) {
            part.userData.home = part.position.clone();
            part.userData.angle = part.rotation.clone();
        }
    const magPose = magazine ? new THREE.Group() : null;
    if (magPose) {
        magPose.userData.home = magazine.userData.home;
        magPose.userData.angle = magazine.userData.angle;
    }
    return { g, flash, slide, magazine, magPose, magInverse: new THREE.Quaternion(), mechanism, support, right, arms, sockets: { grip: right, foregrip: support, magazine: magPose, mechanism: mechanism ?? slide, muzzle: flash } };
}
// Blend the whole assembly before solving either arm. At full sight the camera
// already owns pitch and yaw recoil. Follow it with a short axial kick and
// roll around the aim ray so the post and the notch stay aligned.
function shoulderAK(view, group, weight, reduced) {
    const arc = 4 * weight * (1 - weight);
    const impulse = view.visualKick * (reduced ? .35 : 1);
    const roll = reduced ? 0 : .006 * impulse;
    const slide = reduced ? 0 : .0018 * Math.sin(view.idleTime * 2.1);
    const p = group.position, r = group.rotation;
    const free = 1 - weight;
    p.x = p.x * free + AK_SIGHT_HEIGHT * Math.sin(roll) * weight;
    p.y = p.y * free - AK_SIGHT_HEIGHT * Math.cos(roll) * weight;
    p.z = p.z * free + (-.339 + .016 * impulse + slide) * weight;
    r.set(r.x * free, r.y * free, r.z * free + roll * weight);
    if (!reduced) {
        p.y -= .012 * arc;
        p.z -= .010 * arc;
        r.z -= .045 * arc;
    }
}

export class ViewModel {
    constructor({ legacy = false, reference1g = false, reference1i = false, reference1j = false, referenceAim = false } = {}) {
        this.ironSightsEnabled = !legacy && !referenceAim;
        this.movement = legacy || reference1j ? null : new CameraMotion();
        const tile = legacy || reference1g || reference1i ? null : cameraTile();
        this.forms = legacy || reference1g ? null : new ArsenalForms(THREE, tile);
        this.legacy = legacy;
        this.armRig = legacy ? null : new FirstPersonRig(THREE, tile);
        this.swaySpringX = springState();
        this.swaySpringY = springState();
        this.adsSpring = springState();
        this.bobSpring = springState();
        this.kickSpring = springState();
        this.choreography = createChoreography();
        this.handTarget = new THREE.Vector3();
        this.armVector = new THREE.Vector3();
        this.armRotation = new THREE.Quaternion();
        this.wrist = new THREE.Vector3();
        this.scene = new THREE.Scene();
        this.scene.add(new THREE.HemisphereLight(0xe8f3ff, 0x857560, 1.5));
        const light = new THREE.DirectionalLight(0xffe7ce, 2.5);
        light.position.set(-1, 2, 1);
        this.scene.add(light);
        const rim = new THREE.DirectionalLight(0xbcd8ff, 1.0);
        rim.position.set(1, .5, -2);
        this.scene.add(rim);
        this.camera = new THREE.PerspectiveCamera(63, 1, .025, 5);
        this.ironSightsReady = false;
        this.models = Array(WEAPONS.length).fill(null);
        this.flash = 0;
        this.swayX = 0;
        this.swayY = 0;
        this.ads = 0;
        this.idleTime = 0;
        this.runBlend = 0;
        this.bobBlend = 0;
        this.visualKick = 0;
        this.kickSpring.value = this.kickSpring.velocity = 0;
        this.shotWeapon = null;
        this.flashDuration = 0;
        this.strafe = 0;
        this.tip = new THREE.Vector3();
    }
    setOperator(actor = null) {
        return this.armRig ? this.armRig.setOperator(actor) : false;
    }
    setBloomMode(mode) {
        this.glowMode = bloomMode(mode);
    }
    updateLocalGlow(m, w) {
        const local = this.glowMode === 'local' && m.g.visible && w.kind !== 'knife';
        if (local && !m.localGlow) {
            this.localGlowTexture ??= glowTexture(THREE);
            const flash = glowSprite(THREE, this.localGlowTexture, w.id === 'laser' ? 0x45eaff : 0xffad55);
            flash.position.z = -.05;
            flash.scale.set(.27, .27, 1);
            m.flash.add(flash);
            m.localGlow = { flash };
            if (w.id === 'laser') {
                const barrel = glowSprite(THREE, this.localGlowTexture, 0x42eaff), cell = glowSprite(THREE, this.localGlowTexture, 0x42eaff);
                barrel.position.set(0, .045, -.45);
                barrel.scale.set(.27, .15, 1);
                m.g.add(barrel);
                cell.position.set(0, 0, 0);
                cell.scale.set(.14, .18, 1);
                m.magazine.add(cell);
                m.localGlow.barrel = barrel;
                m.localGlow.cell = cell;
            }
        }
        if (!m.localGlow)
            return;
        const g = m.localGlow;
        g.flash.visible = local && m.flash.visible;
        g.flash.material.opacity = g.flash.visible ? .6 : 0;
        if (g.barrel) {
            g.barrel.visible = g.cell.visible = local;
            g.barrel.material.opacity = .15 + .20 * this.visualKick;
            g.cell.material.opacity = .12;
        }
    }
    setEnvironment(texture) {
        this.scene.environment = texture;
    }
    inspect() {
        if (!(this.inspectLeft > 0)) this.inspectLeft = this.legacy ? 1.2 : 1.65;
    }
    reset() {
        this.movement?.reset();
        this.updateFraming(0);
        for (const s of [this.swaySpringX, this.swaySpringY, this.adsSpring, this.bobSpring, this.kickSpring]) {
            s.value = 0;
            s.velocity = 0;
        }
        this.activeIndex = undefined;
        this.handlingPose = undefined;
        this.handlingIndex = undefined;
        this.flashPending = false;
        this.shotWeapon = null;
        this.flashDuration = 0;
        this.strafe = 0;
        this.inspectLeft = 0;
        this.flash = this.swayX = this.swayY = this.ads = this.idleTime = this.runBlend = this.bobBlend = this.visualKick = 0;
    }
    updateFraming(sight) {
        // Change the foreground projection only. World FOV, mouse gain, aim angles
        // and spread still use the original weapon settings. muzzleWorld uses this FOV.
        const zoom = smoothPhase((sight - .16) / .84);
        const fov = 63 - 35.5 * zoom;
        if (this.camera.fov !== fov) {
            this.camera.fov = fov;
            this.camera.updateProjectionMatrix();
        }
        this.ironSightsReady = sight === 1;
    }
    shot(w) {
        const profile = shotPresentation(w);
        this.inspectLeft = 0;
        this.shotWeapon = w?.id ?? null;
        this.flashPending = true;
        this.flash = this.flashDuration = profile.flash;
        this.visualKick = Math.min(1, (this.visualKick ?? 0) + profile.kick);
        this.kickSpring.value = this.visualKick;
        this.kickSpring.velocity = 0;
    }
    update(dt, a, player, aim, dx, dy, bob, reduced = false) {
        const iron = this.ironSightsEnabled && a.weapon.id === 'ak';
        if (iron && (a.reloadLeft || a.drawLeft)) aim = false;
        if (this.activeIndex !== a.index) {
            if (iron || (this.ironSightsEnabled && WEAPONS[this.activeIndex]?.id === 'ak')) {
                this.adsSpring.value = this.adsSpring.velocity = 0;
            }
            this.inspectLeft = 0;
            this.activeIndex = a.index;
            const next = this.models[a.index];
            if (next) {
                next.rootBlend.fill(0);
                next.rootFrom.fill(0);
                next.lastMotion = undefined;
                next.blendTime = .10;
                next.cancelTime = this.movement ? .12 : .10;
                next.lastMag.fill(0);
                next.lastHand = 0;
                next.lastRight = next.lastAction = next.lastTool = 0;
                if (next.guard) {
                    next.tilt.value = next.tilt.velocity = 0;
                    next.pressure.value = next.pressure.velocity = 0;
                }
            }
        }
        if (this.shotWeapon !== null && this.shotWeapon !== a.weapon.id) {
            this.flash = 0;
            this.flashPending = false;
            this.visualKick = 0;
            this.kickSpring.value = this.kickSpring.velocity = 0;
            this.shotWeapon = null;
        }
        this.inspectLeft = aim || a.reloadLeft || a.drawLeft ? 0 : Math.max(0, (this.inspectLeft ?? 0) - dt);
        const inspect = this.legacy ? Math.sin(Math.PI * this.inspectLeft / 1.2) : 0;
        if (this.flashPending)
            this.flashPending = false;
        else
            this.flash = Math.max(0, this.flash - dt);
        this.idleTime += dt;
        const handling = aim || a.reloadLeft > 0 || a.drawLeft > 0 || this.inspectLeft > 0 || a.attackAge <= .15;
        if (this.movement) {
            this.runBlend = this.movement.update(player, dt, reduced, handling);
        } else {
            const running = Math.hypot(player.vx, player.vz) > 6.5 && !aim && !a.reloadLeft && a.attackAge > .15;
            this.runBlend += (Number(running) - this.runBlend) * (1 - Math.exp(-dt * 10));
        }
        this.ads = spring(this.adsSpring, Number(aim), dt, 30);
        const sight = iron ? smoothPhase(this.ads / .97) : 0;
        this.updateFraming(sight);
        this.strafe = reduced || this.movement ? 0 : damp(this.strafe, strafeRoll(player, aim), dt, 14);
        const mouseScale = 1 / (60 * Math.max(dt, 1 / 240));
        this.swayX = spring(this.swaySpringX, reduced ? 0 : Math.max(-.035, Math.min(.035, -dx * .002 * mouseScale)), dt, 34);
        this.swayY = spring(this.swaySpringY, reduced ? 0 : Math.max(-.028, Math.min(.028, dy * .002 * mouseScale)), dt, 34);
        this.visualKick = spring(this.kickSpring, 0, dt, shotPresentation(a.weapon).decay * 2);
        this.bobBlend = spring(this.bobSpring, reduced || this.movement ? 0 : bob, dt, 35);
        const breath = reduced ? 0 : Math.sin(this.idleTime * 2.1) * .0025, run = this.runBlend;
        bob = this.bobBlend * (a.attackAge < .15 ? .3 : 1);
        const pose = this.legacy ? smoothHandling(this, animationPose(a), a.index, dt) : EMPTY_POSE, knife = a.weapon.kind === 'knife', scoped = isScoped(a.weapon), { reload, draw, mag, chamber, cycle, slash, lift, knifeRoll, shell } = this.legacy ? pose : EMPTY_POSE, motion = this.legacy ? null : choreography(a, this.inspectLeft, aim, this.choreography, !this.movement);
        if (this.movement) refineHandling(motion, a.weapon.kind);
        for (let i = 0; i < this.models.length; i++) {
            if (!this.models[i] && i === a.index) {
                this.models[i] = model(a.weapon, this.legacy, this.armRig, this.forms, !this.movement && !this.forms);
                this.scene.add(this.models[i].g);
                this.models[i].rootBlend = new Float64Array(6);
                this.models[i].rootFrom = new Float64Array(6);
                this.models[i].blendTime = .10;
                this.models[i].lastMag = new Float64Array(6);
                this.models[i].cancelMag = new Float64Array(6);
                this.models[i].lastMechanism = new Float64Array(6);
                this.models[i].cancelMechanism = new Float64Array(6);
                this.models[i].cancelTime = this.movement ? .12 : .10;
            }
            if (!this.models[i])
                continue;
            const m = this.models[i], { g, flash } = m;
            g.visible = i === a.index && !(scoped && aim && !a.reloadLeft && !a.drawLeft);
            if (i !== a.index)
                continue;
            const launcher = a.weapon.kind === 'launcher';
            const z = knife ? -.49 : launcher ? -.46 : -.39;
            // AK iron sights replace the generic low-ready interpolation.
            const focus = iron || knife ? 0 : this.ads;
            const kickScale = this.legacy ? 1 : presentationKickScale(iron ? sight : focus, reduced);
            const visualRecoil = a.recoil * (a.weapon.id === 'laser' && !this.legacy ? .55 : 1);
            g.position.set((knife ? .22 : .24) * (1 - focus) + .035 * focus + this.swayX * (1 - focus * .95) + (knife ? -.20 * slash : 0) + run * .035, -(knife ? .24 : .23) - focus * .095 + bob * (1 - focus * .9) - reload * .095 - draw * .19 + this.swayY * (1 - focus * .9) + (knife ? .065 * lift : 0) + breath * (1 - focus) - run * .04, z + (knife ? -.075 * lift : (visualRecoil * .065 + this.visualKick * .022) * kickScale) + draw * .035);
            g.rotation.set(-(visualRecoil * .075 + this.visualKick * .035) * kickScale + reload * .34 + draw * .40 + (knife ? -.12 + .23 * lift : 0), this.swayX * .8 + (knife ? -.22 + .85 * slash : 0) - reload * .15, reload * .36 + (knife ? -.12 + knifeRoll : 0) - draw * .12 - run * .12);
            if (launcher) {
                g.position.x += .035 * (1 - focus);
                g.position.y -= .065 * (1 - focus);
            }
            if (!g.userData.historical) {
                if (a.weapon.kind === 'shotgun') g.position.z -= .044;
                if (a.weapon.kind === 'pistol') g.position.y += .034 * (1 - focus);
            }
            if (!reduced && this.movement) this.movement.apply(g, focus);
            g.rotation.z += inspect * .72 + this.strafe;
            g.rotation.y += inspect * .48;
            g.position.x -= inspect * .08;
            if (m.tool) {
                m.tool.rotation.set(.86 - .28 * lift, .52 + .20 * slash, -.55 + .28 * slash);
            }
            if (m.magazine && this.legacy) {
                m.magazine.position.copy(m.magazine.userData.home);
                if (a.weapon.kind === 'shotgun') {
                    m.magazine.visible = !!a.reloadLeft && shell > .04;
                    m.magazine.position.y -= .12 * shell;
                    m.magazine.position.z += .04 * shell;
                }
                else if (a.weapon.kind === 'launcher') {
                    m.magazine.position.z += mag * .24;
                    m.magazine.position.y -= mag * .04;
                }
                else {
                    m.magazine.position.y -= mag * .21;
                    m.magazine.position.x -= mag * .055;
                }
                m.magazine.rotation.copy(m.magazine.userData.angle);
                m.magazine.rotation.z -= mag * .26;
            }
            if (m.support) {
                m.support.position.copy(m.support.userData.home);
                m.support.position.x -= .055 * reload;
                m.support.position.y -= .075 * mag;
                m.support.position.z += .12 * reload;
                m.support.rotation.copy(m.support.userData.angle);
                m.support.rotation.x += reload * .18;
                m.support.rotation.z -= reload * .20;
                if (a.weapon.kind === 'shotgun')
                    m.support.position.z += cycle * .14 - shell * .05;
            }
            if (m.slide && a.weapon.kind === 'pistol') {
                m.slide.position.copy(m.slide.userData.home);
                m.slide.position.z += Math.max(cycle, chamber) * .048;
            }
            if (m.mechanism) {
                m.mechanism.position.copy(m.mechanism.userData.home);
                m.mechanism.position.z += Math.max(cycle, chamber) * (scoped ? .10 : a.weapon.kind === 'shotgun' ? .14 : .045);
                m.mechanism.rotation.copy(m.mechanism.userData.angle);
                if (scoped)
                    m.mechanism.rotation.z += Math.max(cycle, chamber) * .55;
            }
            if (motion) {
                const r = m.rootBlend;
                if (m.guard && motion.state === 'inspect') {
                    // Lift the tip clear of the fingertips as the blade turns.
                    const clearance = smoothPhase((motion.progress - .09) / .16)
                        * smoothPhase((.48 - motion.progress) / .13);
                    motion.root[1] += .052 * clearance;
                    motion.root[3] += .18 * clearance;
                }
                if (m.guard && motion.state === 'attack') {
                    // Keep the cutting arc in the forearm. The old yaw sent the
                    // tip directly away from the camera on the returning cut.
                    const arc = motion.root;
                    arc[0] *= arc[0] > 0 ? .54 : .96;
                    arc[1] *= arc[1] < 0 ? .36 : 1;
                    arc[2] *= .68;
                    arc[3] *= .46;
                    arc[4] *= arc[4] < 0 ? .19 : .32;
                    arc[5] *= .45;
                }
                // Resolve interruptions in two phases: seat the moving part, then release the grip.
                const cancelDuration = this.movement ? .12 : .10;
                const interrupted = m.lastMotion === 'reload' || (this.movement && m.lastMotion === 'inspect');
                if (interrupted && motion.state === 'idle' && (m.lastHand > 0 ||
                    (this.movement && (m.lastRight || m.lastAction || m.lastTool)))) {
                    m.cancelRight = m.lastRight;
                    m.cancelAction = m.lastAction;
                    m.cancelTool = m.lastTool;
                    m.cancelMechanism.set(m.lastMechanism);
                    m.cancelMag.set(m.lastMag);
                    m.cancelTime = 0;
                    m.cancelHand = m.lastHand;
                    m.cancelShell = m.lastShell;
                }
                if (motion.state !== 'idle')
                    m.cancelTime = cancelDuration;
                if (m.cancelTime < cancelDuration) {
                    m.cancelTime = Math.min(cancelDuration, m.cancelTime + dt);
                    const t = m.cancelTime / cancelDuration;
                    const seat = this.movement ? .56 : .72;
                    const ret = Math.min(1, t / seat), f = 1 - ret * ret * (3 - 2 * ret);
                    for (let k = 0; k < 6; k++)
                        motion.mag[k] = m.cancelMag[k] * f;
                    if (this.movement) {
                        const release = 1 - smoothPhase((t - seat) / (1 - seat));
                        motion.hand = m.cancelHand * release;
                        motion.actionHand = m.cancelAction * release;
                        motion.rightHand = m.cancelRight * release;
                        motion.knifeTool = m.cancelTool * (1 - smoothPhase(t));
                        for (let k = 0; k < 6; k++) motion.mechanism[k] = m.cancelMechanism[k] * f;
                    } else {
                        motion.hand = t < .72 ? m.cancelHand : m.cancelHand * (1 - (t - .72) / .28);
                    }
                    motion.shell = m.cancelShell && t < seat;
                }
                m.lastMechanism.set(motion.mechanism);
                m.lastRight = motion.rightHand;
                m.lastAction = motion.actionHand;
                m.lastTool = motion.knifeTool;
                m.lastMag.set(motion.mag);
                m.lastHand = motion.hand;
                m.lastShell = motion.shell;
                if (m.lastMotion !== motion.state) {
                    const entering = this.movement && m.lastMotion === undefined && motion.state === 'equip';
                    m.rootFrom.set(entering ? motion.root : r);
                    m.blendTime = 0;
                    m.lastMotion = motion.state;
                }
                m.blendTime = Math.min(.10, m.blendTime + dt);
                const blendT = m.blendTime / .10, blendF = blendT * blendT * (3 - 2 * blendT);
                for (let k = 0; k < 6; k++) {
                    const amplitude = reduced && motion.state === 'inspect' ? (k < 3 ? .72 : .52) : 1;
                    const target = amplitude * motion.root[k] * (reduced && motion.state === 'fire' && (k === 2 || k === 3) ? .35 : 1);
                    r[k] = m.rootFrom[k] + (target - m.rootFrom[k]) * blendF;
                }
                g.position.x += r[0];
                g.position.y += r[1];
                g.position.z += r[2];
                g.rotation.x += r[3];
                g.rotation.y += r[4];
                g.rotation.z += r[5];
                if (m.guard) {
                    poseKnife(this, m, motion, dt, reduced, bob, breath);
                } else if (m.tool) {
                    const tilt = reduced && motion.state === 'inspect' ? motion.knifeTool * .52 : motion.knifeTool;
                    m.tool.rotation.set(.86 - .22 * Math.abs(tilt), .52 + .65 * tilt, -.55 + .72 * tilt);
                }
                if (m.magPose) {
                    applyOffset(m.magPose, motion.mag);
                    if (a.weapon.kind === 'shotgun')
                        m.magazine.visible = motion.shell;
                }
                if (m.support)
                    applyOffset(m.support, ZERO_OFFSET);
                if (m.right)
                    applyOffset(m.right, ZERO_OFFSET);
                const mech = m.mechanism ?? m.slide;
                if (mech)
                    applyOffset(mech, motion.mechanism);
                const magHand = a.weapon.kind === 'launcher' ? m.right : m.support;
                attachedHand(magHand, m.magPose, motion.grip, motion.hand, this.handTarget);
                // A moving visible cartridge is a child of its gripping hand. At the
                // receiver, it is a child of the weapon. Transform conversion preserves pose.
                if (m.magPose) {
                    const held = motion.hand >= .99999 && (a.weapon.kind === 'shotgun' ? motion.shell : Math.abs(motion.mag[0]) + Math.abs(motion.mag[1]) + Math.abs(motion.mag[2]) + Math.abs(motion.mag[3]) + Math.abs(motion.mag[4]) + Math.abs(motion.mag[5]) > 1e-8), part = m.magazine, proxy = m.magPose;
                    if (held) {
                        magHand.quaternion.setFromEuler(magHand.userData.angle).premultiply(proxy.quaternion);
                        if (part.parent !== magHand)
                            magHand.add(part);
                        const q = magHand.quaternion, inv = m.magInverse.set(-q.x, -q.y, -q.z, q.w);
                        part.position.copy(proxy.position).sub(magHand.position).applyQuaternion(inv);
                        part.quaternion.copy(proxy.quaternion).premultiply(inv);
                    }
                    else {
                        if (part.parent !== g)
                            g.add(part);
                        part.position.copy(proxy.position);
                        part.quaternion.copy(proxy.quaternion);
                    }
                }
                if (a.weapon.kind === 'shotgun') {
                    // Hand remains on the pump while it travels, including the end-of-reload gesture.
                    if (m.support)
                        m.support.position.z += motion.mechanism[2] * (1 - motion.hand);
                }
                else if (mech) {
                    const offset = a.weapon.kind === 'pistol' ? PISTOL_HANDLE : a.weapon.kind === 'rifle' ? RIFLE_HANDLE : OTHER_HANDLE;
                    attachedHand(m.support, mech, offset, motion.actionHand, this.handTarget);
                    attachedHand(m.right, mech, a.weapon.kind === 'rifle' ? RIFLE_HANDLE : BOLT_GRIP, motion.rightHand, this.handTarget);
                    if (motion.rightHand > 0) {
                        const arc = 4 * motion.rightHand * (1 - motion.rightHand);
                        m.right.position.x += .060 * arc;
                        m.right.position.y -= .028 * arc;
                    }
                }
                if (sight > 0) shoulderAK(this, g, sight, reduced);
                if (m.arms)
                    for (const arm of m.arms)
                        updateArm(arm, g, this.armVector);
                if (g.userData.laserEnergy)
                    g.userData.laserEnergy.color.setHex(0x62eeff).multiplyScalar(1.6 + 1.4 * this.visualKick);
            }
            flash.visible = this.flash > 0 && !knife && !a.drawLeft;
            if (!knife && flash.visible) {
                const f = Math.max(.42, this.flash / Math.max(.001, this.flashDuration));
                // Keep the flash below the front post, including the optional local glow.
                const size = f * (1 - .45 * sight);
                flash.scale.set(size, size, .6 + .4 * size);
            }
            this.updateLocalGlow(m, a.weapon);
        }
    }
    muzzleWorld(camera, index) {
        const m = this.models[index];
        if (!m?.g.visible || !m.flash?.isObject3D)
            return null;
        m.g.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
        const tip = m.flash.getWorldPosition(this.tip);
        return camera.localToWorld(tip.set(...projectedMuzzle(tip.toArray(), this.camera.fov, camera.fov))).toArray();
    }
    render(renderer, aspect) {
        if (this.camera.aspect !== aspect) {
            this.camera.aspect = aspect;
            this.camera.updateProjectionMatrix();
        }
        const old = renderer.autoClear;
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(this.scene, this.camera);
        renderer.autoClear = old;
    }
}
