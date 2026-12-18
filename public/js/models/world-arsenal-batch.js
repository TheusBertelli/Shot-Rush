import { packSurface, dressMaterial } from './vanguard-surfaces.js';
import * as THREE from '../../vendor/three.module.js';
import { WORLD_BINDINGS } from '../weapons/world-model.js';
import { worldArsenalForm } from './world-arsenal-forms.js';

// One CPU template per silhouette. The insert is last so hiding a shell only
// shortens the index range. Vertices on different pivots never weld together.
const mounts = ['body', 'action', 'lower', 'insert'];
let library;

function compile(kind, pivot) {
    const layers = worldArsenalForm(kind, pivot);
    const pieces = [];
    let vertices = 0;
    const lists = [[], [], []];
    const baseCounts = [0, 0, 0];
    for (const name of mounts) {
        const profile = layers[name];
        if (!profile.positions.length) continue;
        const g = profile.build(), rest = pivot[name];
        const finish = packSurface(g.attributes, name, kind);
        // Art is authored in the held pose. Remove each node's bind transform
        // once so its animated matrix can be used directly as a rigid bone.
        if (rest) {
            g.translate(-rest.x, -rest.y, -rest.z);
            if (rest.rx) g.rotateX(-rest.rx);
        }
        const { position, normal, color } = g.attributes;
        const index = g.index?.array ?? Uint16Array.from({ length: position.count }, (_, i) => i);
        pieces.push({ finish, position: position.array, normal: normal.array, color: color.array,
            offset: vertices, mount: mounts.indexOf(name), index });
        for (let level = 0; level < lists.length; level++) {
            const list = lists[level];
            for (const id of profile.detail.compile(index, level)) list.push(vertices + id);
            if (rest?.move !== 'shell') baseCounts[level] = list.length;
        }
        vertices += position.count;
    }
    const levels = lists.map((list, i) => ({ indices: Uint16Array.from(list), baseCount: baseCounts[i] }));
    return { pieces, vertices, levels, indices: levels[0].indices, baseCount: levels[0].baseCount };
}

function compileLibrary() {
    const forms = {};
    let stride = 0, maxCount = 0;
    for (const [kind, binding] of Object.entries(WORLD_BINDINGS)) {
        const form = forms[kind] = compile(kind, binding);
        stride = Math.max(stride, form.vertices);
        maxCount = Math.max(maxCount, form.indices.length);
    }
    return { forms, stride, maxCount };
}

const dynamic = (array, size) => new THREE.BufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage);

export class WorldArsenalBatch {
    constructor(scene, actors, surfaces = true) {
        library ??= compileLibrary();
        this.actors = actors;
        const n = actors.length;
        this.forms = new Array(n).fill(null);
        this.ranges = new Array(n).fill(null);
        this.counts = new Uint16Array(n);
        const capacity = n * library.stride;
        const geometry = new THREE.BufferGeometry();
        const Index = capacity < 65535 ? Uint16Array : Uint32Array;
        geometry.setIndex(dynamic(new Index(n * library.maxCount), 1));
        geometry.setDrawRange(0, 0);
        for (const key of ['position', 'normal', 'color']) {
            geometry.setAttribute(key, dynamic(new Float32Array(capacity * 3), 3));
        }
        geometry.setAttribute('skinIndex', dynamic(new Uint16Array(capacity * 4), 4));
        const weights = new Uint8Array(capacity * 4);
        for (let i = 0; i < capacity; i++) weights[i * 4] = 255;
        geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4, true));

        const bones = [];
        for (const actor of actors) {
            for (let k = 0; k < mounts.length; k++) bones.push(actor.visual.gun);
        }
        const skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));
        const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .59, metalness: .3 });
        if (surfaces) {
            geometry.setAttribute('afSurface', dynamic(new Uint8Array(capacity * 4), 4));
            dressMaterial(material);
        }
        const mesh = this.mesh = new THREE.SkinnedMesh(geometry, material);
        mesh.name = 'world-arsenal-vanguarda';
        mesh.bind(skeleton, new THREE.Matrix4());
        mesh.visible = false;
        mesh.frustumCulled = false;
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
        geometry.addEventListener('dispose', () => skeleton.dispose());
        scene.add(mesh);
    }

    // One slot per actor, sized to the largest item. No buffer is replaced when
    // switching, and no geometry uploads are needed for ordinary animation.
    equip(index, visual, form) {
        this.forms[index] = form;
        const base = index * mounts.length;
        const bones = this.mesh.skeleton.bones;
        const parts = visual.weapons[visual.kind];
        bones[base + 1] = parts.mechanism?.node ?? visual.gun;
        bones[base + 2] = parts.lower?.node ?? visual.gun;
        bones[base + 3] = parts.anchor?.node ?? visual.gun;
        const attr = this.mesh.geometry.attributes;
        for (let j = 0; j < form.pieces.length; j++) {
            const piece = form.pieces[j];
            const offset = index * library.stride + piece.offset;
            attr.position.array.set(piece.position, offset * 3);
            attr.normal.array.set(piece.normal, offset * 3);
            attr.color.array.set(piece.color, offset * 3);
            if (attr.afSurface) attr.afSurface.array.set(piece.finish, offset * 4);
            const end = offset + piece.position.length / 3;
            for (let i = offset; i < end; i++) attr.skinIndex.array[i * 4] = base + piece.mount;
        }
    }

    lowestY(visual) {
        const parts = visual.weapons[visual.kind];
        const pieces = library.forms[visual.kind].pieces;
        let low = Infinity;
        for (let i = 0; i < pieces.length; i++) {
            const piece = pieces[i], pos = piece.position;
            if (piece.mount === 3 && parts.anchor?.move === 'shell' && !visual.motion.shell) continue;
            const mount = piece.mount === 1 ? parts.mechanism : piece.mount === 2 ? parts.lower :
                piece.mount === 3 ? parts.anchor : null;
            const e = (mount?.node ?? visual.gun).matrixWorld.elements;
            for (let j = 0; j < pos.length; j += 3) {
                low = Math.min(low, e[1] * pos[j] + e[5] * pos[j+1] + e[9] * pos[j+2] + e[13]);
            }
        }
        return low;
    }

    commit(visible, levels = null) {
        const geometry = this.mesh.geometry;
        let changed = false, switched = false;
        for (let i = 0; i < visible.length; i++) {
            let count = 0;
            if (visible[i]) {
                const visual = this.actors[i].visual;
                const form = library.forms[visual.kind];
                if (form !== this.forms[i]) {
                    this.equip(i, visual, form);
                    switched = true;
                }
                const range = form.levels[levels ? levels[i] : 0];
                if (this.ranges[i] !== range) {
                    this.ranges[i] = range;
                    changed = true;
                }
                count = visual.motion.shell ? range.indices.length : range.baseCount;
            }
            if (count !== this.counts[i]) {
                this.counts[i] = count;
                changed = true;
            }
        }
        if (!changed && !switched) return;
        if (switched) {
            const attr = geometry.attributes;
            attr.position.needsUpdate = attr.normal.needsUpdate = true;
            attr.color.needsUpdate = attr.skinIndex.needsUpdate = true;
            if (attr.afSurface) attr.afSurface.needsUpdate = true;
        }
        let cursor = 0;
        for (let i = 0; i < visible.length; i++) {
            if (!this.counts[i]) continue;
            const src = this.ranges[i].indices, base = i * library.stride;
            for (let j = 0; j < this.counts[i]; j++) geometry.index.array[cursor++] = base + src[j];
        }
        if (cursor) geometry.index.needsUpdate = true;
        geometry.setDrawRange(0, cursor);
        this.mesh.visible = cursor > 0;
    }
}
