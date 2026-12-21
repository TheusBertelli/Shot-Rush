import { bearing } from './contact.js';
import { isFacade } from './district.js';
import { exposedFaces } from './surfaces.js';
// Ember Tactical — closed, inward-built components. CPU-only, deterministic.
// All coordinates are inside the authoritative block; shallow recesses are visual only.
export const PILOTS = new Set(['foundry', 'metro']);
export const REBUILT_ARENAS = new Set([...PILOTS, 'oasis', 'outpost', 'courtyard', 'industrial-zone', 'maze', 'compound', 'resoforge']);
export const families = ['wood', 'equipment', 'container', 'panel', 'lamp', 'column', 'masonry', 'timber'];
function pilotFamily(b) {
    if (b.material === 'crate')
        return 'wood';
    if (b.material.startsWith('lamp'))
        return 'lamp';
    if (/^support|^pillar_|_post\d/.test(b.id))
        return 'column';
    if (/^cover_/.test(b.id) && b.material === 'metal')
        return Math.max(b.w, b.d) >= 4 ? 'container' : 'equipment';
    if (/^base_(red|blue)_/.test(b.id) && b.material === 'metal')
        return 'panel';
    return null;
}
const masonryMaterials = new Set(['concrete', 'stone', 'sandstone', 'brick', 'redbrick', 'plaster']);
const boundary = new Set(['north', 'south', 'west', 'east']);
// The approved pilots retain their exact selectors and palettes. New arenas
// classify existing blocks by construction and material, never by size alone.
export function propFamily(b, theme) {
    if (!theme || theme === 'industrial' || theme === 'neon')
        return pilotFamily(b);
    if (boundary.has(b.id))
        return null;
    if (b.material === 'crate')
        return 'wood';
    if (b.material.startsWith('lamp'))
        return 'lamp';
    if (b.id.includes('_roof') || b.material === 'snow' || b.material === 'green')
        return null;
    if (b.material === 'wood' && b.id.includes('shutter'))
        return 'timber';
    if (/^(support|pillar_|arch_jamb|window_pier|duct_support)|_post\d/.test(b.id))
        return 'column';
    if (masonryMaterials.has(b.material))
        return 'masonry';
    if (['metal', 'orange', 'blue', 'red'].includes(b.material)) {
        if (/^base_(red|blue)_|^hangar_|^utility_duct/.test(b.id))
            return 'panel';
        if (/^vehicle_|^central_forge/.test(b.id))
            return 'equipment';
        return Math.max(b.w, b.d) >= 4 && b.h >= 1.8 ? 'container' : 'equipment';
    }
    return null;
}
export function selectProps(map) {
    return REBUILT_ARENAS.has(map.baseId ?? map.id) ? map.blocks.filter(b =>
        !(map.arenaDesign?.edition && isFacade(b)) && propFamily(b, map.theme)) : [];
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lin = v => {
    v /= 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
};
const color = h => [lin(h >> 16 & 255), lin(h >> 8 & 255), lin(h & 255)];
const wood = [0xa78050, 0x987449, 0xb28b5b, 0xaa8455, 0x9e794d];
const palettes = {
    industrial: { body: 0x59696c, trim: 0x343e42, light: 0x819092, accent: 0xb8864e },
    neon: { body: 0x526675, trim: 0x293943, light: 0x8a9ba2, accent: 0x729ca9 },
    desert: { body: 0x827e60, trim: 0x605b48, light: 0xb2a17f, accent: 0xb78b53, stone: 0xc5aa80, cap: 0xdcc39a, base: 0xa48d69, wood: [0xb18b56, 0xa5804e, 0xc09b65, 0xb28f5d, 0xa88a60] },
    arctic: { body: 0x9aafb9, trim: 0x455b68, light: 0xc7d3d7, accent: 0xa96c3d, stone: 0x9ca9ae, cap: 0xc2cdd1, base: 0x7a8991, wood: [0x8e8573, 0x9c9180, 0xa99c87, 0x93836e, 0x8b8173] },
    modern: { body: 0x78837a, trim: 0x4a5550, light: 0xa9b1a3, accent: 0x8d7658, stone: 0xc8c2b2, cap: 0xe0d9c8, base: 0xa6a195, wood: [0xa68a65, 0x957a58, 0xb69a74, 0xa18b70, 0xb0a080] },
    yard: { body: 0x6b7671, trim: 0x454e4c, light: 0x989787, accent: 0xa67844, stone: 0xa9a292, cap: 0xc1b9a6, base: 0x827e70, wood: [0x9e7951, 0xa78458, 0xb38d5d, 0x94724b, 0xa08768] },
    maze: { body: 0x687174, trim: 0x434b4e, light: 0x9da09b, accent: 0xb68c53, stone: 0xa19c8e, cap: 0xbab4a6, base: 0x7e7b70, wood: [0xa1845b, 0x94774f, 0xad9065, 0x9e845d, 0xa68d6b] },
    compound: { body: 0x747b68, trim: 0x454e42, light: 0xa0a18e, accent: 0xa8804f, stone: 0xaaa897, cap: 0xc4c0ad, base: 0x7f8271, wood: [0x95815b, 0x85734e, 0xa48e66, 0x998767, 0x8e805f] },
    forge: { body: 0x454f54, trim: 0x2d353a, light: 0x727f82, accent: 0xb66f45, stone: 0x898987, cap: 0xa8a7a0, base: 0x676c6c, wood: [0x8a6b4e, 0x977653, 0xa1835d, 0x8c735b, 0x9a8064] }
};
const axes = [{ n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] }, { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] }, { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] }];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const abs = a => a.map(Math.abs);
function face(b, a) {
    const half = [b.w / 2, b.h / 2, b.d / 2], center = [b.x, b.y + b.h / 2, b.z];
    const depth = dot(abs(a.n), half);
    return { ...a, w: 2 * dot(abs(a.u), half), h: 2 * dot(abs(a.v), half), depth, point: (x, y, z) => center.map((c, i) => c + a.u[i] * x + a.v[i] * y + a.n[i] * (depth + z)) };
}
// Three rings: full back, full shoulder and inset front. Side faces, front and
// rear caps are closed; front bevel gives actual highlights, not painted bars.
function component(out, f, x, y, w, h, back, front, bevel, material, tint, kind) {
    if (w < .006 || h < .006 || front - back < .001)
        return;
    const b = clamp(bevel, 0, Math.min(w, h) * .23), bd = Math.min(b, (front - back) * .55);
    const ring = (inset, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => f.point(clamp(x + sx * (w / 2 - inset), -f.w / 2 - z, f.w / 2 + z), clamp(y + sy * (h / 2 - inset), -f.h / 2 - z, f.h / 2 + z), z));
    const rings = [ring(0, back), ring(0, front - bd), ring(b, front)];
    const faces = [[...rings[0]].reverse(), rings[2]];
    for (let k = 0; k < 2; k++) {
        if (k === 1 && bd < 1e-8)
            continue;
        for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4;
            faces.push([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]]);
        }
    }
    out.push({ kind, material, tint, faces, backCount: 1, faceIndex: f.index });
}
// Folded sheet: a single continuous corrugation with a closed rear and ends.
// It replaces dozens of stacked rectangular ribs with a consistent profile.
function foldedSheet(out, f, W, H, r, tint) {
    const n = Math.max(3, Math.round(W / .38)), pitch = W / n, front = [];
    for (let i = 0; i < n; i++) {
        const x = -W / 2 + i * pitch;
        for (const [t, z] of [[0, -r * .68], [.24, -.005], [.66, -.005], [.88, -r * .68]])
            front.push([x + t * pitch, z]);
    }
    front.push([W / 2, -r * .68]);
    const back = [], shell = [];
    for (let i = 0; i < front.length - 1; i++) {
        const [x, z] = front[i], [X, Z] = front[i + 1], lo = -H / 2, hi = H / 2, B = -r;
        const a = f.point(x, lo, z), b = f.point(X, lo, Z), c = f.point(X, hi, Z), d = f.point(x, hi, z), A = f.point(x, lo, B), B0 = f.point(X, lo, B), C = f.point(X, hi, B), D = f.point(x, hi, B);
        back.push([A, D, C, B0]);
        shell.push([a, b, c, d], [A, B0, b, a], [d, c, C, D]);
        if (i === 0)
            shell.push([A, a, d, D]);
        if (i === front.length - 2)
            shell.push([b, B0, C, c]);
    }
    out.push({ kind: 'folded sheet', material: 'metal', tint, faceIndex: f.index, faces: [...back, ...shell], backCount: back.length });
}
function fastener(out, f, x, y, r, back, front, tint) {
    const ring = z => Array.from({ length: 6 }, (_, i) => {
        const a = i * Math.PI / 3;
        return f.point(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
    });
    const A = ring(back), B = ring(front), faces = [[...A].reverse(), B];
    for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        faces.push([A[i], A[j], B[j], B[i]]);
    }
    out.push({ kind: 'fastener', material: 'metal', tint, faces, backCount: 1, faceIndex: f.index });
}
export function modelProp(b, theme = 'industrial', family = propFamily(b, theme), variant = 0) {
    if (!family)
        return [];
    const local = palettes[theme] ?? palettes.industrial, extended = !!local.stone;
    // Retain the muted red/blue/orange identity of existing painted blocks.
    const paint = extended ? ({ orange: theme === 'arctic' ? 0xb47b48 : 0x9d623e, blue: 0x536b7d, red: 0x915e50 })[b.material] : null;
    const p = paint ? { ...local, body: paint } : local, boards = p.wood ?? wood, parts = [], min = Math.min(b.w, b.h, b.d), r = family === 'masonry' ? Math.min(.035, min * .07) : Math.min(.055, min * .20), bevel = Math.min(.012, r * .25);
    for (let i = 0; i < axes.length; i++) {
        const f = { ...face(b, axes[i]), index: i }, W = f.w, H = f.h, top = i === 4, bottom = i === 5, side = i < 4;
        const add = (x, y, w, h, back, front, bev, mat, tint, kind) => component(parts, f, x, y, w, h, back, front, bev, mat, tint, kind);
        // Closed recessed substrate for each face. Edges use a shared inset core;
        // external rails reach the collision plane, not beyond it.
        const stoneFamily = family === 'masonry' || (extended && family === 'column' && masonryMaterials.has(b.material));
        const coreMat = family === 'wood' || family === 'timber' ? 'wood' : stoneFamily ? 'stone' : 'metal', coreColor = coreMat === 'wood' ? 0x725334 : stoneFamily ? p.base : p.trim;
        const margin = .002;
        // six faces of the same core, avoiding coincident duplicate internal faces.
        parts.push({ kind: 'core', faceIndex: i, material: coreMat, tint: coreColor, faces: [[f.point(-W / 2 + r, -H / 2 + r, -r), f.point(W / 2 - r, -H / 2 + r, -r), f.point(W / 2 - r, H / 2 - r, -r), f.point(-W / 2 + r, H / 2 - r, -r)]] });
        const panel = (x, y, w, h, mat, tint, kind, front = -.008) => add(x, y, w, h, -r, front, bevel, mat, tint, kind);
        const edge = Math.min(.13, W * .18, H * .18), innerW = W - 2 * edge, innerH = H - 2 * edge;
        // End caps prevent open-looking tops and maintain cover height.
        if (family === 'lamp') {
            const gap = Math.min(.008, W * .08, H * .08);
            if (bottom) {
                const end = Math.min(.10, W * .14), rail = H * .17;
                for (const s of [-1, 1]) {
                    add(0, s * (H - rail) / 2, W - 2 * gap, rail - gap, -r, 0, .002, 'metal', p.trim, 'housing');
                    add(s * (W - end) / 2, 0, end - gap, H - 2 * rail, -r, 0, .002, 'metal', p.trim, 'end cap');
                }
                add(0, 0, W - 2 * end - .002, H - 2 * rail - .002, -r, -.002, .002, 'emissive', b.material === 'lampCyan' ? 0x9ddce4 : 0xffd3a0, 'diffuser');
            }
            else
                add(0, 0, W - 2 * gap, H - 2 * gap, -r, 0, Math.min(.004, bevel), 'metal', p.trim, 'housing');
            continue;
        }
        if (family === 'wood') {
            // Plank grain runs horizontally on walls and along the lid. Frames have
            // actual thickness. Gaps expose the dark recessed wooden substrate.
            const style = b.crateStyle ?? 'classic', vertical = side && style === 'market', wide = style === 'freight' || style === 'reinforced';
            const n = Math.min(16, Math.max(3, Math.round((vertical ? innerW : innerH) / (wide ? .32 : style === 'market' ? .25 : .20))));
            const pitch = (vertical ? innerW : innerH) / n, railWidth = wide ? Math.min(.14, innerW * .08) : 0;
            for (let j = 0; j < n; j++) {
                const x = vertical ? -innerW / 2 + (j + .5) * pitch : 0, y = vertical ? 0 : -innerH / 2 + (j + .5) * pitch;
                panel(x, y, vertical ? pitch - .006 : innerW - .008, vertical ? innerH - .008 : pitch - .006, 'wood', boards[(j + i + variant) % boards.length], vertical ? 'upright' : 'plank', -r * .42);
            }
            if (side && wide && innerW > .8) {
                for (const x of (style === 'freight' && innerW > 2 ? [-innerW / 6, innerW / 6] : [0]))
                    add(x, 0, railWidth, innerH - .012, -r * .40, -.001, bevel, style === 'reinforced' ? 'metal' : 'wood', style === 'reinforced' ? p.trim : 0x967044, 'upright');
            }
            for (const s of [-1, 1]) {
                add(0, s * (H - edge) / 2, W - 2 * margin, edge - .005, -r, 0, bevel, 'wood', 0xb18b58, 'cross rail');
                add(s * (W - edge) / 2, 0, edge - .005, innerH - .006, -r, 0, bevel, 'wood', 0x967044, 'upright');
            }
            // Small hex heads on the end of actual boards, recessed below the frame.
            if (side && innerW > .35 && pitch > .09) {
                for (const sx of [-1, 1])
                    for (const sy of [-1, 1])
                        fastener(parts, f, sx * (innerW / 2 - .065), sy * (innerH / 2 - pitch * .5), .014, -r * .45, -r * .22, 0x494b47);
            }
            continue;
        }
        if (family === 'masonry') {
            // Broad stone/precast courses, recessed joints, and a structural coping.
            // Keep the major faces quiet instead of covering them with metal panels.
            const brick = b.material === 'redbrick' || b.material === 'brick', sand = b.material === 'sandstone';
            const main = brick ? (theme === 'maze' ? 0x9c7867 : 0x988371) : p.stone;
            const cap = brick ? 0xb3a08c : p.cap, base = brick ? 0x796c60 : p.base;
            const capH = Math.min(.13, H * .13), foot = Math.min(.12, H * .12), gap = Math.min(.009, r * .24);
            if (top || bottom) {
                add(0, 0, W - 2 * margin, H - 2 * margin, -r, 0, bevel, 'stone', top ? cap : base, 'stone slab');
                continue;
            }
            const span = H - capH - foot, cy = (foot - capH) / 2;
            add(0, (H - capH) / 2, W - 2 * margin, capH - gap, -r, 0, bevel, 'stone', cap, 'coping');
            add(0, -(H - foot) / 2, W - 2 * margin, foot - gap, -r, 0, bevel, 'stone', base, 'plinth');
            // Larger sandstone ashlar/precast sections instead of tiny individual bricks.
            const courses = sand && span > 1.6 ? 2 : 1, pitch = span / courses;
            for (let j = 0; j < courses; j++) {
                const n = Math.max(1, Math.ceil(W / (sand ? 2.2 : brick ? 3.2 : 3.5))), width = W / n;
                for (let k = 0; k < n; k++)
                    add(-W / 2 + (k + .5) * width, cy - span / 2 + (j + .5) * pitch, width - gap, pitch - gap, -r, -r * .22, bevel, 'stone', main, 'masonry course');
            }
            continue;
        }
        if (family === 'timber') {
            // Existing thin wooden shutters: actual slats within their original envelope.
            const n = side ? Math.max(2, Math.ceil(H / .17)) : 1, pitch = H / n, gap = Math.min(.005, r * .25);
            for (let j = 0; j < n; j++)
                add(0, -H / 2 + (j + .5) * pitch, W - 2 * margin, pitch - gap, -r, 0, bevel, 'wood', boards[(j + variant) % boards.length], 'shutter slat');
            continue;
        }
        if (family === 'column') {
            const tone = stoneFamily ? p.stone : b.material === 'concrete' ? 0xa2a29a : p.body, mat = stoneFamily || b.material === 'concrete' ? 'stone' : 'metal';
            panel(0, 0, W - 2 * margin, H - 2 * margin, mat, tone, 'shaft', side ? -r * .45 : 0);
            if (side) {
                for (const s of [-1, 1])
                    add(0, s * (H - edge) / 2, W - 2 * margin, edge * .78, -r, 0, bevel, stoneFamily ? 'stone' : 'metal', stoneFamily ? p.cap : p.trim, 'end collar');
            }
            continue;
        }
        // Metal enclosures: structural rails and skins. Door only at the shorter end.
        const door = side && W <= Math.min(b.w, b.d) + .001 && (family !== 'container' || i === 0 || i === 2);
        for (const s of [-1, 1]) {
            add(0, s * (H - edge) / 2, W - 2 * margin, edge - .004, -r, 0, bevel, 'metal', p.trim, 'header');
            add(s * (W - edge) / 2, 0, edge - .004, innerH - .005, -r, 0, bevel, 'metal', p.trim, 'corner post');
        }
        if (top || bottom) {
            panel(0, 0, innerW - .005, innerH - .005, 'metal', p.body, 'roof skin', -.002);
            continue;
        }
        if (family === 'container' && !door) {
            foldedSheet(parts, f, innerW - .008, innerH - .008, r, p.body);
        }
        else if (family === 'container' && door) {
            for (const s of [-1, 1]) {
                panel(s * innerW / 4, 0, innerW / 2 - .012, innerH - .008, 'metal', p.body, 'door leaf', -r * .45);
                add(s * innerW * .13, 0, .045, innerH * .89, -r, 0, .005, 'metal', p.light, 'locking rod');
                for (const t of [-1, 1])
                    add(s * innerW * .45, t * innerH * .32, .10, .12, -r, 0, .006, 'metal', p.trim, 'hinge');
            }
        }
        else if (family === 'equipment') {
            panel(0, 0, innerW - .008, innerH - .008, 'metal', p.body, 'enclosure skin', -r * .6);
            panel(0, innerH * .30, innerW * .94, innerH * .28, 'metal', p.light, 'lid', -.004);
            if (door) {
                for (const s of [-1, 1])
                    add(s * innerW * .27, innerH * .13, .075, .13, -r, 0, .006, 'metal', p.trim, 'latch');
            }
        }
        else {
            const n = Math.max(1, Math.round(innerW / 1.3)), pitch = innerW / n;
            for (let j = 0; j < n; j++)
                panel(-innerW / 2 + (j + .5) * pitch, 0, pitch - .012, innerH - .008, 'metal', j % 3 === 0 ? p.light : p.body, 'architectural cladding', -.003);
        }
    }
    return parts;
}
// One closed shaft per support. Each transition reuses the exact perimeter of
// the previous row, including at the two planes that touch deck and ceiling.
// The historical modelProp path remains available for the old prop comparator.
function fittedColumn(b, theme) {
    const palette = palettes[theme] ?? palettes.industrial;
    const stone = masonryMaterials.has(b.material);
    const material = stone ? 'stone' : 'metal';
    const body = stone ? palette.stone ?? 0xa2a29a : palette.body;
    const collar = stone ? palette.cap ?? palette.light : palette.trim;
    const edge = Math.min(.145, b.h * .10, b.w * .15, b.d * .15);
    const parts = [];
    function ring(y, inset) {
        const x = b.w * .5 - inset;
        const z = b.d * .5 - inset;
        return [[b.x - x, y, b.z - z], [b.x - x, y, b.z + z],
            [b.x + x, y, b.z + z], [b.x + x, y, b.z - z]];
    }
    let lower = ring(b.y, 0);
    function band(y, inset, tint) {
        const upper = ring(y, inset);
        const faces = [];
        for (let j = 0; j < 4; j++) {
            const k = (j + 1) % 4;
            faces.push([lower[j], lower[k], upper[k], upper[j]]);
        }
        parts.push({ material, tint, faces });
        lower = upper;
    }
    const top = b.y + b.h;
    const shoulder = edge * .11;
    parts.push({ material, tint: collar, faces: [[...lower].reverse()] });
    band(b.y + edge, 0, collar);
    band(b.y + 1.17 * edge, shoulder, palette.light);
    band(top - 1.17 * edge, shoulder, body);
    band(top - edge, 0, collar);
    band(top, 0, collar);
    parts.push({ material, tint: collar, faces: [lower] });
    return parts;
}

export function propBatches(blocks, theme, allBlocks = blocks, seat = false) {
    const batches = new Map(), visible = new Set(exposedFaces(allBlocks).map(f => `${f.id}:${f.axis}:${f.sign}`));
    for (const b of blocks) {
        const family = propFamily(b, theme);
        const fitted = seat && family === 'column';
        const grounded = !fitted && seat && bearing(b, allBlocks);
        // A recessed backing leaves a slit even after snapping the collider.
        // Extend only fully buried ends, never an exposed decorative panel.
        const joined = axis => {
            const size = axis === 'x' ? 'w' : 'd';
            const cross = axis === 'x' ? 'z' : 'x';
            const span = axis === 'x' ? 'd' : 'w';
            const ends = [null, null];
            if (seat && !fitted) for (const other of allBlocks) {
                if (other === b || other.y > b.y + 1e-5 || other.y + other.h < b.y + b.h - 1e-5 ||
                    Math.abs(other[cross] - b[cross]) + b[span] / 2 > other[span] / 2 + 1e-5) continue;
                const delta = other[axis] - b[axis];
                if (Math.abs(Math.abs(delta) - (other[size] + b[size]) / 2) < 1e-5)
                    ends[Number(delta > 0)] = b[axis] + Math.sign(delta) * b[size] / 2;
            }
            return ends;
        };
        const endsX = joined('x'), endsZ = joined('z');
        const parts = fitted ? fittedColumn(b, theme) :
            modelProp(b, theme, family, [...b.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 5);
        for (const part of parts) {
            if (!fitted && part.kind !== 'core') {
                const normal = axes[part.faceIndex].n;
                const axis = normal.findIndex(v => v !== 0);
                if (!visible.has(`${b.id}:${axis}:${normal[axis]}`)) continue;
            }
            let batch = batches.get(part.material);
            if (!batch) {
                batch = { kind: part.material, position: [], color: [], uv: [] };
                batches.set(part.material, batch);
            }
            const c = color(part.tint);
            for (const f of fitted || part.kind === 'core' ? part.faces : part.faces.slice(part.backCount ?? 1)) {
                const a = f[0], d = f[1].map((v, i) => v - a[i]), e = f[2].map((v, i) => v - a[i]);
                const n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
                if (Math.hypot(...n) < 1e-10)
                    continue;
                const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
                for (let t = 1; t < f.length - 1; t++)
                    for (const j of [0, t, t + 1]) {
                        const v = f[j];
                        // The recessed core used to stop up to 55 mm above its support.
                        // Close its lower edge inside the collision footprint, under the bevel.
                        if (seat && part.kind === 'core') {
                            const x = endsX[Number(v[0] > b.x)] ?? v[0];
                            const z = endsZ[Number(v[2] > b.z)] ?? v[2];
                            const y = grounded && v[1] < b.y + b.h * .5 ? b.y : v[1];
                            batch.position.push(x, y, z);
                        } else batch.position.push(...v);
                        batch.color.push(...c);
                        const u = axis === 0 ? v[2] : v[0], vv = axis === 1 ? v[2] : v[1];
                        batch.uv.push(...(part.kind === 'upright' ? [vv, u] : [u, vv]));
                    }
            }
        }
    }
    return [...batches.values()];
}
