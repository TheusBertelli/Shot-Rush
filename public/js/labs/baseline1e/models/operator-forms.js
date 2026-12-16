import { ProfileGeometry } from '../../../models/profile-geometry.js';
import { OPERATOR_ARM } from './contract.js';

// All forms are authored in pivot space. -Z faces the camera in a front view.
// Use a continuous strip for fabric, hems and protective edges instead of stacking
// closed solids at every change of color. Leave only buried ends uncapped.
const plate = 0x29323c, rubber = 0x171e26, steel = 0x6c7a85, shadow = 0x10171e;
const slate = 0x465362, pants = 0x34404b, amber = 0xf4a34e;
const oct = [[-.54,-1],[.54,-1],[1,-.49],[1,.52],[.55,1],[-.55,1],[-1,.52],[-1,-.49]];
const hex = [[-.59,-1],[.59,-1],[1,0],[.59,1],[-.59,1],[-1,0]];
const box = [[-1,-1],[1,-1],[1,1],[-1,1]];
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

function strip(g, rings, colors, bottom = true, top = true) {
    if (bottom) face(g, colors[0], rings[0]);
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
    face(g, color, coords.map(([x, y]) => [x * s, y, typeof z === 'number' ? z : z(x, y)]), s < 0);
}

function helmet(g, edge, { accent, crown, mask, band }) {
    strip(g, [
        ring(-.135,.09,.096,hex,.007), ring(-.051,.132,.134,hex,.004),
        ring(.074,.125,.138,hex,.003)
    ], [rubber, plate], true, false);
    strip(g, [
        ring(.027,.135,.15,crest,0,-.031), ring(.049,.144,.157,crest,0,-.025),
        ring(.089,.133,.146,crest,0,-.013), ring(.14,.09,.1,crest), ring(.166,.042,.053,crest)
    ], [rubber, slate, crown, crown], false);
    const spine = [[.07,-.158,.047],[.103,-.147,.045],[.141,-.101,.036],[.167,-.053,.034],
        [.167,.053,.034],[.141,.101,.036],[.077,.147,.045]];
    for (let j = 1; j < spine.length; j++) {
        const [y,z,x] = spine[j - 1], [h,d,w] = spine[j];
        face(g, band, [[-x,y,z],[-w,h,d],[w,h,d],[x,y,z]]);
    }
    // Recessed eye strip and a folded two-plane half mask.
    for (const s of [-1, 1]) {
        const eye = (color, points, depth) => graphic(g, color, points, x => -.146 + .23*x - depth, s);
        eye(0xb67954, [[0,.06],[.097,.047],[.09,-.021],[0,-.026]], 0);
        eye(0x5c342b, [[.008,.027],[.063,.035],[.08,.016],[.045,.001],[.018,.006]], .002);
        eye(0xead6bd, [[.016,.017],[.055,.026],[.07,.017],[.045,.008],[.022,.01]], .004);
        eye(shadow, [[.031,.022],[.05,.025],[.052,.01],[.036,.009]], .006);
        eye(0x292124, [[.006,.039],[.064,.051],[.081,.036],[.053,.036],[.011,.023]], .007);
        graphic(g, mask, [[0,.008],[.074,-.019],[.063,-.088],[0,-.127]], x => -.168 + .34*x, s);
        face(g, plate, [[s*.074,-.019,-.143],[s*.129,.014,-.048],[s*.122,-.072,-.031],[s*.063,-.088,-.147]], s < 0);
        face(g, rubber, [[0,-.127,-.168],[s*.063,-.088,-.147],[s*.12,-.072,-.031],[0,-.138,-.072]], s < 0);
        for (let i = 0; i < 2; i++) {
            const y = -.035 - i*.017;
            graphic(g, shadow, [[.078,y],[.106,y+.013],[.106,y+.005],[.078,y-.008]], x => -.145 + (x-.078)*1.55, s);
        }
        // Ear cup with a raised inset and a colored temple marking.
        const ear = [[.04,-.061],[.041,.051],[-.018,.073],[-.073,.034],[-.067,-.049]];
        g.panel(rubber, ear.map(([y,z]) => [s*.154,y,z]), [-s*.05,0,0]);
        face(g, slate, ear.map(([y,z]) => [s*.156,y*.72,z*.72]), s < 0);
        face(g, accent, [[s*.145,.065,-.061],[s*.145,.045,.047],[s*.145,.028,.045],[s*.145,.046,-.063]], s < 0);
        face(g, rubber, [[s*.08,.05,-.133],[s*.131,.045,-.072],[s*.126,-.023,-.066],[s*.08,-.016,-.131]], s < 0);
    }
    graphic(g, steel, [[-.087,.079],[.087,.079],[.08,.063],[-.08,.063]], -.16);
    strip(edge, [ring(-.142,.11,.13,hex,-.016),ring(.055,.169,.174),ring(.179,.079,.092)], [accent,accent]);
}

function vest(g, edge, { accent, shirt, panel, band }) {
    strip(g, [
        ring(-.302,.176,.118,oct),ring(-.133,.212,.144,oct),
        ring(.191,.257,.144,oct),ring(.273,.163,.105,oct)
    ], [rubber,shirt,shirt], false);
    strip(g, [ring(.205,.16,.136),ring(.294,.14,.122),ring(.319,.123,.11)], [slate,rubber], false);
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
        const strap = [[.153,.089,-.149],[.163,.203,-.123],[.143,.265,-.059],
            [.143,.265,.059],[.163,.203,.123],[.153,.089,.149]];
        for (let j = 1; j < strap.length; j++) {
            const [x,y,z] = strap[j-1], [u,v,w] = strap[j];
            face(g, plate, [[s*(x-.03),y,z],[s*(u-.03),v,w],[s*(u+.036),v,w],[s*(x+.036),y,z]], s < 0);
        }
        graphic(g, steel, [[.139,.183],[.189,.164],[.185,.143],[.135,.162]], (x,y) => -.173 + .205*y, s);
        graphic(g, accent, [[.01,.045],[.01,.002],[.132,.058],[.111,.091]], .165, s);
        graphic(g, band, [[.01,-.022],[.01,-.046],[.126,.006],[.132,.032]], .165, s);
        // Turn the pouches inwards to follow the taper of the carrier.
        const pocket = [[.082,-.098],[.186,-.065],[.21,-.187],[.109,-.224]];
        g.panel(rubber, pocket.map(([x,y]) => [x*s,y,-.19 + (x-.09)*.22]), [0,0,.082]);
        graphic(g, slate, [[.08,-.089],[.188,-.056],[.197,-.099],[.089,-.135]], x => -.196 + (x-.09)*.22, s);
        graphic(g, plate, [[.126,-.09],[.15,-.083],[.163,-.15],[.139,-.158]], x => -.199 + (x-.09)*.22, s);
    }
    strip(edge, [ring(-.258,.206,.148),ring(.165,.267,.174),ring(.281,.179,.124)], [accent,accent]);
}

function arm(emit, index, { accent, shirt, band }) {
    const u = OPERATOR_ARM.upper / 2, l = OPERATOR_ARM.lower / 2, s = index === 0 ? -1 : 1;
    emit(v => v.arms[index].upper, (g, edge) => {
        strip(g, [
            ring(-u-.09,.075,.076), ring(-u+.012,.117,.119),ring(-u+.104,.109,.11),
            ring(-u+.13,.108,.109),ring(u-.027,.075,.078),ring(u+.042,.062,.062)
        ], [accent,accent,plate,shirt,rubber]);
        strip(edge, [ring(-u-.069,.124,.126),ring(u+.044,.08,.084)], [accent], true, false);
    });
    emit(v => v.arms[index].lower, (g, edge) => {
        strip(g, [
            ring(-l-.05,.053,.055),ring(-l+.055,.084,.085),
            ring(.085,.061,.064),ring(.112,.066,.069),ring(.152,.062,.065),ring(l+.008,.05,.05)
        ], [rubber,slate,plate,band,rubber]);
        strip(edge, [ring(-l-.044,.092,.092),ring(l+.012,.066,.068)], [accent], false);
    });
    emit(v => v.arms[index].hand, g => {
        strip(g, [ring(-.064,.042,.048),ring(.018,.058,.066),ring(.063,.045,.048)], [rubber,plate]);
        for (let j = 0; j < 3; j++) {
            const y = .042 - j*.031;
            graphic(g, slate, [[-.039,y],[.027,y],[.036,y-.024],[-.034,y-.024]], -.067, s);
        }
        g.panel(plate, [[-.035,.05],[-.011,.064],[.023,.023],[.001,.004]].map(([x,y]) => [s*(x-.033),y,-.044]), [0,0,.083]);
    });
}

function leg(emit, index, { accent, band }) {
    const s = index === 0 ? -1 : 1;
    emit(v => v.legs[index].hip, (g, edge) => {
        strip(g, [ring(-.361,.076,.075),ring(-.128,.109,.112),ring(.065,.102,.102)], [pants,pants]);
        const pocket = [[-.056,-.071],[-.077,.071],[-.207,.064],[-.192,-.075]];
        g.panel(plate, pocket.map(([y,z]) => [s*.12,y,z]), [-s*.056,0,0]);
        face(g, accent, [[s*.122,-.069,-.067],[s*.122,-.09,.07],[s*.122,-.119,.068],[s*.122,-.097,-.069]], s < 0);
        strip(edge, [ring(-.349,.088,.097),ring(.035,.128,.127)], [accent], false, false);
    });
    emit(v => v.legs[index].knee, (g, edge) => {
        strip(g, [ring(-.277,.071,.071),ring(-.108,.089,.094,hex,.019),
            ring(-.067,.084,.087),ring(.052,.078,.076)], [pants,pants,plate], false);
        const guard = [[-.07,.044],[.07,.044],[.085,-.03],[.048,-.111],[-.048,-.111],[-.085,-.03]];
        g.panel(rubber, guard.map(([x,y]) => [x,y,-.106]), [0,0,.066]);
        graphic(g, slate, guard.map(([x,y]) => [x*.78,y*.78]), -.109);
        graphic(g, band, [[-.041,.018],[.041,.018],[.034,.004],[-.034,.004]], -.111);
        strip(edge, [ring(-.299,.083,.077),ring(.05,.1,.12)], [accent], false);
    });
    emit(v => v.legs[index].ankle, (g, edge) => {
        strip(g, [ring(-.065,.1,.155,hex,-.057), ring(-.027,.104,.156,hex,-.058),
            ring(.018,.099,.147,hex,-.056), ring(.073,.091,.091), ring(.119,.092,.083)],
        [shadow,plate,rubber,plate]);
        graphic(g, slate, [[-.046,.068],[.046,.068],[.048,.029],[-.048,.029]], (x,y) => -.246 + 2.09*y);
        edge.loft(accent, [ring(-.066,.104,.164,box,-.059),ring(.086,.088,.117,box,-.018)]);
    });
}

export function operatorForms(palette, emit) {
    const { accent } = palette;
    emit(v => v.helmet, (g, edge) => helmet(g, edge, palette));
    emit(v => v.neck, g => strip(g, [ring(-.126,.101,.104),ring(.106,.098,.096)], [rubber], false, false));
    emit(v => v.shell, (g, edge) => vest(g, edge, palette));
    emit(v => v.hips, g => strip(g, [ring(-.113,.16,.092),ring(.038,.223,.133)], [pants]));
    emit(v => v.belt, (g, edge) => {
        strip(g, [ring(-.037,.221,.15,oct),ring(.035,.221,.15,oct)], [rubber], false);
        graphic(g, steel, [[-.052,.029],[.052,.029],[.052,-.028],[-.052,-.028]], -.153);
        graphic(g, plate, [[-.031,.017],[.031,.017],[.031,-.016],[-.031,-.016]], -.155);
        edge.loft(accent, [ring(-.119,.173,.102,box),ring(.056,.212,.149,box)]);
    });
    for (let i = 0; i < 2; i++) arm(emit, i, palette);
    for (let i = 0; i < 2; i++) leg(emit, i, palette);
}
