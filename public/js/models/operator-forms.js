import { MEDIUM, DISTANT } from './model-detail.js';
import { ProfileGeometry } from './profile-geometry.js';
import { OPERATOR_ARM } from './contract.js';
import { LEG } from '../entities/leg-pose.js';

// All forms are authored in pivot space. -Z faces the camera in a front view.
// Use a continuous strip for fabric, hems and protective edges instead of stacking
// closed solids at every change of color. Leave only buried ends uncapped.
const plate = 0x29323c, rubber = 0x171e26, steel = 0x6c7a85, shadow = 0x10171e;
const slate = 0x465362, pants = 0x374450, weave = 0x2e3945, amber = 0xf4a34e;
const oct = [[-.54,-1],[.54,-1],[1,-.49],[1,.52],[.55,1],[-.55,1],[-1,.52],[-1,-.49]];
const hex = [[-.59,-1],[.59,-1],[1,0],[.59,1],[-.59,1],[-1,0]];
const crest = [[0,-1],[.67,-.88],[1,-.32],[.93,.57],[.48,1],[-.48,1],[-.93,.57],[-1,-.32],[-.67,-.88]];

function ring(y, w, d, shape = hex, z = 0, tilt = 0) {
    return shape.map(([u, v]) => [w * u, y + tilt * v, z + d * v]);
}

function face(g, color, points, reverse = false) {
    g.tint.set(color);
    for (let i = 2; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        g.triangle(points[0], reverse ? b : a, reverse ? a : b);
    }
}

function strip(g, rings, colors, bottom = true, top = true, contour = rings) {
    // Only omit intermediate rings that repeat the profile for a change of color.
    g.trace(contour);
    if (bottom) face(g, colors[0], rings[0]);
    g.detail?.bands(g.positions.length / 3, rings);
    for (let k = 1; k < rings.length; k++) {
        const lo = rings[k - 1], hi = rings[k];
        for (let i = 0; i < lo.length; i++) {
            const j = (i + 1) % lo.length;
            face(g, colors[k - 1], [lo[i], hi[i], hi[j], lo[j]]);
        }
    }
    if (top) face(g, colors.at(-1), rings.at(-1), true);
}

// Clockwise as viewed along +Z. Orient the mirrored half outwards too.
function graphic(g, color, coords, z, s = 1) {
    const start = g.positions.length / 3;
    face(g, color, coords.map(([x, y]) => [x * s, y, typeof z === 'number' ? z : z(x, y)]), s < 0);
    // Semantic palette slots and the recessed eye plane always remain.
    if (typeof color === 'number' && color !== 0xb67954) {
        g.detail?.mark(start, g.positions.length / 3, color === slate || color === plate ? DISTANT : MEDIUM);
    }
}

function helmet(g, { accent, crown, mask, band }) {
    strip(g, [
        ring(-.135,.09,.099,hex,.004), ring(-.051,.132,.134,hex,.004),
        ring(.074,.125,.138,hex,.003)
    ], [rubber, plate], true, false);
    strip(g, [
        ring(.033,.143,.157,crest,0,-.027),
        ring(.089,.133,.146,crest,0,-.013), ring(.14,.09,.1,crest), ring(.166,.042,.053,crest)
    ], [slate, crown, crown], false);
    const spine = [[.07,-.158,.047],[.103,-.147,.045],[.141,-.101,.036],[.167,-.053,.034],
        [.167,.053,.034],[.141,.101,.036],[.077,.147,.045]];
    for (let j = 1; j < spine.length; j++) {
        const [y,z,x] = spine[j - 1], [h,d,w] = spine[j];
        face(g, band, [[-x,y,z],[-w,h,d],[w,h,d],[x,y,z]]);
    }
    const chin = [[0,-.13,-.163],[.06,-.092,-.145],[.12,-.072,-.031],[-.12,-.072,-.031],[-.06,-.092,-.145]];
    const brow = [[0,.001,-.168],[.074,-.021,-.143],[.129,.014,-.048],[-.129,.014,-.048],[-.074,-.021,-.143]];
    strip(g, [chin,brow], [plate]);
    // The two sides of the visible eye opening meet at the nose bridge.
    // Skin, eye sockets and pupils share the same slope. The temple seal
    // starts exactly at the skin edge, so no strip can show through in profile.
    const plane = x => -.149 + .132 * x;
    const temple = .073;
    const visor = y => [[0,y,plane(0)],[temple,y,plane(temple)],[-temple,y,plane(temple)]];
    g.trace([visor(-.014), visor(.059)]);
    // Recessed eye strip and a folded two-plane half mask.
    for (const s of [-1, 1]) {
        const eye = (color, points, depth) => graphic(g, color, points, x => plane(x) - depth, s);
        eye(0xb67954, [[0,.059],[temple,.055],[temple,-.014],[0,-.014]], 0);
        eye(0x5c342b, [[.011,.021],[.052,.027],[.065,.017],[.044,.006],[.016,.009]], .002);
        eye(0xead6bd, [[.016,.017],[.049,.022],[.059,.016],[.041,.01],[.021,.011]], .004);
        eye(shadow, [[.026,.021],[.045,.024],[.044,.009],[.028,.009]], .006);
        eye(0x292124, [[.008,.033],[.054,.041],[.068,.031],[.05,.033],[.011,.023]], .007);
        face(g, mask, [[0,.001,-.169],[s*.074,-.021,-.144],[s*.06,-.092,-.146],[0,-.13,-.164]], s < 0);
        face(g, rubber, [[0,.001,-.168],[0,.014,-.152],[s*.078,-.008,-.143],[s*.074,-.021,-.143]], s < 0);
        for (let i = 0; i < 2; i++) {
            const y = -.035 - i*.017;
            graphic(g, shadow, [[.078,y],[.106,y+.013],[.106,y+.005],[.078,y-.008]], x => -.145 + (x-.078)*1.55, s);
        }
        // Ear cup with a raised inset and a colored temple marking.
        const ear = [[.047,-.061],[.041,.06],[-.071,.047],[-.067,-.049]];
        g.panel(rubber, ear.map(([y,z]) => [s*.154,y,z]), [-s*.05,0,0]);
        face(g, slate, ear.map(([y,z]) => [s*.156,y*.72,z*.72]), s < 0);
        face(g, accent, [[s*.145,.065,-.061],[s*.145,.045,.047],[s*.145,.028,.045],[s*.145,.046,-.063]], s < 0);
        face(g, rubber, [
            [s*temple,.055,plane(temple)], [s*.131,.045,-.072],
            [s*.126,-.029,-.066], [s*temple,-.014,plane(temple)]
        ], s < 0);
    }
    graphic(g, steel, [[-.087,.079],[.087,.079],[.08,.063],[-.08,.063]], -.16);
}

function vest(g, { accent, shirt, panel, band }) {
    strip(g, [
        ring(-.267,.19,.132,oct),ring(-.117,.216,.143,oct),
        ring(.201,.266,.144,oct),ring(.292,.161,.11,oct)
    ], [rubber,shirt,shirt], false);
    strip(g, [ring(.22,.165,.137),ring(.35,.119,.109)], [slate], false);
    const chest = [[-.116,.162],[.116,.162],[.204,.044],[.178,-.109],[.096,-.16],[-.096,-.16],[-.178,-.109],[-.204,.044]];
    g.panel(plate, chest.map(([x,y]) => [x,y,-.163]), [0,0,.091]);
    graphic(g, panel, [[-.108,.146],[.108,.146],[.193,.038],[.168,-.1],[-.193,.032]], -.166);
    graphic(g, slate, [[-.189,.015],[.153,-.111],[.087,-.146],[-.087,-.146],[-.161,-.101]], -.166);
    graphic(g, steel, [[-.096,.14],[.096,.14],[.103,.129],[-.103,.129]], -.168);
    graphic(g, amber, [[.045,.106],[.109,.106],[.109,.089],[.045,.089]], -.17);
    graphic(g, amber, [[.092,.089],[.109,.089],[.109,.05],[.092,.05]], -.17);
    g.panel(plate, [[-.13,.137],[.13,.137],[.189,.031],[.126,-.137],[-.126,-.137],[-.189,.031]]
        .map(([x,y]) => [x,y,.159]), [0,0,-.084]);
    graphic(g, slate, [[-.099,.123],[-.17,.026],[-.13,-.104],[.13,-.104],[.17,.026],[.099,.123]], .161);
    for (const s of [-1, 1]) {
        const strap = [[.153,.089,-.149],[.163,.205,-.143],[.136,.29,-.059],
            [.136,.29,.059],[.163,.205,.143],[.153,.089,.149]];
        for (let j = 1; j < strap.length; j++) {
            const [x,y,z] = strap[j-1], [u,v,w] = strap[j];
            face(g, j === 2 || j === 4 ? weave : plate, [[s*(x-.03),y,z],[s*(u-.03),v,w],[s*(u+.036),v,w],[s*(x+.036),y,z]], s < 0);
        }
        graphic(g, steel, [[.139,.183],[.189,.164],[.185,.143],[.135,.162]], -.149, s);
        graphic(g, accent, [[.01,.045],[.01,.002],[.132,.058],[.111,.091]], .165, s);
        graphic(g, band, [[.01,-.022],[.01,-.046],[.126,.006],[.132,.032]], .165, s);
        // Turn the pouches inwards to follow the taper of the carrier.
        const pocket = [[.082,-.098],[.186,-.065],[.21,-.187],[.109,-.224]];
        g.panel(rubber, pocket.map(([x,y]) => [x*s,y,-.19 + (x-.09)*.22]), [0,0,.082]);
        graphic(g, slate, [[.08,-.089],[.188,-.056],[.197,-.099],[.089,-.135]], x => -.196 + (x-.09)*.22, s);
        graphic(g, plate, [[.126,-.09],[.15,-.083],[.163,-.15],[.139,-.158]], x => -.199 + (x-.09)*.22, s);
    }
}

function arm(emit, index, { accent, shirt, band }) {
    const u = OPERATOR_ARM.upper / 2, l = OPERATOR_ARM.lower / 2, s = index === 0 ? -1 : 1;
    emit(v => v.arms[index].upper, g => {
        const sleeve = [
            ring(-u-.078,.049,.053), ring(-u+.004,.092,.099),ring(-u+.086,.086,.09),
            ring(-u+.111,.084,.09),ring(u+.036,.06,.061)
        ];
        strip(g, sleeve, [accent,accent,plate,shirt], true, true,
            [sleeve[0],sleeve[1],sleeve[3],sleeve[4]]);
    });
    emit(v => v.arms[index].lower, g => {
        const cuff = [
            ring(-l-.045,.045,.046),ring(-l+.057,.069,.072),
            ring(.086,.055,.057),ring(.126,.051,.053),ring(l+.012,.046,.048)
        ];
        strip(g, cuff, [rubber,slate,band,rubber], true, true,
            [cuff[0],cuff[1],cuff[4]]);
    });
    emit(v => v.arms[index].hand, g => {
        strip(g, [ring(-.058,.039,.048),ring(.018,.053,.064),ring(.056,.044,.05)], [rubber,plate]);
        for (let j = 0; j < 3; j++) {
            const y = .042 - j*.031;
            graphic(g, slate, [[-.039,y],[.027,y],[.036,y-.024],[-.034,y-.024]], -.065, s);
        }
        g.panel(plate, [[-.035,.05],[-.011,.064],[.023,.023],[.001,.004]].map(([x,y]) => [s*(x-.033),y,-.044]), [0,0,.083]);
    });
}

function leg(emit, index, { accent, band }) {
    const s = index === 0 ? -1 : 1;
    emit(v => v.legs[index].hip, g => {
        strip(g, [ring(-LEG-.036,.067,.071),ring(-.12,.095,.104),ring(.071,.099,.113)], [weave,pants]);
        const pocket = [[-.056,-.071],[-.077,.071],[-.207,.064],[-.192,-.075]];
        g.panel(plate, pocket.map(([y,z]) => [s*.103,y,z]), [-s*.056,0,0]);
        face(g, accent, [[s*.105,-.069,-.067],[s*.105,-.09,.07],[s*.105,-.119,.068],[s*.105,-.097,-.069]], s < 0);
    });
    emit(v => v.legs[index].knee, g => {
        strip(g, [ring(-LEG+.045,.059,.064),ring(-.12,.078,.089,hex,.012),
            ring(.052,.066,.073)], [weave,pants], false);
        const guard = [[-.059,.046],[.059,.046],[.071,-.02],[.043,-.096],[-.043,-.096],[-.071,-.02]];
        g.panel(rubber, guard.map(([x,y]) => [x,y,-.106]), [0,0,.066]);
        graphic(g, slate, guard.map(([x,y]) => [x*.78,y*.78]), -.109);
        graphic(g, band, [[-.041,.018],[.041,.018],[.034,.004],[-.034,.004]], -.111);
    });
    emit(v => v.legs[index].ankle, g => {
        strip(g, [ring(-.065,.084,.137,hex,-.053), ring(-.035,.087,.138,hex,-.053),
            ring(.009,.083,.131,hex,-.05), ring(.111,.074,.078,hex,0)],
        [shadow,plate,rubber]);
        graphic(g, slate, [[-.046,.068],[.046,.068],[.048,.029],[-.048,.029]], (x,y) => -.192 + y);
    });
}

export function operatorForms(palette, emit) {
    const { accent } = palette;
    emit(v => v.helmet, g => helmet(g, palette), [.82, .905, .875]);
    emit(v => v.neck, g => strip(g, [ring(-.119,.087,.09),ring(.116,.081,.083)], [rubber], false, false));
    emit(v => v.shell, g => vest(g, palette), [.88, 1, .96]);
    emit(v => v.hips, g => strip(g, [ring(-.11,.156,.098),ring(.043,.193,.13)], [pants]));
    emit(v => v.belt, g => {
        strip(g, [ring(-.032,.205,.145),ring(.03,.205,.145)], [rubber], false);
        graphic(g, steel, [[-.052,.029],[.052,.029],[.052,-.028],[-.052,-.028]], -.153);
        graphic(g, plate, [[-.031,.017],[.031,.017],[.031,-.016],[-.031,-.016]], -.155);
    });
    for (let i = 0; i < 2; i++) arm(emit, i, palette);
    for (let i = 0; i < 2; i++) leg(emit, i, palette);
}
