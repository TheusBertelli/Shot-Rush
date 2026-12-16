import * as THREE from '/vendor/three.module.js';
// Chamfered box with flat faces, softened edges and exact requested extents.
export function bevelBox(w, h, d, r = Math.min(w, h, d) * .13) {
    r = Math.min(r, w * .24, h * .24, d * .24);
    const x = w / 2 - r, y = h / 2 - r;
    const s = new THREE.Shape();
    s.moveTo(-x, -y);
    s.lineTo(x, -y);
    s.lineTo(x, y);
    s.lineTo(-x, y);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, steps: 1, curveSegments: 1 });
    geo.translate(0, 0, -d / 2 + r);
    return geo;
}
export function roundedLimb(w, h, d, material) {
    const m = new THREE.Mesh(bevelBox(w, h, d, Math.min(w, h, d) * .19), material);
    return m;
}
