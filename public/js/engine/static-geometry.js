// Build-time only. Exact Float32 tuple equality, including flat normals, UV seams
// and vertex colors. No tolerance welding, smoothing, quantization or triangle reordering.
export function compactStaticGeometry(geo) {
    if (geo.index || geo.morphAttributes && Object.keys(geo.morphAttributes).length || geo.groups?.length)
        return false;
    const entries = Object.entries(geo.attributes), count = geo.attributes.position?.count;
    if (!count || !entries.every(([, a]) => a.array instanceof Float32Array && a.count === count && !a.isInterleavedBufferAttribute))
        return false;
    const bits = entries.map(([, a]) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length));
    // Hash table of unique vertex indices + 1. Collisions are resolved by exact bit comparison.
    const sizes = entries.map(([, a]) => a.itemSize), source = new Uint32Array(count), indices = new Uint32Array(count);
    let capacity = 1;
    while (capacity < count * 2)
        capacity *= 2;
    const slots = new Uint32Array(capacity), mask = capacity - 1;
    let unique = 0;
    for (let i = 0; i < count; i++) {
        let h = 2166136261;
        for (let k = 0; k < bits.length; k++) {
            const n = sizes[k], base = i * n, b = bits[k];
            for (let j = 0; j < n; j++)
                h = Math.imul(h ^ b[base + j], 16777619);
        }
        h ^= h >>> 16;
        h = Math.imul(h, 0x85ebca6b);
        h ^= h >>> 13;
        let slot = h & mask;
        while (slots[slot]) {
            const index = slots[slot] - 1, other = source[index];
            let equal = true;
            outer: for (let k = 0; k < bits.length; k++) {
                const n = sizes[k], b = bits[k], a = i * n, c = other * n;
                for (let j = 0; j < n; j++)
                    if (b[a + j] !== b[c + j]) {
                        equal = false;
                        break outer;
                    }
            }
            if (equal)
                break;
            slot = (slot + 1) & mask;
        }
        if (!slots[slot]) {
            source[unique] = i;
            slots[slot] = ++unique;
        }
        indices[i] = slots[slot] - 1;
    }
    const stride = sizes.reduce((n, a) => n + a * 4, 0), indexBytes = unique <= 65535 ? 2 : 4;
    if (unique * stride + count * indexBytes >= count * stride)
        return false;
    for (const [name, a] of entries) {
        const n = a.itemSize, data = new Float32Array(unique * n);
        for (let i = 0; i < unique; i++) {
            const from = source[i] * n, to = i * n;
            for (let j = 0; j < n; j++)
                data[to + j] = a.array[from + j];
        }
        geo.setAttribute(name, new a.constructor(data, n, a.normalized));
    }
    geo.setIndex(Array.from(indices)); // Three chooses Uint16/Uint32 from max index.
    return true;
}
// Merge only flat, identically shaded adjacent cells with identical material.
// Nonuniform cells retain their exact original two triangles and diagonal.
export function floorRectangles(xs, zs, kindAt, shadeAt, merge = true) {
    const nx = xs.length - 1, nz = zs.length - 1, shades = xs.map(x => zs.map(z => shadeAt([x, 0, z]))), cells = [];
    for (let i = 0; i < nx; i++) {
        cells[i] = [];
        for (let j = 0; j < nz; j++) {
            const a = shades[i][j], b = shades[i][j + 1], c = shades[i + 1][j + 1], d = shades[i + 1][j];
            cells[i][j] = { kind: kindAt((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2), shades: [a, b, c, d], flat: a === b && a === c && a === d, used: false };
        }
    }
    const out = [];
    for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
            const cell = cells[i][j];
            if (cell.used)
                continue;
            let I = i + 1, J = j + 1;
            if (merge && cell.flat) {
                const same = (x, z) => {
                    const c = cells[x][z];
                    return !c.used && c.flat && c.kind === cell.kind && c.shades[0] === cell.shades[0];
                };
                while (J < nz && same(i, J))
                    J++;
                outer: while (I < nx) {
                    for (let z = j; z < J; z++)
                        if (!same(I, z))
                            break outer;
                    I++;
                }
            }
            for (let x = i; x < I; x++)
                for (let z = j; z < J; z++)
                    cells[x][z].used = true;
            out.push({ kind: cell.kind, points: [[xs[i], 0, zs[j]], [xs[i], 0, zs[J]], [xs[I], 0, zs[J]], [xs[I], 0, zs[j]]], shades: cell.shades });
        }
    return out;
}
export function geometryFootprint(geometries) {
    let geometryBytes = 0, vertices = 0, triangles = 0, indexed = 0;
    for (const g of geometries) {
        for (const a of Object.values(g.attributes ?? {}))
            geometryBytes += a.array?.byteLength ?? 0;
        vertices += g.attributes?.position?.count ?? 0;
        triangles += (g.index?.count ?? g.attributes?.position?.count ?? 0) / 3;
        if (g.index) {
            indexed++;
            geometryBytes += g.index.array.byteLength;
        }
    }
    return { geometryBytes, vertices, triangles, indexed };
}
