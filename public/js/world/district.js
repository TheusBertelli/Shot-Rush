// Local coordinates along each boundary: U runs right, V up, D away from the arena.
// Only visible faces are emitted. Facades share one small baked-color atlas.
const palettes = {
    industrial: [0x75858a, 0x52616a, 0xd1925e, 0xe5c390, 0xb8c2c1],
    desert: [0xd7b488, 0x977054, 0x508684, 0xffda9e, 0xf3dcc1],
    neon: [0x334765, 0x1c273e, 0xed9f73, 0x8ee6ee, 0x637596],
    arctic: [0xb8ccd6, 0x667b8f, 0xd27947, 0xedb370, 0xf8fcff],
    modern: [0xddd8c9, 0x73828a, 0xaa7758, 0xdad5bf, 0xf6f2de],
    yard: [0x849399, 0x516474, 0xe6a051, 0xe5cc99, 0xc2cccd],
    maze: [0xa19b8e, 0x646569, 0xd39b4f, 0xf0dca9, 0xdad2bd],
    compound: [0x96a18e, 0x57645c, 0xc99253, 0xf5ce87, 0xe0e4ca],
    forge: [0x706e74, 0x464957, 0xd77542, 0x8ce1dd, 0xc9bbc2]
};

export function districtAtlas(canvas, theme) {
    canvas.width = 1024;
    canvas.height = 512;
    const c = canvas.getContext('2d');
    const [wall, shade, trim, lamp, cap] = palettes[theme] ?? palettes.industrial;
    const css = n => '#' + n.toString(16).padStart(6, '0');
    function rect(x, y, w, h, color) {
        c.fillStyle = typeof color === 'string' ? color : css(color);
        c.fillRect(x, y, w, h);
    }
    const city = theme === 'neon', sand = theme === 'desert', office = theme === 'modern';
    // Four 256 x 448 panels. Reserve the white strip below for solid vertex tints.
    rect(0, 0, 1024, 512, 0xffffff);
    for (let tile = 0; tile < 4; tile++) {
        const u = 256 * tile, tall = city || office;
        rect(u, 0, 256, 448, tile === 2 ? shade : wall);
        for (let x = 4; x < 250; x += 12) {
            rect(u + x, 0, 2, 448, sand ? '#fff1d41a' : '#16232816');
            rect(u + x + 2, 0, 2, 448, '#eff8fa10');
        }
        const floors = tall ? 10 : sand ? 4 : 5;
        for (let j = 0; j < floors; j++) {
            const y = 26 + Math.floor(j * 400 / floors);
            const count = tall ? 8 : sand ? 4 : tile === 3 ? 3 : 6;
            const step = 216 / count, h = tall ? 22 : sand ? 41 : 28;
            if (!sand) rect(u + 8, y - 3, 240, h + 6, shade);
            for (let col = 0; col < count; col++) {
                const x = u + 20 + step * col;
                const lit = (col * 3 + j * 7 + tile * 13 + col * j) % 11;
                rect(x, y, step - 5, h, sand ? shade : '#273642');
                rect(x + 1, y + 3, step - 7, h - 4,
                    city && lit < 5 ? (lit < 2 ? lamp : 0xffc587) :
                    (lit === 0 && !sand ? lamp : (lit < 6 ? '#68818c88' : '#8da6b366')));
                if (!tall) rect(x, y + h * .5, step - 5, 2, shade);
                if (sand) rect(x - 3, y + h, step + 1, 6, trim);
            }
            rect(u + 4, y + h + 4, 248, tall ? 2 : 6, '#ecf5f537');
            if (j === tile && !sand) rect(u + 4, y + h + 8, 248, 5, city ? lamp : trim);
        }
        for (const x of [4, 244]) {
            rect(u + x, 0, 8, 448, shade);
            rect(u + x, 0, 2, 448, '#ffffff42');
        }
        rect(u, 0, 256, 12, cap);
        rect(u, 12, 256, 6, shade);
        if (tile === 1 || tile === 3) {
            rect(u + 24, 0, 46, 448, tile === 1 ? trim : shade);
            rect(u + 70, 0, 6, 448, '#1827364a');
            for (let y = 20; y < 448; y += 16) rect(u + 30, y, 32, 5, '#1a253245');
            rect(u + 24, 22, 46, 8, lamp);
        }
        for (let k = 0; k < 44; k++) rect(u, k * 10, 256, 10, 'rgba(25,41,56,' + (k * .009) + ')');
    }
    // Reserve two narrow metal sheets for the flues. Continuous bands wrap
    // around the tapered corners and cannot detach at grazing angles.
    for (const x of [8, 264]) {
        rect(x, 452, 240, 56, x === 8 ? wall : shade);
        for (let i = 0; i < 10; i++) {
            rect(x, 454 + i * 5, 240, 1, '#1b293950');
            rect(x, 455 + i * 5, 240, 1, '#fefaf023');
        }
        for (const u of [22, 72, 122]) {
            rect(x + u, 452, 24, 56, u === 72 ? cap : trim);
            rect(x + u + 24, 452, 3, 56, '#18263285');
            rect(x + u + 26, 452, 1, 56, '#ffffff88');
        }
        for (let i = 0; i < 24; i++) rect(x + i, 452, 1, 56, 'rgba(14,25,36,' + (.66 - .027 * i) + ')');
        for (let i = 0; i < 48; i++) rect(x + 192 + i, 452, 1, 56, 'rgba(14,25,36,' + (.009 * i) + ')');
    }
    return canvas;
}

export function districtGeometry(map, sites, emit) {
    const theme = map.theme;
    const [wall, dark, accent, signal, top] = palettes[theme] ?? palettes.industrial;
    const night = theme === 'neon';
    for (let side = 0; side < 4; side++) {
        const length = side % 2 ? map.depth : map.width;
        const distance = (side % 2 ? map.width : map.depth) * .5;
        const point = (u, v, d) => {
            const q = distance + d;
            return side === 0 ? [u, v, -q] : side === 1 ? [q, v, u] :
                side === 2 ? [-u, v, q] : [-q, v, -u];
        };
        function plane(x, y, d, w, h, color, tile = -1) {
            const a = x - w / 2, b = x + w / 2;
            emit([point(a, y, d), point(b, y, d), point(b, y + h, d), point(a, y + h, d)], color, tile);
        }
        function volume(x, y, d, w, h, depth, color, tile = -1, taper = 0) {
            const a = x - w / 2, b = x + w / 2, z = d + depth;
            const l = point(a, y, d), r = point(b, y, d), hi = y + h;
            const L = point(a + taper, hi, d), R = point(b - taper, hi, d);
            const left = point(a + taper, hi, z), right = point(b - taper, hi, z);
            emit([l, r, R, L], color, tile);
            const flue = tile === 4;
            const A = point(a, y, z), B = point(b, y, z);
            emit([A, l, L, left], flue ? 0xffffff : dark, flue ? 5 : -1);
            emit([r, B, right, R], flue ? 0xe1e7ea : wall, flue ? 4 : -1);
            // Low roofs can be viewed from above. Upper ledges need an
            // underside when looking up from near the perimeter.
            if (hi <= 8) emit([L, R, right, left], top);
            if (y > 0 && !flue) emit([l, A, B, r], dark);
        }
        function strut(x, y, X, Y, d, width, color) {
            const k = width / (2 * Math.hypot(X - x, Y - y));
            const a = (Y - y) * k, b = (x - X) * k;
            emit([point(x + a, y + b, d), point(X + a, Y + b, d),
                point(X - a, Y - b, d), point(x - a, y - b, d)], color);
        }
        // Two staggered rows. The closer row has roofline details and real parallax.
        for (let i = 0; i < 4; i++) {
            const site = sites[side % 2 ? -1 : side === 0 ? i : 4 + i];
            const seed = (side * 7 + i * 3 + theme.length) % 5;
            const x = site ? (side ? -site.x : site.x) : (i - 1.5) * length / 4;
            const h = (site?.h ?? 6.5 + seed * 1.3) + (night ? seed * 1.7 : 0);
            const w = (site?.w ?? length / 5) * 1.21;
            // Leave room for the near landmarks. Stagger depths to avoid coincident walls.
            const d = (site ? Math.abs(site.z) - distance + 3.25 : 12.25 + seed) + i * .17;
            const rear = night ? 16 + seed * 4 : theme === 'arctic' ? 5 + seed : 8 + seed * 1.7;
            volume(x + (i % 2 ? 5 : -6), 0, 23 + seed + i * .29, w * 1.4, rear, 5, 0xa3b4be, (seed + 1) % 4);
            volume(x, 0, d, w, h, 5, 0xffffff, (i + side) % 4);
            volume(x, h, d - .16, w + .3, .37, 5.3, i % 2 ? dark : top);
            if (i % 2) volume(x - 1, h + .37, d + 1.2, w * .48, 1.6, 2, wall);
        }
        const x = [.19, -.21, .04, -.06][side] * length, z = 6.5;
        if (theme === 'industrial' || theme === 'forge') {
            // Blast furnaces, ringed flues and a suspended process line.
            for (let i = 0; i < 2; i++) {
                const a = x + i * 4.35, h = (i ? 14 : 19) + side % 3;
                // Separate the base taper from the straight barrel. No UV shear.
                volume(a, 0, z, 3.7, h * .46, 3, wall, -1, .7);
                volume(a, h * .46, z, 2.3, h * .54, 3, 0xffffff, 4);
                volume(a, h, z - .25, 2.52, .54, 3.5, dark);
                volume(a - .73, h + .54, z, .28, .45, .32, signal);
            }
            const a = x - 12;
            volume(a, 0, 6.2, 5.6, 11, 3.2, dark, -1, theme === 'forge' ? 1.45 : .25);
            for (let i = 0; i < 3; i++) plane(a, 8 + .9 * i, 6.13, 3.6, .32, theme === 'forge' ? signal : accent);
            volume(x - 5, 9, 5.94, 14, 1.21, 2.1, dark);
            plane(x - 5, 9.8, 5.92, 14, .23, accent);
            for (let i = 0; i < 8; i++) {
                const u = a + i * 1.75;
                strut(u, i % 2 ? 10.13 : 9.08, u + 1.75, i % 2 ? 9.08 : 10.13, 5.89, .14, wall);
            }
        } else if (theme === 'yard') {
            // Container gantry, cables and suspended spreader.
            for (const u of [-4, 4]) strut(x + u, 0, x + u * .35, 15, z, 1.3, accent);
            volume(x + 4, 14, z - .1, 25, 1.25, 1.8, accent);
            for (const u of [-8, 16]) strut(x + u, 15, x, 20, z, .19, dark);
            volume(x, 15.25, z, 1.1, 5, 2, accent);
            volume(x - 6.5, 12.5, z - .5, 4, 1.5, 2, dark);
            for (const u of [10, 12]) plane(x + u, 9, z - .05, .14, 5, dark);
            volume(x + 11, 8.5, z - .2, 5, .52, 1.2, accent);
        } else if (theme === 'desert') {
            volume(x, 0, z, 5, 14, 4.2, wall, -1, .48);
            volume(x, 14, 6, 5.5, .72, 5, accent);
            volume(x, 14.72, z, 3.6, 2.8, 3, top);
            volume(x, 17.52, z, 4.3, 2.5, 4, accent, -1, 2);
            for (const u of [-1, 0, 1]) plane(x + u, 15, 6.42, .46, 1.78, dark);
            for (const u of [-13, 9]) {
                strut(x + u - 1, 0, x + u, 10, 6, .52, dark);
                for (let j = -3; j <= 3; j++)
                    strut(x + u, 10, x + u + j * 1.36, 13.5 - j * j * .56, 5.95, .91, j % 2 ? 0x607d68 : 0x819768);
            }
        } else if (theme === 'modern' || night) {
            const h = night ? 25 : 14;
            volume(x, 0, z, 9, h, 6, 0xffffff, 2);
            for (let i = 0; i < 4; i++) volume(x, h - i * h / 5, 6, 10, .36, 7, night ? signal : top);
            if (night) {
                plane(x + 3.4, 5, 5.92, .46, h - 5, accent);
                plane(x - 2.8, h, 7, .21, 6, dark);
                plane(x - 2.8, h + 6, 7, .24, .49, accent);
            } else {
                for (const u of [-11, -8, 7, 11]) {
                    const h = 8 + Math.abs(u) % 4;
                    volume(x + u, 0, 6.2 + .04 * (u + 11), 3.1, h + 2, 2, u > 0 ? 0x54705f : 0x73886b, -1, 1.48);
                }
            }
        } else {
            const polar = theme === 'arctic';
            volume(x, 0, z, 4, 11.5, 3.7, wall, -1, .5);
            volume(x, 11.5, 6.08, 6.2, 2.7, 4.7, 0xffffff, 0);
            volume(x, 14.2, 5.8, 6.8, .55, 5.2, accent);
            plane(x, 12.4, 5.96, 5.8, .96, dark);
            if (polar) {
                volume(x, 14.75, z, 5.4, 2, 4, top, -1, .52);
                volume(x, 16.75, z, 4.36, 1.44, 4, wall, -1, 1.62);
            } else {
                plane(x, 14.75, z, .24, 4.4, dark);
                plane(x, 19.15, z, .3, .5, signal);
            }
            const a = x - 14;
            volume(a, 0, z, .46, 13, .46, dark);
            volume(a, 12.8, 6, 5, 2, 1.3, dark);
            for (let j = 0; j < 4; j++) plane(a + (j - 1.5) * 1.18, 13.1, 5.92, .91, 1.36, signal);
        }
    }
}

// Large buildings use the physical wall mesh, metric surface maps and printed
// sections. Keep individual cargo, moving-lane props and crates as solid models.
export function isFacade(b) {
    if (b.overhead || b.walkable || b.material === 'crate' || b.material === 'wood' ||
        b.material === 'green' || b.material === 'snow' || b.material.startsWith('lamp') ||
        /^(north|south|west|east|base_|pillar_|support|cargo_|row_|arch_jamb|duct_support|central_forge)/.test(b.id))
        return false;
    return b.h >= 2.55 && Math.max(b.w, b.d) >= 3.35;
}

// Mount a small set of orientation plates on exposed planes only. Select one
// readable approach from each end of each sector, never span two solids.
export function sectorPlates(map, faces) {
    if (!map.arenaDesign?.edition) return [];
    const walls = new Map(map.blocks.filter(isFacade).map(b => [b.id, b]));
    const best = new Map();
    for (const f of faces) {
        const b = walls.get(f.id);
        if (!b || f.axis === 1) continue;
        const k = f.u === 1 ? 0 : 2, a = f.rect[2 - k], end = f.rect[3 - k];
        const bottom = f.rect[k], high = f.rect[k + 1];
        if (end - a < 2.1 || high - bottom < 2.5 || bottom > .4) continue;
        const center = (a + end) / 2, X = f.axis === 0 ? f.plane : center;
        const Z = f.axis === 2 ? f.plane : center;
        const zone = X < -map.width * .15 ? 0 : X > map.width * .15 ? 2 : 1;
        const flank = Z < 0 ? -1 : 1;
        if (f.axis === 2 ? f.sign !== flank : f.sign * X > 0) continue;
        const key = zone * flank + flank, score = Math.min(7, end - a) -
            Math.abs(Math.abs(Z) - map.depth * .15) * .38 + (f.axis === 2 ? 1.3 : 0);
        if (best.has(key) && best.get(key).score >= score) continue;
        const h = Math.min(2.45, high - bottom - .3, (end - a) * .8);
        const y = Math.min(high - .15 - h, bottom + .55);
        const u = center - (end - a - h) * .29;
        const right = f.axis === 2 ? f.sign : -f.sign;
        const at = (x, v) => f.axis === 2 ? [u + x * right, v, f.plane + f.sign * .008] :
            [f.plane + f.sign * .008, v, u + x * right];
        best.set(key, { zone, score, id: b.id, points: [
            at(-h/2, y), at(h/2, y), at(h/2, y + h), at(-h/2, y + h)
        ] });
    }
    return [...best.values()];
}
