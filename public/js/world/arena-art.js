// Ember Tactical: deterministic, collision-independent architectural kits.
// Surface details stay attached to exposed collision faces; backdrop volumes are
// outside the playable rectangle. No lights, textures or animation are created here.
import { districtGeometry } from './district.js';
import { exposedFaces, faceVertices } from './surfaces.js';
export const ARENA_ART = Object.freeze({
    industrial: { label: 'FOUNDRY / METALURGIA', style: 'rib', base: 0x46535a, trim: 0x85918f, accent: 0xc58b51, skyline: 0x535c60 },
    neon: { label: 'METRO / ESTAÇÃO', style: 'vent', base: 0x364653, trim: 0x627c8d, accent: 0x71aeb6, skyline: 0x354354 },
    desert: { label: 'OASIS / SUPRIMENTOS', style: 'masonry', base: 0xae906b, trim: 0xd6bc91, accent: 0x877653, skyline: 0xab987e },
    arctic: { label: 'OUTPOST / PESQUISA', style: 'module', base: 0x8b9eaa, trim: 0xc8d8dd, accent: 0xcb8752, skyline: 0x8299a8 },
    modern: { label: 'COURTYARD / COMPLEXO', style: 'slat', base: 0xa09c8c, trim: 0xd3cdbd, accent: 0x8a9a81, skyline: 0xa2a49c },
    yard: { label: 'INDUSTRIAL / LOGÍSTICA', style: 'cargo', base: 0x54635d, trim: 0x8b9487, accent: 0xc4a066, skyline: 0x737c72 },
    maze: { label: 'MAZE / TREINAMENTO', style: 'stripe', base: 0x77756c, trim: 0xa7a395, accent: 0xd1a15c, skyline: 0x777e80 },
    compound: { label: 'COMPOUND / SEGURANÇA', style: 'armor', base: 0x666f60, trim: 0x9fa391, accent: 0xc79c64, skyline: 0x777e6c },
    forge: { label: 'RESOFORGE / ENERGIA', style: 'reactor', base: 0x424c52, trim: 0x849092, accent: 0x72aeb8, skyline: 0x535a60 },
});
export const artFor = map => ARENA_ART[map.theme] ?? ARENA_ART.industrial;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const hex = (r, g, b) => (clamp(Math.round(r), 0, 255) << 16) | (clamp(Math.round(g), 0, 255) << 8) | clamp(Math.round(b), 0, 255);
const tint = (h, mul = 1, add = 0) => {
    const [r, g, b] = rgb(h);
    return hex(r * mul + add, g * mul + add, b * mul + add);
};
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const len3 = a => Math.hypot(a[0], a[1], a[2]);
const norm3 = a => {
    const l = len3(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function panelFace(f) {
    const basePts = faceVertices(f), right = sub3(basePts[1], basePts[0]), up = sub3(basePts[3], basePts[0]);
    const width = len3(right), height = len3(up), normal = norm3(cross(right, up));
    const hAxis = f.u === 1 ? 0 : 2, vAxis = hAxis === 0 ? 2 : 0;
    return { f, basePts, origin: basePts[0], right: norm3(right), up: norm3(up), normal, width, height, lo: f.rect[hAxis], hi: f.rect[hAxis + 1], bottom: f.rect[vAxis], top: f.rect[vAxis + 1] };
}
function rectangle(p, x0, y0, x1, y1, color, tier, kind, depth = 0) {
    const pts = [
        add3(add3(add3(p.origin, mul3(p.right, x0)), mul3(p.up, y0)), mul3(p.normal, depth)),
        add3(add3(add3(p.origin, mul3(p.right, x1)), mul3(p.up, y0)), mul3(p.normal, depth)),
        add3(add3(add3(p.origin, mul3(p.right, x1)), mul3(p.up, y1)), mul3(p.normal, depth)),
        add3(add3(add3(p.origin, mul3(p.right, x0)), mul3(p.up, y1)), mul3(p.normal, depth)),
    ];
    return { points: pts, color, tier, kind, face: p.f, depth };
}
function pushRect(out, p, a, b, c, d, color, tier, kind, depth = 0) {
    if (c - a > 1e-5 && d - b > 1e-5)
        out.push(rectangle(p, a, b, c, d, color, tier, kind, depth));
}
function addFrame(out, p, x, y, w, h, t, color, depth, tier, kind) {
    pushRect(out, p, x, y, x + w, y + t, color, tier, kind, depth);
    pushRect(out, p, x, y + h - t, x + w, y + h, color, tier, kind, depth);
    pushRect(out, p, x, y + t, x + t, y + h - t, color, tier, kind, depth);
    pushRect(out, p, x + w - t, y + t, x + w, y + h - t, color, tier, kind, depth);
}
function addSlots(out, p, x, y, w, h, count, gap, color, depth, tier, kind, vertical = false) {
    if (vertical) {
        const totalGap = gap * (count - 1), slot = (w - totalGap) / count;
        for (let i = 0; i < count; i++)
            pushRect(out, p, x + i * (slot + gap), y, x + i * (slot + gap) + slot, y + h, color, tier, kind, depth);
    }
    else {
        const totalGap = gap * (count - 1), slot = (h - totalGap) / count;
        for (let i = 0; i < count; i++)
            pushRect(out, p, x, y + i * (slot + gap), x + w, y + i * (slot + gap) + slot, color, tier, kind, depth);
    }
}
function crateKit(p, art, out) {
    const w = p.width, h = p.height;
    if (w < .86 || h < .54)
        return;
    const base = tint(art.base, 1.06, 12), trim = tint(art.trim, .92, 6), accent = tint(art.accent, .92, 4), dark = tint(art.base, .58, -10), deep = tint(art.base, .45, -18);
    const mx = clamp(w * .08, .06, .16), my = clamp(h * .08, .05, .12), x = mx, y = my, W = w - 2 * mx, H = h - 2 * my;
    const frame = clamp(Math.min(W, H) * .11, .05, .10), shell = .012, detail = .018, trimDepth = .024;
    addFrame(out, p, x, y, W, H, frame, trim, shell, 0, 'crate-frame');
    const insetX = x + frame + .02, insetY = y + frame + .02, insetW = W - 2 * (frame + .02), insetH = H - 2 * (frame + .02);
    // plank separations, no solid panel: the physical face remains the wood background.
    addSlots(out, p, insetX, insetY + .02, insetW, .02, 3, Math.max(.02, (insetH - .06) / 2), deep, detail, 1, 'crate-plank-line');
    const railW = clamp(insetW * .12, .05, .11), railH = clamp(insetH * .58, .18, .38), railY = insetY + clamp(insetH * .16, .05, .12);
    pushRect(out, p, insetX + clamp(insetW * .10, .04, .08), railY, insetX + clamp(insetW * .10, .04, .08) + railW, railY + railH, accent, 1, 'crate-rail', trimDepth);
    pushRect(out, p, insetX + insetW - clamp(insetW * .10, .04, .08) - railW, railY, insetX + insetW - clamp(insetW * .10, .04, .08), railY + railH, accent, 1, 'crate-rail', trimDepth);
    // inner corner brackets suggest structure without fake painted X.
    const cb = clamp(Math.min(insetW, insetH) * .16, .06, .10), ct = clamp(cb * .34, .018, .03);
    for (const [xx, yy] of [[insetX, insetY], [insetX + insetW - cb, insetY], [insetX, insetY + insetH - cb], [insetX + insetW - cb, insetY + insetH - cb]]) {
        pushRect(out, p, xx, yy, xx + cb, yy + ct, dark, 1, 'crate-brace', detail);
        pushRect(out, p, xx, yy, xx + ct, yy + cb, dark, 1, 'crate-brace', detail);
        pushRect(out, p, xx + cb - ct, yy, xx + cb, yy + cb, dark, 1, 'crate-brace', detail);
        pushRect(out, p, xx, yy + cb - ct, xx + cb, yy + cb, dark, 1, 'crate-brace', detail);
    }
    // top label plate and bottom skids.
    const plateW = clamp(insetW * .28, .14, .32), plateH = clamp(insetH * .12, .04, .07), plateX = insetX + (insetW - plateW) / 2, plateY = insetY + insetH - clamp(insetH * .18, .07, .11);
    pushRect(out, p, plateX, plateY, plateX + plateW, plateY + plateH, accent, 1, 'crate-plate', trimDepth);
    const skidW = clamp(insetW * .24, .12, .22), skidH = clamp(insetH * .08, .03, .05), skidY = insetY + clamp(insetH * .08, .02, .05), skidInset = clamp(insetW * .12, .05, .10);
    pushRect(out, p, insetX + skidInset, skidY, insetX + skidInset + skidW, skidY + skidH, deep, 1, 'crate-skid', detail);
    pushRect(out, p, insetX + insetW - skidInset - skidW, skidY, insetX + insetW - skidInset, skidY + skidH, deep, 1, 'crate-skid', detail);
}
function wallKit(p, art, style, out) {
    const w = p.width, h = p.height;
    if (w < 1 || h < .62)
        return;
    const base = tint(art.base, 1.04, 8), trim = tint(art.trim, .95, 2), accent = tint(art.accent, .95, 6), dark = tint(art.base, .6, -12), deep = tint(art.base, .48, -18), soft = tint(art.trim, 1.08, 12);
    const mx = clamp(w * .06, .08, .20), my = clamp(h * .07, .06, .14), x = mx, y = my, W = w - 2 * mx, H = h - 2 * my;
    const frame = clamp(Math.min(W, H) * .1, .05, .12), shell = .01, detail = .016, accentDepth = .022;
    addFrame(out, p, x, y, W, H, frame, trim, shell, 0, style + '-frame');
    const ix = x + frame + .03, iy = y + frame + .03, IW = W - 2 * (frame + .03), IH = H - 2 * (frame + .03);
    const headerH = clamp(IH * .14, .06, .11), footerH = clamp(IH * .08, .04, .07);
    pushRect(out, p, ix, iy + IH - headerH, ix + IW, iy + IH, accent, 0, style + '-header', accentDepth);
    pushRect(out, p, ix, iy, ix + IW, iy + footerH, dark, 0, style + '-footer', detail);
    if (style === 'rib') {
        const ribW = clamp(IW * .08, .05, .12), gap = clamp((IW - 3 * ribW) / 4, .06, .18);
        for (let i = 0; i < 3; i++) {
            const rx = ix + gap + i * (ribW + gap);
            pushRect(out, p, rx, iy + footerH + .03, rx + ribW, iy + IH - headerH - .04, base, 1, 'rib-col', detail);
        }
        pushRect(out, p, ix + IW * .38, iy + IH * .32, ix + IW * .62, iy + IH * .48, soft, 1, 'rib-panel', accentDepth);
    }
    else if (style === 'vent') {
        const colW = clamp(IW * .08, .05, .10);
        pushRect(out, p, ix + .03, iy + footerH + .03, ix + .03 + colW, iy + IH - headerH - .04, deep, 1, 'vent-col', detail);
        pushRect(out, p, ix + IW - .03 - colW, iy + footerH + .03, ix + IW - .03, iy + IH - headerH - .04, deep, 1, 'vent-col', detail);
        addSlots(out, p, ix + colW + .08, iy + footerH + .08, IW - 2 * (colW + .08), IH - headerH - footerH - .18, 5, .04, base, detail, 1, 'vent-slat');
    }
    else if (style === 'masonry') {
        const blockH = clamp((IH - headerH - footerH - .12) / 3, .08, .16);
        for (let row = 0; row < 3; row++) {
            const yy = iy + footerH + .04 + row * (blockH + .03);
            const inset = row % 2 ? IW * .08 : 0;
            pushRect(out, p, ix + .03 + inset, yy, ix + IW * .48, yy + blockH, base, 1, 'masonry-block', detail);
            pushRect(out, p, ix + IW * .52 - inset, yy, ix + IW - .03, yy + blockH, soft, 1, 'masonry-block', detail);
        }
    }
    else if (style === 'module') {
        const sideW = clamp(IW * .16, .11, .18);
        pushRect(out, p, ix + .03, iy + footerH + .03, ix + .03 + sideW, iy + IH - headerH - .04, soft, 1, 'module-side', detail);
        pushRect(out, p, ix + IW - .03 - sideW, iy + footerH + .03, ix + IW - .03, iy + IH - headerH - .04, soft, 1, 'module-side', detail);
        addSlots(out, p, ix + sideW + .08, iy + footerH + .08, IW - 2 * (sideW + .08), IH - headerH - footerH - .18, 4, .04, base, detail, 1, 'module-slot');
        pushRect(out, p, ix + IW * .68, iy + IH * .33, ix + IW * .82, iy + IH * .42, accent, 1, 'module-tag', accentDepth);
    }
    else if (style === 'slat') {
        addSlots(out, p, ix + .03, iy + footerH + .03, IW - .06, IH - headerH - footerH - .12, 6, .045, base, detail, 1, 'slat', true);
        pushRect(out, p, ix + IW * .18, iy + IH * .24, ix + IW * .52, iy + IH * .33, soft, 1, 'slat-belt', accentDepth);
    }
    else if (style === 'cargo') {
        const postW = clamp(IW * .07, .04, .08);
        for (const rx of [ix + .05, ix + IW * .33, ix + IW * .67, ix + IW - .05 - postW])
            pushRect(out, p, rx, iy + footerH + .03, rx + postW, iy + IH - headerH - .04, base, 1, 'cargo-post', detail);
        pushRect(out, p, ix + IW * .22, iy + IH * .20, ix + IW * .78, iy + IH * .27, accent, 1, 'cargo-plate', accentDepth);
    }
    else if (style === 'stripe') {
        const mid = iy + IH * .50;
        pushRect(out, p, ix + .03, mid - .06, ix + IW - .03, mid + .06, accent, 1, 'stripe-band', accentDepth);
        pushRect(out, p, ix + .08, iy + IH * .22, ix + IW * .34, iy + IH * .31, soft, 1, 'stripe-marker', detail);
        pushRect(out, p, ix + IW * .66, iy + IH * .69, ix + IW - .08, iy + IH * .78, soft, 1, 'stripe-marker', detail);
    }
    else if (style === 'armor') {
        const sideW = clamp(IW * .12, .06, .12);
        pushRect(out, p, ix + .03, iy + footerH + .04, ix + .03 + sideW, iy + IH - headerH - .04, deep, 1, 'armor-side', detail);
        pushRect(out, p, ix + IW - .03 - sideW, iy + footerH + .04, ix + IW - .03, iy + IH - headerH - .04, deep, 1, 'armor-side', detail);
        pushRect(out, p, ix + sideW + .08, iy + IH * .28, ix + IW - sideW - .08, iy + IH * .60, base, 1, 'armor-core', detail);
        pushRect(out, p, ix + IW * .38, iy + IH * .64, ix + IW * .62, iy + IH * .73, accent, 1, 'armor-tag', accentDepth);
    }
    else if (style === 'reactor') {
        addSlots(out, p, ix + .06, iy + footerH + .08, IW * .42, IH - headerH - footerH - .20, 4, .045, deep, detail, 1, 'reactor-vent');
        const railW = clamp(IW * .08, .05, .10);
        pushRect(out, p, ix + IW - .06 - railW, iy + footerH + .06, ix + IW - .06, iy + IH - headerH - .06, accent, 1, 'reactor-rail', accentDepth);
        pushRect(out, p, ix + IW - .18 - railW, iy + footerH + .12, ix + IW - .18, iy + IH - headerH - .12, base, 1, 'reactor-rail', detail);
    }
    else {
        const postW = clamp(IW * .07, .04, .08);
        addSlots(out, p, ix + .06, iy + footerH + .06, IW - .12, IH - headerH - footerH - .14, 3, .06, base, detail, 1, 'generic-slot', true);
        pushRect(out, p, ix + IW * .34, iy + IH * .28, ix + IW * .66, iy + IH * .38, accent, 1, 'generic-tag', accentDepth);
    }
}
function lampCaps(p, out) {
    const w = p.width, h = p.height;
    if (w < .55 || h < .045)
        return;
    const cap = Math.min(.12, w * .14), shell = .018, trim = 0x38444b, accent = 0x65737b;
    pushRect(out, p, 0, 0, cap, h, trim, -1, 'lamp-cap', shell);
    pushRect(out, p, w - cap, 0, w, h, trim, -1, 'lamp-cap', shell);
    const inner = Math.min(.03, cap * .35);
    pushRect(out, p, cap - inner, 0, cap, h, accent, -1, 'lamp-cap', shell + .006);
    pushRect(out, p, w - cap, 0, w - cap + inner, h, accent, -1, 'lamp-cap', shell + .006);
}
function kit(p, art, style, out) {
    if (style === 'crate' || style === 'cargo-crate')
        crateKit(p, art, out);
    else
        wallKit(p, art, style, out);
}
export function planArenaArt(map) {
    const art = artFor(map), faces = exposedFaces(map.blocks), out = [];
    const candidates = faces.filter(f => f.axis !== 1 && !f.material.startsWith('lamp') && !['north', 'south', 'east', 'west'].includes(f.id) && !['red', 'blue'].includes(f.material)).map(panelFace).filter(p => p.width >= .95 && p.height >= .55);
    candidates.sort((a, b) => Number(b.f.material === 'crate') - Number(a.f.material === 'crate') || Math.min(8, b.width) * b.height - Math.min(8, a.width) * a.height);
    // Reserve space for the four-sided skyline in the legacy comparison too.
    for (const p0 of candidates.slice(0, 54)) {
        if (out.length >= 382) break;
        const span = Math.min(7, p0.width), offset = (p0.width - span) / 2;
        const p = { ...p0, origin: add3(p0.origin, mul3(p0.right, offset)), width: span };
        const style = p.f.material === 'crate' ? 'crate' : art.style;
        kit(p, art, style, out);
    }
    for (const f of faces) {
        if (f.axis === 1 || !f.material.startsWith('lamp'))
            continue;
        lampCaps(panelFace(f), out);
    }
    return out;
}
// Paint edge safety strips on the actual inclined ramp surface (no railing,
// no new shape and no floating planar decal). Keep the center unobstructed.
export function planRampArt(map) {
    const result = [], color = artFor(map).accent;
    for (const r of map.ramps) {
        const l = r.x - r.w / 2, h = r.x + r.w / 2, w = Math.min(.10, r.w * .04), inset = Math.min(.16, r.w * .09), end = Math.min(.14, (r.z1 - r.z0) * .06);
        const a = r.z0 + end, b = r.z1 - end;
        if (b <= a || h - l < 2 * (w + inset))
            continue;
        const height = z => r.h0 + (r.h1 - r.h0) * (z - r.z0) / (r.z1 - r.z0);
        for (const [x, X] of [[l + inset, l + inset + w], [h - inset - w, h - inset]])
            result.push({ points: [[x, height(a), a], [x, height(b), b], [X, height(b), b], [X, height(a), a]], color, tier: 0, kind: 'ramp-stripe', ramp: r });
    }
    return result;
}
export function planBackdrop(map) {
    const art = artFor(map), result = [], w = map.width / 2, d = map.depth / 2;
    for (const side of [-1, 1])
        for (let i = 0; i < 4; i++) {
            const x = (i - 1.5) * map.width / 4, z = side * (d + 9 + (i % 2) * 4), width = Math.min(9, map.width / 5), depth = 4.5;
            const h = art.style === 'masonry' ? 5.5 + (i % 3) * 1.3 : art.style === 'vent' ? 9 + (i % 3) * 3 : art.style === 'module' ? 6 + (i % 2) * 1.6 : 7 + (i % 3) * 1.8;
            result.push({ x, z, w: width, d: depth, y: 0, h, material: 'backdrop', id: `backdrop-${side}-${i}`, color: art.skyline });
        }
    return result;
}
const linear = x => {
    x /= 255;
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
};
// Service rails, joints and painted direction bands lie on the inside of the
// solid perimeter. Group them with the existing regional decoration batches.
function perimeter(map, emit) {
    if (!map.arenaDesign?.edition) return;
    const art = artFor(map);
    for (const [side, name] of ['north', 'east', 'south', 'west'].entries()) {
        const b = map.blocks.find(o => o.id === name);
        if (!b) continue;
        const span = (side % 2 ? b.d : b.w - 1) / 2;
        const edge = (side % 2 ? map.width : map.depth) / 2 - .5;
        const band = (u, x, h, y, color, off = .009) => {
            const d = edge - off;
            const pt = (a, v) => side === 0 ? [a, v, -d] : side === 1 ? [d, v, a] :
                side === 2 ? [-a, v, d] : [-d, v, -a];
            emit([pt(u, h), pt(x, h), pt(x, y), pt(u, y)], color, 0, 'perimeter');
        };
        const count = Math.ceil(span / 3.8);
        for (let i = 0; i < count; i++) {
            const x = i * 2 * span / count - span, end = (i + 1) * 2 * span / count - span;
            const mark = side === 1 ? 0x699ca9 : side === 3 ? 0xd79852 : art.accent;
            band(x, end, 0, .38, tint(art.base, .73));
            band(x, end, .38, .43, art.trim);
            band(x, end, b.h - .46, b.h, tint(art.base, .8));
            band(x, end, b.h - .57, b.h - .46, mark);
            band(x + .05, x + .35, .43, b.h - .57, art.base);
            band(x + .35, x + .42, .43, b.h - .57, art.trim);
            band(x + .65, x + 1.95, 2.84, 3, mark);
            band(x + .65, x + 1.25, 3.09, 3.17, art.trim);
        }
    }
}

export function artBatches(map, { surfaceKits = true } = {}) {
    const batches = new Map();
    function emit(points, color, tier, kind, tile = -1) {
        const x = points.reduce((s, p) => s + p[0], 0) / 4, z = points.reduce((s, p) => s + p[2], 0) / 4;
        const key = tier < 0 ? kind : `${tier}:${x < 0 ? 0 : 1}:${z < 0 ? 0 : 1}`;
        let b = batches.get(key);
        if (!b) {
            b = { key, tier, kind, position: [], color: [] };
            if (kind === 'backdrop') b.uv = [];
            batches.set(key, b);
        }
        const rgb = [linear(color >> 16 & 255), linear(color >> 8 & 255), linear(color & 255)];
        for (const i of [0, 1, 2, 0, 2, 3]) {
            b.position.push(...points[i]);
            b.color.push(...rgb);
            if (b.uv) {
                if (tile < 0) b.uv.push(.75, .05);
                else if (tile >= 4) {
                    const u = (tile - 4) * 256 + (i < 2 ? 246 : 10);
                    b.uv.push(u / 1024, (i === 0 || i === 3 ? 7 : 57) / 512);
                }
                else b.uv.push((tile * 256 + (i === 0 || i === 3 ? 3 : 253)) / 1024,
                    i < 2 ? 68 / 512 : 509 / 512);
            }
        }
    }
    for (const p of surfaceKits ? planArenaArt(map) : [])
        emit(p.points, p.color, p.tier, p.kind);
    for (const p of planRampArt(map))
        emit(p.points, p.color, p.tier, p.kind);
    perimeter(map, emit);
    districtGeometry(map, planBackdrop(map), (points, color, tile) =>
        emit(points, color, -1, 'backdrop', tile));
    for (const b of batches.values()) {
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (let i = 0; i < b.position.length; i += 3) {
            minX = Math.min(minX, b.position[i]);
            maxX = Math.max(maxX, b.position[i]);
            minZ = Math.min(minZ, b.position[i + 2]);
            maxZ = Math.max(maxZ, b.position[i + 2]);
        }
        b.x = (minX + maxX) / 2;
        b.z = (minZ + maxZ) / 2;
        b.radius = Math.hypot(maxX - minX, maxZ - minZ) / 2;
        for (let i = 0; i < b.position.length; i += 3) {
            b.position[i] -= b.x;
            b.position[i + 2] -= b.z;
        }
    }
    return [...batches.values()];
}
