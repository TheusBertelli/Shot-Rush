import * as THREE from '/vendor/three.module.js';
import { compactStaticGeometry, floorRectangles } from '../engine/static-geometry.js';
import { arenaAtmosphere, floorLighting, groundContactProps } from '../engine/atmosphere.js';
import { selectProps, REBUILT_ARENAS } from './prop-models.js';
import { addPropMeshes } from './prop-render.js';
import { artBatches, artFor } from './arena-art.js';
import { makeSurface } from '../engine/textures.js';
import { exposedFaces, faceVertices, rampFaces, floorKind } from './surfaces.js';
const themes = { yard: { floor: "floor", tint: 0xfff4e5, mark: 0xd5a560 }, maze: { floor: "floor", tint: 0xffffff, mark: 0xe2bd7a }, compound: { floor: "floor", tint: 0xffffff, mark: 0xe0b576 }, forge: { floor: "asphalt", tint: 0xfff4e1, mark: 0xffaa55 }, industrial: { floor: 'floor', tint: 0xffffff, mark: 0xe2b85b }, desert: { floor: 'sand', tint: 0xffe6bb, mark: 0x947849 }, neon: { floor: 'asphalt', tint: 0xd1dce5, mark: 0x56c3cd }, arctic: { floor: 'snow', tint: 0xe6f3ff, mark: 0xf18d42 }, modern: { floor: 'stone', tint: 0xf4efe4, mark: 0x9e876c } };
// Static batches with metric UVs: no stretch from scaling unit boxes.
export function buildWorld(scene, map, profile, { legacy = false, optimize = true } = {}) {
    const group = new THREE.Group();
    scene.add(group);
    const theme = themes[map.theme] ?? themes.industrial, KINDS = [...new Set(['floor', 'deck', 'metal', floorKind(map, 0, 0), map.floorMaterial || floorKind({ ...map, floorZones: [] }, 0, 0), ...(map.floorZones || []).map(z => z.material), ...map.ramps.map(r => r.material || 'metal'), ...map.blocks.map(b => b.material), ...(map.blocks.some(b => b.material === 'crate') ? ['crateLow', 'crateTall'] : [])])];
    const rebuiltProps = legacy ? [] : selectProps(map), replaced = new Set(rebuiltProps.map(b => b.id));
    const batches = {};
    for (const k of KINDS)
        batches[k] = { position: [], uv: [], color: [] };
    function material(k) {
        const m = k.startsWith('lamp') ? new THREE.MeshStandardMaterial({ color: k === 'lampCyan' ? 0x9ce5ec : 0xffe5bb, emissive: k === 'lampCyan' ? 0x5bd7e8 : 0xffc789, emissiveIntensity: 1.5, roughness: .7 }) : new THREE.MeshStandardMaterial({ ...makeSurface(k, profile), color: theme.tint });
        m.vertexColors = true;
        if (!k.startsWith('lamp'))
            m.userData.surfaceKind = k;
        return m;
    }
    function quad(kind, points, uvs, shade = 1) {
        const b = batches[kind];
        for (const tri of [[0, 1, 2], [0, 2, 3]]) {
            const a = points[tri[0]], c = points[tri[1]], d = points[tri[2]], ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
            if (nx * nx + ny * ny + nz * nz < 1e-10)
                continue;
            for (const i of tri) {
                b.position.push(...points[i]);
                b.uv.push(...uvs[i]);
                const light = Array.isArray(shade) ? shade[i] : typeof shade === 'function' ? shade(points[i]) : shade;
                b.color.push(light, light, light);
            }
        }
    }
    const w = map.width / 2, d = map.depth / 2;
    // Ground below walls, excluding their footprint is unnecessary: no bottom faces are rendered.
    const art = arenaAtmosphere(map), underRoof = floorLighting(map, art);
    const cuts = (half, key, size) => [...new Set([-half, half, ...Array.from({ length: Math.ceil(half) }, (_, i) => -half + 2 * i).filter(x => x > -half && x < half), ...(map.floorZones || []).flatMap(b => [b[key] - b[size] / 2, b[key] + b[size] / 2]).filter(x => x > -half && x < half)])].sort((a, b) => a - b);
    const xs = cuts(w, 'x', 'w'), zs = cuts(d, 'z', 'd');
    for (const cell of floorRectangles(xs, zs, (x, z) => floorKind(map, x, z), underRoof, optimize))
        quad(cell.kind, cell.points, cell.points.map(p => [p[0] / 4, p[2] / 4]), cell.shades);
    // Painted baseboard/frieze bands share the original surface and UVs (no extra collision or z-fighting).
    const wallFaces = exposedFaces(map.blocks).flatMap(f => {
        if (f.axis === 1 || f.material === 'crate' || f.material.startsWith('lamp'))
            return [f];
        const k = f.u === 1 ? 0 : 2, lo = f.rect[k], hi = f.rect[k + 1];
        const cuts = [lo, ...[.12, .24, 3.05, 3.13].filter(y => y > lo && y < hi), hi];
        return cuts.slice(0, -1).map((y, i) => {
            const rect = [...f.rect];
            rect[k] = y;
            rect[k + 1] = cuts[i + 1];
            const mid = (y + cuts[i + 1]) / 2;
            return { ...f, rect, trim: mid < .12 ? .68 : mid < .24 ? .82 : mid > 3.05 && mid < 3.13 ? .74 : 1 };
        });
    });
    for (const f of wallFaces) {
        if (replaced.has(f.id))
            continue;
        const points = faceVertices(f);
        const k = f.material === 'crate' && f.axis !== 1 ? ((f.u === 1 ? f.base[1] - f.base[0] : f.base[3] - f.base[2]) > 1.5 ? 'crateTall' : 'crateLow') : f.axis === 1 && f.sign === 1 && f.material === 'metal' ? 'deck' : f.material;
        const tile = k === 'concrete' ? 4 : k === 'metal' ? 3 : k === 'deck' ? 2 : 1;
        const U = f.axis === 0 ? 2 : f.axis === 1 ? 0 : 0, V = f.axis === 1 ? 2 : 1;
        const u0 = U === f.u ? f.base[0] : f.base[2], u1 = U === f.u ? f.base[1] : f.base[3], v0 = V === f.v ? f.base[2] : f.base[0], v1 = V === f.v ? f.base[3] : f.base[1];
        const uv = points.map(p => k.startsWith('crate') ? [(p[U] - u0) / (u1 - u0), (p[V] - v0) / (v1 - v0)] : [p[U] / tile, p[V] / tile]);
        quad(k, points, uv, p => f.axis === 1 ? (f.sign < 0 ? .84 : 1) : (.78 + .22 * Math.min(1, p[1] / 1.8)) * (f.trim ?? 1));
    }
    for (const r of map.ramps)
        for (const f of rampFaces(r, map.blocks)) {
            const sideAxis = f.points.every(p => Math.abs(p[2] - f.points[0][2]) < 1e-7) ? 0 : 2;
            const uv = f.points.map(p => f.surface === 'deck' ? [p[0] / 2, p[2] / 2] : [p[sideAxis] / 3, p[1] / 3]);
            quad(f.kind, f.points, uv);
        }
    for (const k of KINDS) {
        const b = batches[k];
        if (!b.position.length)
            continue;
        const geo = new THREE.BufferGeometry();
        for (const [key, data, n] of [['position', b.position, 3], ['uv', b.uv, 2], ['color', b.color, 3]])
            geo.setAttribute(key, new THREE.Float32BufferAttribute(data, n));
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, material(k));
        mesh.castShadow = k !== 'floor';
        mesh.receiveShadow = true;
        mesh.name = 'static-' + k;
        group.add(mesh);
    }
    // Flat markings use a depth offset and sit outside the ground plane. No overlapping trim shells.
    const markerGeo = new THREE.PlaneGeometry(1, 1);
    const marksList = [[-map.width * .38, 0, .12, map.depth - 6], [map.width * .38, 0, .12, map.depth - 6], [0, -d + 3, map.width - 6, .14], [0, d - 3, map.width - 6, .14]]; // Short route markings set into the floor, not physical obstacles.
    for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) {
            const z = side * (d - 5 - i * 1.1);
            marksList.push([-map.width * .17, z, .28, .52], [map.width * .17, z, .28, .52]);
        }
    const dummy = new THREE.Object3D();
    dummy.rotation.x = -Math.PI / 2;
    const markingMat = new THREE.MeshStandardMaterial({ color: theme.mark, roughness: .96, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const marks = new THREE.InstancedMesh(markerGeo, markingMat, marksList.length);
    marksList.forEach(([x, z, w, d], i) => {
        dummy.position.set(x, .018, z);
        dummy.scale.set(w, d, 1);
        dummy.updateMatrix();
        marks.setMatrixAt(i, dummy.matrix);
    });
    marks.receiveShadow = true;
    group.add(marks);
    for (const [team, color] of [['blue', 0x459ebc], ['red', 0xe47751]]) {
        const sp = (map.tdmSpawns ?? map.spawns).filter(s => s.team === team);
        if (!sp.length)
            continue;
        const pads = new THREE.InstancedMesh(new THREE.RingGeometry(.65, .78, 32), new THREE.MeshStandardMaterial({ color, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), sp.length);
        dummy.scale.set(1, 1, 1);
        sp.forEach((s, i) => {
            dummy.position.set(s.x, s.y + .026, s.z);
            dummy.updateMatrix();
            pads.setMatrixAt(i, dummy.matrix);
        });
        pads.receiveShadow = true;
        group.add(pads);
    }
    // Baked soft contact shadow, visually grounding props even on Low. No depth writing.
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 32, 5, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(0,0,0,.24)');
    gradient.addColorStop(.6, 'rgba(0,0,0,.14)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    const shadowTex = new THREE.CanvasTexture(c);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    const props = groundContactProps(map);
    if (props.length) {
        const shadows = new THREE.InstancedMesh(shadowGeo, shadowMat, props.length);
        for (const [i, b] of props.entries()) {
            dummy.rotation.x = -Math.PI / 2;
            dummy.position.set(b.x, b.y + .008, b.z);
            dummy.scale.set(b.w + 1.25, b.d + 1.25, 1);
            dummy.updateMatrix();
            shadows.setMatrixAt(i, dummy.matrix);
        }
        group.add(shadows);
    }
    else {
        shadowGeo.dispose();
        shadowMat.dispose();
        shadowTex.dispose();
    }
    // Signs offset safely from the inward wall surface.
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 768;
    signCanvas.height = 192;
    const sctx = signCanvas.getContext('2d');
    sctx.fillStyle = '#263537';
    sctx.fillRect(0, 0, 768, 192);
    sctx.strokeStyle = '#' + theme.mark.toString(16).padStart(6, '0');
    sctx.lineWidth = 8;
    sctx.strokeRect(8, 8, 752, 176);
    sctx.font = 'bold 58px monospace';
    sctx.fillStyle = '#f0eee2';
    sctx.textAlign = 'center';
    sctx.fillText(map.name, 384, 87);
    sctx.font = '25px monospace';
    sctx.fillStyle = '#b3c3bd';
    sctx.fillText(artFor(map).label, 384, 134);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    signTex.anisotropy = 8;
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: .8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const signGeo = new THREE.PlaneGeometry(6, 1.5);
    for (const sign of [-1, 1]) {
        const panel = new THREE.Mesh(signGeo, signMat);
        panel.position.set(0, 2.8, sign * (d - .54));
        panel.rotation.y = sign > 0 ? Math.PI : 0;
        panel.receiveShadow = true;
        group.add(panel);
    }
    // Flush decorative signs and night light strips on the boundary surface.
    const sectorCanvas = document.createElement('canvas');
    sectorCanvas.width = 512;
    sectorCanvas.height = 128;
    const sc = sectorCanvas.getContext('2d');
    sc.fillStyle = '#20282b';
    sc.fillRect(0, 0, 512, 128);
    sc.fillStyle = '#' + theme.mark.toString(16).padStart(6, '0');
    sc.fillRect(0, 0, 12, 128);
    sc.font = 'bold 50px monospace';
    sc.textAlign = 'center';
    sc.fillText('A  /  MID  /  B', 256, 80);
    const st = new THREE.CanvasTexture(sectorCanvas);
    st.colorSpace = THREE.SRGBColorSpace;
    const sm = new THREE.MeshBasicMaterial({ map: st, polygonOffset: true, polygonOffsetFactor: -1 });
    const sectorGeo = new THREE.PlaneGeometry(5, 1.25);
    for (const side of [-1, 1]) {
        const panel = new THREE.Mesh(sectorGeo, sm);
        panel.userData.decorativeLOD = true;
        panel.position.set(side * (w - .53), 2.8, 0);
        panel.rotation.y = -side * Math.PI / 2;
        group.add(panel);
    }
    if (map.theme === 'neon') {
        const geom = new THREE.PlaneGeometry(3, .12), lightMat = new THREE.MeshBasicMaterial({ color: 0x6bd9e8 });
        const amberMat = new THREE.MeshBasicMaterial({ color: 0xffb36a });
        for (const side of [-1, 1])
            for (const zz of [-d * .30, 0, d * .30]) {
                const lamp = new THREE.Mesh(geom, side < 0 ? lightMat : amberMat);
                lamp.position.set(side * (w - .53), 3.7, zz);
                lamp.rotation.y = -side * Math.PI / 2;
                group.add(lamp);
            }
    }
    // Shared vertex-colored architectural meshes, bounded by quadrant and detail tier.
    const artMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: .08, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const backdropMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    addPropMeshes(group, rebuiltProps, map.theme, profile, map.blocks);
    for (const b of artBatches(map, { surfaceKits: legacy || !REBUILT_ARENAS.has(map.baseId ?? map.id) })) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(b.position, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(b.color, 3));
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, b.kind === 'backdrop' ? backdropMat : artMat);
        mesh.name = 'ember-art-' + b.key;
        mesh.position.set(b.x, 0, b.z);
        mesh.receiveShadow = b.kind !== 'backdrop';
        if (b.tier >= 0) {
            mesh.userData.decorativeLOD = true;
            mesh.userData.lodRadius = b.radius;
            mesh.userData.lodFactor = b.tier === 1 ? .58 : 1;
        }
        group.add(mesh);
    }
    // The static meshes do not move; lights are added later by ArenaRenderer.
    if (optimize)
        for (const mesh of group.children) {
            if (!mesh.geometry)
                continue;
            if (mesh.name.startsWith('static-') || mesh.name.startsWith('ember-prop-') || mesh.name.startsWith('ember-art-'))
                compactStaticGeometry(mesh.geometry);
            mesh.updateMatrix();
            mesh.matrixAutoUpdate = false;
        }
    return group;
}
