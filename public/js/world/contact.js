// Rectangular contact falloff, clipped to the actual supporting surface.
// The upper plane of a ramp is inclined, so it cannot hold a horizontal decal.
const epsilon = 1e-5;

export function bearing(block, blocks) {
    if (block.overhead || block.roofShade || block.material.startsWith('lamp')) return null;
    if (Math.abs(block.y) < epsilon) return block;
    return blocks.find(b => Math.abs(b.y + b.h - block.y) < epsilon &&
        Math.abs(b.x - block.x) + block.w / 2 <= b.w / 2 + epsilon &&
        Math.abs(b.z - block.z) + block.d / 2 <= b.d / 2 + epsilon) ?? null;
}

export function contactGeometry(map, solids) {
    const position = [], color = [];
    for (const b of solids) {
        const support = bearing(b, map.blocks);
        if (!support) continue;
        const floor = support === b;
        const x0 = floor ? -map.width / 2 : support.x - support.w / 2;
        const x1 = floor ? map.width / 2 : support.x + support.w / 2;
        const z0 = floor ? -map.depth / 2 : support.z - support.d / 2;
        const z1 = floor ? map.depth / 2 : support.z + support.d / 2;
        const vertex = (i, offset, opacity) => [
            Math.min(x1, Math.max(x0, b.x + (i < 2 ? -1 : 1) * (b.w / 2 + offset))),
            Math.min(z1, Math.max(z0, b.z + (i === 0 || i === 3 ? -1 : 1) * (b.d / 2 + offset))),
            opacity
        ];
        const tri = (a, c, d) => {
            if (Math.abs((c[0]-a[0])*(d[1]-a[1]) - (d[0]-a[0])*(c[1]-a[1])) < 1e-8) return;
            for (const p of [a, c, d]) {
                position.push(p[0], b.y + .001, p[1]);
                color.push(.012, .016, .023, p[2]);
            }
        };
        let prev = [0, 1, 2, 3].map(i => vertex(i, -.035, .54));
        for (const [offset, alpha] of [[.065, .21], [Math.min(.48, .19 + b.h * .075), 0]]) {
            const next = [0, 1, 2, 3].map(i => vertex(i, offset, alpha));
            for (let i = 0; i < 4; i++) {
                const j = (i + 1) % 4;
                tri(prev[i], next[i], next[j]);
                tri(prev[i], next[j], prev[j]);
            }
            prev = next;
        }
    }
    return { position, color };
}
