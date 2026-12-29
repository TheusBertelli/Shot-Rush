import { fieldShapes } from './field-arsenal.js';
import { guard, precisionStock, carbineStock } from './weapon-features.js';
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

function redwood({ body: b, insert: i, action: a, lower }, spec, pivot) {
    // Preserve the stepped wrist of the stock and the gap beneath the front
    // tube. Paint small landmarks instead of multiplying them per operator.
    const blued = 0x22272c, grain = 0x713c22, copper = 0x82482c;
    b.shell([[.329,.032,-.126,-.010],[.315,.036,-.126,-.006],
        [.157,.036,-.052,.016],[.122,.029,-.039,.011],[.041,.030,-.025,.037]],
        [rubber,[grain,walnut],copper,grain]);
    b.handle(walnut);
    guard(b,-.096,-.085,false);
    b.shell([[.055,.031,-.028,.039],[.026,.041,-.031,.077],
        [-.224,.041,-.031,.077],[-.265,.034,-.029,.066]], [graphite,[blued,slate],graphite]);
    b.paint(.041,[[.015,.037],[-.219,.037],[-.218,.025],[.014,.026]],ink);
    // Low tangent leaf with an open central notch, visible in profile.
    b.block(blued,0,.089,-.216,.050,.032,.106);
    for (const side of [-1, 1])
        b.block(graphite,side*.021,.112,-.169,.026,.022,.016);
    b.shell([[-.257,.038,-.027,.070],[-.292,.047,-.042,.077],
        [-.433,.047,-.026,.076],[-.459,.034,-.016,.052]],
        [walnut,[grain,copper],graphite]);
    b.paint(.047,[[-.295,.032],[-.428,.032],[-.428,.019],[-.295,.019]],blued);
    b.band(.04,[[-.45,.014],[-.67,.014],[spec.tip[2],.016]],[blued,graphite]);
    b.block(blued,0,.069,-.487,.028,.029,.136);
    b.block(blued,0,.051,-.536,.029,.048,.021);
    b.block(graphite,0,.063,-.644,.027,.062,.026);
    b.block(ink,0,.106,-.644,.009,.034,.013);
    for (const side of [-1, 1]) {
        const ear = [[-.94,-1],[-.44,-1],[1,.15],[.12,1],[-.19,.90]];
        if (side < 0) {
            for (const point of ear) point[0] *= -1;
            ear.reverse();
        }
        b.shell([[-.636,.012,.086,.143,side*.019],[-.653,.012,.086,.143,side*.019]],
            [blued], ear);
    }
    i.drop([[-.026,.033,-.102,-.201],[-.093,.033,-.117,-.21],[-.148,.033,-.138,-.229],
        [-.2,.033,-.17,-.254],[-.248,.033,-.217,-.285],[-.261,.034,-.227,-.294]],
        [graphite,blued,[blued,gunmetal],blued,graphite]);
    i.streaks(.033,-.139,-.136,2,.066,gunmetal,.024,-.021);
    lower.streaks(.033,-.193,-.21,2,.056,gunmetal,.024,-.04);
    for (const layer of [i, lower]) {
        for (let k = 0; k < layer.positions.length; k += 3) {
            const y = layer.positions[k+1], z = layer.positions[k+2];
            const tip = Math.max(0, -y - .026) / .235;
            layer.positions[k+1] -= (z + .255) * .60 * tip * tip;
        }
    }
    a.tab(pivot.action,gunmetal);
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

const shapes = { smg: swift, sniper: glacier,
    rifle: redwood, laser: radiance, knife: shard };

export function worldArsenalForm(kind, pivot) {
    const layers = { body: new WorldProfile(), action: new WorldProfile(),
        lower: new WorldProfile(), insert: new WorldProfile() };
    const spec = WORLD_WEAPONS[kind];
    if (fieldShapes[kind]) {
        fieldShapes[kind]({ ...layers, trim: layers.body, part: layers.action }, spec.tip[2], true);
    } else shapes[kind](layers, spec, pivot);
    for (const profile of Object.values(layers)) profile.fit(kind, true);
    return layers;
}
