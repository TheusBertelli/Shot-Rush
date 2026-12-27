import { cloudPanorama } from './sky-clouds.js';
import { NIGHT, DAY_PROFILES } from './night-light.js';
// sRGB art colors; lighting values are deliberately conservative. No atmospheric pass.
export const ATMOSPHERES = Object.freeze({
    industrial: { name: 'Fundição · luz quente', colors: ['#355777', '#bbc9ce', '#d4c3a5', '#69716e'], ambientColor: 0xd2dbe3, contact: .10, roof: .18 },
    desert: { name: 'Oasis · sol seco', colors: ['#407eaf', '#dfccb0', '#edcc99', '#a99a83'], ambientColor: 0xe6d6bb, contact: .11, roof: .17 },
    neon: { name: 'Metro · noite fria / âmbar', colors: ['#0b1633', '#4e6588', '#897c80', '#343e4c'], ambientColor: 0xbacbe3, contact: .08, roof: .12 },
    arctic: { name: 'Outpost · céu polar', colors: ['#4a799e', '#d8e7ed', '#e4ebef', '#a5b8c4'], ambientColor: 0xd3e6f5, contact: .08, roof: .14 },
    modern: { name: 'Courtyard · dia suave', colors: ['#376b9f', '#d3dce0', '#e6d6bf', '#929b92'], ambientColor: 0xe3e2d8, contact: .09, roof: .16 },
    yard: { name: 'Industrial Zone · luz de pátio', colors: ['#3c6a93', '#c5d0d1', '#e0caa6', '#777c73'], ambientColor: 0xd9ddd6, contact: .10, roof: .18 },
    maze: { name: 'Maze · luz neutra', colors: ['#446780', '#c5d0d2', '#d9c2a8', '#7b746a'], ambientColor: 0xd8dce0, contact: .09, roof: .14 },
    compound: { name: 'Compound · luz natural', colors: ['#326998', '#c0ced6', '#dfd0b6', '#7e8277'], ambientColor: 0xdce2d3, contact: .10, roof: .17 },
    forge: { name: 'Resoforge · calor industrial', colors: ['#515f7f', '#c9bca6', '#ebbc88', '#605a54'], ambientColor: 0xdaccc0, contact: .10, roof: .18 },
});
export function arenaAtmosphere(map) {
    const night = map.theme === 'neon', art = ATMOSPHERES[map.theme] ?? ATMOSPHERES.industrial, light = night ? NIGHT : DAY_PROFILES[map.theme] ?? DAY_PROFILES.industrial;
    const position = night ? [22, 24, -32] : light.position;
    // Fog is strictly beyond the playable horizontal diagonal, with margin for height/eye.
    const maxHeight = Math.max(0, ...map.blocks.map(b => b.y + b.h), ...map.ramps.map(r => Math.max(r.h0, r.h1)));
    const near = Math.max(42, Math.hypot(map.width, map.depth, maxHeight + 2) + 2), far = near + 36;
    return { ...art, theme: map.theme, night, light, position, near, far, fog: art.colors[1] };
}
// Three.js equirectangular mapping: u=atan(z,x)/(2π)+.5; Canvas Y is flipped on upload.
export function skyLightUV([x, y, z]) {
    return [Math.atan2(z, x) / (2 * Math.PI) + .5, .5 - Math.asin(y / Math.hypot(x, y, z)) / Math.PI];
}
export function paintSky(ctx, width, height, p) {
    const [top, horizon, warm, ground] = p.colors, g = ctx.createLinearGradient(0, 0, 0, height);
    for (const [at, color] of [[0, top], [.44, horizon], [.5, warm], [.57, ground], [1, '#343c3e']])
        g.addColorStop(at, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    const [u, v] = skyLightUV(p.position), x = u * width, y = v * height, r = height * (p.night ? .10 : .18);
    // Wrap the glow around the seam; no extra texture or sky mesh.
    for (const offset of [-width, 0, width]) {
        const cx = x + offset;
        if (cx + r < 0 || cx - r > width)
            continue;
        const glow = ctx.createRadialGradient(cx, y, 0, cx, y, r);
        glow.addColorStop(0, p.night ? 'rgba(211,228,255,.48)' : 'rgba(255,232,175,.52)');
        glow.addColorStop(.18, p.night ? 'rgba(186,210,255,.18)' : 'rgba(255,230,182,.33)');
        glow.addColorStop(1, 'rgba(255,222,177,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
    }
    if (ctx.getImageData && ctx.putImageData) cloudPanorama(ctx, width, height, p);
    if (ctx.beginPath && ctx.closePath && ctx.fill) paintHorizon(ctx, width, height, p);
}

// Distant relief lives in the existing panorama. Periodic ridges wrap exactly at U=0.
function paintHorizon(ctx, w, h, p) {
    const polar = p.theme === 'arctic', desert = p.theme === 'desert';
    const relief = polar ? .165 : desert ? .092 : p.night ? .035 : .066;
    // Continuous periodic silhouettes. A single filled path per distance band
    // avoids vertical seams and the repeating sawteeth of individual facets.
    const inks = polar ? ['#c4d7e1', '#afc8d7', '#90aabb'] : desert ?
        ['#e4c9a7', '#d6b690', '#be9a77'] : p.night ?
        ['#607088', '#4e627a', '#3f5168'] : ['#b7c6cc', '#a7bac1', '#8fa5ad'];
    const phase = p.theme.length * .81;
    for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let i = 0; i <= 128; i++) {
            const a = Math.PI * i / 64;
            const rise = .66 + .21 * Math.cos(a * 4 + phase + band) +
                .13 * Math.sin(a * 7 + band) + .095 * Math.cos(a * 13 + phase) +
                .045 * Math.sin(a * 27 + band * 2) + .028 * Math.cos(a * 41);
            ctx.lineTo(i * w / 128, h * (.507 - relief * rise * (1 - band * .24)));
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = inks[band];
        ctx.fill();
    }
}
const clamp01 = x => Math.max(0, Math.min(1, x));
// Keep the existing instanced contact shadows for compact ground props. Never project
// an unsupported horizontal decal at the base of an elevated block.
export function groundContactProps(map) {
    return map.blocks.filter(b => Math.abs(b.y) < 1e-6 && !b.overhead && !b.roofShade && (b.material === 'crate' || b.h > 2 && b.w < 8 && b.d < 8));
}
export function floorLighting(map, art) {
    const roofs = map.blocks.filter(b => b.roofShade), props = new Set(groundContactProps(map));
    const walls = map.blocks.filter(b => Math.abs(b.y) < 1e-6 && b.h >= 1 && !b.overhead && !b.roofShade && !props.has(b));
    return p => {
        let cover = 0, contact = 0;
        for (const r of roofs) {
            const inset = Math.min(r.w / 2 - Math.abs(p[0] - r.x), r.d / 2 - Math.abs(p[2] - r.z));
            cover = Math.max(cover, clamp01((inset + .8) / 2.4));
        }
        for (const b of walls) {
            const dx = Math.max(0, Math.abs(p[0] - b.x) - b.w / 2), dz = Math.max(0, Math.abs(p[2] - b.z) - b.d / 2);
            const f = clamp01(1 - Math.hypot(dx, dz) / 2.5);
            contact = Math.max(contact, f * f);
        }
        return Math.max(.80, 1 - art.roof * cover - art.contact * contact);
    };
}
