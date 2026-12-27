import { guard, precisionStock, carbineStock, supportHandle, pumpStock, launcherTube } from './weapon-features.js';
import { DetailPlan, MEDIUM, DISTANT } from './model-detail.js';
import { ArsenalProfile, finish } from './arsenal-profile.js';
import { WORLD_WEAPONS } from '../weapons/world-model.js';

const { graphite, ink, steel, slate, rubber, glint, amber, honey, copper, walnut, grain,
    gunmetal, moss, sage, ice, pearl } = finish;
const dark = [graphite, steel], cool = [gunmetal, glint];
const shoulderSection = [[-.66,-1],[.66,-1],[1,-.34],[1,.48],[.58,1],[-.58,1],[-1,.48],[-1,-.34]];
const circle = Array.from({ length: 8 }, (_, i) => {
    const angle = (i + .5) * Math.PI / 4;
    return [Math.cos(angle), Math.sin(angle)];
});

// Coordinates follow the world grip, independent of the camera lens. Use long
// facets and broad contrasting planes that still read at the scale of an actor.
class WorldProfile extends ArsenalProfile {
    constructor() {
        super();
        this.detail = new DetailPlan();
    }

    band(y, rows, colors) {
        this.shell(rows.map(([z,r]) => [z,r,y-r,y+r]), colors, circle);
    }

    // Small painted marks follow a flat side. No back, rim or separate material.
    paint(width, points, color, level = DISTANT) {
        const first = this.positions.length / 3;
        this.tint.set(color);
        const area = points.reduce((sum,[z,y],i) => {
            const next = points[(i+1) % points.length];
            return sum + y * next[0] - z * next[1];
        }, 0);
        for (const sign of [-1,1]) {
            const face = points.map(([z,y]) => [sign * (width + .0008),y,z]);
            if (area * sign < 0) face.reverse();
            for (let i = 2; i < face.length; i++) this.triangle(face[0],face[i-1],face[i]);
        }
        if (color !== ice) this.detail.mark(first, this.positions.length / 3, level);
    }

    mark(width, z, y, color = amber) {
        this.paint(width, [[z+.026,y+.018],[z-.014,y+.018],[z-.021,y+.005],[z+.019,y+.005]], color);
        this.paint(width, [[z-.008,y+.001],[z-.021,y+.001],[z-.031,y-.019],[z-.018,y-.019]], color);
    }

    streaks(width, z, y, count, span, tone = ink, step = .034, tilt = .022) {
        for (let i = 0; i < count; i++) {
            const a = z - i * step, b = a - step * .54;
            this.paint(width, [[a,y],[b,y],[b-tilt,y+span],[a-tilt,y+span]], tone, MEDIUM);
        }
    }

    handle(tone = graphite) {
        this.drop([[-.023,.034,.049,-.033],[-.133,.036,.079,-.003],[-.155,.033,.078,.001]],
            [tone,rubber]);
    }

    shoulder(end, tone = slate, trim = steel) {
        this.shell([[end,.041,-.11,.034],[end-.036,.05,-.104,.046],
            [.118,.047,-.054,.054],[.014,.034,-.035,.037]], [rubber,[tone,trim],graphite],shoulderSection);
    }

    nose(tip, start, radius, collar = steel) {
        const [,y,z] = tip;
        this.band(y, [[start,radius],[z+.068,radius],[z+.061,radius*1.36],
            [z+.013,radius*1.36],[z,radius*1.15]], [steel,graphite,collar,ink]);
    }

    tab(p, tone = glint) {
        this.block(tone, p.x,p.y,p.z,p.w,p.h,p.d);
    }
}

function swift({ body: b, insert: i, action: a }, spec, pivot) {
    carbineStock(b,.269);
    guard(b,-.108,-.09,false);
    b.handle();
    b.shell([[.045,.039,-.035,.036],[.012,.055,-.053,.067],
        [-.225,.055,-.053,.067],[-.256,.058,-.048,.054],[-.38,.058,-.048,.054]],
        [graphite,dark,steel,cool]);
    b.mark(.055,-.071,.001);
    b.streaks(.055,-.127,-.026,3,.043,ink,.023);
    b.streaks(.058,-.27,-.024,4,.048,glint,.025,.012);
    b.nose(spec.tip,-.364,.025,gunmetal);
    b.block(steel,0,.074,-.136,.064,.017,.246);
    b.block(graphite,0,.074,-.361,.034,.078,.024);
    b.block(steel,0,.09,-.018,.038,.033,.038);
    i.drop([[-.035,.029,-.13,-.199],[-.151,.029,-.147,-.216],[-.232,.028,-.18,-.244],
        [-.247,.030,-.185,-.252]],[gunmetal,graphite,rubber]);
    i.streaks(.029,-.164,-.165,2,.071,slate,.022,.013);
    a.tab(pivot.action);
}

function dart({ body: b, insert: i, action: a }, spec) {
    b.shell([[.041,.034,-.022,.014],[.02,.045,-.044,.014],[-.165,.045,-.044,.014],
        [-.252,.038,-.027,.013]], [rubber,graphite,gunmetal]);
    b.drop([[-.02,.038,.046,-.05],[-.14,.04,.064,-.026]],[slate]);
    guard(b,-.138,-.09,false);
    b.block(steel,.044,0,-.058,.009,.012,.068);
    b.block(graphite,0,.03,.042,.025,.045,.026);
    b.band(.025,[[-.192,.021],[spec.tip[2],.021]],[ink]);
    a.shell([[.037,.035,.005,.055],[.018,.044,.005,.074],
        [-.244,.044,.005,.074],[-.27,.035,.009,.06]], [rubber,cool,graphite]);
    a.streaks(.044,.004,.022,4,.030,ink,.017,.007);
    a.paint(.044,[[-.087,.024],[-.109,.052],[-.216,.052],[-.193,.024]],graphite);
    a.paint(.045,[[-.117,.032],[-.124,.043],[-.2,.043],[-.19,.032]],amber);
    a.block(amber,0,.082,-.23,.024,.02,.023);
    a.block(rubber,0,.081,.008,.069,.018,.024);
    i.shell([[.067,.036,-.164,-.134],[-.029,.036,-.164,-.134]],[rubber]);
}

function glacier({ body: b, insert: i, action: a }, spec, pivot) {
    precisionStock(b,.272,.047);
    guard(b,-.098,-.106,false);
    b.block(graphite,0,.019,-.119,.111,.082,.316);
    b.block(gunmetal,0,.049,.155,.069,.029,.149);
    b.paint(.056,[[.011,.021],[-.027,-.042],[-.217,-.042],[-.168,.021]],graphite);
    b.mark(.057,-.081,-.009);
    b.streaks(.056,-.241,-.056,3,.048,ink,.028);
    b.nose(spec.tip,-.392,.026,graphite);
    for (const z of [-.114,-.282]) b.block(graphite,0,.082,z,.064,.068,.043);
    b.band(.144,[[-.024,.038],[-.039,.052],
        [-.102,.036],[-.285,.036],[-.341,.06],[-.398,.06],[-.411,.049]],
        [ink,gunmetal,graphite,steel,graphite,ink]);
    b.block(graphite,0,.198,-.175,.042,.042,.046);
    b.block(0x3c7083,0,.144,-.024,.045,.044,.004);
    i.drop([[-.051,.036,-.098,-.216],[-.141,.036,-.11,-.225],
        [-.157,.033,-.111,-.224]],[graphite,steel]);
    a.tab(pivot.action);
    a.block(ink,.092,.036,-.079,.03,.044,.041);
}

function bastion({ body: b, insert: i, action: a }, spec, pivot) {
    b.shoulder(.307);
    supportHandle(b);
    guard(b,-.084,-.104,false);
    b.block(ink,0,.067,-.565,.03,.095,.034);
    b.block(rubber,0,-.048,-.536,.067,.022,.197);
    b.handle();
    b.shell([[.047,.042,-.038,.034],[.007,.072,-.068,.086],
        [-.338,.072,-.068,.086],[-.39,.052,-.038,.059]], [steel,cool,dark]);
    b.shell([[-.364,.054,-.054,.059],[-.535,.054,-.054,.059],[-.572,.037,-.024,.047]],
        [dark,slate]);
    b.paint(.072,[[-.018,.039],[-.062,-.032],[-.308,-.032],[-.253,.039]], graphite);
    b.mark(.073,-.097,0);
    b.streaks(.073,-.148,-.021,3,.045,steel,.033,.019);
    b.streaks(.054,-.392,-.024,4,.048,ink,.032,.013);
    b.nose(spec.tip,-.553,.029,graphite);
    b.block(rubber,0,.093,-.163,.094,.022,.291);
    i.drop([[-.039,.102,-.082,-.316],[-.077,.102,-.082,-.316],
        [-.22,.102,-.091,-.309],[-.238,.084,-.097,-.303]],[steel,moss,graphite]);
    i.streaks(.102,-.123,-.179,3,.085,graphite,.051,.012);
    a.tab(pivot.action);
}

function ember({ body: b, insert: i }, spec) {
    b.handle();
    b.drop([[-.012,.036,-.357,-.43],[-.145,.033,-.341,-.417]],[graphite]);
    launcherTube(b, spec.tip[2], true);
    guard(b,-.098,-.083,false);
    b.block(graphite,0,-.015,-.386,.059,.074,.06);
    i.band(.045,[[.172,.042],[.151,.054],[.1,.054],[.041,.049]],[graphite,copper,steel]);
}

function rift({ body: b, insert: i, action: a }, spec) {
    pumpStock(b);
    guard(b,-.102,-.1,false);
    b.shell([[.062,.034,-.031,.04],[.019,.051,-.062,.068],
        [-.264,.051,-.062,.068],[-.304,.046,-.043,.058]], [graphite,dark,steel]);
    b.mark(.051,-.079,.004);
    b.streaks(.051,-.134,-.024,3,.047,steel,.029,-.014);
    b.nose(spec.tip,-.286,.028,graphite);
    b.band(-.028,[[-.266,.024],[-.633,.024],[-.65,.02]],[slate,rubber]);
    b.block(steel,0,.063,-.776,.016,.016,.021);
    a.shell([[-.306,.043,-.063,.015],[-.332,.061,-.079,.02],
        [-.528,.061,-.079,.02],[-.552,.048,-.067,.012]], [graphite,[copper,grain],graphite]);
    a.streaks(.061,-.367,-.051,5,.047,walnut,.032,-.016);
    i.band(-.08,[[-.119,.018],[-.136,.018],[-.196,.017]],[honey,copper]);
}

function redwood({ body: b, insert: i, action: a, lower }, spec, pivot) {
    b.shoulder(.29,copper,grain);
    b.handle(walnut);
    guard(b,-.096,-.098,false);
    b.block(ink,0,.084,-.243,.039,.046,.053);
    b.block(steel,0,.028,-.545,.011,.011,.148);
    b.shell([[.052,.034,-.033,.046],[.021,.051,-.058,.085],
        [-.248,.051,-.058,.085],[-.296,.044,-.04,.073]], [graphite,dark,steel]);
    b.paint(.051,[[-.007,.039],[-.037,-.029],[-.217,-.029],[-.185,.039]],gunmetal);
    b.mark(.052,-.07,.004);
    b.shell([[-.267,.047,-.038,.047],[-.297,.056,-.054,.061],
        [-.473,.056,-.054,.061],[-.492,.042,-.036,.044]], [rubber,[copper,grain],graphite]);
    b.paint(.056,[[-.307,-.022],[-.323,.003],[-.457,.015],[-.438,-.011]],walnut);
    b.streaks(.056,-.313,.013,4,.018,graphite,.037,.012);
    b.nose(spec.tip,-.481,.022,graphite);
    b.band(.076,[[-.466,.014],[-.599,.014],[-.636,.01]],[graphite,steel]);
    b.block(graphite,0,.075,-.621,.031,.081,.035);
    // One continuous curve prevents two internal caps at the bend. The lower
    // markings follow the second pivot of the original paired assembly.
    i.drop([[-.034,.038,-.105,-.199],[-.144,.038,-.12,-.218],[-.209,.038,-.148,-.239],
        [-.255,.038,-.182,-.263],[-.269,.036,-.19,-.272]],[slate,slate,gunmetal,rubber]);
    i.streaks(.038,-.145,-.135,2,.069,graphite,.035,-.009);
    lower.streaks(.038,-.18,-.206,2,.055,graphite,.03,-.025);
    a.tab(pivot.action);
}

function radiance({ body: b, insert: i, action: a }, spec) {
    b.block(pearl,0,.046,.155,.064,.039,.253);
    b.block(graphite,0,-.036,.155,.058,.026,.247);
    b.block(gunmetal,0,-.016,.267,.071,.131,.043);
    guard(b,-.093,-.098,false);
    b.block(slate,0,.101,-.082,.057,.039,.027);
    b.handle();
    b.shell([[.059,.038,-.036,.039],[.023,.055,-.06,.088],
        [-.244,.055,-.06,.088],[-.292,.046,-.041,.066]], [slate,[graphite,pearl],steel]);
    b.shell([[-.248,.055,-.04,.076],[-.482,.055,-.04,.076],[-.516,.037,-.019,.066]],
        [[gunmetal,pearl],steel]);
    b.mark(.055,-.067,.004);
    b.paint(.055,[[-.11,.026],[-.137,-.01],[-.216,-.01],[-.187,.015]],ice);
    for (const z of [-.279,-.346,-.413]) {
        b.sides(.055, [[z,-.016],[z-.027,-.016],[z-.054,.045],[z-.027,.045]], ink,graphite,.007,.07);
    }
    b.band(.045,[[-.475,.027],[-.623,.027],[-.639,.041],[-.666,.041],
        [-.68,.041],[spec.tip[2]+.003,.032]],[steel,graphite,pearl,ice,steel]);
    a.shell([[-.492,.042,.011,.081],[-.532,.042,.011,.081]],[slate]);
    i.drop([[-.037,.038,-.099,-.201],[-.172,.038,-.099,-.201],
        [-.197,.041,-.094,-.206]],[graphite,glint]);
}

function shard({ body: b }, spec) {
    b.shell([[.088,.027,-.026,.023],[.07,.034,-.031,.028],[.053,.034,-.031,.028],
        [-.09,.034,-.031,.028],[-.119,.056,-.049,.046],[-.136,.052,-.041,.038]],
        [rubber,amber,graphite,slate,steel]);
    b.streaks(.034,.033,-.014,4,.026,ink,.028,.006);
    // Two distinct planes on each side of the blade meet along a tapered ridge.
    const base = [[-.007,.029,-.124],[.007,.029,-.124],[.012,.002,-.124],[0,-.036,-.124],[-.012,.002,-.124]];
    const bevel = [[-.004,.023,-.328],[.004,.023,-.328],[.007,.001,-.328],[0,-.026,-.328],[-.007,.001,-.328]];
    const colors = [slate,steel,pearl,pearl,steel];
    for (let k = 0; k < 5; k++) {
        const next = (k+1) % 5;
        b.tint.set(colors[k]);
        b.triangle(base[k],base[next],bevel[next]);
        b.triangle(base[k],bevel[next],bevel[k]);
        b.triangle(bevel[k],bevel[next],spec.tip);
    }
}

const shapes = { smg: swift, pistol: dart, sniper: glacier, lmg: bastion, launcher: ember,
    shotgun: rift, rifle: redwood, laser: radiance, knife: shard };

export function worldArsenalForm(kind, pivot) {
    const layers = { body: new WorldProfile(), action: new WorldProfile(),
        lower: new WorldProfile(), insert: new WorldProfile() };
    shapes[kind](layers, WORLD_WEAPONS[kind], pivot);
    for (const profile of Object.values(layers)) profile.fit(kind, true);
    return layers;
}
