import * as THREE from '/vendor/three.module.js';
import { propBatches } from './prop-models.js';
import { makeSurface } from '../engine/textures.js';
export function addPropMeshes(group, blocks, theme, profile, allBlocks = blocks) {
    for (const b of propBatches(blocks, theme, allBlocks, true)) {
        const geo = new THREE.BufferGeometry();
        for (const [k, v, n] of [['position', b.position, 3], ['color', b.color, 3], ['uv', b.uv, 2]])
            geo.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        const kind = { wood: 'propWood', metal: 'propMetal', stone: 'propStone' }[b.kind];
        const mat = kind ? new THREE.MeshStandardMaterial({ ...makeSurface(kind, profile), vertexColors: true }) : new THREE.MeshBasicMaterial({ vertexColors: true });
        if (kind)
            mat.userData.surfaceKind = kind;
        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = 'ember-prop-' + b.kind;
        mesh.castShadow = !!kind;
        mesh.receiveShadow = !!kind;
        group.add(mesh);
    }
}
