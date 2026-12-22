import * as THREE from '/vendor/three.module.js';
import { compactStaticGeometry, floorRectangles } from '../engine/static-geometry.js';
import { contactGeometry } from './contact.js';
import { arenaAtmosphere, floorLighting } from '../engine/atmosphere.js';
import { selectProps, REBUILT_ARENAS } from './prop-models.js';
import { addPropMeshes } from './prop-render.js';
import { districtAtlas, sectorPlates } from './district.js';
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
    const physicalFaces = exposedFaces(map.blocks);
    // The beveled panels of a prop do not fill its collider. Keep the
    // continuous wall behind the frame, including the rim around its corners.
    // Sector plates must still use the true unobstructed rectangles.
    const substrate = replaced.size ? exposedFaces(map.blocks.filter(b => !replaced.has(b.id))) : physicalFaces;
    const wallFaces = substrate.flatMap(f => {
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
    const marksList = [];
    // Mark the footprint of each route, leaving the center of the floor readable.
    for (const landmark of map.arenaDesign?.landmarks ?? []) {
        if (landmark.y !== 0) continue;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            marksList.push([landmark.x + sx * 1.12, landmark.z + sz * 1.45, .72, .09],
                [landmark.x + sx * 1.43, landmark.z + sz * 1.11, .1, .6]);
        }
    }
    for (const ramp of map.ramps) {
        const sign = ramp.h0 < ramp.h1 ? -1 : 1, low = sign < 0 ? ramp.z0 : ramp.z1;
        for (let i = 0; i < 3; i++) marksList.push([ramp.x, low + sign * (.28 + i * .39), ramp.w * (.86 - i * .19), .14]);
    }
    for (const side of [-1, 1]) {
        if (!map.baseDepth) marksList.push([0, side * (d - 4.8), map.width - 5, .1]);
        for (let i = 0; i < 6; i++)
            marksList.push([side * (w - 1.7), (i - 2.5) * (map.depth - 5) / 6, .09, (map.depth - 8) / 7]);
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
        if (map.baseDepth) {
            const sign = Math.sign(sp[0].z), boundary = sign * (d - map.baseDepth);
            const lane = new THREE.InstancedMesh(markerGeo, new THREE.MeshBasicMaterial({ color }), 18);
            const stripe = (i, x, z, width, length) => {
                dummy.position.set(x, .024, z);
                dummy.scale.set(width, length, 1);
                dummy.updateMatrix();
                lane.setMatrixAt(i, dummy.matrix);
            };
            stripe(0, 0, boundary, map.width - 1, .18);
            stripe(1, 0, boundary + sign * .38, map.width - 1, .06);
            for (let i = 0; i < 16; i++)
                stripe(2 + i, ((i + .5) / 16 - .5) * (map.width - 1), boundary + sign * .76, .42, .42);
            lane.name = 'spawn-boundary-' + team;
            group.add(lane);
        }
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
    // One shallow penumbra batch, including objects standing on platforms.
    const contacts = contactGeometry(map, map.blocks.filter(b => b.h >= .55 && !b.walkable &&
        !['north', 'south', 'east', 'west'].includes(b.id)));
    if (contacts.position.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(contacts.position, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(contacts.color, 4));
        const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true,
            depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
        const shadows = new THREE.Mesh(geo, mat);
        shadows.name = 'contact-shadows';
        group.add(shadows);
    }
    // Signs offset safely from the inward wall surface.
    const route = i => (map.arenaDesign?.landmarks[i]?.name?.split(' · ').at(-1) ??
        ['Oeste', 'Centro', 'Leste'][i]).toUpperCase();
    // One atlas for the two directional boards and both sector markers.
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 768;
    signCanvas.height = 768;
    const ctxSign = signCanvas.getContext('2d');
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    signTex.anisotropy = 4;
    const sm = new THREE.MeshBasicMaterial({ map: signTex, polygonOffset: true, polygonOffsetFactor: -1, toneMapped: false });
    for (let side = 0; side < 4; side++) {
        const y = side * 192, flank = side % 2, west = side === 3;
        const ink = flank && !west ? '#86c9d2' : '#edb66a';
        ctxSign.fillStyle = '#23313a';
        ctxSign.fillRect(0, y, 768, 192);
        ctxSign.fillStyle = ink;
        ctxSign.fillRect(0, y, 14, 192);
        ctxSign.fillRect(14, y + 160, 754, 5);
        ctxSign.font = 'bold 27px monospace';
        ctxSign.textAlign = 'left';
        ctxSign.fillText(artFor(map).label, 43, y + 51, 680);
        ctxSign.fillStyle = '#f3efe2';
        if (flank) {
            ctxSign.font = 'bold 78px sans-serif';
            ctxSign.fillText((west ? 'A   ' : 'B   ') + route(west ? 0 : 2), 40, y + 135, 683);
        } else {
            ctxSign.font = 'bold 46px sans-serif';
            ctxSign.fillText(side === 0 ? '← A     ↑ MEIO     B →' : '← B     ↑ MEIO     A →', 41, y + 129, 674);
        }
        const sectorGeo = new THREE.PlaneGeometry(6, 1.5);
        const uv = sectorGeo.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setY(k, (3 - side + .02 + uv.getY(k) * .96) / 4);
        const panel = new THREE.Mesh(sectorGeo, sm);
        panel.userData.decorativeLOD = true;
        panel.position.set(flank ? (side === 1 ? 1 : -1) * (w - .54) : 0, 2.72,
            flank ? 0 : (side === 0 ? -1 : 1) * (d - .54));
        panel.rotation.y = -side * Math.PI / 2;
        group.add(panel);
    }
    const plates = legacy ? [] : sectorPlates(map, physicalFaces);
    if (plates.length) {
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        for (let i = 0; i < 3; i++) {
            const x = i * 256;
            ctx.fillStyle = ['#cf8448', '#474f54', '#48798a'][i];
            ctx.fillRect(x, 0, 256, 256);
            ctx.fillStyle = '#243139';
            ctx.fillRect(x, 0, 256, 36);
            ctx.fillRect(x, 216, 256, 40);
            ctx.fillStyle = '#f7ecd5';
            ctx.textAlign = 'center';
            ctx.font = 'bold 18px monospace';
            ctx.fillText('SETOR   /   0' + (i + 1), x + 128, 25);
            ctx.font = '900 180px sans-serif';
            ctx.fillText(['A', 'M', 'B'][i], x + 128, 194, 190);
            ctx.font = 'bold 23px sans-serif';
            ctx.fillText(route(i), x + 128, 244, 228);
            for (let j = 0; j < 48; j++) {
                ctx.fillStyle = '#36251e28';
                ctx.fillRect(x + (j * 71) % 232, 40 + (j * 19) % 168, j % 15 + 1, 1);
            }
        }
        const xyz = [], uv = [];
        for (const plate of plates) for (const i of [0, 1, 2, 0, 2, 3]) {
            xyz.push(...plate.points[i]);
            uv.push((plate.zone + (i === 0 || i === 3 ? .01 : .99)) / 3, i < 2 ? .01 : .99);
        }
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
        geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geom.computeVertexNormals();
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        const board = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({
            map: tex, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
        }));
        board.name = 'static-sectors';
        board.receiveShadow = true;
        group.add(board);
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
    const district = new THREE.CanvasTexture(districtAtlas(document.createElement('canvas'), map.theme));
    district.anisotropy = 4;
    district.colorSpace = THREE.SRGBColorSpace;
    const backdropMat = new THREE.MeshBasicMaterial({ vertexColors: true, map: district, toneMapped: false });
    let usesArt = false;
    addPropMeshes(group, rebuiltProps, map.theme, profile, map.blocks);
    for (const b of artBatches(map, { surfaceKits: legacy || !REBUILT_ARENAS.has(map.baseId ?? map.id) })) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(b.position, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(b.color, 3));
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        if (b.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
        else usesArt = true;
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
    if (!usesArt) artMat.dispose();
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
