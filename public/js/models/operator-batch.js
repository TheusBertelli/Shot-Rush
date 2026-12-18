import { DetailPlan, MEDIUM, DISTANT } from './model-detail.js';
import { packSurface, dressMaterial } from './vanguard-surfaces.js';
import * as THREE from '../../vendor/three.module.js';
import { compactStaticGeometry } from '../engine/static-geometry.js';
import { ProfileGeometry } from './profile-geometry.js';
import { operatorForms } from './operator-forms.js';

// One rigid weight per vertex. Pivot identity must participate in compaction:
// identical local coordinates on a left/right pair still follow different bones.
class RigidGeometry extends ProfileGeometry {
    constructor() {
        super();
        this.pivots = [];
    }
    bindPart(index, scale) {
        for (let i = this.pivots.length * 3; i < this.positions.length; i += 3) {
            if (scale) {
                this.positions[i] *= scale[0];
                this.positions[i+1] *= scale[1];
                this.positions[i+2] *= scale[2];
            }
            this.pivots.push(index);
        }
    }
    assemble(withNormals) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
        g.setAttribute('pivot', new THREE.Float32BufferAttribute(this.pivots, 1));
        if (withNormals) g.computeVertexNormals();
        compactStaticGeometry(g);
        // Weld before computing outline normals. Split flat normals on the shaded
        // surface are intentional, but expanding them directly would tear seams.
        if (!withNormals) smoothContour(g);
        const { position, normal, pivot, color } = g.attributes;
        const indices = g.index?.array ?? Uint16Array.from({ length: position.count }, (_, i) => i);
        // Keep plain CPU arrays only. No actor, material, texture or GPU buffer is cached.
        return { position: position.array, normal: normal?.array, color: color.array, pivot: pivot.array, indices };
    }
}

// Angle weighting keeps wide caps from swallowing the normal of thin silhouettes
// (belt, wrists, rim of the helmet). Run once, prior to populating the roster.
function smoothContour(g) {
    const position = g.attributes.position;
    const normal = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const sum = new THREE.Vector3();
    const indices = g.index.array;
    for (let k = 0; k < indices.length; k += 3) {
        for (let j = 0; j < 3; j++) {
            const i = indices[k + j];
            a.fromBufferAttribute(position, i);
            b.fromBufferAttribute(position, indices[k + (j+1)%3]).sub(a);
            c.fromBufferAttribute(position, indices[k + (j+2)%3]).sub(a);
            const angle = b.angleTo(c);
            sum.fromBufferAttribute(normal, i).addScaledVector(b.cross(c).normalize(), angle);
            normal.setXYZ(i, sum.x, sum.y, sum.z);
        }
    }
    g.setAttribute('normal', normal);
    g.normalizeNormals();
}

class OperatorSurface extends RigidGeometry {
    constructor(edge, accent) {
        super();
        this.detail = new DetailPlan();
        this.edge = edge;
        this.accent = accent;
    }
    trace(rings) {
        this.edge.loft(this.accent, rings);
    }
    // Extruded details also participate in the silhouette. Flat decals never do.
    loft(color, rings) {
        super.loft(color, rings);
        this.trace(rings);
    }
}

// A negative red channel tags a palette slot during construction only. This
// prevents an accent and a fixed fabric with the same RGB from being welded.
const roles = ['accent', 'shirt', 'crown', 'mask', 'panel', 'band'];
function compileForms() {
    const slots = Object.fromEntries(roles.map((key, i) => [key, new THREE.Color(-1-i, 0, 0)]));
    const edge = new RigidGeometry(), body = new OperatorSurface(edge, slots.accent), selectors = [];
    operatorForms(slots, (select, shape, scale) => {
        const index = selectors.push(select) - 1;
        shape(body);
        body.bindPart(index, scale);
        edge.bindPart(index, scale);
    });
    const surface = body.assemble(true);
    surface.levels = [surface.indices, body.detail.compile(surface.indices, MEDIUM),
        body.detail.compile(surface.indices, DISTANT)];
    const attributes = {};
    for (const key of ['position', 'normal', 'color']) {
        attributes[key] = new THREE.BufferAttribute(surface[key], 3);
    }
    // Resolve semantic slots before inserting actual team and FFA colors.
    const semantic = Array.from(surface.pivot, (_, i) => roles[-1 - surface.color[3 * i]]);
    surface.finish = packSurface(attributes, 'operator', null, semantic);
    return { body: surface, edge: edge.assemble(false), selectors };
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

// Copy precomputed index ranges only when membership or detail changes.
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
        this.profile = profile;
        this.active = new Uint8Array(actors.length);
        for (let i = 0; i < this.active.length; i++)
            this.indices.push(geometry.index.array.slice(i * profile.indices.length, (i+1) * profile.indices.length));
    }
    update(visible, flag, levels = null) {
        let changed = false;
        for (let i = 0; i < visible.length; i++) {
            const next = (visible[i] & flag) ? 1 + (levels ? levels[i] : 0) : 0;
            if (this.active[i] !== next) {
                this.active[i] = next;
                changed = true;
            }
        }
        if (!changed) return;
        const g = this.mesh.geometry;
        let offset = 0;
        for (let i = 0; i < visible.length; i++) {
            const level = this.active[i] - 1;
            if (level < 0) continue;
            if (level === 0) {
                g.index.array.set(this.indices[i], offset);
                offset += this.indices[i].length;
            } else {
                const indices = this.profile.levels[level];
                const base = i * this.profile.pivot.length;
                for (let k = 0; k < indices.length; k++) g.index.array[offset++] = base + indices[k];
            }
        }
        g.setDrawRange(0, offset);
        this.mesh.visible = offset > 0;
        if (offset) g.index.needsUpdate = true;
    }
}

// Use the active viewport, including split-screen labs and scaled render targets.
// Offset after skinning so the stroke stays attached even while a limb turns.
function attachOutline(mesh) {
    const viewport = new THREE.Vector4(), pixel = { value: new THREE.Vector2() };
    mesh.onBeforeRender = renderer => {
        renderer.getCurrentViewport(viewport);
        pixel.value.set(2 / Math.max(1, viewport.z), 2 / Math.max(1, viewport.w));
    };
    mesh.material.onBeforeCompile = shader => {
        shader.uniforms.outlinePixel = pixel;
        shader.vertexShader = 'uniform vec2 outlinePixel;\n' + shader.vertexShader.replace(
            '#include <project_vertex>', `#include <project_vertex>
            vec3 n = normalize(normalMatrix * objectNormal);
            vec2 direction = n.xy + mvPosition.xy * n.z / max(.01, gl_Position.w);
            float pixels = mix(2.15, 1.28, smoothstep(3.0, 17.0, gl_Position.w));
            gl_Position.xy += direction / max(.4, length(direction)) * pixels * outlinePixel * gl_Position.w;
            // Move the stroke behind nearby surfaces without pulling any edge through cover.
            vec4 behind = projectionMatrix * vec4(mvPosition.xyz - vec3(0., 0., .26), 1.);
            gl_Position.z = behind.z * gl_Position.w / max(.001, behind.w);`
        );
    };
}

export class OperatorBatch {
    constructor(scene, actors, surfaces = true) {
        template ??= compileForms();
        const joints = [];
        this.visible = new Uint8Array(actors.length);
        this.levels = new Uint8Array(actors.length);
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
        if (surfaces) {
            const mesh = this.body.mesh;
            const finish = template.body.finish;
            const bytes = new Uint8Array(finish.length * actors.length);
            for (let i = 0; i < actors.length; i++) bytes.set(finish, i * finish.length);
            mesh.geometry.setAttribute('afSurface', new THREE.BufferAttribute(bytes, 4));
            dressMaterial(mesh.material);
        }
        attachOutline(this.outline.mesh);
        this.body.mesh.geometry.addEventListener('dispose', () => skeleton.dispose());
    }
    // At most half a second per elimination. Read the rigid bones directly,
    // without skinning a cloned mesh or allocating a temporary vertex.
    lowestY(index) {
        const { position, pivot } = template.body;
        const bones = this.body.mesh.skeleton.bones;
        const first = template.selectors.length * index;
        let low = Infinity;
        for (let i = 0, j = 0; i < pivot.length; i++, j += 3) {
            const e = bones[first + pivot[i]].matrixWorld.elements;
            low = Math.min(low, e[1] * position[j] + e[5] * position[j+1] + e[9] * position[j+2] + e[13]);
        }
        return low;
    }

    commit(glowMode) {
        this.body.update(this.visible, 1, this.levels);
        this.outline.update(this.visible, 2);
        this.outline.mesh.material.color.setScalar(glowMode === 'full' ? 1.08 : glowMode === 'local' ? .93 : .84);
    }
}
