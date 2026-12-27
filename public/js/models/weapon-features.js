// Shared silhouette landmarks. Cameras and held props have independent pivots.
// Keep cutouts open so their shape reads against bright skies at either scale.
import { finish } from './arsenal-profile.js';

const { graphite, rubber, steel, slate, gunmetal, ink, moss, sage, walnut, grain } = finish;

export function guard(g, front, y, fine = true) {
    const rear = front < -.19 ? -.11 : -.011;
    g.block(graphite, 0, y, (front + rear) / 2, .024, .010, rear - front);
    const top = front < -.19 ? .008 : -.019;
    g.block(graphite, 0, (y + top) / 2, front, .026, top - y, .012);
    if (fine) {
        const z = (front + rear) * .5;
        g.drop([[top,.007,z+.011,z-.007],[y+.023,.007,z+.009,z-.004],
            [y+.010,.006,z,z-.016]], [ink,steel]);
    }
}

export function precisionStock(g, rear, width) {
    // Independent comb, butt pad and lower strut surround the thumb opening.
    if (g.detail) {
        g.shell([[rear,.036,-.12,.047],[rear-.065,.039,-.104,.047],[rear-.102,.03,-.021,.043],
            [.019,.032,-.024,.035],[-.099,width,-.06,.036],[-.422,.04,-.044,.032]],
        [rubber,moss,sage,moss,moss]);
        g.block(moss,0,-.103,.148,.052,.024,.176);
        g.block(moss,0,-.075,.035,.061,.147,.067);
        return;
    }
    g.shell([[rear,.035,-.122,.037],[rear-.026,.042,-.123,.042],
        [rear-.082,.040,-.105,.043],[rear-.103,.032,-.024,.041],
        [.030,.031,-.025,.042],[-.10,width,-.061,.038],[-.356,width,-.054,.034],
        [-.445,.029,-.042,.021]], [rubber,moss,sage,moss,moss,[moss,sage],graphite]);
    g.shell([[rear-.034,.034,.018,.048],[rear-.048,.036,.025,.063],
        [.082,.035,.025,.063],[.064,.030,.018,.048]], [graphite,gunmetal,graphite]);
    g.block(moss,0,-.106,(rear-.022)*.5,.054,.024,rear-.079);
    g.drop([[-.018,.029,.041,-.035],[-.119,.03,.071,.001],[-.156,.028,.068,.005]], [moss,rubber]);
}

export function carbineStock(g, end) {
    g.shell([[end,.025,-.083,.046],[end-.018,.033,-.085,.050],
        [end-.047,.03,-.046,.046]], [rubber,graphite]);
    for (const s of [-1,1]) g.block(gunmetal, s*.033, .012, end*.554, .014,.024,end*.755);
}

export function supportHandle(g) {
    for (const z of [-.21,-.369]) g.block(gunmetal,0,.097,z,.018,.087,.018);
    g.block(rubber,0,.139,-.289,.031,.026,.184);
    g.block(steel,0,.139,-.356,.033,.027,.012);
}

export function pumpStock(g) {
    g.shell([[.274,.032,-.113,-.003],[.254,.041,-.11,.003],[.183,.036,-.073,.014],
        [.101,.029,-.063,-.009],[.034,.033,-.047,.038],[-.011,.035,-.031,.043]],
    [rubber,[walnut,grain],grain,walnut,graphite]);
    g.drop([[-.030,.029,.057,-.029],[-.129,.030,.090,.018],[-.155,.028,.091,.022]],
        [walnut,rubber]);
}

export function launcherTube(g, tip, remote) {
    // Bands form a flared collar, insulated barrel and tapered olive nose.
    const rows = [[.103,.072],[.076,.070],[.031,.041],[-.112,.041],[-.127,.047],
        [-.276,.047],[-.289,.040],[-.421,.04],[-.438,.046],[-.457,.046],
        [-.467,.028],[-.490,.028],[-.516,.063],[-.552,.069],
        [tip+.037,.024],[tip+.027,.013],[tip,.009]];
    const tones = [rubber,steel,gunmetal,graphite,[walnut,grain],steel,slate,ink,steel,
        ink,gunmetal,moss,sage,moss,graphite,steel];
    if (remote) g.band(.045, rows, tones);
    else g.drum(.045, rows, tones);
    g.block(graphite,0,.003,-.09,.055,.071,.115);
    g.block(gunmetal,0,.097,-.163,.020,.058,.030);
    g.block(ink,0,.132,-.163,.041,.025,.081);
    g.block(steel,0,.101,-.424,.014,.058,.015);
}
