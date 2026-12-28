// The high and low detail meshes share contours in the held pose. Moving parts
// are converted to their own pivot spaces after the lateral fit, once per build.
import { finish, profileWidth } from './arsenal-profile.js';
import { guard } from './weapon-features.js';

const { graphite, rubber, slate, steel, gunmetal, ink, glint, honey, walnut, grain,
    copper, moss, sage } = finish;
const blued = [graphite, slate], satin = [gunmetal, steel];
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

// An unbroken wall between annular ends. Also used for the open rear sight.
// The sight needs an open centre, whereas the muzzle has a recessed dark face.
function collar(g, y, back, front, outer, inner, tone, closed) {
    const n = 10;
    const ring = (r, z) => Array.from({ length: n }, (_, i) => {
        const a = i * 2 * Math.PI / n;
        return [r * Math.cos(a), y + r * Math.sin(a), z];
    });
    const rows = [ring(outer,back), ring(outer,front), ring(inner,front), ring(inner,back)];
    for (let k = 0; k < rows.length; k++) {
        const a = rows[k], b = rows[(k + 1) % rows.length];
        g.tint.set([tone, steel, ink, graphite][k]);
        for (let j = 0; j < n; j++) {
            const next = (j + 1) % n;
            g.triangle(a[j],b[j],b[next]);
            g.triangle(a[j],b[next],a[next]);
        }
    }
    if (closed) {
        g.tint.set(ink);
        for (let j = 1; j < n-1; j++) g.triangle(rows[3][0], rows[3][j+1], rows[3][j]);
    }
}

const square = [[-1,-1],[1,-1],[1,1],[-1,1]];
const satinFrame = 0x868f99;
const brushed = 0x687582;
const highlight = 0xaab6bf;

function carbine({ body: b, trim: t, part: p, insert: i }, tip, far) {
    // Rubber heel and raised comb, with a daylight gap above the lower brace.
    t.shell([[.299,.037,-.106,.037],[.282,.041,-.106,.043],[.268,.039,-.092,.044]],
        [rubber, graphite], far ? square : undefined);
    t.shell([[.275,.037,-.026,.043],[.157,.033,-.019,.043],[.120,.030,-.009,.035]],
        [blued,graphite], far ? square : undefined);
    t.shell([[.279,.021,-.097,-.073],[.158,.019,-.028,-.011]], [graphite], square);
    tube(b,.017,[[.139,.023],[.026,.023]], [gunmetal]);
    // Distinct upper, magwell and lower. Keep the seams off the port cover.
    b.shell([[.048,.033,-.026,.046],[.014,.040,-.036,.059],[-.225,.040,-.036,.059],
        [-.256,.034,-.026,.048]], [graphite,satin,graphite]);
    b.shell([[-.107,.044,-.057,-.012],[-.221,.044,-.070,-.012],[-.237,.04,-.062,-.013]],
        [blued,graphite], square);
    t.drop([[-.028,.030,.025,-.042],[-.140,.03,.083,.009],[-.155,.032,.087,.010]],
        [rubber,graphite]);
    guard(t,-.107,-.089,!far);
    i.drop([[-.048,.031,-.121,-.216],[-.132,.032,-.127,-.223],
        [-.211,.032,-.150,-.245],[-.229,.034,-.158,-.255]], [gunmetal,blued,rubber]);
    t.shell([[-.246,.036,-.021,.046],[-.264,.048,-.039,.059],
        [-.452,.042,-.033,.054],[-.469,.035,-.024,.044]], [graphite,blued,rubber]);
    // The unbroken oval section holds the support glove. Only the camera
    // sees the relief of individual ribs. Distant operators use flat strips.
    b.block(graphite,0,.065,-.098,.048,.014,.244);
    b.block(ink,0,.065,-.488,.019,.107,.017);
    b.shell([[-.491,.009,.083,.105],[-.548,.010,.011,.034]], [graphite], square);
    p.block(slate,0,.045,.032,.103,.016,.024);
    if (far) {
        tube(b,.017,[[-.45,.016],[tip+.069,.016],[tip+.063,.022],[tip,.022]],
            [gunmetal,steel,graphite]);
        b.block(graphite,0,.093,-.007,.046,.044,.037);
        b.paint(.040,[[-.064,.031],[-.194,.031],[-.194,.004],[-.064,.004]],ink);
        t.streaks(.046,-.285,-.016,6,.041,ink,.027,0);
        i.streaks(.032,-.142,-.175,3,.09,slate,.024,-.013);
        return;
    }
    b.drum(.017,[[-.457,.017],[-.57,.017],[-.573,.014],[tip+.074,.014],
        [tip+.069,.019],[tip+.062,.019],[tip+.060,.016]], [gunmetal,slate,steel,slate,ink,steel]);
    collar(b,.017,tip+.061,tip,.022,.012,graphite,true);
    t.shell([[-.072,.041,-.043,-.017],[-.098,.042,-.044,-.015],[-.118,.043,-.047,-.013]],
        [gunmetal,graphite]);
    t.shell([[.270,.028,-.029,.028],[.232,.021,-.023,.027]], [rubber]);
    t.block(ink,0,-.024,.193,.041,.014,.078);
    panel(t,.037,[[.290,.016],[.286,-.079],[.276,-.072],[.277,.015]],gunmetal);
    b.block(gunmetal,0,.018,.075,.044,.037,.021);
    b.drum(.017,[[.064,.028],[.055,.028],[.052,.025],[.035,.025]], [slate,steel,graphite]);
    // Rear peep, front ears and a central blade. These are cosmetic parts.
    b.block(graphite,0,.076,-.008,.062,.019,.046);
    collar(b,.098,.003,-.017,.020,.010,graphite,false);
    for (const sign of [-1,1]) {
        b.block(gunmetal,sign*.026,.093,-.009,.010,.032,.032);
        b.block(graphite,sign*.014,.118,-.487,.007,.029,.017);
    }
    b.block(slate,0,.106,-.488,.036,.008,.021);
    b.block(steel,0,.119,-.487,.005,.024,.006);
    b.block(ink,0,.012,-.493,.046,.039,.041);
    for (let k = 0; k < 10; k++) {
        const z = -.274 - k*.018;
        const w = .050 - k*.00058;
        t.shell([[z,w,-.041+k*.00055,.061-k*.00042],
            [z-.009,w,-.041+k*.00055,.061-k*.00042]], [rubber]);
        b.block(gunmetal,0,.075,-.042-k*.018,.050,.008,.011);
    }
    grooves(i,.032,-.143,-.13,3,.024,.051,-.004);
    grooves(i,.032,-.145,-.196,3,.024,.062,-.016);
    i.drop([[-.220,.034,-.151,-.251],[-.231,.035,-.156,-.256]], [slate]);
    b.inlay([[.040,.034,-.062],[.040,.034,-.179],[.040,.025,-.191],
        [.040,.006,-.191],[.040,.006,-.062]],0,.002,ink,graphite);
    b.inlay([[-.040,.028,-.063],[-.040,.028,-.198],[-.040,.018,-.198],
        [-.040,.018,-.063]],0,-.0018,graphite,steel);
    b.inlay([[.042,.029,-.072],[.042,.029,-.175],[.042,.010,-.175],[.042,.010,-.072]],
        0,.002,steel,gunmetal);
    b.block(slate,.043,.003,-.127,.011,.006,.129);
    b.block(graphite,-.042,.019,-.121,.007,.038,.027);
    b.block(slate,-.046,.014,-.120,.004,.014,.020);
    b.block(gunmetal,0,-.011,-.053,.095,.012,.038);
    for (const z of [-.023,-.211]) {
        b.sides(z === -.023 ? .040 : .044,[[z+.006,-.014],[z,-.008],[z-.006,-.014],[z,-.020]],
            steel,ink,.002);
    }
    p.block(ink,0,.044,.048,.080,.013,.014);
}

// Six concave flutes share vertices with the cylinder rather than sitting on
// top as separate rods. Compensate for the lateral fit before rotation, so
// the outer envelope stays circular while the cylinder indexes by 60 degrees.
function cylinder(g, far) {
    const segments = far ? 12 : 30;
    const width = profileWidth('revolver', far);
    const ring = (z, radius, cut) => Array.from({ length: segments }, (_, k) => {
        const a = k * Math.PI * 2 / segments;
        const r = radius - (k % (segments / 6) === 0 ? cut : 0);
        return [Math.cos(a) * r / width, .015 + Math.sin(a)*r, z];
    });
    const rows = far ? [ring(-.064,.042,0), ring(-.085,.045,0), ring(-.165,.045,.006)] :
        [ring(-.063,.041,0), ring(-.072,.046,0), ring(-.090,.046,0),
            ring(-.103,.046,.006), ring(-.156,.046,.006), ring(-.166,.042,.004)];
    if (far) g.detail.bands(g.positions.length / 3, rows);
    for (let j = 0; j < rows.length-1; j++) {
        const a = rows[j], b = rows[j+1];
        for (let k = 0; k < segments; k++) {
            const n = (k+1) % segments;
            const phase = k % (segments/6);
            const recess = phase === 0 || phase === segments/6 - 1;
            const flute = (far ? j > 0 && phase === 0 : j >= 2 && recess);
            g.tint.set(flute ? (phase ? steel : brushed) :
                j === 0 || j === rows.length-2 ? highlight : satinFrame);
            g.triangle(a[k],b[k],b[n]);
            g.triangle(a[k],b[n],a[n]);
        }
    }
    for (const end of [0,rows.length-1]) {
        const row = rows[end];
        const center = [0,.015,row[0][2]];
        g.tint.set(end ? steel : graphite);
        for (let k = 0; k < segments; k++) {
            const n = (k+1) % segments;
            g.triangle(center,row[end ? n : k],row[end ? k : n]);
        }
    }
}

function revolver({ body: b, trim: t, part: p, insert: i }, tip, far) {
    // Curved backstrap with a dark rubber insert, bevelled toe and thumb rest.
    t.drop([[.004,.031,.041,-.043],[-.038,.036,.066,-.022],[-.078,.043,.081,-.008],
        [-.139,.042,.102,-.003],[-.157,.039,.096,.002],[-.164,.032,.083,.012]],
        [graphite,rubber,graphite,rubber,graphite]);
    panel(t,.041,[[.051,-.063],[.076,-.128],[.067,-.142],[.020,-.141],
        [.004,-.079],[.012,-.063]],0x22252a,slate);
    b.shell([[.048,.023,-.013,.041],[.018,.035,-.041,.065],[-.047,.039,-.044,.070],
        [-.062,.037,-.029,.059]], [brushed,[satinFrame,highlight],steel]);
    b.block(satinFrame,0,.065,-.123,.049,.014,.161);
    b.block(brushed,0,-.035,-.117,.048,.017,.161);
    b.shell([[-.168,.034,-.038,.061],[-.189,.032,-.029,.066],[-.205,.028,-.014,.060]],
        [satinFrame,brushed]);
    b.shell([[-.187,.030,-.008,.061],[tip+.025,.026,-.005,.059],[tip,.024,.003,.055]],
        [[satinFrame,highlight],brushed]);
    b.shell([[-.195,.021,-.020,.005],[tip+.032,.017,-.020,.008],[tip+.006,.012,-.005,.009]],
        [brushed,steel], square);
    b.block(graphite,0,.069,tip+.030,.012,.019,.041);
    b.block(ink,0,.072,.004,.042,.012,.039);
    b.shell([[.067,.012,.051,.066],[.039,.013,.033,.068],[.014,.011,.019,.046]],
        [brushed,steel],square);
    triggerLoop(b,-.11,-.092,brushed,far);
    cylinder(p,far);
    tube(i,.015,[[-.055,.038],[-.067,.039]], [gunmetal]);
    panel(b,.039,[[-.005,.029],[-.037,.025],[-.039,.010],[-.010,.009]],brushed,steel);
    if (far) {
        t.streaks(.043,.058,-.119,3,.032,slate,.015,-.007);
        b.paint(.029,[[-.210,.021],[tip+.028,.021],[tip+.028,.011],[-.210,.011]],steel);
        b.block(0xeb8242,0,.071,tip+.051,.01,.012,.004);
        return;
    }
    collar(b,.033,tip+.0008,tip-.003,.021,.012,brushed,true);
    b.block(brushed,0,.063,(tip-.185)*.5,.026,.008,-tip-.185);
    b.block(0xeb8242,0,.069,tip+.052,.008,.012,.004);
    for (const sign of [-1,1]) {
        b.block(graphite,sign*.014,.082,.010,.012,.016,.022);
        b.block(highlight,sign*.014,.083,.022,.006,.005,.003);
    }
    b.block(steel,0,.064,.056,.024,.009,.031);
    for (let k = 0; k < 3; k++) b.block(gunmetal,0,.069,.047+k*.008,.023,.003,.003);
    b.sides(.039,[[-.010,.003],[-.016,-.003],[-.010,-.009],[-.004,-.003]],gunmetal,steel,.002);
    t.sides(.044,[[.047,-.096],[.041,-.089],[.035,-.096],[.041,-.103]],steel,graphite,.002);
    for (let k = 0; k < 6; k++) {
        const a = Math.PI*k/3;
        i.drum(.015+Math.sin(a)*.024,[[-.046,.009],[-.058,.009],[-.12,.007]],
            [honey,copper],Math.cos(a)*.026);
        if (k === 2 || k === 3) continue;
        const y = -.074 - k*.011, z = .018 + k*.002;
        panel(t,.043,[[z,y-.004],[z,y],[z+.031,y+.005],[z+.031,y+.001]],slate,rubber);
    }
    for (const sign of [-1,1]) {
        b.inlay([[sign*.028,.021,-.211],[sign*.025,.019,tip+.026],
            [sign*.025,.012,tip+.026],[sign*.028,.011,-.211]], 0,sign*.003,steel,brushed);
    }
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
