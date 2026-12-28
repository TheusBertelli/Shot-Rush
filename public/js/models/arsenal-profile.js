import { ProfileGeometry } from './profile-geometry.js';
import { VANGUARD_SURFACE } from './contract.js';

// Local art coordinates. +Z faces the player. Sections run from the back to the front.
// A complete strip can change color at a seam without overlapping two closed solids.
export const finish = Object.freeze({
    ...VANGUARD_SURFACE,
    ink: 0x0c1015, gunmetal: 0x303940, glint: 0x81888a, pearl: 0xb9c3c6,
    honey: 0xe7a75e, copper: 0x934d32, walnut: 0x583126, grain: 0x935031,
    ochre: 0xb98251, moss: 0x4f5844, sage: 0x848871, ice: 0x7dd6e3
});

const octagon = [
    [-.68, -1], [.68, -1], [1, -.60], [1, .57],
    [.61, 1], [-.61, 1], [-1, .57], [-1, -.60]
];
const rectangle = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const round = Array.from({ length: 12 }, (_, i) => {
    const a = (i + .5) * Math.PI / 6;
    return [Math.cos(a), Math.sin(a)];
});

function polygon(g, points, color, flip = false) {
    g.tint.set(color);
    for (let i = 2; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        g.triangle(points[0], flip ? b : a, flip ? a : b);
    }
}

// Each band has one body color or a pair [body, upper bevel]. The outline is convex.
function bands(g, rings, colors, caps = true) {
    const tone = (k, edge) => {
        const c = colors[k];
        if (!Array.isArray(c)) return c;
        return edge === 3 || edge === 5 ? c[1] : c[0];
    };
    if (caps) polygon(g, rings[0], tone(0, -1));
    g.detail?.bands(g.positions.length / 3, rings);
    for (let k = 1; k < rings.length; k++) {
        const a = rings[k - 1], b = rings[k];
        for (let i = 0; i < a.length; i++) {
            const j = (i + 1) % a.length;
            g.tint.set(tone(k - 1, i));
            g.triangle(a[i], b[i], b[j]);
            g.triangle(a[i], b[j], a[j]);
        }
    }
    if (caps) polygon(g, rings.at(-1), tone(colors.length - 1, -1), true);
}

// Lateral envelopes for the two rigs, applied to every fitted component
// before flat normals and LOD buffers are built. Keep Z, sights and tips fixed.
const widths = {
    m4a1: [.83, .8], revolver: [.86, .82], smg: [.755, .72], pistol: [.71, .72], sniper: [.91, .87], lmg: [.86, .84],
    launcher: [.96, .94], shotgun: [.78, .76], rifle: [.78, .77], laser: [.87, .96], knife: [.89, .85]
};
export function profileWidth(kind, world) {
    return widths[kind][world ? 1 : 0];
}

export class ArsenalProfile extends ProfileGeometry {
    fit(kind, world = false) {
        const width = profileWidth(kind, world);
        for (let k = 0; k < this.positions.length; k += 3)
            this.positions[k] *= width;
    }

    // [z, half width, bottom, top, optional x] in the animated parent's space.
    shell(rows, colors, outline = octagon) {
        const rings = rows.map(([z, w, low, high, x = 0]) =>
            outline.map(([u, v]) => [x + w * u, (low + high + (high - low) * v) / 2, z]));
        bands(this, rings, colors);
    }

    // [y, half width, rear z, front z, optional x] from top to bottom.
    drop(rows, colors) {
        const rings = rows.map(([y, w, back, front, x = 0]) =>
            octagon.map(([u, v]) => [x + w * u, y, (back + front - (back - front) * v) / 2]));
        bands(this, rings, colors);
    }

    // A single strip with different outlines along its length. No internal disks.
    drum(y, rows, colors, x = 0) {
        const rings = rows.map(([z, r]) => round.map(([u, v]) => [x + u * r, y + v * r, z]));
        bands(this, rings, colors);
    }

    block(color, x, y, z, width, height, depth) {
        const a = y - height / 2, b = y + height / 2;
        this.shell([[z + depth / 2, width / 2, a, b, x], [z - depth / 2, width / 2, a, b, x]],
            [color], rectangle);
    }

    // Chamfered inlay on an existing face. Its hidden back is never drawn.
    inlay(points, axis, raise, color, rim = finish.ink, inset = .12) {
        let winding = 0;
        const u = (axis + 1) % 3, v = (axis + 2) % 3;
        const center = [0, 0, 0];
        for (let i = 0; i < points.length; i++) {
            const a = points[i], b = points[(i + 1) % points.length];
            winding += a[u] * b[v] - b[u] * a[v];
            center[u] += a[u] / points.length;
            center[v] += a[v] / points.length;
        }
        if (winding * raise < 0) points.reverse();
        const top = points.map(p => p.map((value, i) =>
            i === axis ? value + raise : value + (center[i] - value) * inset));
        bands(this, [top, points], [rim], false);
        polygon(this, top, color);
    }

    sides(width, outline, color, rim, height = .003, inset) {
        for (const s of [-1, 1]) {
            this.inlay(outline.map(([z, y]) => [s * width, y, z]), 0, s * height, color, rim, inset);
        }
    }

    top(y, outline, color, rim, height = .003, inset) {
        this.inlay(outline.map(([x, z]) => [x, y, z]), 1, height, color, rim, inset);
    }

    back(z, outline, color, rim, height = .003, inset) {
        this.inlay(outline.map(([x, y]) => [x, y, z]), 2, height, color, rim, inset);
    }
}
