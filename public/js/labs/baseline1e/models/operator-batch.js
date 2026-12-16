import * as THREE from '../../../../vendor/three.module.js';
import { compactStaticGeometry } from '../../../engine/static-geometry.js';
import { ProfileGeometry } from '../../../models/profile-geometry.js';
import { operatorForms } from './operator-forms.js';

// One rigid weight per vertex. Pivot identity must participate in compaction:
// identical local coordinates on a left/right pair still follow different bones.
class RigidGeometry extends ProfileGeometry {
    constructor() {
        super();
        this.pivots = [];
    }
    bindPart(index) {
        while (this.pivots.length * 3 < this.positions.length) this.pivots.push(index);
    }
    assemble(withNormals) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
        g.setAttribute('pivot', new THREE.Float32BufferAttribute(this.pivots, 1));
        if (withNormals) g.computeVertexNormals();
        compactStaticGeometry(g);
        const { position, normal, pivot, color } = g.attributes;
        const indices = g.index?.array ?? Uint16Array.from({ length: position.count }, (_, i) => i);
        // Keep plain CPU arrays only. No actor, material, texture or GPU buffer is cached.
        return { position: position.array, normal: normal?.array, color: color.array, pivot: pivot.array, indices };
    }
}

// A negative red channel tags a palette slot during construction only. This
// prevents an accent and a fixed fabric with the same RGB from being welded.
const roles = ['accent', 'shirt', 'crown', 'mask', 'panel', 'band'];
function compileForms() {
    const slots = Object.fromEntries(roles.map((key, i) => [key, new THREE.Color(-1-i, 0, 0)]));
    const body = new RigidGeometry(), edge = new RigidGeometry(), selectors = [];
    operatorForms(slots, (select, shape) => {
        const index = selectors.push(select) - 1;
        shape(body, edge);
        body.bindPart(index);
        edge.bindPart(index);
    });
    return { body: body.assemble(true), edge: edge.assemble(false), selectors };
}
let template;

function rosterGeometry(form, actors) {
    const g = new THREE.BufferGeometry();
    const vertices = form.pivot.length, n = actors.length * vertices;
    const indices = n < 65535 ? new Uint16Array(form.indices.length * actors.length) :
        new Uint32Array(form.indices.length * actors.length);
    const positions = new Float32Array(n * 3), colors = new Float32Array(n * 3);
    const normals = form.normal && new Float32Array(n * 3);
    const joints = new Uint16Array(n * 4), weights = new Uint8Array(n * 4);
    const palette = roles.map(() => new THREE.Color());
    for (let i = 0; i < actors.length; i++) {
        for (let k = 0; k < roles.length; k++)
            palette[k].set(actors[i].visual.palette[roles[k]]);
        const offset = i * vertices;
        positions.set(form.position, offset * 3);
        colors.set(form.color, offset * 3);
        if (normals) normals.set(form.normal, offset * 3);
        for (let j = 0; j < vertices; j++) {
            const marker = form.color[j * 3];
            if (marker < 0) palette[-1-marker].toArray(colors, (offset + j) * 3);
            joints[(offset+j)*4] = i * template.selectors.length + form.pivot[j];
            weights[(offset+j)*4] = 255;
        }
        for (let j = 0; j < form.indices.length; j++)
            indices[i * form.indices.length + j] = offset + form.indices[j];
    }
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (normals) g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4, true));
    g.setIndex(new THREE.BufferAttribute(indices, 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    return g;
}

// Copy precomputed index ranges only when membership of a visible set changes.
// The vertex buffers, skin indices, palette and scene graph stay fixed for this roster.
class Layer {
    constructor(scene, actors, profile, material, skeleton, outline) {
        const geometry = rosterGeometry(profile, actors);
        const mesh = this.mesh = new THREE.SkinnedMesh(geometry, material);
        mesh.name = outline ? 'operator-outline' : 'operator-vanguarda';
        mesh.bind(skeleton, new THREE.Matrix4());
        mesh.frustumCulled = false;
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
        mesh.visible = false;
        mesh.renderOrder = outline ? 2 : 0;
        scene.add(mesh);
        this.indices = [];
        this.active = new Uint8Array(actors.length);
        for (let i = 0; i < this.active.length; i++)
            this.indices.push(geometry.index.array.slice(i * profile.indices.length, (i+1) * profile.indices.length));
    }
    update(visible, flag) {
        let changed = false;
        for (let i = 0; i < visible.length; i++) {
            const next = visible[i] & flag;
            if (this.active[i] !== next) {
                this.active[i] = next;
                changed = true;
            }
        }
        if (!changed) return;
        const g = this.mesh.geometry;
        let offset = 0;
        for (let i = 0; i < visible.length; i++) {
            if (this.active[i]) {
                g.index.array.set(this.indices[i], offset);
                offset += this.indices[i].length;
            }
        }
        g.setDrawRange(0, offset);
        this.mesh.visible = offset > 0;
        if (offset) g.index.needsUpdate = true;
    }
}

export class OperatorBatch {
    constructor(scene, actors) {
        template ??= compileForms();
        const joints = [];
        this.visible = new Uint8Array(actors.length);
        for (const actor of actors)
            for (const select of template.selectors)
                joints.push(select(actor.visual));
        // Local vertices are already relative to each animated pivot. No inverse
        // rest pose is needed. Three updates one bone texture for both layers.
        const skeleton = new THREE.Skeleton(joints, joints.map(() => new THREE.Matrix4()));
        this.body = new Layer(scene, actors, template.body, new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: .86, metalness: .045
        }), skeleton, false);
        this.outline = new Layer(scene, actors, template.edge, new THREE.MeshBasicMaterial({
            vertexColors: true, side: THREE.BackSide, depthWrite: false, toneMapped: false
        }), skeleton, true);
        this.body.mesh.geometry.addEventListener('dispose', () => skeleton.dispose());
    }
    commit(glowMode) {
        this.body.update(this.visible, 1);
        this.outline.update(this.visible, 2);
        this.outline.mesh.material.color.setScalar(glowMode === 'full' ? 1.8 : glowMode === 'local' ? 1.16 : 1);
    }
}
