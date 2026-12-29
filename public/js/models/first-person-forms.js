import { dressGeometry, dressMaterial } from './vanguard-surfaces.js';
import { ProfileGeometry } from './profile-geometry.js';
import { CAMERA_ARM, VANGUARD_SURFACE, uniformColor } from './contract.js';
import { actorColor } from '../entities/solo.js';

// Build-time first-person Vanguarda geometry and zero-allocation limb basis solver.
// Each ViewModel owns its own geometry/material set; no buffers are created per frame.
const {
    graphite, steel, slate, rubber, palm, amber
} = VANGUARD_SURFACE;

const oct = [
    [-.54, -1], [.54, -1], [1, -.49], [1, .52],
    [.55, 1], [-.55, 1], [-1, .52], [-1, -.49]
];
// Rounded section for the exposed knife grips, compact section under the guns.
const rounded = [
    [-.60,-.86],[.60,-.86],[1,-.39],[1,.46],[.55,.91],[-.55,.91],[-1,.46],[-1,-.39]
];
const pent = [
    [0, -1], [.95, -.26], [.74, .92], [-.74, .92], [-.95, -.26]
];

function cross(ax, ay, az, bx, by, bz) {
    return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function norm3(v) {
    const d = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / d, v[1] / d, v[2] / d];
}

// Right-handed tube section around an arbitrary 3D segment axis so side quads
// and end caps always wind outward regardless of left/right mirroring.
function frame(from, to, upHint = [0, 0, 1]) {
    const t = norm3([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
    let r = cross(t[0], t[1], t[2], upHint[0], upHint[1], upHint[2]);
    if (Math.hypot(...r) < 1e-5) {
        const fallback = Math.abs(t[0]) < .8 ? [1,0,0] : [0,1,0];
        r = cross(...t, ...fallback);
    }
    r = norm3(r);
    const u = norm3(cross(r[0], r[1], r[2], t[0], t[1], t[2]));
    return { t, r, u };
}

function section(center, basis, rx, ry, shape = oct) {
    const { r, u } = basis;
    return shape.map(([su, sv]) => [
        center[0] + r[0] * rx * su + u[0] * ry * sv,
        center[1] + r[1] * rx * su + u[1] * ry * sv,
        center[2] + r[2] * rx * su + u[2] * ry * sv
    ]);
}

function ringY(y, w, d, shape = oct, x = 0, z = 0) {
    return shape.map(([u, v]) => [x + w * u, y, z + d * v]);
}

function face(g, color, points, reverse = false) {
    g.tint.set(color);
    for (let i = 2; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        g.triangle(points[0], reverse ? b : a, reverse ? a : b);
    }
}

function tubeStrip(g, rings, colorAt, bottom = true, top = true) {
    const pick = (band, facet) => typeof colorAt === 'function' ? colorAt(band, facet) : colorAt[band];
    if (bottom) {
        face(g, pick(0, 0), rings[0]);
    }
    for (let k = 1; k < rings.length; k++) {
        const lo = rings[k - 1], hi = rings[k];
        for (let i = 0; i < lo.length; i++) {
            const j = (i + 1) % lo.length;
            face(g, pick(k - 1, i), [lo[i], hi[i], hi[j], lo[j]]);
        }
    }
    if (top) {
        face(g, pick(rings.length - 2, 0), rings[rings.length - 1], true);
    }
}

// Raised beveled applique seated on a host surface (omits the buried back cap).
function applique(g, topColor, sideColor, baseOutline, lift, inset = .14) {
    const n = baseOutline.length;
    const center = [0, 0, 0], normal = [0, 0, 0];
    for (let i = 0; i < n; i++) {
        const a = baseOutline[i], b = baseOutline[(i + 1) % n];
        for (let j = 0; j < 3; j++) {
            center[j] += a[j] / n;
            const k = (j + 1) % 3, l = (j + 2) % 3;
            normal[j] += a[k] * b[l] - a[l] * b[k];
        }
    }
    const dot = normal[0] * lift[0] + normal[1] * lift[1] + normal[2] * lift[2];
    const base = dot < 0 ? [...baseOutline].reverse() : baseOutline;
    const top = base.map(p => [
        p[0] + (center[0] - p[0]) * inset + lift[0],
        p[1] + (center[1] - p[1]) * inset + lift[1],
        p[2] + (center[2] - p[2]) * inset + lift[2]
    ]);
    for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        face(g, sideColor, [base[i], base[j], top[j], top[i]]);
    }
    face(g, topColor, top);
}

function shadeHex(baseHex, factor) {
    const r = Math.min(255, Math.round(((baseHex >> 16) & 255) * factor));
    const g = Math.min(255, Math.round(((baseHex >> 8) & 255) * factor));
    const b = Math.min(255, Math.round((baseHex & 255) * factor));
    return (r << 16) | (g << 8) | b;
}

// Upper sleeve uses relative neutral shades multiplied by sleeve material.color
// so team changes can also inspect arm.upper.material.color directly.
function buildUpperArm(sign) {
    const g = new ProfileGeometry();
    const h = CAMERA_ARM.upper / 2;
    const base = 0xffffff, fold = 0xc2cad2, shoulder = 0xe4ebf2, seam = 0xaab4be;
    const rings = [
        ringY(-h - .016, .046, .048),
        ringY(-h + .024, .073, .077),
        ringY(-.04, .068, .072),
        ringY(.13, .063, .066),
        ringY(h + .024, .057, .060)
    ];
    const outerFacet = sign > 0 ? 2 : 6;
    tubeStrip(g, rings, (band, facet) => {
        if (band === 0 || band === 1 && facet === outerFacet) return shoulder;
        if (band >= 2 && (facet === 0 || facet === 7 || facet === 1)) return fold;
        if (facet === 4) return seam;
        return base;
    }, true, true);
    return g.build();
}

// Full tactical Vanguarda forearm sleeve: zero bare skin, reinforced bracer and elbow pad.
function buildLowerArm(sign, sleeveColor) {
    const g = new ProfileGeometry();
    const h = CAMERA_ARM.lower / 2;
    const cloth = sleeveColor;
    const clothDark = shadeHex(sleeveColor, .78);
    const clothLight = shadeHex(sleeveColor, 1.12);
    const rings = [
        ringY(-h - .024, .054, .057, oct, 0, .003),
        ringY(-h + .022, .062, .065, oct, 0, .002),
        ringY(-.065, .060, .063),
        ringY(.075, .053, .056),
        ringY(h - .018, .046, .049),
        ringY(h + .010, .042, .044)
    ];
    const camSide = sign > 0 ? 6 : 2;
    tubeStrip(g, rings, (band, facet) => {
        if (band === 0) return clothDark;
        if (band === 4) return rubber;
        if (facet === 4) return band === 1 ? graphite : slate;
        if (facet === 0 || facet === camSide) return clothLight;
        if (facet === 7 || facet === 1) return clothDark;
        return cloth;
    }, true, true);

    // Articulated elbow cap on the +Z extensor ridge.
    applique(g, graphite, rubber, [
        [-.026, -h + .004, .057], [.026, -h + .004, .057],
        [.029, -.105, .058], [-.029, -.105, .058]
    ], [0, 0, .013], .16);

    // Camera-facing diagonal Vanguarda forearm bracer with steel edge trim.
    const sx = sign > 0 ? -1 : 1;
    applique(g, slate, graphite, [
        [sx * .003, -.042, -.057], [sx * .024, -.018, -.056],
        [sx * .022, .126, -.049], [sx * .004, .110, -.050]
    ], [0, 0, -.009], .14);
    applique(g, steel, graphite, [
        [sx * .010, -.014, -.062], [sx * .017, -.004, -.062],
        [sx * .016, .092, -.057], [sx * .010, .083, -.058]
    ], [0, 0, -.005], .08);
    return g.build();
}

// Sculpted Vanguarda cuff collar with rubber seal, steel clasp and discreet amber mark.
function buildCuff(sign, accentHex) {
    const g = new ProfileGeometry();
    const rings = [
        ringY(-.039, .046, .048),
        ringY(-.033, .052, .055),
        ringY(-.016, .056, .059),
        ringY(.018, .053, .056),
        ringY(.032, .046, .048),
        ringY(.037, .031, .032)
    ];
    tubeStrip(g, rings, (band, facet) => {
        if (band !== 2) return rubber;
        if (facet === 0 || facet === 4) return slate;
        return graphite;
    }, false, false);

    // Leave a clear seam between the inserts on the sloping cuff face.
    const sx = sign > 0 ? -1 : 1;
    applique(g, amber, rubber, [
        [sx * .004, .004, -.055], [sx * .026, .004, -.055],
        [sx * .026, .015, -.054], [sx * .004, .015, -.054]
    ], [0,0,-.005], .06);
    applique(g, amber, rubber, [
        [sx * .019, -.012, -.056], [sx * .026, -.012, -.056],
        [sx * .026, .002, -.055], [sx * .019, .002, -.055]
    ], [0,0,-.005], .06);

    // Subtle steel retention buckle and optional team/FFA identification pip.
    applique(g, steel, graphite, [
        [-sx * .022, -.010, -.056], [-sx * .005, -.010, -.056],
        [-sx * .005, .003, -.055], [-sx * .022, .003, -.055]
    ], [0,0,-.005], .08);
    if (accentHex !== amber) {
        applique(g, accentHex, rubber, [
            [-sx * .022, .007, -.055], [-sx * .007, .007, -.055],
            [-sx * .007, .014, -.054], [-sx * .022, .014, -.054]
        ], [0,0,-.005], .06);
    }
    return g.build();
}

function addArticulatedDigit(g, joints, radii, upHint, plateColor = slate, profile = pent) {
    const rings = [];
    for (let i = 0; i < joints.length; i++) {
        const a = joints[Math.max(0, i - 1)];
        const b = joints[Math.min(joints.length - 1, i + 1)];
        // Carry the previous section around the bend. A fixed world up vector
        // reverses the fingertip faces as a curled finger passes through vertical.
        const basis = frame(a, b, upHint);
        upHint = basis.u;
        rings.push(section(joints[i], basis, radii[i][0], radii[i][1], profile));
    }
    // The last band closes the fingertip.
    // Facet 2 connects palmar corners (+U); facets 0 and 4 form the two-plane dorsal armor ridge (-U).
    tubeStrip(g, rings, (band, facet) => {
        if (profile === rounded) {
            if (band === 1 || band === 3) return facet === 4 ? graphite : 0x2e3843;
            if (facet === 0 || facet === 7) return slate;
            return facet === 4 ? palm : graphite;
        }
        if (band === 1) return rubber;
        if (facet === 2) return palm;
        if (facet === 0 || facet === 4) return band === 0 ? plateColor : slate;
        return graphite;
    }, false, true);
}

// Shells share the IK wrist seal, then diverge into a trigger grip, an open
// fore-end cradle or a closed knife grip. All joints are baked at model load.
function buildGlove(left = false) {
    const g = new ProfileGeometry();
    const side = left ? -1 : 1;
    const up = [0, 1, 0];
    const axis = frame([0, 0, 0], [0, 0, -1], up);
    const seal = left ? [0, CAMERA_ARM.wristY, CAMERA_ARM.wristZ + .013] :
        [CAMERA_ARM.triggerX, CAMERA_ARM.triggerY, CAMERA_ARM.triggerZ + .014];
    const shell = [
        section(seal, axis, .041, .039),
        section(left ? [0,-.024,.053] : [.029,-.025,.042], axis, .042, .038),
        section([side * .008, -.011, .019], axis, .041, .044),
        section([side * .015, -.004, -.015], axis, .038, left ? .034 : .044),
        section([side * .020, -.004, left ? -.071 : -.035], axis, .026, .033)
    ];
    tubeStrip(g, shell, (band, face) => {
        if (!band) return rubber;
        if (face === 4) return palm;
        return face === (left ? 6 : 2) ? slate : graphite;
    });

    // A shaped pad follows the back of the hand. Its two end facets sit inside
    // the glove so the trim stays attached even when seen against the sky.
    const pad = (x, y, z) => [side * x, y, z];
    const end = left ? -.053 : -.020;
    applique(g, graphite, rubber, [
        pad(left ? .034 : .062,-.029,.040), pad(left ? .038 : .059,.001,.035),
        pad(.046,.016,-.005), pad(.044,.008,end), pad(.045,-.021,end), pad(.046,-.032,.002)
    ], pad(.013,0,0), .09);
    const ridge = left ? .050 : .063;
    applique(g, slate, steel, [
        pad(ridge,-.015,.022), pad(ridge,.002,.021),
        pad(.055,.008,-.009), pad(.056,-.013,-.011)
    ], pad(.006,0,0), .14);
    applique(g, amber, graphite, [
        pad(ridge,-.020,.029), pad(ridge,-.003,.029),
        pad(ridge,-.003,.024), pad(ridge,-.020,.024)
    ], pad(.006,0,0), .10);

    const thumb = left ? [
        [-.018, .008, .033], [-.030, .037, .006], [-.023, .059, -.019],
        [-.012, .069, -.054], [-.007, .066, -.064]
    ] : [
        [-.016, .009, .039], [-.040, .033, .018], [-.052, .042, -.013],
        [-.052, .042, -.049], [-.047, .038, -.057]
    ];
    addArticulatedDigit(g, thumb, [[.021,.021],[.018,.019],[.016,.016],
        [.013,.014],[.009,.008]], up, slate);

    for (let i = 0; i < 4; i++) {
        const r = [.0125,.013,.0118,.010][i];
        const z = -.064 + .022 * i;
        const y = .031 - .022 * i;
        const tip = [.066,.074,.071,.061][i];
        // Close the fingers around the axis of the actual grip. The support
        // fingers cross below the barrel while the thumb rises on its left flank.
        const joints = left ? [
            [-.023,-.012,z], [.017,-.026,z], [tip-.009,-.022,z-.002],
            [tip,.008,z-.004], [tip-.004,.018,z-.004]
        ] : i === 0 ? [
            [.029,.023,-.013], [.031,.038,-.047], [.019,.042,-.079],
            [-.005,.041,-.091], [-.020,.040,-.080]
        ] : [
            [.031,y,-.007], [.039,y,-.029], [.021,y+.002,-tip+.009],
            [-.037,y+.003,-tip+.008], [-.051,y+.004,-tip+.034]
        ];
        addArticulatedDigit(g, joints, [[r*1.1,r],[r,r],[r*.95,r*.92],
            [r*.87,r*.81],[r*.58,r*.56]], left ? [0,0,-1] : up);
    }
    return g.build();
}

function setQuaternionFromBasis(q, xx, xy, xz, yx, yy, yz, zx, zy, zz) {
    const t = xx + yy + zz;
    if (t > 0) {
        const s = Math.sqrt(t + 1) * 2;
        q.set((yz - zy) / s, (zx - xz) / s, (xy - yx) / s, .25 * s);
    } else if (xx > yy && xx > zz) {
        const s = Math.sqrt(1 + xx - yy - zz) * 2;
        q.set(.25 * s, (xy + yx) / s, (zx + xz) / s, (yz - zy) / s);
    } else if (yy > zz) {
        const s = Math.sqrt(1 + yy - xx - zz) * 2;
        q.set((xy + yx) / s, .25 * s, (yz + zy) / s, (zx - xz) / s);
    } else {
        const s = Math.sqrt(1 + zz - xx - yy) * 2;
        q.set((zx + xz) / s, (yz + zy) / s, .25 * s, (xy - yx) / s);
    }
}

function orientSegment(node, ax, ay, az, bx, by, bz, px, py, pz) {
    node.position.set((ax + bx) * .5, (ay + by) * .5, (az + bz) * .5);
    let yx = bx - ax, yy = by - ay, yz = bz - az;
    const yn = Math.hypot(yx, yy, yz) || 1;
    yx /= yn;
    yy /= yn;
    yz /= yn;
    const dot = px * yx + py * yy + pz * yz;
    let zx = px - dot * yx, zy = py - dot * yy, zz = pz - dot * yz;
    let zn = Math.hypot(zx, zy, zz);
    if (zn < 1e-5) {
        const q = Math.abs(yy) < .9 ? 1 : 0;
        const d = q * yy + (1 - q) * yx;
        zx = 1 - q - d * yx;
        zy = q - d * yy;
        zz = -d * yz;
        zn = Math.hypot(zx, zy, zz) || 1;
    }
    zx /= zn;
    zy /= zn;
    zz /= zn;
    const xx = yy * zz - yz * zy;
    const xy = yz * zx - yx * zz;
    const xz = yx * zy - yy * zx;
    setQuaternionFromBasis(node.quaternion, xx, xy, xz, yx, yy, yz, zx, zy, zz);
}

// Continuous elbow-hinge orientation: zero allocations, no twist flip across poses.
export function orientFirstPersonArm(arm) {
    const s = arm.start, e = arm.elbow, d = arm.end, p = arm.localPole;
    let ux = e.x - s.x, uy = e.y - s.y, uz = e.z - s.z;
    const un = Math.hypot(ux, uy, uz) || 1;
    ux /= un;
    uy /= un;
    uz /= un;
    let fx = d.x - e.x, fy = d.y - e.y, fz = d.z - e.z;
    const fn = Math.hypot(fx, fy, fz) || 1;
    fx /= fn;
    fy /= fn;
    fz /= fn;
    const bend = Math.hypot(uy * fz - uz * fy, uz * fx - ux * fz, ux * fy - uy * fx);
    const useHinge = bend > 1e-4;
    orientSegment(
        arm.upper, s.x, s.y, s.z, e.x, e.y, e.z,
        useHinge ? -fx : p.x, useHinge ? -fy : p.y, useHinge ? -fz : p.z
    );
    orientSegment(
        arm.lower, e.x, e.y, e.z, d.x, d.y, d.z,
        useHinge ? ux : p.x, useHinge ? uy : p.y, useHinge ? uz : p.z
    );
    arm.cuff.position.copy(e).lerp(d, .93);
    arm.cuff.quaternion.copy(arm.lower.quaternion);
}

function resolveAccentHex(actor) {
    if (!actor || !actor.team && actor.colorIndex == null && actor.color == null && actor.id !== 'VOCÊ') {
        return amber;
    }
    const css = actorColor({
        team: actor.team ?? null,
        id: actor.id,
        colorIndex: actor.colorIndex ?? actor.color
    });
    return css ? Number.parseInt(css.slice(1), 16) : amber;
}

// The grip lies diagonally across the right palm. All finger centres use the
// same local handle axis as the knife socket in the view model.
export const KNIFE_GRIP = Object.freeze({ angle: .37, roll: .55, across: -.021, depth: .016, pad: .011 });

// Three narrow channels and four pads are part of the dorsal surface. Running
// the stitches through the same rings keeps them flush as the palm tapers.
const dorsalProfile = [
    [-.56,-1],[.56,-1],[.93,-.66],[1,.12],[.955,.68],
    [.81,.94],[.53,.99],[.49,.93],[.45,.995],[.04,1.04],
    [0,.98],[-.04,1.04],[-.45,.995],[-.49,.93],[-.53,.99],
    [-.81,.94],[-.955,.68],[-1,.12],[-.93,-.66]
];

function gloveFabric(band, facet) {
    if (band === 0) return rubber;
    if (band < 6) {
        if (band === 2 || band === 4) return facet > 4 && facet < 15 ? slate : rubber;
        if (band === 3 && facet > 5 && facet < 14) return 0x303c47;
        return graphite;
    }
    if (facet < 2 || facet > 16) return palm;
    if (facet === 6 || facet === 9 || facet === 12) return graphite;
    if (facet === 7 || facet === 10 || facet === 13)
        return band === 6 || band === 7 ? steel : slate;
    return facet < 5 || facet > 14 ? 0x2f3943 : 0x394550;
}

// The open glove has a curved knuckle line. The index finger and thumb
// close separately from the other three fingers as the guard tightens.
function knifeSurface(open, curl, pinch) {
    const g = new ProfileGeometry();
    const axis = frame([0,0,0], [0,0,-1], [0,1,0]);
    const ring = (x, y, z, w, h, slope = 0) => {
        const band = section([x,y,z], axis, w, h, dorsalProfile);
        for (const p of band) {
            p[2] += slope * p[0];
            if (!open && z < 0 && p[1] > y) {
                // Each pad crests on the knuckle, shorter at the little finger.
                const outer = Math.abs(p[0]) / w;
                p[2] += .009 * outer * outer - .002;
                p[1] += .003 * (p[0] < -.028 ? pinch : curl);
            }
        }
        return band;
    };
    const palmShell = rings => {
        // Cut a stitched wrist strap directly into the shell. Its ends follow
        // the seam on the thumb side so there is no second surface to shimmer.
        const start = rings[1], end = rings[2];
        const piping = (t, height) => start.map((a, i) => {
            const b = end[i], side = dorsalProfile[i][0];
            const amount = t + (open ? side : -side) * .085;
            const v = a.map((x, j) => x + amount * (b[j] - x));
            v[1] += height * dorsalProfile[i][1];
            v[0] += height * side;
            return v;
        });
        rings.splice(2, 0, piping(.20,.0016), piping(.28,.0018), piping(.82,.0018), piping(.89,.0004));
        tubeStrip(g, rings, gloveFabric, false, false);
        // A centred fan avoids crossing the valleys in the padded outline.
        for (const edge of [rings[0], rings[rings.length-1]]) {
            const center = [0,0,0];
            for (const p of edge)
                for (let i = 0; i < 3; i++) center[i] += p[i] / edge.length;
            center[2] += edge === rings[0] ? .002 : -.002;
            for (let i = 0; i < edge.length; i++)
                face(g, graphite, [center,edge[i],edge[(i+1)%edge.length]], edge !== rings[0]);
        }
    };
    const seal = ring(0, CAMERA_ARM.wristY, CAMERA_ARM.wristZ + .013, .036, .033);
    const digit = (points, r, hint, base = 0) => {
        const sizes = points.map((_, i) => {
            const t = i / (points.length - 1);
            const scale = r * (1.05 - .13*t - .38*t**14 + base * (1 - t)**2);
            return [scale, scale * .98];
        });
        addArticulatedDigit(g, points, sizes, hint, graphite, rounded);
    };
    if (open) {
        palmShell([
            seal, ring(0,-.018,.054,.042,.034), ring(.002,-.005,.024,.048,.031),
            ring(-.001,.005,-.012,.052,.026), ring(-.001,.007,-.037,.051,.022),
            ring(.001,.004,-.048,.043,.017)
        ]);
        for (let j = 0; j < 4; j++) {
            const x = [.038,.013,-.012,-.036][j];
            const spread = [.012,.002,-.008,-.016][j];
            const z = [-.039,-.045,-.040,-.032][j];
            const length = [.084,.092,.085,.066][j];
            const flex = (j === 0 ? pinch : curl) * [1,.90,1,1.12][j];
            // Three articulated phalanges, with a rounded pad at the last joint.
            const points = [[x,.008,z+.016],[x,.015,z]];
            let py = .015, pz = z;
            const bend = [.11,.21,.33,.46][j];
            const angles = [bend-.30+.43*flex, bend+.46+.92*flex, bend+1.11+1.02*flex];
            for (let k = 0; k < 3; k++) {
                const span = length * [.47,.29,.17][k];
                py -= Math.sin(angles[k]) * span;
                pz -= Math.cos(angles[k]) * span;
                points.push([x+spread*[.60,.87,1][k],py,pz]);
            }
            points.push([x+spread, py - .006*Math.sin(angles[2]), pz - .006*Math.cos(angles[2])]);
            digit(points,[.0129,.0132,.0128,.0116][j],[1,0,0]);
        }
        digit([[.022,-.007,.036],[.044,-.010,.013],[.061,-.018,-.009],
            [.076-.006*pinch,-.026,-.035],[.078-.013*pinch,-.018,-.057],
            [.076-.015*pinch,-.012,-.065]], .0155, [0,1,0], .54);
    } else {
        const { angle, pad, depth } = KNIFE_GRIP;
        const slope = Math.tan(angle);
        palmShell([
            seal, ring(.001,-.011,.048,.043,.034,.06), ring(.001,.005,.020,.050,.034,.12),
            ring(.001,.015,.002,.054,.029,.23), ring(.002,.021,-.026,.057,.025,slope),
            ring(.007,.019,-.046,.056,.022,slope),
            ring(.010,.011,-.060,.055,.020,slope), ring(.012,-.002,-.065,.053,.015,slope)
        ]);
        // Fingers pass over the top ridge, behind the handle, then back under
        // it. Keep the first two joints fixed as the fingertips tighten.
        for (let j = 0; j < 4; j++) {
            const lateral = [-.043,-.014,.014,.041][j];
            const x = lateral*Math.cos(angle), z = lateral*Math.sin(angle)-depth;
            const at = (height, offset) => [
                x - offset*Math.sin(angle), height-pad, z + offset*Math.cos(angle)
            ];
            const bend = (j === 0 ? pinch : curl) * .004;
            const reach = [.030,.032,.030,.024][j];
            digit([at(.023,.019),at(.034,-.009),at(.026,-.026),at(.004,-.034),
                at(-.022,-.027),at(-.035,-.003),at(-.029+bend,.021),at(-.018+bend,reach)],
                [.0157,.016,.0155,.0145][j], [Math.cos(angle),0,Math.sin(angle)]);
        }
        digit([[-.022,-.005,.035],[-.046,.001,.019],[-.059,.001,-.002],
            [-.063,-.011,-.022],[-.057,-.030,-.032],[-.040,-.042+pinch*.004,-.033],
            [-.029,-.041+pinch*.004,-.033]], .018, [0,1,0], .40);
    }

    return g;
}

// Keep identical corner order in the three poses, including hard edges.
// Three interpolates the positions and normals on the GPU in the same draw.
function knifeGlove(open) {
    const build = (curl, pinch) => {
        const geo = knifeSurface(open, curl, pinch).build();
        const mesh = geo.index ? geo.toNonIndexed() : geo;
        // Mix adjacent face normals only on these cloth shells. Keep a little
        // of each facet so the knuckles read in low light.
        const { position, normal } = mesh.attributes;
        const groups = new Map();
        for (let i = 0; i < position.count; i++) {
            const key = position.getX(i) + ',' + position.getY(i) + ',' + position.getZ(i);
            let group = groups.get(key);
            if (!group) groups.set(key, group = []);
            group.push(i);
        }
        for (const indices of groups.values()) {
            let x = 0, y = 0, z = 0;
            for (const i of indices) {
                x += normal.getX(i);
                y += normal.getY(i);
                z += normal.getZ(i);
            }
            const k = 3 / (Math.hypot(x,y,z) || 1);
            for (const i of indices) {
                normal.setXYZ(i, ...norm3([normal.getX(i)+x*k, normal.getY(i)+y*k, normal.getZ(i)+z*k]));
            }
        }
        return mesh;
    };
    const rest = build(0,0);
    const closed = build(1,0), finger = build(0,1);
    rest.morphAttributes.position = [closed.attributes.position, finger.attributes.position];
    rest.morphAttributes.normal = [closed.attributes.normal, finger.attributes.normal];
    rest.computeBoundingBox();
    rest.computeBoundingSphere();
    return rest;
}

function fittedGlove(vertical) {
    const g = new ProfileGeometry();
    const axis = frame([0,0,0], [0,0,-1], [0,1,0]);
    const ring = (x, y, z, w, h) => section([-x,y,z],axis,w,h);
    const lateral = vertical ? .024 : .011;
    const top = vertical ? .003 : -.015;
    tubeStrip(g, [
        ring(0,CAMERA_ARM.wristY,CAMERA_ARM.wristZ+.013,.041,.039),
        ring(.004,-.017,.049,.041,.038),
        ring(lateral,top,.017,.042,.039),
        ring(lateral+.005,top+.003,-.023,.038,.037),
        ring(lateral+.009,top,-.052,.036,.026)
    ], (k,f) => !k ? rubber : f === 4 ? palm : f === 3 || f === 5 ? slate : graphite);
    const digit = (joints, r, facing) => {
        addArticulatedDigit(g,joints,[[1.2*r,r],[r,r],[.96*r,.94*r],[.89*r,.84*r],[.63*r,.66*r]],facing);
    };
    for (let j = 0; j < 4; j++) {
        const z = -.065 + .023*j, y = .032 - .022*j;
        const r = [.012,.0124,.0116,.0104][j];
        const curl = [.004,.009,.005,-.006][j];
        if (vertical) {
            digit([[-.034,y,-.026],[-.02,y,-.053],[.015,y,-.057],
                [.044,y,-.037],[.045,y,-.015+curl]],r,[0,1,0]);
        } else {
            digit([[-.021,-.016,z],[.012,-.017,z],[.046,-.010,z],
                [.062,.014,z],[.061,.037+curl,z]],r,[0,0,-1]);
        }
    }
    const thumb = vertical ?
        [[-.011,.016,.023],[.008,.036,.033],[.03,.046,.028],[.044,.044,.011],[.045,.041,-.005]] :
        [[-.016,.001,.024],[-.024,.032,.006],[-.021,.056,-.019],[-.016,.073,-.043],[-.012,.078,-.063]];
    digit(thumb,.016,[0,1,0]);
    const x = -lateral - .036;
    applique(g,slate,graphite,[[x,-.027,.021],[x,.007,.015],[x,.008,-.032],
        [x,-.022,-.037]],[-.007,0,0],.14);
    applique(g,steel,rubber,[[x-.005,-.016,.012],[x-.005,.001,.012],
        [x-.005,.001,.002],[x-.005,-.016,.002]],[-.004,0,0]);
    return g.build();
}

export class FirstPersonRig {
    constructor(THREE, tile = null) {
        this.tile = tile;
        this.THREE = THREE;
        this.team = null;
        this.accentHex = amber;
        const sleeveHex = uniformColor(null);
        this.materials = {
            sleeve: new THREE.MeshStandardMaterial({
                color: sleeveHex, emissive: sleeveHex, emissiveIntensity: .14,
                roughness: .94, metalness: 0, envMapIntensity: .06, vertexColors: true
            }),
            forearm: new THREE.MeshStandardMaterial({
                color: 0xfbfcfd, emissive: 0x1a2129, emissiveIntensity: .14,
                roughness: .88, metalness: 0, envMapIntensity: .07, vertexColors: true
            }),
            cuff: new THREE.MeshStandardMaterial({
                color: 0xf7f9fb, emissive: 0x181e25, emissiveIntensity: .12,
                roughness: .64, metalness: .12, envMapIntensity: .10, vertexColors: true
            }),
            glove: new THREE.MeshStandardMaterial({
                color: 0xfafbfc, emissive: 0x171d24, emissiveIntensity: .14,
                roughness: .68, metalness: .08, envMapIntensity: .10, vertexColors: true
            })
        };
        this.staticGeometries = {
            upperLeft: buildUpperArm(-1),
            upperRight: buildUpperArm(1),
            gloveLeft: buildGlove(true),
            gloveRight: buildGlove(false),
            gloveKnife: knifeGlove(false),
            gloveGuard: knifeGlove(true),
            gloveVertical: fittedGlove(true),
            gloveCradle: fittedGlove(false)
        };
        if (tile) {
            for (const material of Object.values(this.materials)) dressMaterial(material, tile);
            for (const [key, geometry] of Object.entries(this.staticGeometries)) {
                dressGeometry(geometry, key.startsWith('upper') ? 'sleeve' : 'glove');
            }
        }
        this.dynamicGeometries = this.buildDynamic(sleeveHex, amber);
        this.armBindings = [];
    }

    buildDynamic(sleeveHex, accentHex) {
        const next = {
            lowerLeft: buildLowerArm(-1, sleeveHex),
            lowerRight: buildLowerArm(1, sleeveHex),
            cuffLeft: buildCuff(-1, accentHex),
            cuffRight: buildCuff(1, accentHex)
        };
        if (this.tile) {
            dressGeometry(next.lowerLeft, 'forearm');
            dressGeometry(next.lowerRight, 'forearm');
            dressGeometry(next.cuffLeft, 'cuff');
            dressGeometry(next.cuffRight, 'cuff');
        }
        return next;
    }

    setOperator(actor = null) {
        const team = actor?.team ?? null;
        const accentHex = resolveAccentHex(actor);
        if (team === this.team && accentHex === this.accentHex) {
            return false;
        }
        this.team = team;
        this.accentHex = accentHex;
        const sleeveHex = uniformColor(team);
        const mat = this.materials.sleeve;
        if (mat.color?.setHex) {
            mat.color.setHex(sleeveHex);
            mat.emissive.setHex(sleeveHex);
        } else {
            mat.color = sleeveHex;
            mat.emissive = sleeveHex;
        }
        const prev = this.dynamicGeometries;
        const next = this.buildDynamic(sleeveHex, accentHex);
        this.dynamicGeometries = next;
        for (const arm of this.armBindings) {
            arm.lower.geometry = arm.sign < 0 ? next.lowerLeft : next.lowerRight;
            arm.cuff.geometry = arm.sign < 0 ? next.cuffLeft : next.cuffRight;
        }
        for (const geo of Object.values(prev)) {
            geo.dispose();
        }
        return true;
    }

    setGrip(handGroup, key) {
        const mesh = handGroup.children[0];
        mesh.geometry = this.staticGeometries[key];
        if (mesh.geometry.morphAttributes.position) mesh.updateMorphTargets();
    }

    populateHand(handGroup, left = false, knife = false) {
        const { THREE } = this;
        const geo = knife ? this.staticGeometries.gloveKnife :
            left ? this.staticGeometries.gloveLeft : this.staticGeometries.gloveRight;
        const mesh = new THREE.Mesh(geo, this.materials.glove);
        mesh.name = knife ? 'vanguard-glove-knife' : left ? 'vanguard-glove-left' : 'vanguard-glove-right';
        handGroup.add(mesh);
        return mesh;
    }

    makeArm(weaponGroup, handGroup, sign) {
        const { THREE } = this;
        const sleeve = handGroup.userData.sleeve;
        if (sleeve) {
            handGroup.remove(sleeve);
        }
        const upper = new THREE.Mesh(
            sign < 0 ? this.staticGeometries.upperLeft : this.staticGeometries.upperRight,
            this.materials.sleeve
        );
        upper.name = sign < 0 ? 'vanguard-upper-left' : 'vanguard-upper-right';
        const lower = new THREE.Mesh(
            sign < 0 ? this.dynamicGeometries.lowerLeft : this.dynamicGeometries.lowerRight,
            this.materials.forearm
        );
        lower.name = sign < 0 ? 'vanguard-lower-left' : 'vanguard-lower-right';
        const cuff = new THREE.Mesh(
            sign < 0 ? this.dynamicGeometries.cuffLeft : this.dynamicGeometries.cuffRight,
            this.materials.cuff
        );
        cuff.name = sign < 0 ? 'vanguard-cuff-left' : 'vanguard-cuff-right';
        weaponGroup.add(upper, lower, cuff);
        const arm = {
            h: handGroup, sign, upper, lower, cuff,
            shoulder: new THREE.Vector3(sign * CAMERA_ARM.shoulderX, CAMERA_ARM.shoulderY, CAMERA_ARM.shoulderZ),
            pole: sign < 0 ? new THREE.Vector3(-.56, -1, 1.12) : new THREE.Vector3(.85, -1, 1.06),
            start: new THREE.Vector3(), elbow: new THREE.Vector3(), end: new THREE.Vector3(),
            target: new THREE.Vector3(), localPole: new THREE.Vector3(), inv: new THREE.Quaternion(),
            reachError: 0
        };
        this.armBindings.push(arm);
        return arm;
    }
}
