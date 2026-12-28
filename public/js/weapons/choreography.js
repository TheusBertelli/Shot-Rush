// Presentation only. Normalized keyframes, sampled from the authoritative action clock.
// Units: model-space metres and radians; never used for ballistic or physical simulation.
import { drawTime } from './arsenal.js';
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => t * t * (3 - 2 * t);
const zero = [0, 0, 0, 0, 0, 0];
// Monotone Hermite tangents keep velocity continuous without overshooting contacts.
function tangent(keys, i, j) {
    if (i === 0 || i === keys.length - 1 || keys[i][2] === 1)
        return 0;
    const a = keys[i - 1], b = keys[i], c = keys[i + 1], left = (b[1][j] - a[1][j]) / (b[0] - a[0]), right = (c[1][j] - b[1][j]) / (c[0] - b[0]);
    return left * right > 0 ? 2 * left * right / (left + right) : 0;
}
function track(t, keys, out) {
    let i = 1;
    while (i < keys.length - 1 && t > keys[i][0])
        i++;
    const a = keys[i - 1], b = keys[i], span = b[0] - a[0], u = clamp((t - a[0]) / span), u2 = u * u, u3 = u2 * u;
    for (let j = 0; j < 6; j++)
        out[j] = (2 * u3 - 3 * u2 + 1) * a[1][j] + (u3 - 2 * u2 + u) * span * tangent(keys, i - 1, j) + (-2 * u3 + 3 * u2) * b[1][j] + (u3 - u2) * span * tangent(keys, i, j);
    return out;
}
const key = (t, ...v) => [t, v];
const rest = [key(0, ...zero), key(1, ...zero)];
const move = (pose, peak = .24, hold = .76) => [key(0, ...zero), key(peak, ...pose), key(hold, ...pose), key(1, ...zero)];
// Each weapon has its own staging, silhouette and hand-off timing.
const profiles = {
    m4a1: { root: [-.11,.15,-.15,.17,.29,-.72], mag: [-.048,-.21,.036,.15,.08,-.17],
        grip: [-.038,-.064,.017], timing: [.1,.21,.43,.55,.72,.82], inspect: [-.13,.12,-.16,.21,-.42,-.83],
        kick: [.041,.098], equip: [.072,-.19,.055,.47,.20,.29] },
    revolver: { root: [-.088,.16,-.135,.3,.31,-.72], mag: [-.12,-.073,.16,.17,0,-.11],
        grip: [-.032,-.021,.045], timing: [.09,.21,.41,.53,.73,.89], inspect: [-.11,.15,-.13,.21,-.39,-.92],
        kick: [.067,.185], equip: [.076,-.16,.039,.59,.28,.34] },
    pistol: { root: [-.105, .205, -.16, .13, .22, -.82], mag: [-.025, -.145, .025, 0, 0, -.16], grip: [-.042, -.025, .018], timing: [.10, .20, .40, .53, .72, .80], inspect: [-.09, .11, -.10, .18, -.28, -.92], kick: [.038, .11], equip: [.07, -.16, .035, .65, .18, .35] },
    smg: { root: [-.12, .14, -.13, .14, .30, -.66], mag: [-.045, -.19, .055, 0, .10, -.23], grip: [-.045, -.075, .035], timing: [.10, .22, .43, .56, .73, .82], inspect: [-.12, .12, -.15, .22, -.42, -.78], kick: [.025, .065], equip: [.06, -.20, .05, .55, .18, .22] },
    rifle: { root: [-.12, .14, -.15, .18, .36, -.78], mag: [-.045, -.19, .045, .32, .10, -.25], grip: [-.045, -.10, -.045], timing: [.12, .24, .45, .59, .76, .83], inspect: [-.13, .13, -.19, .20, -.50, -.85], kick: [.053, .13], equip: [.08, -.20, .065, .48, .23, .35] },
    laser: { root: [-.09, .105, -.13, .12, .20, -.55], mag: [-.045, -.16, .035, 0, .08, -.10], grip: [-.045, -.025, .012], timing: [.10, .22, .43, .55, .76, .83], inspect: [-.14, .12, -.16, .18, -.42, -.72], kick: [.023, .045], equip: [.055, -.16, .04, .36, .14, .20] },
    sniper: { root: [-.11, .135, -.19, .09, .30, -.66], mag: [-.045, -.155, .03, 0, .08, -.20], grip: [-.04, -.055, .025], timing: [.12, .23, .44, .55, .68, .80], inspect: [-.13, .14, -.23, .12, -.38, -.68], kick: [.080, .18], equip: [.09, -.21, .07, .46, .20, .25] },
    lmg: { root: [-.08, .17, -.22, .21, .22, -.58], mag: [-.065, -.20, .095, 0, .16, -.25], grip: [-.11, -.04, .045], timing: [.16, .28, .48, .64, .78, .85], inspect: [-.08, .16, -.24, .25, -.36, -.57], kick: [.048, .10], equip: [.10, -.24, .08, .60, .15, .25] },
    shotgun: { root: [-.11, .13, -.18, .15, .25, -.69], mag: [-.04, -.115, .06, 0, .15, -.10], grip: [-.03, -.018, .025], timing: [.10, .20, .40, .55, .73, .83], inspect: [-.12, .14, -.20, .18, -.45, -.77], kick: [.093, .21], equip: [.08, -.21, .06, .55, .22, .26] },
    launcher: { root: [.035, .035, -.13, .12, .12, -.20], mag: [-.065, -.04, .25, .12, .25, -.12], grip: [-.06, -.04, .025], timing: [.12, .24, .46, .58, .76, .85], inspect: [-.035, .075, -.15, .12, -.28, -.51], kick: [.105, .20], equip: [.06, -.18, -.02, .30, .12, .10] },
    knife: { root: zero, mag: zero, grip: [0, 0, 0], timing: [.1, .2, .4, .55, .73, .83], inspect: [-.14, .15, -.12, -.22, .63, 1.0], kick: [0, 0], equip: [.10, -.20, .08, .75, -.40, .70] }
};
// First pause frames the broad face. Second pause rotates the hardware into
// the light. Travel and delay depend on both length and center of mass.
const inspection = {
    //          settle   x       y      z     pitch   yaw    roll    return roll
    m4a1:       [.32,  -.135,  .16,  -.11,     .23,   1.13,  -.58,    .54],
    revolver:   [.27,  -.154,  .178,  .004,    .21,   1.27,  -.62,    .65],
    pistol:     [.28,  -.174,  .182,  .013,    .15,   1.23,  -.73,    .74],
    smg:        [.31,  -.157,  .175, -.075,    .19,   1.14,  -.57,    .55],
    rifle:      [.34,  -.127,  .162, -.110,    .25,   1.12,  -.63,    .59],
    laser:      [.30,  -.115,  .155, -.107,    .14,   1.17,  -.72,    .68],
    shotgun:    [.33,  -.125,  .155, -.120,    .20,   1.10,  -.53,    .44],
    sniper:     [.37,  -.085,  .144, -.142,    .16,   1.03,  -.52,    .39],
    lmg:        [.38,  -.115,  .160, -.148,    .19,   1.04,  -.49,    .423],
    launcher:   [.39,  -.110,  .170, -.071,    .22,   1.07,  -.47,    .395]
};
function inspectionTrack(kind) {
    if (kind === 'knife') {
        // Thumb-side grip, edge tilt, then a short return with the tip high.
        return [
            key(0, ...zero),
            key(.09, .008,-.011,-.014, -.07,.04,-.05),
            key(.29, -.083,.101,.022, -.28,.32,.46),
            key(.46, -.123,.151,.055, .03,.18,.49),
            key(.55, -.130,.156,.051, .08,.16,.48),
            key(.73, -.144,.111,.005, -.08,-.22,-.53),
            key(.82, -.105,.080,-.006, -.04,-.19,-.43),
            key(1, ...zero)
        ];
    }
    const [settle, x, y, z, pitch, yaw, roll, tilt] = inspection[kind];
    return [
        key(0, ...zero),
        key(.075, .008,-.013,-.010, -.042,.032,.033),
        key(settle, x+.020,y-.010,z-.014, pitch+.050,yaw-.088,roll*.88),
        key(.51, x,y,z, pitch,yaw,roll),
        key(.575, x-.011,y+.003,z+.007, pitch-.031,yaw-.006,roll*.86),
        key(.735, x-.024,y*.89,z+.018, .069,yaw*.77,tilt),
        key(.79, x-.014,y*.82,z+.013, .059,yaw*.70,tilt*.93),
        key(.958, .003,-.004,-.004, -.013,-.005,-.014),
        key(1, ...zero)
    ];
}
for (const [kind, p] of Object.entries(profiles)) {
    const [reach, grasp, extract, exchange, , release] = p.timing;
    const seat = .68;
    // Smaller rotation and clearer staging than 1.3.1. Track shape differs by mass.
    const r = p.root.map((v, i) => v * (i === 5 ? .55 : i < 3 ? .65 : .75));
    p.reloadTrack = [key(0, ...zero), key(reach, ...r.map(v => -v * .12)), key(grasp, ...r), key(extract, ...r.map((v, i) => i === 1 ? v - .025 : v)), key(exchange, ...r), key(seat, ...r.map((v, i) => i === 1 ? v + .012 : v)), key(release, ...r.map(v => v * .82)), key(1, ...zero)];
    p.reloadTrack[2][2] = 1;
    p.reloadTrack[7][2] = 1;
    const extraction = p.mag.map((v, i) => i === 1 ? v * .75 : i >= 3 ? v * .65 : v);
    const exchangePose = extraction.slice();
    exchangePose[1] -= .10;
    exchangePose[2] += .035;
    // The hand has completed its approach before the prop leaves the receiver.
    p.magTrack = [key(0, ...zero), key(.28, ...zero), key(extract, ...extraction), key(exchange, ...exchangePose), key(seat, ...zero), key(1, ...zero)];
    const previous = p.inspect.map((v, i) => v * (i === 2 ? .20 : i === 5 ? .70 : .68));
    p.previousInspect = [key(0, ...zero), key(.25, ...previous), key(.58, ...previous),
        key(.80, ...previous.map(v => v * .42)), key(1, ...zero)];
    p.inspectTrack = inspectionTrack(kind);
    p.equipTrack = [key(0, ...p.equip), key(.74, 0, .018, -.016, -.065, 0, 0), key(1, ...zero)];
    p.reach = reach;
    p.grasp = grasp;
    p.release = release;
    p.seat = seat;
}
const SLASH_R = [key(0, 0, 0, 0, 0, 0, 0), key(.19, .12, -.04, .06, .48, -.65, .60), key(.43, -.26, .13, -.20, -.38, 1.25, -.86), key(.65, -.16, .05, -.12, -.12, .60, -.35), key(1, ...zero)];
const SLASH_L = SLASH_R.map(([t, v]) => [t, [-v[0], v[1], v[2], v[3], -v[4], -v[5]]]);
const BOLT = [key(0, ...zero), key(.10, ...zero), key(.21, 0, 0, .105, 0, 0, .64), key(.38, 0, 0, .105, 0, 0, .64), key(.55, ...zero), key(1, ...zero)];
const PUMP = [key(0, ...zero), key(.12, ...zero), key(.27, 0, 0, .19, 0, 0, 0), key(.43, 0, 0, .19, 0, 0, 0), key(.65, ...zero), key(1, ...zero)];
const SLIDE = [key(0, 0, 0, .065, 0, 0, 0), key(.25, 0, 0, .065, 0, 0, 0), key(1, ...zero)];
const SMG_HANDLE = [key(0, ...zero), key(.20, 0, 0, .067, 0, 0, 0), key(.50, 0, 0, .067, 0, 0, 0), key(1, ...zero)];
const range = (t, a, b) => ease(clamp((t - a) / (b - a)));
const envelope = (t, a, b, c, d) => range(t, a, b) * (1 - range(t, c, d));
export function createChoreography() {
    return { root: new Float64Array(6), mag: new Float64Array(6), mechanism: new Float64Array(6), grip: profiles.rifle.grip, hand: 0, actionHand: 0, rightHand: 0, shell: false, knifeTool: 0, state: 'idle', progress: 0 };
}
// No per-frame track allocation; state is reset on every sample, so cancellation is immediate.
export function choreography(a, inspectLeft = 0, aim = false, out = createChoreography(), previousInspect = false) {
    const w = a.weapon, p = profiles[w.id] ?? profiles[w.kind] ?? profiles.rifle, kind = w.kind;
    out.root.fill(0);
    out.mag.fill(0);
    out.mechanism.fill(0);
    out.grip = p.grip;
    out.hand = out.actionHand = out.rightHand = out.knifeTool = 0;
    out.shell = false;
    out.state = 'idle';
    out.progress = 0;
    if (a.drawLeft > 0) {
        const t = clamp(1 - a.drawLeft / drawTime(w));
        out.state = 'equip';
        out.progress = t;
        track(t, p.equipTrack, out.root);
        return out;
    }
    if (a.reloadLeft > 0 && w.reload > 0) {
        const t = clamp(1 - a.reloadLeft / w.reload);
        out.state = 'reload';
        out.progress = t;
        track(t, p.reloadTrack, out.root);
        if (kind === 'shotgun' && a.reloadTotal && w.reloadPerShell) {
            const elapsed = a.reloadTotal - a.reloadLeft, end = w.reloadEnd, per = w.reloadPerShell;
            const setup = range(elapsed, 0, w.reloadStart), settle = range(a.reloadLeft, 0, end);
            for (let i = 0; i < 6; i++)
                out.root[i] = p.root[i] * .55 * setup * settle;
            if (elapsed >= w.reloadStart && a.reloadLeft > end + 1e-7) {
                const f = 1 - ((a.reloadLeft - end) % per) / per, lift = envelope(f, .18, .34, .62, .82);
                out.shell = lift > .015;
                for (let i = 0; i < 6; i++)
                    out.mag[i] = p.mag[i] * lift;
                out.hand = envelope(f, 0, .18, .82, 1);
            }
            if (a.reloadLeft <= end) {
                const f = 1 - a.reloadLeft / end;
                out.actionHand = envelope(f, 0, .16, .65, 1);
                out.mechanism[2] = .16 * out.actionHand;
            }
        }
        else if (kind === 'shotgun') {
            // Historical preview without an authoritative total.
            const phase = (t - .19) / .19;
            if (phase >= 0 && phase < 3) {
                const f = phase % 1;
                const lift = envelope(f, .20, .38, .55, .80);
                out.shell = lift > .015;
                for (let i = 0; i < 6; i++)
                    out.mag[i] = p.mag[i] * lift;
                out.hand = envelope(f, 0, .20, .80, 1);
            }
            out.actionHand = envelope(t, .76, .82, .91, .99);
            out.mechanism[2] = .16 * out.actionHand;
        }
        else {
            track(t, p.magTrack, out.mag);
            out.hand = envelope(t, p.reach, p.grasp, p.seat, p.release);
            if (w.id === 'revolver') {
                // Swing the cylinder and its cartridge carrier together before the hand withdraws.
                const open = envelope(t, .28, .355, .59, .68);
                out.mechanism[0] = -.098 * open;
                out.mag[0] += out.mechanism[0];
            }
            else if (w.id === 'laser') {
                out.mechanism[2] = .018 * envelope(t, .70, .76, .82, .90);
            }
            else if (kind !== 'launcher') {
                if (kind === 'sniper' || kind === 'rifle' || kind === 'lmg') {
                    out.rightHand = envelope(t, .72, .81, .91, 1);
                    out.mechanism[2] = (kind === 'sniper' ? .10 : .065) * envelope(t, .81, .85, .85, .88);
                    out.mechanism[5] = kind === 'sniper' ? .40 * envelope(t, .79, .83, .88, .93) : 0;
                }
                else {
                    out.actionHand = envelope(t, p.release, .86, .92, 1);
                    out.mechanism[2] = (kind === 'pistol' ? .055 : .065) * envelope(t, .86, .88, .88, .94);
                }
            }
        }
        return out;
    }
    const age = a.attackAge ?? Infinity;
    if (kind === 'knife' && age < w.interval) {
        const t = clamp(age / w.interval);
        out.state = 'attack';
        out.progress = t;
        track(t, a.attackVariant ? SLASH_R : SLASH_L, out.root);
        out.knifeTool = Math.sin(Math.PI * t) * (a.attackVariant ? 1 : -1);
        return out;
    }
    if (inspectLeft > 0 && !aim) {
        const t = clamp(1 - inspectLeft / 1.65);
        out.state = 'inspect';
        out.progress = t;
        track(t, previousInspect ? p.previousInspect : p.inspectTrack, out.root);
        if (kind === 'knife') out.knifeTool = previousInspect ? Math.sin(Math.PI * t) :
            .78 * envelope(t, .065, .33, .54, .83) - .15 * envelope(t, .63, .76, .82, 1);
        return out;
    }
    if (age >= 0 && age < Math.min(w.interval, .30)) {
        const t = clamp(age / Math.min(w.interval, .30));
        const impulse = (1 - t) * (1 - t) * Math.min(1, age / .009 + .6), atten = aim ? .23 : 1;
        out.state = 'fire';
        out.root[2] = p.kick[0] * impulse * atten;
        out.root[3] = p.kick[1] * impulse * atten;
    }
    if (kind === 'sniper' && age < .70) {
        track(clamp(age / .70), BOLT, out.mechanism);
        out.rightHand = envelope(age, .06, .16, .40, .68);
    }
    else if (kind === 'shotgun' && age < .65) {
        track(clamp(age / .65), PUMP, out.mechanism);
        out.actionHand = envelope(age, .06, .15, .44, .65);
    }
    else if (w.id === 'revolver' && age < .16) {
        out.mechanism[5] = Math.PI / 3 * range(age, 0, .16);
    }
    else if (kind === 'pistol' && age < .09)
        track(clamp(age / .09), SLIDE, out.mechanism);
    else if (w.id === 'laser' && age < .12) {
        out.mechanism[2] = .018 * envelope(age, 0, .015, .04, .12);
    }
    else if ((kind === 'rifle' || kind === 'smg' || kind === 'lmg') && age < .08)
        track(clamp(age / .08), SMG_HANDLE, out.mechanism);
    return out;
}
export function applyOffset(part, offset) {
    part.position.copy(part.userData.home);
    part.rotation.copy(part.userData.angle);
    part.position.x += offset[0];
    part.position.y += offset[1];
    part.position.z += offset[2];
    part.rotation.x += offset[3];
    part.rotation.y += offset[4];
    part.rotation.z += offset[5];
}
// Transform an attachment point with the actual moving component's quaternion.
export function attachedHand(hand, part, offset, weight, scratch) {
    if (!hand || !part || weight <= 0)
        return;
    scratch.set(offset[0], offset[1], offset[2]).applyQuaternion(part.quaternion).add(part.position);
    hand.position.lerp(scratch, weight);
    hand.rotation.x += part.rotation.x * weight * .45;
    hand.rotation.y += part.rotation.y * weight * .45;
    hand.rotation.z += part.rotation.z * weight * .45;
}
