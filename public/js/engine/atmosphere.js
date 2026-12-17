import { NIGHT, DAY_PROFILES } from './night-light.js';
// sRGB art colors; lighting values are deliberately conservative. No atmospheric pass.
export const ATMOSPHERES = Object.freeze({
    industrial: { name: 'Fundição · luz quente', colors: ['#45677f', '#bbc9ce', '#d4c3a5', '#69716e'], ambientColor: 0xd2dbe3, contact: .10, roof: .18 },
    desert: { name: 'Oasis · sol seco', colors: ['#6e99b2', '#dfccb0', '#edcc99', '#a99a83'], ambientColor: 0xe6d6bb, contact: .11, roof: .17 },
    neon: { name: 'Metro · noite fria / âmbar', colors: ['#18253d', '#687d98', '#897c80', '#343e4c'], ambientColor: 0xbacbe3, contact: .08, roof: .12 },
    arctic: { name: 'Outpost · céu polar', colors: ['#819fb8', '#d8e7ed', '#e4ebef', '#a5b8c4'], ambientColor: 0xd3e6f5, contact: .08, roof: .14 },
    modern: { name: 'Courtyard · dia suave', colors: ['#6c94b0', '#d3dce0', '#e6d6bf', '#929b92'], ambientColor: 0xe3e2d8, contact: .09, roof: .16 },
    yard: { name: 'Industrial Zone · luz de pátio', colors: ['#6e8ea4', '#c5d0d1', '#e0caa6', '#777c73'], ambientColor: 0xd9ddd6, contact: .10, roof: .18 },
    maze: { name: 'Maze · luz neutra', colors: ['#7891a3', '#c5d0d2', '#d9c2a8', '#7b746a'], ambientColor: 0xd8dce0, contact: .09, roof: .14 },
    compound: { name: 'Compound · luz natural', colors: ['#648aa5', '#c0ced6', '#dfd0b6', '#7e8277'], ambientColor: 0xdce2d3, contact: .10, roof: .17 },
    forge: { name: 'Resoforge · calor industrial', colors: ['#65788d', '#c9bca6', '#ebbc88', '#605a54'], ambientColor: 0xdaccc0, contact: .10, roof: .18 },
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
        glow.addColorStop(0, p.night ? 'rgba(211,228,255,.48)' : 'rgba(255,241,205,.84)');
        glow.addColorStop(.18, p.night ? 'rgba(186,210,255,.18)' : 'rgba(255,234,193,.55)');
        glow.addColorStop(1, 'rgba(255,222,177,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
    }
    if (ctx.beginPath && ctx.closePath && ctx.fill) paintHorizon(ctx, width, height, p);
}

// Distant relief lives in the existing panorama. Periodic ridges wrap exactly at U=0.
function paintHorizon(ctx, w, h, p) {
    const polar = p.theme === 'arctic', desert = p.theme === 'desert';
    const scale = polar ? .206 : desert ? .137 : p.night ? .06 : .106;
    function poly(color, ...points) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
        ctx.closePath();
        ctx.fill();
    }
    // High, broken streaks of cloud, preserving the light direction.
    for (let i = 0; i < 46; i++) {
        const x = (i * .618034 % 1) * w, y = (.22 + .124 * Math.sin(11 * i)) * h;
        const a = (.018 + .039 * (i % 4)) * w, b = h * (.006 + .005 * (i % 3));
        for (const u of [x, x - w]) poly(p.night ? '#929cb613' : '#fff6e72b',
            [u, y], [u + a * .28, y - b * .37], [u + a * .44, y - b],
            [u + a * .62, y - b * .86], [u + a * .7, y - b * .45],
            [u + a, y - b * .22], [u + a * .72, y], [u + a * .25, y + b * .2]);
    }
    for (let layer = 0; layer < 2; layer++) {
        const count = layer ? 62 : 38;
        const ridge = t => {
            const a = t * 2 * Math.PI;
            return h * (.505 - scale * (layer ? .64 : 1) * (.65 + .22 * Math.cos(6*a) +
                .158 * Math.sin(9*a + layer) + .116 * Math.sin(17*a)));
        };
        const fill = p.night ? ['#43536d', '#34475d'] : polar ? ['#b1c9da', '#849eb4'] :
            desert ? ['#dac0a6', '#c69e7a'] : ['#adb9bb', '#899ba3'];
        for (let i = 0; i < count; i++) {
            const x = i * w / count, X = (i + 1) * w / count;
            const y = ridge(i / count), Y = ridge((i + 1) / count);
            const mid = (x + X) / 2, peak = Math.min(y, Y) - scale * h * (.14 + .08 * Math.sin(i));
            poly(fill[layer], [x, .54*h], [x, y], [mid, peak], [X, Y], [X, .54*h]);
            poly(polar ? '#eaf6ffda' : '#ffefd33d', [x, y], [mid, peak], [mid + 2, peak + 7], [mid - 4, y + 2]);
            poly('#24344e1a', [mid, peak], [X, Y], [X, .54*h], [mid - 3, Y + 5]);
        }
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
