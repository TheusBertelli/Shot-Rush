// The high and low detail meshes share contours in the held pose. Moving parts
// are converted to their own pivot spaces after the lateral fit, once per build.
import { finish } from './arsenal-profile.js';
import { guard } from './weapon-features.js';

const { graphite, rubber, slate, steel, gunmetal, ink, glint, pearl, honey, walnut, grain,
    copper, moss, sage } = finish;
const blued = [graphite, slate], satin = [gunmetal, steel], stainless = [0x929ba0, pearl];
const forest = 0x384237;
const ochreTip = 0xb57b47;
const edge = 0xc9d0d2;

function tube(g, y, rows, shades, x = 0) {
    if (g.detail && !x) g.band(y, rows, shades);
    else g.drum(y, rows, shades, x);
}

function panel(g, width, points, tone, rim = ink) {
    if (g.detail) g.paint(width, points, tone);
    else g.sides(width, points, tone, rim, .0018);
}

function grooves(g, width, z, y, count, pitch, h, lean, tone = ink) {
    for (let j = 0; j < count; j++) {
        const a = z - j * pitch, b = a - pitch * .52;
        panel(g, width, [[a,y],[b,y],[b-lean,y+h],[a-lean,y+h]], tone, graphite);
    }
}

function notchSight(g, z, y, far) {
    g.block(ink,0,y,z,.059,.012,.036);
    for (const side of [-1,1]) {
        g.block(graphite,side*.021,y+.011,z,.018,.018,.028);
        if (!far) g.block(edge,side*.021,y+.012,z+.015,.006,.006,.003);
    }
}

function triggerLoop(g, front, low, tone, far) {
    if (far) {
        guard(g,front,low,false);
        return;
    }
    // The curved bow remains open, with a separate hooked trigger inside.
    g.shell([[-.012,.012,low-.004,low+.009],[front+.033,.012,low-.004,low+.008],
        [front+.012,.013,low+.002,low+.014],[front,.013,low+.013,low+.023]], [tone,tone,tone]);
    g.drop([[-.024,.013,front-.009,front-.022],[low+.03,.013,front+.002,front-.012],
        [low+.012,.013,front+.007,front-.004]], [tone,tone]);
    const z = front*.57;
    g.drop([[-.027,.008,z+.010,z-.01],[-.049,.008,z+.017,z+.002],
        [low+.022,.007,z+.009,z-.004],[low+.011,.006,z-.008,z-.019]], [ink,graphite,steel]);
}

function usp({ body: b, trim: t, part: p, insert: i }, tip, far) {
    // Separate metal slide, polymer dust cover, hammer and flared grip base.
    t.shell([[.05,.031,-.012,.018],[.024,.041,-.039,.014],[-.155,.041,-.036,.014],
        [-.253,.036,-.031,.012],[-.266,.032,-.027,.011]], [graphite,rubber,graphite,rubber]);
    t.drop([[-.017,.040,.035,-.065],[-.049,.039,.041,-.044],[-.133,.041,.07,-.023],
        [-.158,.042,.071,-.023]], [graphite,graphite,rubber]);
    panel(t,.040,[[.031,-.043],[.061,-.143],[-.017,-.144],[-.04,-.055],[-.028,-.041]],rubber,slate);
    triggerLoop(t,-.142,-.093,graphite,far);
    t.block(ink,0,-.082,-.026,.036,.024,.042);
    b.block(ink,0,.026,.047,.022,.039,.023);
    b.block(slate,0,.042,.057,.024,.013,.024);
    tube(b,.036,[[-.216,.019],[tip,.019]],[ink]);
    p.shell([[.042,.034,.011,.06],[.034,.041,.008,.067],[-.254,.041,.008,.067],
        [-.274,.037,.011,.058]], [slate,satin,graphite]);
    grooves(p,.041,.028,.017,far ? 4 : 8,.008,.037,.008,graphite);
    notchSight(p,.011,.071,far);
    p.block(ink,0,.073,-.243,.012,.014,.024);
    i.drop([[-.147,.041,.068,-.02],[-.157,.045,.078,-.029],[-.173,.046,.078,-.030]],
        [graphite,rubber]);
    if (far) { p.streaks(.041,-.19,.017,2,.038,ink,.015,.004); return; }
    i.drop([[-.069,.028,.041,-.024],[-.153,.029,.065,-.007]], [gunmetal]);
    p.block(edge,0,.074,-.23,.006,.007,.002);
    p.top(.067,[[-.024,-.039],[.025,-.039],[.025,-.12],[-.024,-.12]],steel,ink,.0015);
    p.block(ink,.041,.04,-.086,.003,.024,.077);
    p.block(steel,.043,.044,-.082,.002,.016,.069);
    // Recessed textured side panels, short frame rail and slide release.
    grooves(t,.042,.026,-.129,5,.009,.071,.023,graphite);
    t.block(ink,0,-.032,-.209,.068,.009,.094);
    t.block(slate,0,-.038,-.206,.075,.006,.083);
    b.block(slate,0,-.011,-.082,.094,.011,.091);
    b.block(steel,0,-.01,-.052,.099,.018,.022);
    b.block(ink,0,-.009,.011,.096,.017,.049);
    b.block(0xb9523e,0,-.009,.006,.098,.006,.006);
    b.back(.042,[[-.02,.015],[.02,.015],[.024,.05],[-.021,.05]],graphite,steel,.002);
    b.drum(.036,[[tip+.001,.014],[tip-.0002,.014]],[ink]);
}

function pump({ body: b, trim: t, part: p, insert: i }, tip, far) {
    // A continuous walnut wrist flows into a low comb. No detached pistol grip.
    t.shell([[.291,.038,-.131,.012],[.274,.041,-.13,.014],[.189,.039,-.094,.026],
        [.125,.035,-.073,.022],[.091,.034,-.082,.004],[.049,.031,-.052,.018],
        [.012,.036,-.034,.049],[-.026,.037,-.030,.052]],
        [rubber,[walnut,grain],walnut,[walnut,grain],walnut,[walnut,grain],walnut]);
    b.shell([[.018,.033,-.030,.049],[-.032,.041,-.039,.062],[-.236,.041,-.039,.062],
        [-.253,.036,-.031,.057]], [gunmetal,blued,gunmetal]);
    triggerLoop(t,-.117,-.079,graphite,far);
    t.block(graphite,0,-.049,-.016,.03,.057,.026);
    tube(b,.033,[[-.235,.024],[-.303,.021],[tip,.018]],[gunmetal,graphite]);
    tube(b,-.013,[[-.233,.021],[-.592,.021],[-.609,.018]],[gunmetal,ink]);
    p.shell([[-.328,.035,-.045,.008],[-.342,.048,-.056,.011],
        [-.535,.048,-.056,.011],[-.55,.04,-.051,.01]], [walnut,[walnut,grain],walnut]);
    grooves(p,.048,-.351,-.042,far ? 6 : 15,far ? .032 : .012,.037,0,grain);
    i.block(copper,0,-.065,-.159,.026,.026,.067);
    b.block(honey,0,.055,tip+.021,.008,.010,.011);
    if (far) {
        b.streaks(.041,-.059,-.007,2,.016,ink,.045,0);
        return;
    }
    b.block(ink,.041,.022,-.151,.004,.038,.122);
    b.block(steel,.043,.023,-.143,.002,.030,.102);
    b.block(ink,.044,.022,-.155,.002,.029,.009);
    for (const z of [-.03,-.106]) b.block(ink,0,-.008,z,.085,.011,.011);
    // The vent rib ends at the bead, leaving the barrel narrow in silhouette.
    b.block(slate,0,.055,-.515,.014,.005,.53);
    for (let k=0;k<7;k++) b.block(graphite,0,.051,-.298-.076*k,.012,.010,.021);
    t.drum(-.013,[[-.556,.021],[-.563,.024],[-.586,.024]], [steel,graphite]);
    t.drum(.033,[[tip+.013,.019],[tip+.002,.019],[tip-.0003,.014]], [gunmetal,ink]);
    i.block(honey,0,-.065,-.12,.027,.027,.014);
    p.block(grain,0,-.052,-.438,.04,.009,.178);
    for (const side of [-1,1]) {
        t.inlay([[side*.040,.002,.266],[side*.037,.012,.18],[side*.035,-.003,.136],
            [side*.037,-.008,.197]],0,side*.0015,grain,walnut);
    }
}

function beltFed({ body: b, trim: t, part: p, insert: i }, tip, far) {
    t.shell([[.301,.038,-.103,.049],[.277,.041,-.10,.049],[.219,.034,-.024,.043],
        [.075,.032,-.013,.041],[.027,.043,-.049,.05]], [rubber,graphite,rubber,graphite]);
    t.drop([[-.025,.032,.03,-.047],[-.161,.034,.078,.006]], [rubber]);
    guard(t,-.109,-.096,!far);
    b.shell([[.053,.041,-.034,.051],[.013,.058,-.052,.061],[-.278,.058,-.052,.061],
        [-.333,.041,-.035,.047]], [graphite,satin,graphite]);
    b.shell([[.018,.037,.045,.071],[-.016,.047,.044,.085],[-.208,.047,.044,.085],
        [-.269,.042,.043,.068]], [ink,blued,slate]);
    t.shell([[-.299,.049,-.061,.035],[-.482,.055,-.056,.038],[-.534,.041,-.033,.029]],
        [blued,graphite]);
    // Folding bipod, heat shield, long exposed barrel and lower gas tube.
    tube(b,.012,[[-.322,.021],[tip+.084,.016],[tip+.067,.022],[tip,.022]],[graphite,steel,ink]);
    tube(b,-.031,[[-.467,.018],[-.581,.018]], [gunmetal]);
    b.block(graphite,0,.047,-.535,.025,.091,.024);
    for (const s of [-1,1]) {
        b.block(gunmetal,s*.058,-.034,-.416,.013,.021,.205);
        if (!far) b.block(slate,s*.057,-.026,-.505,.021,.038,.036);
    }
    p.block(gunmetal,.059,-.012,-.156,.025,.026,.063);
    i.drop([[-.043,.086,-.085,-.283],[-.065,.094,-.077,-.29],
        [-.222,.094,-.077,-.29],[-.234,.086,-.082,-.281]], [graphite,forest,moss]);
    // Exposed belt draped from the feed cover to the pouch.
    for (let j=0;j<(far ? 3 : 7);j++) {
        const u=j/(far?2:6), x=-.045-.049*Math.sin(1.55*u), y=.054-.109*u*u;
        if (far) b.block(honey,x,y,-.194,.014,.016,.064);
        else {
            b.drum(y,[[-.156,.008],[-.201,.008],[-.212,.005],[-.232,.0015]],
                [honey,copper,ochreTip],x);
            b.block(ink,x,y,-.176,.017,.017,.011);
        }
    }
    b.block(ink,0,.09,-.033,.060,.018,.04);
    if (!far) {
        // Each link continues under the next round, all the way to the box lip.
        t.drop([[.048,.010,-.164,-.205,-.054],[.033,.01,-.164,-.205,-.078],
            [.009,.009,-.164,-.205,-.088],[-.034,.008,-.164,-.205,-.094],
            [-.061,.008,-.164,-.205,-.092]], [graphite,steel,graphite,gunmetal]);
    }
    if (far) {
        b.streaks(.058,-.133,-.015,3,.034,graphite,.029,.003);
        i.paint(.094,[[-.091,-.092],[-.272,-.092],[-.272,-.18],[-.091,-.18]],moss);
        return;
    }
    b.drum(.042,[[-.293,.027],[-.491,.027],[-.508,.022]],[gunmetal,graphite]);
    for (let k=0;k<7;k++) {
        const z = -.306-k*.027;
        b.top(.068,[[-.012,z],[.012,z],[.014,z-.013],[-.014,z-.013]],ink,slate,.0014);
    }
    b.block(graphite,0,.072,-.23,.109,.015,.025);
    b.block(slate,0,.082,-.104,.04,.011,.104);
    b.block(gunmetal,0,.104,-.034,.022,.022,.021);
    b.block(ink,0,.092,-.535,.012,.024,.011);
    b.block(steel,0,.028,-.531,.068,.034,.051);
    p.block(steel,.078,-.011,-.154,.023,.018,.022);
    i.block(graphite,0,-.069,-.183,.193,.011,.211);
    i.block(moss,0,-.204,-.183,.193,.013,.213);
    panel(i,.094,[[-.091,-.092],[-.272,-.092],[-.272,-.18],[-.091,-.18]],forest,moss);
    grooves(t,.053,-.332,-.017,5,.028,.036,.007);
    panel(b,.058,[[-.02,.013],[-.044,-.032],[-.259,-.032],[-.27,.013]],graphite,steel);
}

function carbine({ body: b, trim: t, part: p, insert: i }, tip, far) {
    // Adjustable wedge stock, straight receiver and curved detachable magazine.
    t.shell([[.299,.03,-.102,.039],[.28,.035,-.101,.042],[.163,.03,-.027,.042],
        [.113,.03,-.012,.041]], [rubber,blued,graphite]);
    tube(b,.018,[[.146,.022],[.014,.022]], [gunmetal]);
    b.shell([[.052,.036,-.032,.048],[.009,.042,-.039,.059],[-.229,.042,-.039,.059],
        [-.256,.036,-.021,.053]], [graphite,satin,graphite]);
    b.block(graphite,0,-.038,-.173,.086,.05,.116);
    t.drop([[-.031,.031,.027,-.044],[-.142,.03,.083,.013],[-.156,.031,.084,.013]],
        [rubber,graphite]);
    guard(t,-.111,-.089,!far);
    i.drop([[-.044,.030,-.124,-.218],[-.139,.032,-.13,-.227],[-.221,.032,-.154,-.248],
        [-.235,.035,-.155,-.252]], [gunmetal,graphite,ink]);
    panel(i,.032,[[-.145,-.077],[-.165,-.077],[-.187,-.202],[-.163,-.205]],slate);
    t.shell([[-.246,.035,-.024,.048],[-.264,.05,-.043,.061],
        [-.455,.043,-.034,.056],[-.473,.035,-.023,.045]], [graphite,blued,rubber]);
    tube(b,.017,[[-.45,.016],[tip+.069,.016],[tip+.063,.022],[tip,.022]],
        [gunmetal,steel,graphite]);
    // Open front triangle, rail and rear aperture.
    b.block(graphite,0,.067,-.098,.045,.017,.244);
    b.block(graphite,0,.094,-.008,.034,.04,.03);
    b.block(ink,0,.065,-.488,.018,.111,.017);
    b.shell([[-.491,.009,.079,.102],[-.55,.01,.013,.039]], [graphite]);
    p.block(slate,0,.049,.028,.103,.018,.025);
    if (far) { t.streaks(.046,-.30,-.018,5,.024,ink,.026,0); return; }
    b.block(ink,0,.008,-.525,.041,.042,.088);
    b.block(steel,0,.106,-.487,.031,.009,.018);
    for (let k=0;k<10;k++) {
        t.shell([[-.273-k*.018,.051-k*.00064,-.043+k*.0009,.063-k*.00045],
            [-.282-k*.018,.051-k*.00064,-.043+k*.0009,.063-k*.00045]], [rubber]);
        b.block(gunmetal,0,.078,-.028-k*.019,.054,.008,.011);
    }
    grooves(i,.033,-.143,-.198,3,.024,.126,-.019);
    b.block(ink,.042,.019,-.148,.006,.026,.119);
    b.block(steel,.045,.021,-.14,.003,.016,.081);
    b.block(slate,0,-.012,-.056,.098,.014,.032);
    t.block(ink,0,-.03,.203,.062,.016,.085);
    p.block(ink,0,.050,.04,.078,.015,.014);
}

function revolver({ body: b, trim: t, part: p, insert: i }, tip, far) {
    // Polished frame, full underlug, exposed hammer and separate fluted cylinder.
    t.drop([[.008,.034,.036,-.052],[-.038,.039,.063,-.025],[-.079,.041,.088,-.012],
        [-.141,.042,.097,-.008],[-.161,.039,.087,-.006],[-.165,.032,.079,.002]],
        [rubber,graphite,rubber,graphite,rubber]);
    panel(t,.041,[[.049,-.055],[.081,-.14],[.008,-.148],[-.006,-.066]],rubber,slate);
    b.shell([[.044,.025,-.016,.043],[.007,.039,-.054,.067],[-.068,.038,-.046,.069]],
        [steel,stainless]);
    b.block(edge,0,.064,-.117,.048,.014,.175);
    b.block(glint,0,-.026,-.115,.052,.025,.167);
    b.block(pearl,0,.013,-.184,.061,.096,.029);
    b.shell([[-.183,.032,-.008,.061],[tip+.015,.026,-.008,.06],[tip,.023,-.004,.054]],
        [stainless,steel]);
    tube(b,.04,[[-.189,.022],[tip,.022]], [pearl]);
    b.block(ink,0,.069,tip+.031,.012,.018,.038);
    b.block(graphite,0,.074,.004,.042,.014,.039);
    b.block(steel,0,.041,.042,.024,.048,.032);
    b.block(glint,0,.063,.061,.02,.014,.04);
    triggerLoop(b,-.113,-.092,glint,far);
    b.block(steel,0,-.076,-.017,.026,.039,.019);
    tube(p,.015,[[-.061,.041],[-.074,.048],[-.156,.048],[-.167,.043]],[steel,pearl,glint]);
    // Circular cartridge carrier shares the cylinder axis.
    tube(i,.015,[[-.054,.038],[-.068,.039]], [gunmetal]);
    if (far) { b.streaks(.036,-.026,-.006,2,.017,slate,.012,0); return; }
    b.block(ink,0,.04,tip-.0004,.023,.023,.001);
    b.block(steel,0,.060,(tip-.18)*.5,.025,.006,-tip-.185);
    b.block(0xe48756,0,.069,tip+.052,.008,.011,.003);
    b.block(glint,0,.022,-.017,.086,.018,.032);
    for (let k=0;k<6;k++) {
        const a = Math.PI*k/3, x=Math.cos(a), y=Math.sin(a);
        p.drum(.015+y*.041,[[-.088,.003],[-.102,.006],[-.155,.006]], [glint,steel],x*.041);
        i.drum(.015+y*.024,[[-.046,.009],[-.058,.009],[-.12,.007]], [honey,copper],x*.024);
    }
    b.block(gunmetal,0,.004,-.028,.081,.009,.009);
    t.block(steel,0,-.092,.04,.087,.008,.008);
}

function launcher({ body: b, trim: t, insert: i }, tip, far) {
    // Slim insulated tube, offset glass, front grip, flared rear and elongated olive nose.
    tube(b,.045,[[.134,.050],[.102,.051],[.037,.032],[-.192,.032],[-.206,.036],
        [-.31,.036],[-.322,.032],[-.41,.032],[-.423,.038],[-.44,.038],[-.446,.019],
        [-.474,.019],[-.496,.045],[-.527,.050],[tip+.042,.018],[tip+.028,.011],[tip,.007]],
        [graphite,gunmetal,walnut,steel,gunmetal,graphite,slate,ink,gunmetal,graphite,steel,moss,sage,moss,forest,steel]);
    const rear = far ? 0 : -.086;
    t.drop([[.018,.029,rear+.035,rear-.038],[-.038,.031,rear+.033,rear-.036],
        [-.147,.028,rear+.056,rear-.008]], [graphite,walnut]);
    const front = far ? -.382 : -.342;
    t.drop([[.02,.029,front+.029,front-.03],[-.022,.031,front+.036,front-.036],
        [-.142,.029,front+.041,front-.024]], [gunmetal,rubber]);
    b.block(ink,0,.088,-.193,.018,.046,.068);
    b.block(slate,0,.091,-.183,.079,.018,.046);
    b.block(graphite,0,.088,-.413,.01,.053,.011);
    if (far) {
        b.block(graphite,-.028,.113,-.188,.042,.043,.123);
        b.streaks(.031,-.043,.033,3,.024,grain,.032,0);
        b.paint(.031,[[-.216,.052],[-.295,.052],[-.295,.037],[-.216,.037]],ink);
        i.band(.045,[[.161,.052],[.127,.052]],[graphite]);
        return;
    }
    b.drum(.113,[[-.118,.018],[-.135,.024],[-.207,.02],[-.237,.026],[-.254,.026]],
        [rubber,gunmetal,slate,graphite],-.03);
    b.drum(.113,[[-.116,.014],[-.119,.014]],[0x32576e],-.03);
    for (const z of [.026,-.157,-.241,-.28]) t.drum(.045,[[z+.006,.037],[z-.006,.037]], [graphite]);
    for (const z of [-.031,-.064,-.097,-.13]) t.drum(.045,[[z+.003,.033],[z-.003,.033]],[grain]);
    t.drum(.045,[[-.514,.049],[-.52,.050]],[forest]);
    t.block(graphite,0,-.071,-.141,.026,.009,.086);
    t.block(graphite,0,-.033,-.18,.021,.08,.009);
    b.block(steel,0,-.014,-.151,.012,.052,.012);
    b.block(steel,0,.116,-.412,.025,.008,.012);
    i.drum(.045,[[.165,.048],[.154,.056],[.139,.056],[.12,.043]], [gunmetal,graphite,steel]);
    i.drum(.045,[[.166,.040],[.163,.04]], [ink]);
}

export const fieldShapes = Object.freeze({
    pistol: usp, shotgun: pump, launcher, lmg: beltFed, m4a1: carbine, revolver
});
