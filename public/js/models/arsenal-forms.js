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
    t.shell([[.285,.033,-.069,.039],[.252,.034,-.058,.046],[.09,.026,-.013,.037]],
        [rubber,graphite]);
    b.shell([[.26,.021,.024,.043],[.088,.021,.016,.035]],[glint]);
    b.shell([[.064,.032,.040,.077],[.026,.036,.048,.086],[-.28,.036,.048,.086],
        [-.37,.027,.035,.070]], [slate,[graphite,glint],gunmetal]);
    t.sides(.045, [[.046,.028],[-.118,.028],[-.161,-.015],[-.005,-.015]],
        rubber,ink,.005);
    insignia(b,.050,-.029,.007);
    notches(b,.045,-.148,-.015,4,.016,.031,.008);
    flutes(t,.086,-.042,.024,7,.029);
    crest(b,.086,-.009,.020);
    t.shell([[-.25,.046,-.045,.043],[-.267,.050,-.046,.048],[-.38,.050,-.042,.048],
        [-.42,.040,-.029,.042]], [ink,[graphite,steel],rubber]);
    notches(b,.050,-.271,-.017,5,.020,.040,.007,glint);
    b.block(amber,0,.099,-.321,.014,.022,.019);
    t.block(graphite,0,.079,-.321,.048,.028,.032);
    spine(b,.024,-.41,-.5375,.020);
    wrap(t,.001);
    i.drop([[.055,.029,.036,-.036],[-.027,.032,.040,-.034],[-.13,.032,.053,-.023],
        [-.142,.036,.059,-.026],[-.154,.034,.057,-.025]], [graphite,slate,amber,rubber]);
    notches(i,.032,.023,-.109,2,.021,.065,.008,graphite);
    p.shell([[.029,.014,-.013,.011,-.012],[.018,.018,-.014,.012,-.012],
        [-.027,.014,-.011,.011,-.012]], [steel,graphite]);
}

function dart({ body: b, trim: t, part: p, insert: i }) {
    t.shell([[.046,.029,-.024,.010],[.018,.038,-.039,.027],[-.172,.038,-.037,.027],
        [-.256,.036,-.025,.025],[-.274,.030,-.018,.021]], [ink,[graphite,slate],rubber,graphite]);
    t.drop([[.002,.033,.035,-.057],[-.066,.036,.043,-.052],
        [-.158,.034,.053,-.031],[-.174,.035,.054,-.035]], [rubber,gunmetal,ink]);
    t.block(ink,0,-.057,-.131,.018,.069,.016);
    t.block(graphite,0,-.088,-.089,.038,.012,.097);
    b.drum(.043,[[-.204,.019],[-.266,.019],[-.271,.021],[-.28,.021],[-.283,.017]],
        [ink,steel,graphite,glint]);
    p.shell([[.035,.034,.026,.072],[.023,.041,.019,.081],[-.185,.041,.019,.081],
        [-.254,.039,.020,.078],[-.272,.034,.023,.071]], [graphite,[slate,glint],gunmetal,steel]);
    p.sides(.041, [[-.068,.064],[-.164,.064],[-.18,.047],[-.18,.032],[-.086,.032]],
        graphite,ink,.002);
    p.sides(.043, [[-.085,.056],[-.156,.056],[-.169,.049],[-.096,.049]],steel,ink,.0015);
    p.back(.038,[[-.012,.056],[.012,.056],[.012,.052],[-.012,.052]],amber,copper,.0015);
    notches(p,.041,.019,.032,6,.011,.030,.007,ink);
    p.top(.081,[[-.021,.008],[.021,.008],[.021,-.108],[.008,-.16],[-.021,-.16]],rubber,steel,.003);
    crest(p,.084,-.055,.016);
    p.back(.035,[[-.023,.033],[.023,.033],[.023,.058],[.015,.07],[-.015,.07],[-.023,.058]],ink,steel);
    for (const s of [-1,1]) {
        p.block(graphite,s*.023,.084,.010,.015,.021,.026);
        p.block(pearl,s*.023,.088,.024,.006,.005,.002);
    }
    p.block(amber,0,.086,-.244,.010,.022,.022);
    i.drop([[.089,.025,.024,-.029],[.006,.026,.026,-.028],[-.004,.034,.039,-.033],
        [-.019,.035,.038,-.032],[-.024,.029,.036,-.027]], [steel,ink,graphite,amber]);
}

function glacier({ body: b, trim: t, part: p, insert: i }) {
    // Recess the stock inside the receiver. Sharing x = ±.043 made the
    // two side walls compete for the same depth as the camera moved.
    const stock = .040;
    t.shell([[.216,.039,-.11,.022],[.176,.044,-.12,.035],[.08,.044,-.111,.043],
        [-.010,.042,-.092,.042],[-.12,stock,-.067,.035],[-.413,stock,-.061,.035],
        [-.484,.032,-.048,.004]], [rubber,moss,sage,graphite,[moss,sage],graphite]);
    b.shell([[.049,.033,-.03,.047],[.022,.043,-.041,.059],[-.264,.043,-.041,.059],
        [-.323,.038,-.028,.045]], [graphite,[gunmetal,glint],slate]);
    b.sides(.043,[[.017,.026],[-.155,.026],[-.117,-.018],[.013,-.018]],steel,ink,.005);
    insignia(b,.048,-.025,.004);
    notches(b,stock,-.300,-.037,5,.021,.029,.006);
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
    b.drop([[.219,.015,-.185,-.222],[.212,.022,-.18,-.227],[.189,.022,-.18,-.227],
        [.174,.017,-.185,-.222]], [steel,graphite,amber]);
    p.shell([[.033,.019,-.014,.012,.016],[-.023,.019,-.014,.012,.016]], [steel]);
    p.drop([[.009,.011,.014,-.013,.039],[-.012,.018,.021,-.021,.039],
        [-.039,.012,.015,-.014,.039]], [slate,rubber]);
    i.drop([[.04,.029,.053,-.055],[-.058,.031,.057,-.057],[-.072,.034,.060,-.061]],
        [gunmetal,rubber]);
    notches(i,.031,.046,-.052,3,.031,.052,.011);
}

function bastion({ body: b, trim: t, part: p, insert: i }) {
    t.shell([[.282,.053,-.084,.039],[.248,.058,-.074,.052],[.19,.05,-.043,.048],
        [.075,.049,-.046,.057]], [rubber,gunmetal,graphite]);
    b.shell([[.114,.051,-.057,.054],[.053,.061,-.073,.070],[-.242,.061,-.073,.070],
        [-.343,.056,-.065,.055],[-.501,.048,-.05,.044]], [slate,[graphite,steel],gunmetal,graphite]);
    b.shell([[.074,.049,.041,.087],[.039,.068,.044,.108],[-.246,.068,.044,.108],
        [-.306,.053,.043,.087],[-.357,.047,.028,.062]], [graphite,[steel,glint],slate,gunmetal]);
    t.top(.108,[[-.037,.016],[.037,.016],[.037,-.22],[.012,-.247],[-.037,-.222]],rubber,ink,.005);
    flutes(b,.113,-.074,.029,6,.024,gunmetal);
    crest(b,.113,-.026,.026,honey);
    t.sides(.061,[[.033,.035],[-.10,.035],[-.16,-.036],[-.027,-.036]],slate,ink,.005);
    insignia(b,.066,-.046,0,1.45);
    for (let j = 0; j < 3; j++) {
        const z = -.134-j*.035;
        b.sides(.061,[[z,.032],[z-.019,.032],[z-.054,-.018],[z-.035,-.018]],ochre,copper);
    }
    t.shell([[-.286,.054,-.062,.057],[-.323,.063,-.070,.064],[-.458,.063,-.070,.064],
        [-.485,.058,-.061,.058]], [ink,[gunmetal,steel],ink]);
    notches(t,.063,-.327,-.033,6,.020,.063,.006);
    spine(b,.012,-.45,-.8375,.026);
    b.drum(.012,[[-.473,.048],[-.499,.051],[-.586,.046],[-.623,.032]], [steel,graphite,glint]);
    wrap(t,.008);
    p.shell([[.028,.017,-.012,.010],[.018,.021,-.014,.014],[-.028,.021,-.014,.014]],
        [steel,rubber]);
    i.drop([[.09,.072,.084,-.083],[.076,.099,.105,-.105],[.055,.099,.105,-.105],
        [.042,.094,.099,-.099],[-.094,.094,.099,-.099],[-.118,.083,.092,-.092]],
        [graphite,steel,ink,moss,graphite]);
    i.back(.099,[[-.068,.021],[.068,.021],[.068,-.065],[-.042,-.065],[-.068,-.039]],sage,graphite,.006);
    for (const x of [-.043,.043]) i.block(rubber,x,-.022,.105,.019,.136,.01);
    notches(i,.094,.074,-.069,4,.037,.089,.017,graphite);
}

function ember({ body: b, trim: t, insert: i }) {
    // Color islands wrap around an uninterrupted shell. Each rib shares its boundary.
    t.drum(.045,[[.094,.069],[.073,.079],[.043,.079],[.019,.067],[-.002,.067],
        [-.025,.063],[-.152,.063],[-.161,.072],[-.191,.072],[-.206,.063],
        [-.42,.063],[-.443,.072],[-.467,.072],[-.486,.063],[-.577,.063],
        [-.592,.074],[-.607,.074],[-.623,.081],[-.655,.081],[-.6775,.073]],
        [rubber,slate,graphite,amber,ink,gunmetal,steel,graphite,ink,slate,steel,
            graphite,ink,gunmetal,glint,copper,graphite,rubber,steel]);
    b.shell([[-.202,.045,.079,.109],[-.228,.050,.081,.117],[-.381,.050,.081,.117],
        [-.426,.042,.078,.103]], [ink,[graphite,steel],gunmetal]);
    crest(b,.117,-.267,.025);
    b.top(.117,[[-.022,-.31],[.022,-.31],[.022,-.361],[0,-.378],[-.022,-.361]],
        steel,ink);
    b.sides(.060,[[-.216,.071],[-.363,.071],[-.417,.033],[-.368,.015],[-.221,.015]],
        graphite,steel,.009);
    insignia(b,.069,-.263,.043,1.3);
    notches(b,.069,-.308,.027,4,.017,.027,.009,steel);
    b.shell([[-.107,.043,.060,.129,.036],[-.143,.042,.06,.142,.036],
        [-.233,.04,.070,.142,.036],[-.25,.035,.067,.114,.036]], [steel,graphite,ink]);
    b.block(honey,.035,.141,-.19,.022,.008,.057);
    t.shell([[-.012,.037,-.064,.014],[-.06,.055,-.077,.011],[-.396,.055,-.077,.011],
        [-.45,.044,-.057,.008]], [graphite,rubber,gunmetal]);
    for (const z of [-.10,-.397]) wrap(t,z);
    i.drum(0,[[.097,.040],[.088,.052],[.068,.052],[.063,.046],[.024,.046],
        [.017,.044],[-.059,.044]], [graphite,gunmetal,ink,copper,amber,steel]);
    i.back(.097,[[-.025,.004],[0,.030],[.025,.004],[.025,-.012],[0,-.029],[-.025,-.012]],
        rubber,glint,.004);
    for (const s of [-1,1]) {
        i.back(.101,[[s*.002,-.009],[s*.002,-.001],[s*.016,.012],[s*.016,.003]],amber,copper,.002);
    }
}

function rift({ body: b, trim: t, part: p, insert: i }) {
    t.shell([[.276,.039,-.080,.021],[.247,.048,-.086,.045],[.199,.044,-.064,.050],
        [.059,.035,-.038,.046]], [rubber,graphite,gunmetal]);
    t.sides(.035, [[.158,.012],[.098,.006],[.105,-.015],[.156,-.014]], steel, ink, .009);
    b.shell([[.09,.030,-.048,.041],[.047,.045,-.061,.064],[-.213,.045,-.061,.064],
        [-.268,.04,-.051,.053],[-.305,.035,-.042,.038]], [steel,[slate,glint],gunmetal,ink]);
    b.sides(.045,[[.028,.029],[-.196,.029],[-.19,.007],[-.139,-.026],[-.008,-.026]],
        graphite,ink,.005);
    insignia(b,.050,-.033,.003);
    notches(b,.050,-.072,-.009,4,.019,.027,.006,steel);
    t.top(.064,[[-.022,.036],[.022,.036],[.022,-.167],[0,-.201],[-.022,-.167]],rubber,ink,.004);
    crest(b,.068,-.027,.018);
    t.block(steel,0,.07,-.115,.009,.005,.117);
    spine(b,.033,-.225,-.81,.023,gunmetal);
    t.drum(-.027,[[-.221,.022],[-.626,.022],[-.656,.024],[-.667,.017]],[graphite,steel,ink]);
    t.shell([[-.611,.023,-.049,.056],[-.629,.032,-.055,.061],[-.653,.031,-.05,.061]],
        [steel,graphite]);
    b.block(amber,0,.063,-.641,.009,.014,.019);
    wrap(t,.005);
    p.shell([[.111,.044,-.036,.037],[.091,.054,-.046,.046],[-.084,.054,-.046,.046],
        [-.111,.046,-.04,.04]], [slate,[walnut,grain],graphite]);
    notches(p,.054,.088,-.025,6,.027,.05,.013,grain);
    for (const z of [.072,-.071]) p.block(copper,0,.046,z,.067,.006,.011);
    i.drum(0,[[.037,.011],[.031,.014],[.019,.014],[.016,.012],[-.032,.012]], [honey,ochre,ink,copper]);
}

function redwood({ body: b, trim: t, part: p, insert: i }) {
    t.shell([[.288,.033,-.079,.007],[.269,.043,-.085,.024],[.19,.040,-.058,.043],
        [.105,.034,-.035,.052],[.054,.041,-.034,.062]], [rubber,[walnut,grain],grain,walnut]);
    // Warm beveled spine with a dark seam facing the local camera.
    t.shell([[.216,.020,.021,.033],[.19,.022,.031,.047],[.106,.021,.040,.056],
        [.087,.020,.035,.049]], [walnut, [grain,ochre], walnut]);
    b.shell([[.072,.037,-.030,.061],[.045,.048,-.039,.077],[-.253,.048,-.039,.077],
        [-.29,.041,-.031,.068]], [ink,[gunmetal,glint],graphite]);
    b.shell([[.05,.033,.056,.086],[.019,.042,.061,.104],[-.204,.042,.061,.104],
        [-.249,.037,.056,.092],[-.276,.03,.048,.080]], [steel,[graphite,steel],slate,ink]);
    t.top(.104,[[-.017,.012],[.017,.012],[.017,-.171],[0,-.196],[-.017,-.171]],gunmetal,rubber,.003);
    crest(b,.107,-.043,.013,steel);
    b.sides(.048,[[.04,.036],[-.230,.036],[-.208,-.009],[.004,-.009]],slate,ink,.004);
    b.sides(.052,[[-.057,.022],[-.202,.022],[-.198,.015],[-.053,.015]],glint,gunmetal,.001);
    insignia(b,.052,-.013,.014);
    for (const z of [.024,-.044,-.224]) {
        b.sides(.048,[[z+.006,.005],[z+.003,.011],[z-.003,.011],[z-.006,.005],
            [z-.003,-.001],[z+.003,-.001]],steel,rubber,.006);
    }
    t.shell([[-.261,.045,-.034,.050],[-.285,.051,-.042,.050],[-.304,.051,-.042,.050],
        [-.313,.048,-.037,.044],[-.478,.048,-.037,.044],[-.488,.052,-.04,.05],
        [-.51,.052,-.04,.05],[-.522,.036,-.023,.041]], [steel,ink,walnut,[grain,ochre],walnut,ink,steel]);
    t.shell([[-.279,.035,.035,.073],[-.309,.037,.033,.09],[-.458,.037,.033,.09],
        [-.498,.029,.027,.074]], [graphite,[walnut,grain],graphite]);
    for (let j = 0; j < 3; j++) {
        const y = -.020 + j*.015;
        t.sides(.048,[[-.323,y],[-.404,y+.007],[-.47,y+.004],[-.408,y+.001]],
            j === 1 ? walnut : ochre,walnut,.0016);
    }
    flutes(t,.09,-.315,.023,5,.029,walnut);
    spine(b,.045,-.482,-.70,.017);
    b.drum(.073,[[-.48,.015],[-.621,.015],[-.646,.010]],[slate,ink]);
    t.shell([[-.611,.018,.043,.079],[-.633,.021,.041,.106],[-.65,.016,.041,.103]], [gunmetal,ink]);
    b.block(glint,0,.11,-.641,.011,.024,.017);
    wrap(t,.007,walnut,grain);
    i.drop([[.019,.034,.048,-.058],[-.044,.035,.024,-.060],[-.102,.035,.005,-.081],
        [-.151,.035,-.024,-.121],[-.192,.035,-.069,-.157],[-.204,.037,-.079,-.159]],
        [graphite,[gunmetal,steel],[slate,gunmetal],gunmetal,rubber]);
    for (let j = 0; j < 3; j++) {
        const z = .023 - j*.025;
        i.sides(.035,[[z,-.031],[z-.012,-.031],[z-.036,-.099],[z-.024,-.099]],graphite,glint,.002);
        i.sides(.035,[[z-.026,-.105],[z-.038,-.105],[z-.098,-.179],[z-.085,-.179]],graphite,steel,.002);
    }
    p.shell([[-.066,.011,.042,.066,.056],[-.081,.022,.038,.068,.065],
        [-.118,.018,.045,.062,.057],[-.16,.012,.042,.061,.052]], [steel,graphite,glint]);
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
    i.drop([[.074,.035,.048,-.048],[.052,.041,.052,-.052],[-.057,.041,.052,-.052],
        [-.067,.043,.055,-.055],[-.079,.036,.046,-.046]], [graphite,gunmetal,pearl,graphite]);
    c.sides(.041,[[.036,.033],[-.027,.033],[-.037,.02],[-.037,-.038],[.005,-.038],[.036,-.008]],
        0xffffff,ice,.002);
    c.back(.052,[[-.023,.024],[.023,.024],[.023,.015],[-.023,.015]],0xffffff,ice,.002);
    p.shell([[.019,.035,-.033,.021],[.006,.042,-.036,.032],[-.019,.035,-.031,.029]],
        [steel,graphite]);
}

function shard({ body: b, trim: t }) {
    t.shell([[.091,.020,-.019,.017],[.078,.033,-.027,.025],[.056,.029,-.022,.023],
        [.039,.026,-.021,.022],[-.079,.026,-.021,.022],[-.092,.031,-.023,.025],
        [-.113,.029,-.022,.023]], [steel,graphite,amber,rubber,slate,ink]);
    flutes(t,.022,.03,.016,7,.016,graphite);
    b.shell([[-.09,.030,-.024,.025],[-.101,.061,-.019,.022],[-.118,.055,-.018,.019],
        [-.13,.037,-.011,.011]], [steel,graphite,glint]);
    // A swept triangular ridge with different facet widths at each station.
    // Both sides are closed and independently shaded. No double-sided material.
    const rows = [
        [-.119,-.032,-.004,.026,.011],[-.157,-.042,-.010,.035,.014],
        [-.205,-.045,-.014,.039,.011],[-.297,-.039,-.017,.036,.009],
        [-.345,-.033,-.018,.023,.008],[-.408,-.012,-.011,-.010,.001]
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
    smg: swift, pistol: dart, sniper: glacier, lmg: bastion, launcher: ember,
    shotgun: rift, rifle: redwood, knife: shard, laser: radiance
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

    attach(weapon, root, moving, insert) {
        const key = modelKey(weapon);
        const { THREE } = this;
        const body = new ArsenalProfile(), trim = new ArsenalProfile();
        const part = moving && new ArsenalProfile(), cellBody = insert && new ArsenalProfile();
        const light = key === 'laser' && new ArsenalProfile();
        const cell = light && new ArsenalProfile();
        shapes[key]({ body, trim, part, insert: cellBody, light, cell });
        function add(parent, profile, material, name) {
            if (!profile) return;
            profile.fit(key);
            const geometry = profile.build();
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
