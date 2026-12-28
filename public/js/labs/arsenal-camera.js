import * as THREE from '../../vendor/three.module.js';

// Studio-only. Work with the two live, assembled models at rest. Both cameras
// use the same lens and scale so differences in size are visible in the comparison.
const equipment = new WeakMap();
const camera = new THREE.PerspectiveCamera(22, 1, .01, 10);
const point = new THREE.Vector3();
const focus = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const direction = new THREE.Vector3();
const across = new THREE.Vector3();
const vertical = new THREE.Vector3();

function measure(model) {
    const cached = equipment.get(model);
    if (cached) return cached;
    const root = model.tool ?? model.g;
    const hidden = [model.right, model.support, model.knifeHand, model.guard].filter(Boolean);
    for (const arm of model.arms ?? []) hidden.push(arm.upper, arm.lower, arm.cuff);
    model.g.updateMatrixWorld(true);
    const inverse = root.matrixWorld.clone().invert();
    const transform = new THREE.Matrix4();
    const bounds = new THREE.Box3();
    function visit(node) {
        if (!node.visible || node === model.flash || hidden.includes(node)) return;
        if (node.isMesh) {
            const pos = node.geometry.attributes.position;
            transform.multiplyMatrices(inverse, node.matrixWorld);
            for (let i = 0; i < pos.count; i++) {
                bounds.expandByPoint(point.fromBufferAttribute(pos, i).applyMatrix4(transform));
            }
        }
        for (const child of node.children) visit(child);
    }
    visit(root);
    const result = {
        root, hidden, visibility: hidden.map(node => node.visible), center: bounds.getCenter(new THREE.Vector3()),
        size: bounds.getSize(new THREE.Vector3())
    };
    equipment.set(model, result);
    return result;
}

export function drawEquipment(renderer, models, index, side, aspect, yaw, pitch) {
    const a = measure(models[0].models[index]), b = measure(models[1].models[index]);
    const { root, center, hidden, visibility } = side ? b : a;
    const length = Math.max(a.size.z, b.size.z);
    const height = Math.max(a.size.y, b.size.y);
    const radius = Math.max(a.size.x, b.size.x);
    // A high pitch can project most of the length vertically. Fit all eight
    // corners of the combined box, including perspective at the closest end.
    direction.set(-Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
    across.crossVectors(up, direction).normalize();
    vertical.crossVectors(direction, across);
    const tangent = Math.tan(camera.fov * Math.PI / 360);
    let distance = 0;
    for (let j = 0; j < 8; j++) {
        point.set(j & 1 ? radius : -radius, j & 2 ? height : -height, j & 4 ? length : -length);
        point.multiplyScalar(.5);
        const span = Math.max(Math.abs(point.dot(across)) / aspect, Math.abs(point.dot(vertical)));
        distance = Math.max(distance, point.dot(direction) + span * 1.12 / tangent);
    }
    root.updateWorldMatrix(true, false);
    focus.copy(center).applyMatrix4(root.matrixWorld);
    direction.transformDirection(root.matrixWorld);
    camera.up.copy(up).transformDirection(root.matrixWorld);
    camera.position.copy(focus).addScaledVector(direction, distance);
    camera.lookAt(focus);
    camera.far = distance + length + height + 1;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // Never detach an object from a hand or transfer ownership to a preview scene.
    for (let k = 0; k < hidden.length; k++) {
        visibility[k] = hidden[k].visible;
        hidden[k].visible = false;
    }
    try {
        renderer.render(models[side].scene, camera);
    } finally {
        for (let k = 0; k < hidden.length; k++) hidden[k].visible = visibility[k];
    }
}
