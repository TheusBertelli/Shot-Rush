// Cosmetic surface response only. Never used for raycasts or damage.
const wood = new Set(['crate', 'wood']), metal = new Set(['metal', 'deck', 'orange', 'steel', 'blue', 'red', 'lampWarm', 'lampCyan']);
const STYLES = Object.freeze({ wood: Object.freeze({ kind: 'splinter', color: 0xc19a68, size: 1.35, life: .22, speed: 2.4, puff: 0xc4a17a, puffAlpha: .12 }), metal: Object.freeze({ kind: 'spark', color: 0xffe2ab, size: .85, life: .16, speed: 3.6, puff: 0x929da2, puffAlpha: .045 }), stone: Object.freeze({ kind: 'chip', color: 0xb2aaa1, size: 1.15, life: .19, speed: 2.2, puff: 0xaaa49b, puffAlpha: .13 }), sand: Object.freeze({ kind: 'powder', color: 0xd9b77c, size: 1.05, life: .24, speed: 1.8, puff: 0xcbb08a, puffAlpha: .16 }), snow: Object.freeze({ kind: 'powder', color: 0xdcecf5, size: 1.15, life: .22, speed: 1.7, puff: 0xd5e5ee, puffAlpha: .14 }), target: Object.freeze({ kind: 'spark', color: 0xffc675, size: 1, life: .16, speed: 2 }) });
export function impactStyle(hit) {
    return STYLES[hit.world ? (wood.has(hit.material) ? 'wood' : metal.has(hit.material) ? 'metal' : ['sand', 'sandstone'].includes(hit.material) ? 'sand' : ['snow', 'ice'].includes(hit.material) ? 'snow' : 'stone') : 'target'];
}
export function impactNormal(normal, direction) {
    const n = normal ?? direction?.map(v => -v) ?? [0, 1, 0];
    const length = Math.hypot(...n);
    return Number.isFinite(length) && length > 1e-6 ? n.map(v => v / length) : [0, 1, 0];
}
