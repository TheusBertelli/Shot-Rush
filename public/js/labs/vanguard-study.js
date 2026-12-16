import { Group, Mesh, MeshStandardMaterial } from '../../vendor/three.module.js';
import { ProfileGeometry } from '../models/profile-geometry.js';
import { OPERATOR_ARM, uniformColor } from '../models/contract.js';
import { actorColor } from '../entities/solo.js';
import { corePose } from '../entities/character-pose.js';
import { RULES } from '../engine/movement-rules.js';

// A stationary art maquette, isolated from the playable actor and from its damage volumes.
// Each batch belongs to this study alone. Fine markings use vertex colors on opaque surfaces.
const graphite = 0x242a31, rubber = 0x171d23, slate = 0x414c58, steel = 0x5c6771;
const amber = 0xe99948, deep = 0x10161c, textile = 0x303945;
const round = [[0,-1],[.55,-.94],[.9,-.62],[1,0],[.9,.62],[.53,.93],
    [0,1],[-.53,.93],[-.9,.62],[-1,0],[-.9,-.62],[-.55,-.94]];
const shield = [[0,-1],[.73,-.9],[1,-.4],[.97,.51],[.68,.96],
    [-.68,.96],[-.97,.51],[-1,-.4],[-.73,-.9]];

function ring(y, width, front, rear, profile = round, x = 0, slope = 0) {
    return profile.map(([u, v]) => [x + width * u, y + slope * v, v * (v < 0 ? front : rear)]);
}

function face(batch, color, points, depth, inset = 0) {
    batch.panel(color, points, [0, 0, depth], inset);
}

function helmet({ shell, cloth, trim }, accent) {
    // Helmet seams follow the brow, leaving the eye opening unobstructed.
    cloth.loft(rubber, [
        ring(-.091, .104, .071, .1), ring(-.045, .122, .09, .13),
        ring(.048, .126, .118, .141), ring(.095, .113, .104, .124)
    ]);
    shell.loft(graphite, [
        ring(.029, .128, .147, .145, round, 0, -.029),
        ring(.048, .139, .157, .153, round, 0, -.023),
        ring(.076, .124, .137, .133, round, 0, -.013)
    ]);
    shell.loft(0x505a65, [
        ring(.057, .14, .156, .154, round, 0, -.022),
        ring(.088, .132, .146, .145, round, 0, -.015),
        ring(.137, .095, .104, .108), ring(.164, .045, .046, .056)
    ]);
    // Raised crown follows the curvature of the shell from front to back.
    const crown = [[.083,-.161,.044],[.108,-.151,.048],[.143,-.107,.042],[.169,-.047,.034],
        [.169,.056,.034],[.143,.109,.042],[.083,.15,.051],[.04,.157,.05]];
    for (let i = 1; i < crown.length; i++) {
        const [y,z,x] = crown[i - 1], [yy,zz,xx] = crown[i];
        const dz = i < 4 ? .014 : i > 4 ? -.014 : 0;
        trim.panel(slate, [[-x,y,z],[x,y,z],[xx,yy,zz],[-xx,yy,zz]], [0,-.012,dz]);
    }
    for (const s of [-1, 1]) {
        const side = (mat, color, x, points, bevel = 0) => {
            mat.panel(color, points.map(([y,z]) => [s*x,y,z]), [-s*(x === .137 ? .046 : .018),0,0], bevel);
        };
        side(shell, graphite, .137, [[.048,-.069],[.041,.06],[.003,.076],[-.068,.05],
            [-.082,-.001],[-.062,-.064]], .15);
        side(trim, rubber, .15, [[.022,-.047],[.036,.015],[.02,.056],[-.037,.061],
            [-.071,.031],[-.071,-.023],[-.042,-.056]], .12);
        side(shell, slate, .157, [[.012,-.037],[.025,.007],[.01,.044],[-.03,.05],
            [-.059,.023],[-.058,-.017],[-.033,-.047]], .15);
        side(trim, graphite, .16, [[.001,-.027],[.007,.013],[-.027,.027],[-.046,-.008]], .14);
        side(trim, accent, .14, [[.058,-.036],[.05,.033],[.035,.038],[.042,-.035]]);
        face(shell, rubber, [[s*.058,.056,-.152],[s*.126,.041,-.088],
            [s*.117,.021,-.09],[s*.078,.047,-.145]], .013);
    }
    face(trim, steel, [[-.088,.083,-.162],[.088,.083,-.162],[.082,.066,-.163],
        [-.082,.066,-.163]], .031, .10);
}

function faceplate({ cloth, shell, trim, lens }) {
    cloth.loft(0xa26a51, [
        ring(-.085,.085,.117,.082),ring(-.006,.11,.134,.105),
        ring(.039,.112,.139,.11),ring(.07,.109,.133,.105)
    ]);
    for (const s of [-1,1]) {
        const eye = (mat, color, coords, offset) => face(mat, color, coords.map(([x,y]) =>
            [x*s,y,-.144+.24*x-offset]), .006);
        eye(cloth, 0xb57d58, [[.008,.031],[.068,.048],[.09,.018],[.041,-.007],[.013,.002]], 0);
        eye(cloth, 0x6b4034, [[.014,.022],[.062,.03],[.079,.019],[.054,.006],[.022,.009]], .002);
        eye(lens, 0xb69e8a, [[.018,.017],[.051,.024],[.068,.019],[.05,.011],[.024,.012]], .004);
        eye(lens, deep, [[.033,.023],[.049,.024],[.051,.017],[.046,.011],[.036,.011],[.032,.016]], .006);
        eye(cloth, 0x302827, [[.007,.037],[.062,.049],[.082,.036],[.058,.036],[.013,.024]], .006);
        face(shell, rubber, [[s*.084,.054,-.132],[s*.12,.031,-.098],
            [s*.11,-.037,-.094],[s*.077,-.009,-.132]], .02);
        face(trim, slate, [[s*.092,.037,-.131],[s*.112,.027,-.108],
            [s*.104,-.019,-.108],[s*.089,-.01,-.127]], .01);
    }
    // Angular jaw and a raised centre seam. The two halves share an apex.
    shell.loft(graphite, [
        ring(-.14,.055,.115,.043,shield),ring(-.119,.074,.125,.057,shield),
        ring(-.046,.101,.124,.059,shield),ring(-.016,.109,.129,.059,shield)
    ]);
    for (const s of [-1,1]) {
        face(shell, 0x3f4954, [[0,.009,-.163],[s*.061,-.018,-.146],
            [s*.052,-.085,-.144],[0,-.12,-.151]], .026);
        face(shell, 0x343e49, [[s*.059,-.018,-.145],[s*.11,.002,-.092],
            [s*.106,-.063,-.081],[s*.051,-.088,-.144]], .019, .07);
        face(trim, rubber, [[s*.052,-.085,-.145],[s*.106,-.063,-.081],
            [s*.078,-.115,-.081],[s*.034,-.135,-.124],[0,-.12,-.151]], .02);
        for (let i = 0; i < 3; i++) {
            const y = -.032 - i*.012;
            face(trim, deep, [[s*.065,y,-.143],[s*.094,y+.012,-.114],
                [s*.094,y+.006,-.114],[s*.065,y-.006,-.143]], .016);
        }
    }
    face(trim, rubber, [[-.033,-.102,-.148],[0,-.117,-.153],[.033,-.102,-.148],
        [.017,-.131,-.134],[-.017,-.131,-.134]], .023);
}

function carrier({ shell, cloth, trim }, team, accent) {
    const sleeve = uniformColor(team);
    cloth.loft(textile, [
        ring(-.095,.189,.123,.115,shield),ring(.05,.22,.132,.13,shield),
        ring(.165,.251,.116,.11,shield),ring(.215,.21,.099,.095,shield),
        ring(.27,.119,.079,.08,shield)
    ]);
    // Continuous neck bridge, high back collar and a lower front notch.
    cloth.loft(rubber, [
        ring(.197,.094,.075,.075),ring(.27,.087,.082,.092),
        ring(.333,.08,.081,.086),ring(.405,.084,.078,.092)
    ]);
    cloth.loft(slate, [ring(.193,.133,.117,.104),ring(.303,.124,.107,.11,round,0,.033),
        ring(.31,.11,.091,.095,round,0,.033)]);
    cloth.loft(graphite, [ring(.263,.125,.107,.112,round,0,.035),
        ring(.326,.112,.094,.105,round,0,.035)]);
    shell.loft(graphite, [
        ring(-.098,.195,.129,.133,shield),ring(-.01,.207,.149,.138,shield),
        ring(.141,.206,.143,.14,shield),ring(.195,.159,.115,.126,shield)
    ]);
    face(shell, 0x48535f, [[-.177,.093,-.15],[-.116,.177,-.147],[.108,.177,-.147],
        [.174,.097,-.15],[.165,.034,-.154],[.111,.006,-.16],[-.07,-.014,-.16],
        [-.172,.034,-.154]], .048, .075);
    face(trim, steel, [[-.103,.169,-.152],[.102,.169,-.152],[.107,.163,-.152],
        [-.107,.163,-.152]], .009);
    // Asymmetric seam echoes the small amber corner on the approved chest plate.
    face(trim, graphite, [[-.102,.009,-.162],[.159,.095,-.155],[.162,.087,-.156],
        [-.091,.005,-.163]], .01);
    face(trim, amber, [[-.114,.139,-.157],[-.057,.139,-.157],[-.057,.124,-.157],
        [-.114,.124,-.157]], .01);
    face(trim, amber, [[-.114,.124,-.157],[-.099,.124,-.157],[-.099,.088,-.157],
        [-.114,.088,-.157]], .01);
    face(shell, slate, [[-.142,.148,.142],[.142,.148,.142],[.17,.103,.143],
        [.138,-.041,.147],[-.138,-.041,.147],[-.17,.103,.143]], -.04, .09);
    face(trim, accent, [[-.108,.119,.147],[.108,.119,.147],[.1,.087,.147],
        [-.1,.087,.147]], -.01);
    for (const s of [-1,1]) {
        const x = OPERATOR_ARM.shoulderX * s;
        cloth.loft(sleeve, [
            ring(-.085,.078,.077,.08,shield,x*1.064), ring(-.033,.087,.092,.082,shield,x*1.05),
            ring(.065,.091,.107,.098,shield,x),ring(.147,.085,.104,.097,shield,x*.95),
            ring(.203,.061,.081,.09,shield,x*.83),ring(.22,.039,.076,.069,shield,x*.75)
        ]);
        cloth.loft(accent, [
            ring(.105,.093,.111,.106,shield,x*.98),
            ring(.158,.087,.108,.102,shield,x*.943),
            ring(.205,.066,.086,.094,shield,x*.83),ring(.225,.044,.078,.074,shield,x*.74)
        ]);
        cloth.loft(graphite, [ring(.087,.094,.111,.105,shield,x*.99),
            ring(.106,.094,.112,.107,shield,x*.98)]);
        face(cloth, graphite, [[s*.092,.214,-.09],[s*.153,.264,-.062],
            [s*.22,.219,-.076],[s*.172,.106,-.134]], .102, .06);
        face(trim, steel, [[s*.16,.182,-.115],[s*.198,.163,-.109],
            [s*.188,.14,-.122],[s*.151,.158,-.129]], .016, .09);
        face(cloth, rubber, [[s*.085,.012,-.162],[s*.175,.04,-.146],
            [s*.192,-.07,-.145],[s*.115,-.101,-.161]], .043, .095);
        face(cloth, slate, [[s*.09,.009,-.168],[s*.174,.034,-.152],
            [s*.18,-.005,-.155],[s*.098,-.031,-.168]], .019, .09);
        face(trim, graphite, [[s*.124,.002,-.17],[s*.144,.009,-.167],
            [s*.15,-.034,-.166],[s*.13,-.04,-.169]], .01);
        face(trim, accent, [[s*.12,.162,.135],[s*.183,.188,.111],
            [s*.18,.149,.128],[s*.146,.136,.143]], -.043);
    }
}

const finishes = {
    cloth: { roughness: .96, metalness: 0 },
    shell: { roughness: .65, metalness: .13 },
    trim: { roughness: .49, metalness: .25 },
    lens: { roughness: .32, metalness: .05 }
};

export function vanguardStudy(actor) {
    const accent = actorColor(actor);
    const pose = corePose(RULES.height);
    const root = new Group();
    const materials = new Map();
    function pivot(name, y, populate) {
        const group = new Group();
        group.name = name;
        group.position.y = y;
        const batches = {};
        for (const key of Object.keys(finishes)) {
            batches[key] = new ProfileGeometry();
        }
        populate(batches);
        for (const [key, batch] of Object.entries(batches)) {
            if (!batch.positions.length) continue;
            if (!materials.has(key)) {
                materials.set(key, new MeshStandardMaterial({ ...finishes[key], vertexColors: true }));
            }
            const mesh = new Mesh(batch.build(), materials.get(key));
            mesh.name = name + '-' + key;
            group.add(mesh);
        }
        root.add(group);
    }
    pivot('head', pose.headY, batches => {
        helmet(batches, accent);
        faceplate(batches);
    });
    pivot('chest', pose.torsoY, batches => carrier(batches, actor.team, accent));
    return root;
}
