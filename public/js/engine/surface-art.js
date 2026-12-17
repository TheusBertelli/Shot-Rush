import { surfaceSpec, surfaceProfiles } from './surface-library.js';
// All artwork uses a 512-unit design space. The tile has periodic noise and
// aligned joints; each quality produces its actual pixel dimensions on demand.
const TAU = Math.PI * 2;
function random(seed) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}
function seedFor(s) {
    let h = 2166136261;
    for (const c of s)
        h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
}
function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
}
function rgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function field(rng, n) {
    const a = new Float32Array(n * n);
    for (let i = 0; i < a.length; i++)
        a[i] = rng() - .5;
    return (u, v) => {
        const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a0 = x - i, b0 = y - j, t = a0 * a0 * (3 - 2 * a0), s = b0 * b0 * (3 - 2 * b0), x0 = (i + n) % n, x1 = (i + 1 + n) % n, y0 = (j + n) % n, y1 = (j + 1 + n) % n;
        return (a[y0 * n + x0] * (1 - t) + a[y0 * n + x1] * t) * (1 - s) + (a[y1 * n + x0] * (1 - t) + a[y1 * n + x1] * t) * s;
    };
}
function grain(spec, kind, mode) {
    const c = canvas(128, 128), ctx = c.getContext('2d'), im = ctx.createImageData(128, 128), rng = random(seedFor(kind)), coarse = field(rng, 4), fine = field(rng, 16), micro = field(rng, 64), base = mode === 'color' ? rgb(spec.base) : [128, 128, 128];
    for (let y = 0; y < 128; y++)
        for (let x = 0; x < 128; x++) {
            const u = (x + .5) / 128, v = (y + .5) / 128, i = (y * 128 + x) * 4, wood = ['wood', 'crate', 'propWood'].includes(spec.pattern), n = coarse(u, v) * 17 + fine(u, v) * 8 + micro(u, v) * 5 + (wood ? Math.sin(TAU * (v * 24 + .18 * Math.sin(TAU * u * 2))) * 2 : 0);
            for (let k = 0; k < 3; k++)
                im.data[i + k] = base[k] + n * (mode === 'color' ? 1 : .45);
            im.data[i + 3] = 255;
        }
    ctx.putImageData(im, 0, 0);
    return c;
}
function paint(kind, spec, w, h, mode) {
    const c = canvas(w, h), ctx = c.getContext('2d'), H = 512 * spec.aspect, relief = mode !== 'color', rng = random(seedFor(kind) ^ 0x53ae73);
    ctx.setTransform(w / 512, 0, 0, h / H, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(grain(spec, kind, mode), 0, 0, 512, H);
    const rect = (x, y, W, HH, col, height) => {
        ctx.fillStyle = relief ? (height || '#808080') : col;
        if (relief && !height)
            return;
        ctx.fillRect(x, y, W, HH);
    };
    const line = (x, y, X, Y, width, col, height) => {
        if (relief && !height)
            return;
        ctx.strokeStyle = relief ? height : col;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(X, Y);
        ctx.stroke();
    };
    const disk = (x, y, r, col, height) => {
        if (relief && !height)
            return;
        ctx.fillStyle = relief ? height : col;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
    };
    const seam = (x, y, X, Y, width = 3) => {
        line(x, y, X, Y, width + 2, 'rgba(15,20,23,.12)', '#777777');
        line(x, y, X, Y, width, 'rgba(15,20,23,.36)', '#636363');
        if (x === X)
            line(x + width / 2 + 1, y, X + width / 2 + 1, Y, 1, 'rgba(240,233,215,.19)', '#949494');
        else
            line(x, y + width / 2 + 1, X, Y + width / 2 + 1, 1, 'rgba(240,233,215,.19)', '#949494');
    };
    const bolt = (x, y) => {
        disk(x, y, 4.8, spec.dark, '#707070');
        disk(x - .6, y - .7, 3, spec.light, '#a0a0a0');
        line(x - 1.9, y, x + 1.9, y, 1.1, spec.dark, '#7b7b7b');
    };
    const pattern = spec.pattern;
    if (pattern === 'propWood') {
        for (let i = 0; i < 160; i++) {
            const x = rng() * 512, y = rng() * 512;
            line(x, y, Math.min(512, x + 25 + rng() * 110), y + Math.sin(x * .03) * 1.6, .5 + rng() * .7, 'rgba(83,61,42,.12)');
        }
    }
    else if (pattern === 'propMetal' || pattern === 'propStone') {
        for (let i = 0; i < 100; i++) {
            const x = rng() * 512, y = rng() * 512;
            disk(x, y, .4 + rng() * 1.1, 'rgba(30,35,36,.07)');
        }
    }
    else if (pattern === 'metal' || pattern === 'paint') {
        const step = pattern === 'metal' ? 128 : 256;
        for (let y = 0; y <= 512; y += 256)
            seam(0, y, 512, y, 5);
        for (let x = 0; x <= 512; x += step) {
            seam(x, 0, x, 512, 4);
            for (let y = 0; y < 512; y += 256)
                if (x < 512)
                    for (const xx of [x + 15, x + step - 15])
                        for (const yy of [y + 16, y + 240])
                            bolt(xx, yy);
        }
        // Wear concentrated at joints, with a few scratches in the panels.
        for (let i = 0; i < 80; i++) {
            const x = rng() * 512, y = rng() * 512;
            line(x, y, Math.min(512, x + 5 + rng() * 22), Math.min(512, y + 1 + rng() * 2), .8, i % 3 ? 'rgba(223,232,230,.13)' : 'rgba(25,30,33,.14)');
        }
    }
    else if (pattern === 'deck') {
        for (let y = 0; y < 512; y += 64)
            for (let x = 0; x < 512; x += 64) {
                const d = (x + y) / 64 % 2 ? 1 : -1;
                line(x + 16, y + 32 - d * 12, x + 48, y + 32 + d * 12, 7, 'rgba(25,32,35,.43)', '#999999');
                line(x + 16, y + 30 - d * 12, x + 48, y + 30 + d * 12, 3, spec.light, '#b5b5b5');
            }
        for (const n of [0, 256, 512]) {
            seam(n, 0, n, 512, 3);
            seam(0, n, 512, n, 3);
        }
    }
    else if (pattern === 'concrete' || pattern === 'brick' || pattern === 'stone') {
        const row = pattern === 'brick' ? 64 : pattern === 'stone' ? 128 : 256;
        for (let y = 0; y <= 512; y += row) {
            seam(0, y, 512, y, pattern === 'concrete' ? 3 : 4);
            const shift = pattern === 'concrete' ? 0 : (y / row % 2) * 128;
            for (let x = -256 + shift; x <= 512; x += 256)
                if (y < 512)
                    seam(x, y, x, y + row, 3);
        }
        if (kind === 'concrete')
            for (const x of [20, 236, 276, 492])
                for (const y of [20, 236, 276, 492])
                    disk(x, y, 2.7, 'rgba(44,46,43,.38)', '#6c6c6c');
        for (let i = 0; i < 180; i++) {
            const x = rng() * 512, y = rng() * 512;
            disk(x, y, .5 + rng() * 1.9, i % 2 ? 'rgba(34,36,32,.09)' : 'rgba(255,249,231,.09)');
        }
    }
    else if (pattern === 'crate' || pattern === 'wood') {
        const plank = pattern === 'crate' ? H / 8 : 64;
        for (let y = 0; y <= H; y += plank) {
            seam(0, y, 512, y, 3);
            for (let i = 0; i < 36; i++) {
                const x = rng() * 512, z = y + rng() * plank;
                line(x, z, Math.min(512, x + 20 + rng() * 72), z + Math.sin(x) * 1.4, .9, 'rgba(60,37,19,.14)');
            }
        }
        if (pattern === 'crate') {
            const f = 28;
            for (const [x, y, W, HH] of [[0, 0, 512, f], [0, H - f, 512, f], [0, 0, f, H], [512 - f, 0, f, H]])
                rect(x, y, W, HH, spec.light, '#a0a0a0');
            if (kind !== 'crate') {
                line(f, f, 512 - f, H - f, 24, spec.dark, '#9a9a9a');
                line(512 - f, f, f, H - f, 24, spec.dark, '#9a9a9a');
            }
            for (const x of [14, 498])
                for (const y of [14, H - 14])
                    bolt(x, y);
        }
    }
    else {
        const n = pattern === 'asphalt' ? 420 : pattern === 'snow' ? 140 : 220;
        for (let i = 0; i < n; i++) {
            const x = rng() * 512, y = rng() * 512, r = .6 + rng() * 2.3;
            disk(x, y, r, i % 2 ? 'rgba(20,27,30,.08)' : 'rgba(255,251,235,.12)');
        }
        if (pattern === 'asphalt')
            for (const n of [0, 256, 512])
                line(n, 0, n, 512, 1.5, 'rgba(16,23,27,.19)');
    }
    // Small joint-specific details survive mip filtering without raising resolution.
    // Diffuse weathering never changes the collision silhouette or the steel gloss.
    if (!relief) {
        if (pattern === 'metal' || pattern === 'paint') {
            const pitch = pattern === 'metal' ? 128 : 256;
            for (let x = 0; x < 512; x += pitch) for (const y of [0, 256]) {
                rect(x + 5, y + 5, pitch - 10, 9, 'rgba(12,25,32,.16)');
                rect(x + 6, y + 15, pitch - 12, 2, 'rgba(216,226,219,.15)');
                rect(x + 8, y + 25, 6, 209, 'rgba(12,24,29,.14)');
                rect(x + 14, y + 25, 2, 209, 'rgba(235,238,218,.15)');
                for (let i = 0; i < 6; i++) {
                    const px = x + 11 + rng() * (pitch - 25);
                    rect(px, y + 6, 1 + rng() * 4, rng() * 83, 'rgba(66,46,25,.09)');
                }
                if ((x / pitch + y / 256) % 3 === 0)
                    for (let i = 0; i < 5; i++) {
                        rect(x + 28, y + 161 + i * 10, 67, 6, 'rgba(8,21,24,.52)');
                        rect(x + 28, y + 167 + i * 10, 67, 2, 'rgba(235,235,221,.22)');
                    }
            }
        } else if (['concrete', 'stone', 'brick', 'plaster', 'asphalt'].includes(pattern)) {
            // Broken aggregate, worn corners and small repairs along expansion joints.
            for (let i = 0; i < 64; i++) {
                const x = rng() * 512, y = Math.floor(rng() * 2) * 256 + rng() * 7;
                rect(x, y, 2 + rng() * 13, 1 + rng() * 3, 'rgba(44,40,31,.13)');
            }
            for (let i = 0; i < 5; i++) {
                let x = 24 + rng() * 460, y = i % 2 ? 258 : 2;
                for (let j = 0; j < 7; j++) {
                    const u = x + (rng() - .5) * 24, v = y + 2 + rng() * 8;
                    line(x, y, u, v, 1.8 - .18 * j, 'rgba(35,32,27,.25)');
                    x = u;
                    y = v;
                }
            }
        } else if (pattern === 'propMetal' || pattern === 'propStone' || pattern === 'propWood') {
            for (let i = 0; i < 145; i++) {
                const x = rng() * 512, y = rng() * 512;
                line(x, y, x + rng() * 22, y + rng() * 3, 1 + rng(), i % 2 ?
                    'rgba(252,240,210,.25)' : 'rgba(49,43,32,.14)');
            }
        } else if (pattern === 'sand' || pattern === 'snow') {
            for (let j = 0; j < 24; j++) {
                const phase = rng() * TAU, y = j * 21 + 11;
                const wave = x => y + 6 * Math.sin(x * TAU / 512 + phase) + 2 * Math.sin(x * TAU / 128);
                for (let x = 0; x < 512; x += 8) {
                    line(x, wave(x), x + 8, wave(x + 8), 3, 'rgba(53,46,38,.055)');
                    line(x, wave(x) - 3, x + 8, wave(x + 8) - 3, 2, 'rgba(255,249,229,.16)');
                }
            }
        }
    }
    return c;
}
export function renderSurface(kind, profile = surfaceProfiles.medium) {
    const spec = surfaceSpec(kind, profile), color = paint(kind, spec, spec.width, spec.height, 'color'), height = spec.relief ? paint(kind, spec, spec.relief, Math.round(spec.relief * spec.aspect), 'height') : null;
    let roughness = null;
    if (spec.rough) {
        roughness = canvas(spec.rough, Math.round(spec.rough * spec.aspect));
        const ctx = roughness.getContext('2d');
        ctx.drawImage(height ?? paint(kind, spec, spec.rough, roughness.height, 'height'), 0, 0, roughness.width, roughness.height);
        const im = ctx.getImageData(0, 0, roughness.width, roughness.height);
        for (let i = 0; i < im.data.length; i += 4) {
            const v = Math.max(160, Math.min(255, 236 - (im.data[i] - 128) * .72));
            im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
        }
        ctx.putImageData(im, 0, 0);
    }
    return { spec, color, height, roughness };
}
