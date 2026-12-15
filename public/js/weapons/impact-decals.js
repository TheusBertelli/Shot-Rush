// Cosmetic only: deterministic 128px damage tiles, packed once in a shared atlas.
export const DECAL_TYPES = Object.freeze(['stone', 'metal', 'wood', 'sand', 'snow', 'target', 'laser']);
export const TILE = 128, ATLAS_COLUMNS = 4, ATLAS_ROWS = 4;
const palettes = { stone: [151, 144, 131], metal: [155, 165, 169], wood: [178, 127, 77], sand: [183, 154, 106], snow: [221, 227, 232], target: [205, 193, 165], laser: [118, 104, 89] };
const clamp = v => Math.max(0, Math.min(1, v));
export function decalType(material) {
    switch (material) {
        case 'crate':
        case 'crateLow':
        case 'crateTall':
        case 'wood':
            return 'wood';
        case 'metal':
        case 'steel':
        case 'deck':
        case 'orange':
        case 'lampWarm':
        case 'lampCyan':
            return 'metal';
        case 'sand':
        case 'green':
            return 'sand';
        case 'snow':
        case 'ice':
            return 'snow';
        case 'target':
            return 'target';
        case 'laser':
            return 'laser';
        default:
            return 'stone';
    }
}
export function decalIndex(material, variant) {
    return DECAL_TYPES.indexOf(decalType(material)) * 2 + (variant & 1);
}
export function decalDiameter(kind) {
    switch (kind) {
        case 'pistol':
        case 'smg':
            return .075;
        case 'sniper':
            return .125;
        case 'shotgun':
            return .065;
        default:
            return .10;
    }
}
export function decalPixels(type, variant = 0) {
    const data = new Uint8ClampedArray(TILE * TILE * 4), base = palettes[type] ?? palettes.stone;
    let seed = (DECAL_TYPES.indexOf(type) + 2) * 7919 + (variant + 1) * 104729;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const lobes = Array.from({ length: 11 }, () => .8 + random() * .4), cracks = Array.from({ length: type === 'stone' ? 7 : type === 'metal' ? 4 : type === 'wood' ? 8 : type === 'target' ? 5 : 0 }, (_, i) => [type === 'wood' ? (i % 2) * Math.PI + (random() - .5) * .58 : random() * Math.PI * 2, .46 + random() * .45, random() * .12]);
    const soft = type === 'sand' || type === 'snow', wood = type === 'wood';
    for (let y = 0; y < TILE; y++)
        for (let x = 0; x < TILE; x++) {
            const px = (x + .5 - TILE / 2) / (TILE / 2), py = (y + .5 - TILE / 2) / (TILE / 2), xx = px * (wood ? .70 : 1), yy = py * (wood ? 1.25 : 1), a = Math.atan2(yy, xx), r = Math.hypot(xx, yy), u = (a + Math.PI) / (Math.PI * 2) * lobes.length, i = Math.floor(u) % lobes.length;
            const jag = lobes[i] + (lobes[(i + 1) % lobes.length] - lobes[i]) * (u - Math.floor(u)), noise = random() - .5, edge = .31 * jag + .014 * Math.sin(a * 23), depth = r / edge;
            let alpha = 0, shade = 0;
            if (depth < 1) {
                alpha = soft ? .78 : 1;
                shade = soft ? .39 + .25 * depth : .075 + .15 * depth + .07 * Math.max(0, Math.sin(a)) * depth;
            }
            else if (depth < 1.38) {
                alpha = clamp((1.38 - depth) * 4) * (.88 + noise * .17);
                shade = .73 + .30 * Math.cos(a + .8) + noise * .23;
                if (soft)
                    shade = .68 + .14 * Math.cos(a + .8) + noise * .3;
            }
            else if (r < .68) {
                alpha = clamp((.68 - r) * 1.3) * (soft ? .85 : .22) * (noise + .6);
                shade = soft ? .72 : .50;
            }
            for (const [angle, length, bend] of cracks) {
                const d = Math.atan2(Math.sin(a - angle - bend * Math.sin(r * 22)), Math.cos(a - angle - bend * Math.sin(r * 22)));
                if (r > edge * .95 && r < length && Math.abs(d) * r < .012 * (1 - r / length) + .004) {
                    alpha = Math.max(alpha, .58 * (1 - r / length) + .10);
                    shade = type === 'metal' ? .85 : .27;
                }
            }
            const at = (y * TILE + x) * 4;
            for (let k = 0; k < 3; k++)
                data[at + k] = base[k] * Math.max(0, shade + noise * .08);
            data[at + 3] = 255 * clamp(alpha) * clamp((.97 - Math.hypot(px, py)) * 18);
        }
    return data;
}
let atlasCanvas;
export function impactAtlas(THREE) {
    if (!atlasCanvas) {
        const canvas = document.createElement('canvas');
        canvas.width = TILE * ATLAS_COLUMNS;
        canvas.height = TILE * ATLAS_ROWS;
        const ctx = canvas.getContext('2d');
        for (let i = 0; i < DECAL_TYPES.length * 2; i++) {
            const data = ctx.createImageData(TILE, TILE);
            data.data.set(decalPixels(DECAL_TYPES[i >> 1], i & 1));
            ctx.putImageData(data, (i % ATLAS_COLUMNS) * TILE, Math.floor(i / ATLAS_COLUMNS) * TILE);
        }
        atlasCanvas = canvas;
    }
    const atlas = new THREE.CanvasTexture(atlasCanvas);
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.generateMipmaps = false;
    atlas.minFilter = THREE.LinearFilter;
    atlas.magFilter = THREE.LinearFilter;
    return atlas;
}
// One pooled draw call. Each instance carries its atlas tile and independent fade.
export function makeDecalBatch(THREE, capacity) {
    const geometry = new THREE.PlaneGeometry(1, 1), tiles = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    tiles.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('decalTile', tiles);
    const material = new THREE.MeshBasicMaterial({ map: impactAtlas(THREE), transparent: true, depthWrite: false, alphaTest: .015, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, toneMapped: false });
    material.onBeforeCompile = shader => {
        shader.vertexShader = 'attribute vec3 decalTile; varying float decalFade;\n' + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=(vMapUv+decalTile.xy)/vec2(4.0,4.0); decalFade=decalTile.z;');
        shader.fragmentShader = 'varying float decalFade;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= decalFade;');
    };
    material.customProgramCacheKey = () => 'afterglow-decal-atlas-133';
    const batch = new THREE.InstancedMesh(geometry, material, capacity);
    return { batch, tiles };
}
