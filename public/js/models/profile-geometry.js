import { BufferGeometry, Color, Float32BufferAttribute } from '../../vendor/three.module.js';
import { compactStaticGeometry } from '../engine/static-geometry.js';

// Build-time only. Keep one builder per rigid pivot and finish. Coordinates are local
// to that pivot, +Y up and -Z forward. Flat normals preserve the facets at each seam.
export class ProfileGeometry {
    constructor() {
        this.positions = [];
        this.colors = [];
        this.tint = new Color();
    }

    triangle(a, b, c) {
        this.positions.push(...a, ...b, ...c);
        const { r, g, b: blue } = this.tint;
        for (let i = 0; i < 3; i++) {
            this.colors.push(r, g, blue);
        }
    }

    // Join convex cross sections in order. Both caps must face away from the solid.
    loft(color, rings) {
        const first = rings[0];
        const last = rings[rings.length - 1];
        if (rings.length < 2 || first.length < 3 || rings.some(ring => ring.length !== first.length)) {
            throw new RangeError('Perfis incompatíveis');
        }
        this.tint.set(color);
        const n = first.length;
        for (let i = 1; i < n - 1; i++) {
            this.triangle(first[0], first[i], first[i + 1]);
            this.triangle(last[0], last[i + 1], last[i]);
        }
        for (let j = 1; j < rings.length; j++) {
            const lo = rings[j - 1], hi = rings[j];
            for (let i = 0; i < n; i++) {
                const k = (i + 1) % n;
                this.triangle(lo[i], hi[i], hi[k]);
                this.triangle(lo[i], hi[k], lo[k]);
            }
        }
    }

    // Convex graphic panel. A bevel insets the front perimeter, without extra draw calls.
    panel(color, outline, offset, inset = 0) {
        const center = [0, 0, 0];
        const normal = [0, 0, 0];
        for (let i = 0; i < outline.length; i++) {
            const a = outline[i], b = outline[(i + 1) % outline.length];
            for (let j = 0; j < 3; j++) {
                center[j] += a[j] / outline.length;
                const k = (j + 1) % 3, l = (j + 2) % 3;
                normal[j] += a[k] * b[l] - a[l] * b[k];
            }
        }
        const dot = normal.reduce((sum, v, j) => sum + v * offset[j], 0);
        if (!dot || inset < 0 || inset >= 1) {
            throw new RangeError('Painel sem volume ou chanfro inválido');
        }
        const front = dot < 0 ? outline : [...outline].reverse();
        const shifted = t => front.map(p => p.map((v, j) => v + offset[j] * t));
        const rings = inset ? [
            front.map(p => p.map((v, j) => v + (center[j] - v) * inset)),
            shifted(.35),
            shifted(1)
        ] : [front, shifted(1)];
        this.loft(color, rings);
    }

    build() {
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
        geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
        geometry.computeVertexNormals();
        compactStaticGeometry(geometry);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        return geometry;
    }
}
