// Painted once when the map panorama is created. Sample in world space so
// the seam and the zenith are continuous, including a light crossing U=0.
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);
function weather(theme) {
    const field = new Float32Array(128 * 128);
    let state = 197;
    for (const c of theme) state = (Math.imul(state, 31) + c.charCodeAt(0)) >>> 0;
    for (let i = 0; i < field.length; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        field[i] = state / 4294967296;
    }
    return (x, z) => {
        const i = Math.floor(x), j = Math.floor(z);
        const a = smooth(x - i), b = smooth(z - j);
        const u = i & 127, v = (i + 1) & 127, m = (j & 127) << 7, n = ((j + 1) & 127) << 7;
        return (field[m+u] * (1-a) + field[m+v] * a) * (1-b) +
            (field[n+u] * (1-a) + field[n+v] * a) * b;
    };
}

export function cloudPanorama(ctx, w, h, profile) {
    const { theme, night, position } = profile;
    const noise = weather(theme);
    const rows = Math.ceil(h / 2), image = ctx.getImageData(0, 0, w, rows), pixels = image.data;
    const length = Math.hypot(...position);
    const lx = position[0] / length, ly = position[1] / length, lz = position[2] / length;
    const polar = theme === 'arctic', dry = theme === 'desert';
    const threshold = dry ? .61 : polar ? .46 : night ? .56 : .515;
    const radius = night ? .051 : .038;
    const edge = Math.PI / h, disc = 1 - Math.cos(radius), softness = radius * edge;
    const dx = new Float32Array(w), dz = new Float32Array(w);
    for (let x = 0; x < w; x++) {
        const angle = 2 * Math.PI * ((x + .5) / w - .5);
        dx[x] = Math.cos(angle);
        dz[x] = Math.sin(angle);
    }
    for (let y = 0; y < rows; y++) {
        const angle = Math.PI * (y + .5) / h, altitude = Math.cos(angle), span = Math.sin(angle);
        const scale = span * 3.5 / (altitude + .095);
        const fade = smooth(clamp((altitude - .04) * 4.5));
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const distance = Math.max(0, 1 - (lx * dx[x] + lz * dz[x]) * span - ly * altitude);
            const u = dx[x] * scale + 17.3, v = dz[x] * scale * (dry ? 1.95 : 1.23) + 38.5;
            const base = noise(u, v);
            const billow = .52 * base + .26 * noise(u*2.15, v*2.15) +
                .14 * noise(u*4.4, v*4.4) + .08 * noise(u*9.3, v*9.3);
            const coverage = smooth(clamp((billow - threshold) * 7 + .24)) * fade;
            const cloud = coverage * (night ? .51 : .89) * smooth(clamp(distance * 144));
            // Sun-facing edges catch light. Denser centers have a cooler base.
            const rim = clamp(.54 + (base - noise(u + lx*.35, v + lz*.35)) * 2.4 -
                (billow - .59) * 1.8 + .018 / (distance + .04));
            const light = night ? 42 + 55 * rim : 164 + 88 * rim;
            const star = night && noise(x, y) > .996 && noise(x*.081, y*.083) > .51 ?
                (1 - coverage) * span * fade * 141 : 0;
            const core = smooth(clamp((disc + softness - distance) / (2 * softness)));
            const detail = night && core ? 31 * noise(u*11, v*11) + 12 * distance / disc : 0;
            const glow = (night ? 21 : 43) / (1 + distance * 198);
            const r = pixels[i] + (light - pixels[i]) * cloud + glow + star;
            const g = pixels[i+1] + (light + (night ? 16 : 4) - pixels[i+1]) * cloud + glow*.79 + star;
            const b = pixels[i+2] + (light + (night ? 37 : 12 - rim*17) - pixels[i+2]) * cloud + glow*.56 + star;
            pixels[i]   = r + ((night ? 242 - detail : 255) - r) * core;
            pixels[i+1] = g + ((night ? 254 - detail : 255) - g) * core;
            pixels[i+2] = b + ((night ? 270 - detail*.55 : 246) - b) * core;
        }
    }
    ctx.putImageData(image, 0, 0);
}
