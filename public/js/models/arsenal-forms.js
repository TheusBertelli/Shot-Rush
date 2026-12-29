import { fieldShapes } from './field-arsenal.js';
import { guard, precisionStock, carbineStock } from './weapon-features.js';
import { dressGeometry, dressMaterial } from './vanguard-surfaces.js';
import { ArsenalProfile, finish } from './arsenal-profile.js';
import { modelKey } from './contract.js';

const { graphite, steel, slate, rubber, amber, ink, gunmetal, glint, pearl, honey,
    copper, walnut, grain, ochre, moss, sage, ice } = finish;

// The same small broken diagonal appears on the operator's cuff. Keep it visible
// on camera-facing planes even in the lowest graphics profile, without decals.
function insignia(g, x, z, y, scale = 1, color = amber) {
    const plot = points => points.map(([a, b]) => [z + a * scale, y + b * scale]);
    g.sides(x, plot([[.018,.013],[-.009,.013],[-.012,.004],[.015,.004]]), color, copper, .002, .04);
    g.sides(x, plot([[-.011,.002],[-.002,.002],[-.008,-.013],[-.017,-.013]]), color, copper, .002, .04);
}

function notches(g, x, z, y, count, pitch, span, lean, color = ink) {
    for (let i = 0; i < count; i++) {
        const t = z - i * pitch;
        g.sides(x, [[t,y],[t-pitch*.52,y],[t-pitch*.52-lean,y+span],[t-lean,y+span]],
            color, steel, .002, .19);
    }
}

function crest(g, y, z, w, tone = amber) {
    for (const s of [-1, 1]) {
        g.top(y, [[s*.001,z-.008],[s*w,z+.008],[s*w,z+.018],[s*.001,z+.002]],
            tone, copper, .0015, .04);
    }
}

function flutes(g, y, z, w, n, pitch, tone = graphite) {
    for (let i = 0; i < n; i++) {
        const p = z - i * pitch;
        g.top(y, [[-w,p],[w,p],[w,p-.52*pitch],[-w,p-.52*pitch]], tone, ink, .004);
    }
}

function wrap(g, z, color = rubber, trim = graphite) {
    g.drop([[-.023,.033,z+.035,z-.047],[-.056,.035,z+.036,z-.046],
        [-.145,.032,z+.065,z-.013],[-.164,.035,z+.070,z-.011],[-.176,.029,z+.066,z-.005]],
        [trim,color,trim,ink]);
}

function spine(g, y, z, end, r, edge = steel) {
    g.drum(y, [[z,r],[end+.071,r],[end+.060,r*1.26],[end+.02,r*1.26],
        [end+.014,r*1.32],[end+.004,r*1.32],[end,r*1.05]],
        [gunmetal,steel,graphite,ink,edge,rubber]);
}

function swift({ body: b, trim: t, part: p, insert: i }) {
    b.shell([[.105,.031,-.031,.047],[.057,.045,-.046,.065],[-.22,.045,-.046,.065],
        [-.278,.047,-.044,.056],[-.41,.042,-.026,.049],[-.431,.031,-.009,.045]],
        [graphite,[gunmetal,steel],graphite,slate,rubber]);
    b.back(.105,[[-.019,.024],[.019,.024],[.016,.001],[-.016,.001]],steel,ink,.004);
    carbineStock(t, .29);
    b.drum(.056,[[.049,.029],[.021,.032],[-.206,.032],[-.257,.019],[-.402,.019]],
        [ink,graphite,steel,gunmetal]);
    b.block(steel,0,.083,.004,.042,.024,.046);
    b.block(ink,0,.1,.008,.028,.019,.018);
    guard(t,-.112,-.091);
    t.sides(.045, [[.046,.028],[-.118,.028],[-.161,-.015],[-.005,-.015]],
        rubber,ink,.005);
    insignia(b,.050,-.029,.007);
    notches(b,.045,-.148,-.015,4,.016,.031,.008);
    b.block(rubber,0,.071,-.145,.036,.010,.134);
    t.shell([[-.25,.046,-.045,.043],[-.267,.050,-.046,.048],[-.38,.050,-.042,.048],
        [-.42,.040,-.029,.042]], [ink,[graphite,steel],rubber]);
    notches(b,.050,-.271,-.017,5,.020,.040,.007,glint);
    // Hooded front post around a clear aperture.
    b.block(ink,0,.062,-.406,.040,.043,.030);
    for (const s of [-1,1]) b.block(graphite,s*.026,.093,-.406,.010,.052,.023);
    b.block(steel,0,.12,-.406,.050,.009,.023);
    b.block(glint,0,.087,-.406,.007,.022,.011);
    spine(b,.024,-.41,-.5375,.020);
    wrap(t,.001);
    i.drop([[.057,.023,.034,-.034],[-.051,.024,.029,-.036],[-.123,.024,.014,-.051],
        [-.168,.024,-.006,-.068],[-.181,.027,-.008,-.076]], [ink,gunmetal,graphite,rubber]);
    i.sides(.024,[[.013,-.011],[-.011,-.011],[-.021,-.103],[.003,-.103]],slate,ink,.0015);
    p.shell([[.029,.014,-.013,.011,-.012],[.018,.018,-.014,.012,-.012],
        [-.027,.014,-.011,.011,-.012]], [steel,graphite]);
}

function glacier({ body: b, trim: t, part: p, insert: i }) {
    // Recess the stock inside the receiver. Sharing x = ±.043 made the
    // two side walls compete for the same depth as the camera moved.
    const stock = .038;
    precisionStock(t, .255, stock);
    guard(t,-.096,-.103);
    b.block(steel,0,.063,-.184,.052,.016,.254);
    for (const side of [-1,1]) {
        b.block(ink,side*.019,-.055,-.492,.014,.018,.231);
        b.block(rubber,side*.019,-.055,-.6,.022,.025,.035);
    }
    b.block(graphite,0,-.034,-.399,.058,.058,.043);
    b.shell([[.049,.033,-.03,.047],[.022,.043,-.041,.059],[-.264,.043,-.041,.059],
        [-.323,.038,-.028,.045]], [graphite,[gunmetal,glint],slate]);
    b.sides(.043,[[.017,.026],[-.155,.026],[-.117,-.018],[.013,-.018]],steel,ink,.005);
    insignia(b,.048,-.025,.004);
    notches(b,stock,-.289,-.032,3,.022,.025,.005);
    spine(b,.034,-.29,-.85,.021);
    t.drum(.034,[[-.455,.037],[-.48,.042],[-.52,.040],[-.55,.026]],[steel,graphite,slate]);
    for (const z of [-.112,-.293]) {
        b.shell([[z+.03,.024,.052,.123],[z+.018,.031,.052,.120],[z-.023,.031,.052,.120]],
            [steel,graphite]);
    }
    // One continuous tapered housing. The lens decoration is only seen outside the zoom overlay.
    t.drum(.147,[[-.022,.043],[-.031,.051],[-.079,.051],[-.089,.048],[-.119,.04],
        [-.254,.04],[-.286,.046],[-.338,.060],[-.389,.060],[-.404,.055]],
        [gunmetal,rubber,steel,slate,graphite,steel,gunmetal,rubber,steel]);
    b.drum(.147,[[-.018,.032],[-.022,.038],[-.025,.038]], [0x244360,ink]);
    b.back(-.018,[[-.029,.151],[-.021,.168],[-.006,.177],[.015,.171],[-.013,.157]],0x5b9dba,0x32576e,.001);
    b.back(-.018,[[-.021,.133],[.018,.161],[.024,.154],[-.014,.126]],0x40708f,0x254a62,.0012);
    for (const z of [-.056,-.125,-.245,-.359]) {
        const r = z === -.056 ? .053 : z === -.359 ? .062 : .043;
        b.drum(.147,[[z+.010,r-.004],[z+.007,r],[z-.007,r],[z-.01,r-.004]],
            [steel,z === -.056 ? amber : gunmetal,ink]);
    }
    b.drop([[.220,.019,-.164,-.209],[.213,.025,-.16,-.214],[.194,.025,-.16,-.214],
        [.176,.019,-.164,-.209]], [steel,graphite,rubber]);
    b.block(steel,.044,.147,-.188,.035,.039,.043);
    b.block(ink,.062,.147,-.188,.014,.042,.047);
    p.shell([[.033,.019,-.014,.012,.016],[-.023,.019,-.014,.012,.016]], [steel]);
    p.drop([[.009,.011,.014,-.013,.039],[-.012,.018,.021,-.021,.039],
        [-.039,.012,.015,-.014,.039]], [slate,rubber]);
    i.drop([[.04,.029,.053,-.055],[-.058,.031,.057,-.057],[-.072,.034,.060,-.061]],
        [gunmetal,rubber]);
    notches(i,.031,.046,-.052,3,.031,.052,.011);
}

// The crest of the post and the two shoulders of the rear leaf are coplanar.
// These art-space coordinates are shared with the first-person camera.
export const AK_SIGHT_HEIGHT = .123;

function rearLeaf(b) {
    const y = AK_SIGHT_HEIGHT;
    const blue = 0x22272c;
    // Tangent leaf and its low sliding collar. Keep the sight line above the
    // entire slider so the world is visible through the notch.
    b.shell([[-.166,.022,.093,.104],[-.191,.022,.089,.103],
        [-.243,.026,.081,.096],[-.269,.019,.068,.090]], [graphite,blue,graphite]);
    b.shell([[-.200,.030,.080,.095],[-.204,.032,.080,.097],
        [-.225,.032,.080,.098]], [gunmetal,blue]);
    // Recessed pin and rolled edge below the leaf.
    b.back(-.166, [[-.015,.0995],[-.012,.101],[.012,.101],[.015,.0995],
        [.012,.096],[-.012,.096]], ink, 0x434a50, .001, .18);
    b.back(-.165, [[-.008,.0978],[.008,.0978],[.008,.099],[-.008,.099]], gunmetal, ink, .0006);
    for (const side of [-1, 1]) {
        const x = side * .019;
        for (let j = 0; j < 3; j++) {
            const v = .085 + .0027 * j;
            ribFace(b, 1, ink, [x-.007,v,-.1997], [x+.007,v,-.1997],
                [x+.007,v+.0013,-.1997], [x-.007,v+.0013,-.1997]);
        }
    }
    // Sweep the concave U as two continuous strips. Each station contains
    // the upper contour, then the foot of the leaf. Chamfer only the lip.
    const half = [
        [0,-.013,0,-.020], [.0039,-.0124,.004,-.020],
        [.0065,-.0105,.0065,-.020], [.0076,-.0084,.008,-.020],
        [.0076,0,.011,-.020], [.029,0,.020,-.020],
        [.036,-.004,.027,-.014], [.037,-.006,.036,-.011]
    ];
    const colors = [0x292e33, 0x5a6066, graphite, ink, blue];
    for (const side of [-1, 1]) {
        const rows = half.map(([x, top, u, bottom], k) => {
            const bevel = k > 1 && k < 5 ? .001 : 0;
            return [[side*u, y+bottom, -.161], [side*(x+bevel), y+top-.0012, -.161],
                [side*x, y+top, -.1626], [side*x, y+top-.0005, -.174],
                [side*u, y+bottom, -.174]];
        });
        for (let i = 1; i < rows.length; i++) {
            const a = rows[i-1], c = rows[i];
            for (let j = 0; j < a.length; j++) {
                const k = (j+1) % a.length;
                ribFace(b, side, colors[j], a[j], c[j], c[k], a[k]);
            }
        }
        // A pair of thin, unlit index cuts catch the light on the steel face.
        const x = side * .020;
        b.back(-.161, [[x-.006,y-.004],[x+.006,y-.004],
            [x+.006,y-.0055],[x-.006,y-.0055]], 0x787e7b, gunmetal, .00035, .10);
        const cap = rows.at(-1);
        b.tint.set(blue);
        for (let i = 2; i < cap.length; i++)
            b.triangle(cap[0], cap[side > 0 ? i : i-1], cap[side > 0 ? i-1 : i]);
    }
}

function frontPost(b) {
    const y = AK_SIGHT_HEIGHT;
    const blueSteel = 0x1f2428;
    // Taper the base, then leave a narrow, square tip on the aim ray.
    b.drop([[y,.0036,-.649,-.657],[y-.017,.004,-.649,-.657],
        [y-.021,.0065,-.646,-.660],[.089,.007,-.646,-.660]], [ink,blueSteel,graphite]);
    b.back(-.649, [[-.0025,y-.004],[.0025,y-.004],[.0025,y-.001],[-.0025,y-.001]],
        0xbcb8a1, gunmetal, .0004, .1);
    // Outer radius, inner radius and height of each station in the open hood.
    const ears = [[.016,.008,.085],[.025,.017,.097],[.030,.022,.113],
        [.030,.023,.127],[.026,.019,.138],[.019,.013,.145],[.016,.013,.146]];
    for (const side of [-1, 1]) {
        const rings = ears.map(([outer, inner, height]) => {
            const loop = [[outer-.0015,-.644],[outer,-.646],[outer,-.659],
                [inner,-.659],[inner,-.646],[inner+.001,-.644]];
            if (side > 0) loop.reverse();
            return loop.map(([x,z]) => [x*side,height,z]);
        });
        b.loft(0x1a1e22, rings);
    }
}

// Three shallow stampings follow the curved cover. End the bands below the
// shoulders, leaving the center line clear of any accessory rail.
function coverRibs(b, dome) {
    for (const z of [-.015, -.082, -.149]) {
        const rows = [[.006,0], [.002,.0023], [-.003,.0023], [-.007,0]];
        const tones = [0x434954,0x2f3640,graphite];
        const bands = rows.map(([offset, lift]) => dome.slice(3,11).map(([u,v]) =>
            [u*(.037+lift), .056+v*(.022+lift), z+offset]));
        for (let i = 1; i < bands.length; i++) {
            const a = bands[i-1], c = bands[i];
            for (let j = 1; j < a.length; j++)
                ribFace(b, 1, tones[i-1], a[j-1], c[j-1], c[j], a[j]);
        }
    }
}

function redwood({ body: b, trim: t, part: p, insert: i }) {
    // All coordinates are art space. The hand, magazine and action anchors
    // stay on the camera rig. The wood tapers in both width and profile.
    const blued = 0x22272c, edge = 0x41484e;
    const grain = 0x713c22, copper = 0x82482c;
    const dome = [[-.85,-1],[.85,-1],[1,-.55],[.98,.12],[.83,.55],[.49,.9],
        [.17,1],[-.17,1],[-.49,.9],[-.83,.55],[-.98,.12],[-1,-.55]];
    const comb = [[-.75, -1], [.75, -1], [1, -.5], [1, .30], [.79, .76],
        [.36, 1], [-.36, 1], [-.79, .76], [-1, .30], [-1, -.5]];
    t.shell([[.291,.030,-.122,-.010],[.282,.034,-.122,-.008],
        [.162,.035,-.062,.014],[.139,.033,-.049,.017],
        [.125,.029,-.040,.013],[.079,.028,-.024,.022],[.046,.032,-.023,.038]],
        [rubber, [grain, walnut], grain, grain, grain, grain], comb);
    t.shell([[.064,.032,-.024,.032],[.047,.037,-.027,.042]],[blued]);
    t.drop([[-.021,.026,.032,-.029],[-.056,.029,.040,-.023],
        [-.124,.028,.066,.002],[-.147,.030,.078,.009],[-.155,.027,.073,.014]],
        [walnut,[grain,copper],walnut,rubber]);
    guard(t,-.095,-.081);

    // Rounded cover, uninterrupted flat sides, recessed relief and rivets.
    b.shell([[.055,.032,-.025,.046],[.041,.038,-.03,.053],
        [-.245,.038,-.03,.053],[-.268,.035,-.03,.052]], [blued,[graphite,edge],blued]);
    b.shell([[.052,.029,.028,.054],[.027,.037,.034,.078],
        [-.196,.037,.034,.078],[-.231,.032,.034,.071]],[graphite,[blued,gunmetal],blued],dome);
    coverRibs(b, dome);
    b.shell([[.058, .010, .049, .061], [.055, .013, .047, .063],
        [.033, .013, .045, .063]], [gunmetal, blued]);
    for (const y of [.053, .0565]) {
        b.back(.058, [[-.007, y], [.007, y], [.007, y + .0013],
            [-.007, y + .0013]], graphite, ink, .0006, .05);
    }
    b.sides(.038,[[-.129,.024],[-.219,.024],[-.227,.017],[-.222,-.004],[-.136,-.004],[-.127,.002]],
        0x1b2026,edge,.0018,.10);
    b.inlay([[.038,.028,.026],[.038,.034,.011],[.038,.011,-.123],
        [.038,.002,-.119],[.038,.013,.017]],0,.004,gunmetal,ink,.04);
    for (const z of [.012, -.240]) {
        const y = z < -.20 ? .006 : -.011;
        for (const side of [-1, 1]) {
            const x = side * .0383;
            ribFace(b, side, gunmetal, [x,y,z+.004], [x,y+.004,z], [x,y,z-.004], [x,y-.004,z]);
        }
    }
    p.shell([[-.071,.009,.027,.041,.039],[-.085,.017,.026,.043,.054],
        [-.106,.015,.026,.043,.058],[-.121,.009,.029,.042,.052]], [blued,gunmetal,blued]);
    b.shell([[-.213,.032,.028,.077],[-.241,.035,.031,.087],
        [-.281,.029,.027,.076]], [gunmetal,blued]);
    rearLeaf(b);

    // Two separate wood shells with a dark shadow line between them.
    t.shell([[-.261,.036,-.026,.027],[-.276,.042,-.030,.031],
        [-.293,.045,-.039,.032],[-.328,.047,-.036,.032],[-.434,.043,-.025,.032],
        [-.448,.041,-.020,.032],[-.462,.037,-.014,.031]],
        [blued,[walnut,grain],[grain,copper],[grain,copper],walnut,blued]);
    b.block(ink, 0, .042, -.361, .039, .026, .198);
    t.shell([[-.275,.031,.036,.073],[-.289,.034,.036,.079],
        [-.417,.034,.036,.079],[-.433,.03,.036,.075]],
        [blued,[grain,copper],blued],dome);
    for (let j = 0; j < 3; j++) {
        const z = -.31 - .038*j;
        for (const side of [-1, 1]) {
            const x = side * .034;
            ribFace(t, side, ink, [x,.038,z], [x,.045,z-.003], [x,.045,z-.024], [x,.038,z-.027]);
        }
    }
    const tubeSection = Array.from({ length: 8 }, (_, k) => {
        const angle = (k + .5) * Math.PI / 4;
        return [Math.cos(angle), Math.sin(angle)];
    });
    const tube = (height, rows, colors) =>
        b.shell(rows.map(([z, r]) => [z, r, height-r, height+r]), colors, tubeSection);
    tube(.045,[[-.438,.014],[-.536,.014],[-.548,.012],[-.646,.012],
        [-.668,.015],[-.694,.015],[-.700,.012]],
        [blued,edge,blued,graphite,blued,edge]);
    b.back(-.700, tubeSection.map(([x,y]) => [.009*x,.045+.008*y]), ink, blued, -.0005, .04);
    tube(.072,[[-.429,.016],[-.449,.017],[-.453,.014],[-.536,.014]],
        [graphite,edge,blued]);
    b.shell([[-.52,.016,.031,.084],[-.54,.016,.031,.084],[-.570,.014,.031,.056]],
        [blued,graphite]);
    b.block(blued,0,.023,-.551,.009,.008,.209);
    b.shell([[-.631,.013,.03,.059],[-.647,.018,.029,.091],[-.665,.014,.03,.09]],
        [graphite,blued]);
    frontPost(b);

    // Pressed ribs follow the curve on both sides of the magazine.
    const rows = [[.018,.029,.049,-.051],[-.042,.030,.040,-.051],
        [-.090,.030,.024,-.066],[-.142,.030,-.001,-.086],
        [-.184,.030,-.034,-.111],[-.215,.030,-.065,-.134],
        [-.221,.032,-.068,-.137],[-.233,.032,-.077,-.146]];
    const begin = i.positions.length;
    i.drop(rows, [graphite,[blued,gunmetal],blued,[blued,gunmetal],blued,edge,graphite]);
    for (const s of [-1,1]) {
        for (const u of [.32, .68]) {
            const rings = rows.slice(1,6).map(([y,w,z0,z1]) => {
                const z = z0+(z1-z0)*u;
                return [[0,.005],[.0025,.0028],[.0025,-.0028],[0,-.005]]
                    .map(([x,d]) => [s*(w+x),y,z+d]);
            });
            for (let k=1; k<rings.length; k++) {
                for (let j=0; j<3; j++) {
                    const a=rings[k-1], c=rings[k];
                    ribFace(i, s, j===1 ? graphite : gunmetal, a[j], c[j], c[j+1], a[j+1]);
                }
            }
        }
    }
    // Tilt the base and the pressed ribs as one continuous curve. This is
    // applied before the local magazine transform, including on reload.
    for (let k = begin; k < i.positions.length; k += 3) {
        const y = i.positions[k+1], z = i.positions[k+2];
        const tip = Math.max(0, -y - .038) / .195;
        i.positions[k+1] -= (z + .108) * .66 * tip * tip;
    }
}

function ribFace(profile, side, tone, a, b, c, d) {
    profile.tint.set(tone);
    profile.triangle(a,side>0?b:c,side>0?c:b);
    profile.triangle(a,side>0?c:d,side>0?d:c);
}

function radiance({ body: b, trim: t, part: p, insert: i, light: l, cell: c }) {
    b.shell([[.072,.038,-.027,.051],[.026,.056,-.054,.076],[-.204,.056,-.054,.076],
        [-.245,.048,-.042,.060],[-.44,.048,-.042,.060],[-.503,.039,-.026,.056]],
        [gunmetal,[graphite,steel],ink,gunmetal,graphite]);
    t.shell([[.284,.038,-.066,.039],[.245,.046,-.072,.061],[.22,.043,.003,.064],
        [.086,.034,.017,.064],[.052,.037,.001,.060]], [rubber,slate,pearl,glint]);
    t.shell([[.25,.03,-.069,-.034],[.09,.031,-.051,-.026],[.031,.039,-.045,-.009]],
        [graphite,gunmetal]);
    b.shell([[.04,.032,.05,.07],[.008,.041,.055,.093],[-.164,.041,.055,.093],
        [-.19,.035,.052,.081]], [pearl,[slate,pearl],graphite]);
    t.top(.093,[[-.021,0],[.021,0],[.021,-.115],[0,-.147],[-.021,-.115]],ink,steel,.003);
    crest(b,.096,-.027,.017);
    for (const s of [-1,1]) {
        l.block(0xffffff,s*.012,.097,-.088,.003,.002,.055);
    }
    b.sides(.056,[[.019,.036],[-.203,.036],[-.154,-.023],[-.021,-.023]],
        pearl,steel,.006);
    b.sides(.062,[[.001,.026],[-.151,.026],[-.118,-.012],[-.018,-.012]],graphite,gunmetal,.002);
    insignia(b,.064,-.033,.009,.9);
    l.sides(.064,[[-.061,.014],[-.119,.014],[-.11,.005],[-.061,.005]],0xffffff,0x54c4da,.001);
    t.shell([[-.215,.043,.027,.058],[-.253,.054,.020,.079],[-.405,.054,.020,.079],
        [-.478,.049,.024,.055]], [steel,[pearl,glint],slate]);
    b.shell([[-.222,.046,-.047,-.004],[-.276,.055,-.056,.002],[-.43,.055,-.056,.002],
        [-.482,.04,-.037,-.006]], [graphite,slate,ink]);
    l.sides(.047,[[-.243,.015],[-.455,.015],[-.441,.005],[-.25,.005]],0xffffff,0x48a5b4,.004);
    l.top(.079,[[-.010,-.256],[.010,-.256],[.010,-.383],[0,-.402],[-.010,-.383]],0xffffff,ice,.002);
    for (let j = 0; j < 3; j++) {
        const z = -.289 - j*.044;
        t.sides(.054,[[z,.047],[z-.018,.047],[z-.049,-.024],[z-.031,-.024]],graphite,steel,.006);
    }
    b.drum(.045,[[-.49,.026],[-.595,.026],[-.633,.035],[-.678,.035],
        [-.684,.037],[-.699,.037],[-.7075,.027]], [slate,steel,pearl,graphite,gunmetal,ink]);
    l.drum(.045,[[-.637,.036],[-.651,.036]],[0xffffff]);
    wrap(t,.002);
    guard(t,-.096,-.095);
    for (const s of [-1,1]) {
        t.block(graphite,s*.024,.112,-.078,.012,.041,.025);
        l.block(0xffffff,s*.024,.123,-.064,.006,.009,.004);
    }
    t.block(pearl,0,.134,-.078,.055,.009,.026);
    i.drop([[.074,.035,.048,-.048],[.052,.041,.052,-.052],[-.057,.041,.052,-.052],
        [-.067,.043,.055,-.055],[-.079,.036,.046,-.046]], [graphite,gunmetal,pearl,graphite]);
    c.sides(.041,[[.036,.033],[-.027,.033],[-.037,.02],[-.037,-.038],[.005,-.038],[.036,-.008]],
        0xffffff,ice,.002);
    c.back(.052,[[-.023,.024],[.023,.024],[.023,.015],[-.023,.015]],0xffffff,ice,.002);
    p.shell([[.019,.035,-.033,.021],[.006,.042,-.036,.032],[-.019,.035,-.031,.029]],
        [steel,graphite]);
}

function shard({ body: b, trim: t }) {
    t.shell([[.066,.020,-.019,.017],[.058,.03,-.025,.024],[.047,.028,-.022,.023],
        [.039,.026,-.021,.022],[-.079,.026,-.021,.022],[-.092,.031,-.023,.025],
        [-.113,.029,-.022,.023]], [steel,graphite,amber,rubber,slate,ink]);
    flutes(t,.022,.03,.016,6,.018,graphite);
    for (const z of [.02,-.06]) t.sides(.026,[[z,.008],[z+.008,0],[z,-.008],[z-.008,0]],steel,rubber,.002);

    b.shell([[-.09,.030,-.024,.025],[-.101,.061,-.019,.022],[-.118,.055,-.018,.019],
        [-.13,.037,-.011,.011]], [steel,graphite,glint]);
    // A swept triangular ridge with different facet widths at each station.
    // Both sides are closed and independently shaded. No double-sided material.
    const rows = [
        [-.119,-.032,-.004,.026,.011],[-.157,-.042,-.010,.035,.014],
        [-.205,-.038,-.012,.034,.009],[-.312,-.037,-.013,.033,.007],
        [-.347,-.024,-.01,.027,.006],[-.408,-.002,-.001,.001,.0006]
    ];
    const rings = rows.map(([z, left, ridge, right, h]) => [
        [left,0,z],[ridge,-h,z],[right-(right-ridge)*.28,-h*.52,z],[right,0,z],
        [right-(right-ridge)*.28,h*.52,z],[ridge,h,z]
    ]);
    for (let k = 1; k < rings.length; k++) {
        const a = rings[k-1], d = rings[k];
        const tones = k === 1 ? [steel,gunmetal,pearl,pearl,slate,steel] :
            [glint,slate,0xe4eef2,0xe4eef2,steel,0xa6b7c3];
        for (let j = 0; j < a.length; j++) {
            const n = (j+1) % a.length;
            b.tint.set(tones[j]);
            b.triangle(a[j],d[j],d[n]);
            b.triangle(a[j],d[n],a[n]);
        }
    }
    for (const row of [rings[0],rings.at(-1)]) {
        for (let j = 2; j < row.length; j++) {
            b.triangle(row[0],row === rings[0] ? row[j-1] : row[j],row === rings[0] ? row[j] : row[j-1]);
        }
    }
    // Follow the actual sloping face instead of using a flat decal through the blade.
    for (const side of [1,-1]) {
        const at = (k,u) => {
            const ring = rings[k], a = ring[side === 1 ? 5 : 1], d = ring[side === 1 ? 4 : 2];
            return [a[0]+u*(d[0]-a[0]), a[1]+u*(d[1]-a[1])+side*.0005, a[2]];
        };
        for (let k = 1; k <= 3; k++) {
            b.inlay([at(k,.12),at(k,.38),at(k+1,k===3?.18:.38),at(k+1,.12)],
                1, side*.0006, k === 1 ? amber : graphite, gunmetal, .02);
        }
    }
}

const shapes = Object.freeze({
    smg: swift, sniper: glacier,
    rifle: redwood, knife: shard, laser: radiance
});

// Build only when a slot is first seen. Materials belong to a single ViewModel.
// The animated cyan accent never shares mutable color with the neutral finishes.
export class ArsenalForms {
    constructor(THREE, tile = null) {
        this.THREE = THREE;
        this.alloy = new THREE.MeshStandardMaterial({
            color: 0xffffff, vertexColors: true, roughness: .46, metalness: .48, envMapIntensity: .46
        });
        this.matte = new THREE.MeshStandardMaterial({
            color: 0xffffff, vertexColors: true, roughness: .78, metalness: .08, envMapIntensity: .16
        });
        if (tile) {
            dressMaterial(this.alloy, tile);
            dressMaterial(this.matte, tile);
        }
    }

    attach(weapon, root, moving, insert, muzzle) {
        const key = modelKey(weapon);
        const { THREE } = this;
        const body = new ArsenalProfile(), trim = new ArsenalProfile();
        const part = moving && new ArsenalProfile(), cellBody = insert && new ArsenalProfile();
        const light = key === 'laser' && new ArsenalProfile();
        const cell = light && new ArsenalProfile();
        const layers = { body, trim, part, insert: cellBody, light, cell };
        if (fieldShapes[key]) fieldShapes[key](layers, muzzle[2], false);
        else shapes[key](layers);
        function add(parent, profile, material, name) {
            if (!profile) return;
            profile.fit(key);
            const geometry = profile.build();
            if (fieldShapes[key] && parent !== root) {
                const { x, y, z } = parent.position;
                geometry.translate(-x, -y, -z);
            }
            if (material.afTile) dressGeometry(geometry, name === 'moving' ? 'action' : name, key);
            const mesh = new THREE.Mesh(geometry, material);
            mesh.name = 'vanguard-' + key + '-' + name;
            parent.add(mesh);
        }
        add(root,body,this.alloy,'body');
        add(root,trim,this.matte,'trim');
        add(moving,part,this.alloy,'moving');
        add(insert,cellBody,this.matte,'insert');
        if (light) {
            const energy = new THREE.MeshBasicMaterial({ color: 0x62eeff, vertexColors: true });
            energy.color.multiplyScalar(2);
            root.userData.laserEnergy = energy;
            add(root,light,energy,'light');
            add(insert,cell,energy,'cell');
        }
    }
}
