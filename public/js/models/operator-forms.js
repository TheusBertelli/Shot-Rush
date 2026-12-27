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
        ring(-.267,.168,.12,oct),ring(-.117,.186,.132,oct),
        ring(.195,.226,.136,oct),ring(.292,.148,.104,oct)
    ], [rubber,shirt,shirt], false);
    strip(g, [ring(.22,.157,.128),ring(.339,.10,.098)], [slate], false);
    const chest = [[-.106,.158],[.106,.158],[.184,.042],[.162,-.106],[.088,-.156],[-.088,-.156],[-.162,-.106],[-.184,.042]];
    g.panel(plate, chest.map(([x,y]) => [x,y,-.154]), [0,0,.082]);
    graphic(g, panel, [[-.098,.142],[.098,.142],[.174,.036],[.152,-.098],[-.174,.03]], -.157);
    graphic(g, slate, [[-.17,.014],[.138,-.108],[.079,-.142],[-.079,-.142],[-.146,-.098]], -.157);
    graphic(g, steel, [[-.088,.136],[.088,.136],[.094,.125],[-.094,.125]], -.159);
    graphic(g, amber, [[.042,.103],[.1,.103],[.1,.086],[.042,.086]], -.161);
    graphic(g, amber, [[.084,.086],[.1,.086],[.1,.048],[.084,.048]], -.161);
    g.panel(plate, [[-.118,.134],[.118,.134],[.168,.03],[.114,-.134],[-.114,-.134],[-.168,.03]]
        .map(([x,y]) => [x,y,.148]), [0,0,-.076]);
    graphic(g, slate, [[-.09,.12],[-.152,.025],[-.116,-.101],[.116,-.101],[.152,.025],[.09,.12]], .15);
    for (const s of [-1, 1]) {
        const strap = [[.138,.089,-.141],[.148,.201,-.135],[.124,.288,-.056],
            [.124,.288,.056],[.148,.201,.135],[.138,.089,.141]];
        for (let j = 1; j < strap.length; j++) {
            const [x,y,z] = strap[j-1], [u,v,w] = strap[j];
            face(g, j === 2 || j === 4 ? weave : plate, [[s*(x-.027),y,z],[s*(u-.027),v,w],[s*(u+.032),v,w],[s*(x+.032),y,z]], s < 0);
        }
        graphic(g, steel, [[.125,.18],[.171,.161],[.167,.141],[.121,.16]], -.141, s);
        graphic(g, accent, [[.01,.045],[.01,.002],[.118,.058],[.099,.091]], .154, s);
        graphic(g, band, [[.01,-.022],[.01,-.046],[.113,.006],[.118,.032]], .154, s);
        // Turn the pouches inwards to follow the taper of the carrier.
        const pocket = [[.072,-.096],[.164,-.066],[.184,-.176],[.094,-.208]];
        g.panel(rubber, pocket.map(([x,y]) => [x*s,y,-.176 + (x-.08)*.22]), [0,0,.072]);
        graphic(g, slate, [[.07,-.087],[.166,-.057],[.174,-.096],[.078,-.129]], x => -.181 + (x-.08)*.22, s);
        graphic(g, plate, [[.112,-.088],[.134,-.081],[.145,-.142],[.123,-.149]], x => -.184 + (x-.08)*.22, s);
    }
}

function arm(emit, index, { accent, shirt, band }) {
    const u = OPERATOR_ARM.upper / 2, l = OPERATOR_ARM.lower / 2, s = index === 0 ? -1 : 1;
    emit(v => v.arms[index].upper, g => {
        const sleeve = [
            ring(-u-.030,.052,.054), ring(-u+.012,.076,.078),ring(-u+.092,.069,.07),
            ring(-u+.118,.063,.066),ring(u+.016,.049,.053)
        ];
        strip(g, sleeve, [accent,accent,plate,shirt], true, true,
            [sleeve[0],sleeve[1],sleeve[3],sleeve[4]]);
    });
    emit(v => v.arms[index].lower, g => {
        const cuff = [
            ring(-l-.016,.044,.046),ring(-l+.048,.056,.059),
            ring(.078,.044,.046),ring(.118,.042,.044),ring(l+.01,.038,.04)
        ];
        strip(g, cuff, [rubber,slate,band,rubber], true, true,
            [cuff[0],cuff[1],cuff[4]]);
    });
    emit(v => v.arms[index].hand, g => {
        strip(g, [ring(-.046,.036,.042),ring(.012,.045,.052),ring(.048,.038,.043)], [rubber,plate]);
        for (let j = 0; j < 3; j++) {
            const y = .036 - j*.026;
            graphic(g, slate, [[-.033,y],[.023,y],[.03,y-.02],[-.029,y-.02]], -.053, s);
        }
        g.panel(plate, [[-.03,.043],[-.009,.055],[.02,.02],[.001,.003]].map(([x,y]) => [-s*(x-.028),y,-.036]), [0,0,.068]);
    });
}

function leg(emit, index, { accent, band }) {
    const s = index === 0 ? -1 : 1;
    emit(v => v.legs[index].hip, g => {
        strip(g, [ring(-LEG-.028,.062,.066),ring(-.11,.084,.094),ring(.072,.088,.102)], [weave,pants]);
        const pocket = [[-.042,-.062],[-.06,.062],[-.176,.056],[-.162,-.065]];
        g.panel(plate, pocket.map(([y,z]) => [s*.091,y,z]), [-s*.046,0,0]);
        face(g, accent, [[s*.093,-.056,-.059],[s*.093,-.075,.061],[s*.093,-.101,.059],[s*.093,-.081,-.06]], s < 0);
    });
    emit(v => v.legs[index].knee, g => {
        strip(g, [ring(-LEG+.038,.054,.06),ring(-.115,.07,.08,hex,.01),
            ring(.05,.061,.067)], [weave,pants], false);
        const guard = [[-.053,.042],[.053,.042],[.064,-.018],[.039,-.088],[-.039,-.088],[-.064,-.018]];
        g.panel(rubber, guard.map(([x,y]) => [x,y,-.096]), [0,0,.058]);
        graphic(g, slate, guard.map(([x,y]) => [x*.78,y*.78]), -.099);
        graphic(g, band, [[-.037,.016],[.037,.016],[.031,.003],[-.031,.003]], -.101);
    });
    emit(v => v.legs[index].ankle, g => {
        strip(g, [ring(-.065,.069,.125,hex,-.048), ring(-.035,.071,.126,hex,-.048),
            ring(.009,.066,.119,hex,-.045), ring(.111,.062,.068,hex,0)],
        [shadow,plate,rubber]);
        graphic(g, slate, [[-.041,.068],[.041,.068],[.043,.029],[-.043,.029]], (x,y) => -.179 + y);
    });
}

export function operatorForms(palette, emit) {
    emit(v => v.helmet, g => helmet(g, palette), [.82, .905, .875]);
    emit(v => v.neck, g => strip(g, [ring(-.119,.076,.08),ring(.116,.072,.076)], [rubber], false, false));
    emit(v => v.shell, g => vest(g, palette), [.956, 1, .96]);
    emit(v => v.hips, g => strip(g, [ring(-.078,.145,.101),ring(.046,.175,.121)], [pants]));
    emit(v => v.belt, g => {
        strip(g, [ring(-.03,.181,.128),ring(.03,.181,.128)], [rubber], false);
        graphic(g, steel, [[-.046,.027],[.046,.027],[.046,-.026],[-.046,-.026]], -.136);
        graphic(g, plate, [[-.028,.015],[.028,.015],[.028,-.014],[-.028,-.014]], -.138);
    });
    for (let i = 0; i < 2; i++) arm(emit, i, palette);
    for (let i = 0; i < 2; i++) leg(emit, i, palette);
}
