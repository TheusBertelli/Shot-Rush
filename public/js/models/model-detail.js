// Model LOD uses the projected height of a standing operator. The lens already
// includes ADS, and the buffer height includes pixel ratio and render scale.
import { RULES } from '../engine/movement-rules.js';

export const FULL = 0, MEDIUM = 1, DISTANT = 2;

export function modelDetail(pixels, previous = FULL) {
    if (!(pixels > 0)) return FULL;
    if (pixels < 26 || (previous === DISTANT && pixels < 31)) return DISTANT;
    if (pixels < 52 || (previous !== FULL && pixels < 60)) return MEDIUM;
    return FULL;
}

export function actorPixels(camera, height, actor) {
    if (!(height > 0) || !camera?.isPerspectiveCamera) return 0;
    const m = camera.matrixWorldInverse.elements;
    const depth = -(m[2] * actor.x + m[6] * (actor.y + RULES.height * .5) + m[10] * actor.z + m[14]);
    if (depth <= 0) return 0;
    return height * camera.projectionMatrix.elements[5] * RULES.height * .5 / depth;
}

// Simplify complete cross sections, never isolated triangles. An intermediate
// ring may be skipped only if every rail stays within tolerance of its chord.
function distanceSquared(p, a, b) {
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
    const u = p[0] - a[0], v = p[1] - a[1], w = p[2] - a[2];
    const t = Math.min(1, Math.max(0, (x * u + y * v + z * w) / (x*x + y*y + z*z || 1)));
    return (u - x*t) ** 2 + (v - y*t) ** 2 + (w - z*t) ** 2;
}

function bridge(output, source, start, rings, lo, hi, tolerance) {
    const width = rings[0].length;
    let split = -1, max = tolerance * tolerance;
    for (let k = lo + 1; k < hi; k++) {
        for (let i = 0; i < width; i++) {
            const delta = distanceSquared(rings[k][i], rings[lo][i], rings[hi][i]);
            if (delta > max) {
                split = k;
                max = delta;
            }
        }
    }
    if (split > lo) {
        bridge(output, source, start, rings, lo, split, tolerance);
        bridge(output, source, start, rings, split, hi, tolerance);
        return;
    }
    // Both builders emit [a,b,c, a,c,d] for each side. Keep the original
    // endpoint attributes, including the flat normal and the joint on each side.
    for (let i = 0; i < width; i++) {
        const a = start + (lo * width + i) * 6;
        const b = start + ((hi - 1) * width + i) * 6;
        output.push(source[a], source[b+1], source[b+2], source[a+3], source[b+4], source[a+5]);
    }
}

// Used only while compiling templates. Exact geometry compaction retains index
// order, so the templates need no extra vertex buffers, textures or draw calls.
export class DetailPlan {
    constructor() {
        this.edits = [];
    }
    mark(first, end, level) {
        if (end > first) this.edits.push({ first, end, level });
    }
    bands(first, rings) {
        if (rings.length < 3) return;
        const end = first + 6 * (rings.length - 1) * rings[0].length;
        this.edits.push({ first, end, rings, level: MEDIUM });
    }
    compile(source, level) {
        if (level === FULL) return source;
        const result = [];
        let cursor = 0;
        for (const edit of this.edits) {
            if (level < edit.level) continue;
            if (edit.first < cursor || edit.end > source.length) throw new RangeError('Invalid model detail range');
            for (; cursor < edit.first; cursor++) result.push(source[cursor]);
            if (edit.rings) {
                bridge(result, source, edit.first, edit.rings, 0, edit.rings.length - 1,
                    level === MEDIUM ? .004 : .014);
            }
            cursor = edit.end;
        }
        for (; cursor < source.length; cursor++) result.push(source[cursor]);
        return new source.constructor(result);
    }
}
