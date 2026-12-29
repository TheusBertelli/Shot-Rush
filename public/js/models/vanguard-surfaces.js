import { BufferAttribute, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping }
    from '../../vendor/three.module.js';
import { finish } from './arsenal-profile.js';

// The four packed bytes describe the original flat face, not its team tint.
// Roughness and metallic response are linear. Gain is in units of 1/128.
// The last byte selects a channel from the close-up tile (0 = smooth).
const cloth = [242, 0, 146, 1];
const seal = [228, 0, 101, 4];
const palm = [213, 0, 116, 4];
const ceramic = [154, 23, 143, 0];
const paint = [175, 37, 127, 2];
const frame = [156, 91, 136, 2];
const steel = [121, 154, 146, 2];
const satinSteel = [136, 132, 129, 2];
const edge = [69, 193, 160, 2];
const lens = [54, 72, 148, 0];
const timber = [189, 0, 137, 3];
const inlay = [119, 61, 140, 0];
const marker = [183, 0, 128, 0];
const recess = [221, 0, 88, 0];
const face = [222, 0, 128, 0];
const optics = new Set([0x244360, 0x5b9dba, 0x32576e, 0x40708f, 0x254a62, 0x3c7083]);
const facial = new Set([0xb67954, 0x5c342b, 0xead6bd, 0x292124]);

function recipe(hex, group, kind) {
    if (group === 'sleeve') return cloth;
    if (hex === finish.steel || hex === finish.glint || hex === 0x6c7a85) return steel;
    if (hex === finish.amber || hex === 0xf4a34e || hex === finish.honey) return inlay;
    if (hex === finish.rubber || hex === 0x171e26) return seal;
    if (hex === finish.ink || hex === 0x10171e) return recess;
    if (group === 'operator') {
        if (facial.has(hex)) return face;
        if (hex === 0x34404b || hex === 0x374450 || hex === 0x2e3945 || hex === finish.textile) return cloth;
        return hex === 0x29323c ? paint : ceramic;
    }
    if (group === 'forearm') {
        return hex === finish.graphite || hex === finish.slate ? ceramic : cloth;
    }
    if (group === 'cuff') {
        return hex === finish.graphite || hex === finish.slate ? paint : marker;
    }
    if (group === 'glove') return hex === finish.palm ? palm : hex === finish.graphite ? cloth : ceramic;
    if (hex === finish.walnut || hex === finish.grain ||
        (kind === 'rifle' && (hex === finish.ochre || hex === finish.copper || hex === 0x713c22 || hex === 0x82482c)) ||
        (kind === 'shotgun' && hex === finish.copper && group === 'action')) return timber;
    if (optics.has(hex)) return lens;
    if (hex === finish.copper || hex === finish.ochre) return inlay;
    if (kind === 'revolver' && (hex === 0x868f99 || hex === 0x687582 || hex === 0xaab6bf)) {
        return satinSteel;
    }
    if (hex === finish.pearl || hex === 0xe4eef2 || hex === 0xa6b7c3) {
        return kind === 'knife' ? edge : ceramic;
    }
    if (hex === finish.moss || hex === finish.sage) return ceramic;
    return hex === finish.graphite ? paint : frame;
}

// The source palettes are authored as sRGB and already expanded into linear
// vertex colors. Resolve them once at build time, never from a lit pixel.
export function packSurface(attributes, group, kind, roles = null) {
    const { normal, position, color } = attributes;
    const data = new Uint8Array(position.count * 4);
    const rgb = new Color();
    for (let i = 0; i < position.count; i++) {
        const role = roles && roles[i];
        let base;
        if (role === 'accent' || role === 'band') base = marker;
        else if (role === 'shirt') base = cloth;
        else if (role === 'crown' || role === 'panel' || role === 'mask') base = ceramic;
        else base = recipe(rgb.fromBufferAttribute(color, i).getHex(), group, kind);
        const offset = i * 4;
        data.set(base, offset);
        if (base === marker || base === face || base === lens) continue;

        // Fixed highlights on sloping bevels, deeper shading near seams and
        // lower edges. Rest coordinates keep the finish attached during IK.
        const nx = Math.abs(normal.getX(i)), ny = normal.getY(i), nz = Math.abs(normal.getZ(i));
        const bevel = Math.min(1, (1 - Math.max(nx, Math.abs(ny), nz)) * 4);
        const hard = base === frame || base === paint || base === ceramic || base === steel;
        const y = position.getY(i);
        const gradient = Math.max(-1, Math.min(1, y * 9));
        const lift = hard ? bevel * 17 + ny * 9 + gradient * 6 :
            base === cloth ? ny * 9 - Math.abs(gradient) * 12 : ny * 7 + gradient * 6;
        data[offset + 2] = Math.round(base[2] + lift);
        if (hard) data[offset] -= Math.round(bevel * 13);
    }
    return data;
}

export function dressGeometry(geometry, group, kind) {
    const bytes = packSurface(geometry.attributes, group, kind);
    geometry.setAttribute('afSurface', new BufferAttribute(bytes, 4));
    return geometry;
}

// One periodic linear RGBA data tile per local camera. R = twill and ripstop,
// G = brushed grain, B = cut wood, A = rubber stipple. Mipmaps average each
// pattern towards neutral as its texels become smaller than a pixel.
const size = 128;
let artwork;
function makeArtwork() {
    const data = new Uint8Array(size * size * 4);
    const wave = t => Math.sin(2 * Math.PI * t);
    const value = x => Math.max(0, Math.min(255, Math.round(128 + 127 * x)));
    for (let y = 0; y < size; y++) {
        const v = (y + .5) / size;
        const brush = .45 * wave(v * 41) + .29 * wave(v * 17) + .16 * wave(v * 27);
        for (let x = 0; x < size; x++) {
            const u = (x + .5) / size, i = (y * size + x) * 4;
            const thread = .45 * wave(21 * (u + v)) + .22 * wave(29 * (u - v));
            const grid = (x % 32 < 2 || y % 32 < 2) ? .40 : -.055;
            const bend = .17 * wave(u + .5 * wave(v)) + .06 * wave(3*u - v);
            const grain = 9*v + bend + .17 * wave(v * 3);
            const pore = Math.max(0, wave(grain)) ** 8;
            const dot = Math.max(0, wave(16*(u+v)) * wave(16*(u-v)));
            data[i] = value(thread + grid);
            // Directional finishing marks with irregular lengths and interrupted highlights.
            const speckle = Math.sin((x + 9) * 47.03 + (y + 5) * 113.13) * 953.77;
            const grit = speckle - Math.floor(speckle) - .5;
            const wear = Math.max(0, wave(43*v + .04*wave(4*u))) ** 14 * Math.max(0, wave(3*u + 7*v));
            data[i+1] = value(.54 * brush + .38 * grit + .37 * wear);
            data[i+2] = value(.22 * wave(grain * 2) + .38 * wave(3*v + bend) - .60 * (pore - .14) + .19 * grit);
            data[i+3] = value(.29 * grit + (dot - .177) * 1.04 + .10 * wave(22*u) + .05 * wave(11*u - 7*v));
        }
    }
    return data;
}

export function cameraTile() {
    artwork ??= makeArtwork();
    const tile = new DataTexture(artwork.slice(), size, size);
    tile.name = 'Vanguarda / weave, brush, grain, grip';
    tile.wrapS = tile.wrapT = RepeatWrapping;
    tile.magFilter = LinearFilter;
    tile.minFilter = LinearMipmapLinearFilter;
    tile.generateMipmaps = true;
    tile.needsUpdate = true;
    return tile;
}

const coordinates = `
    vec3 afAxis = abs(normal);
    vec2 afPlane = afAxis.x >= max(afAxis.y, afAxis.z) ? position.zy :
        (afAxis.y >= afAxis.z ? position.zx : position.xy);
    float afWood = 1.0 - min(1.0, abs(afSurface.w - 3.0));
    vAfUV = afPlane * mix(vec2(6.0, 7.0), vec2(1.65, 5.4), afWood);
`;
const grain = `
    vec4 afMask = max(vec4(0.0), 1.0 - abs(vAfFinish.w - vec4(1., 2., 3., 4.)));
    vec4 afSample = texture2D(afTile, vAfUV) * 2.0 - 1.0;
    float afDetail = dot(afMask * vec4(.22, .105, .35, .19), afSample);
    diffuseColor.rgb *= 1.0 + afDetail;
`;

// Extend the stock r160 standard shader at named chunks, preserving lights,
// fog, skinning and tone mapping. Distant actors have no additional sampler.
export function dressMaterial(material, tile = null) {
    if (tile) material.afTile = tile;
    material.customProgramCacheKey = () => tile ? 'vanguard-1j-camera' : 'vanguard-1j-world';
    material.onBeforeCompile = shader => {
        if (tile) shader.uniforms.afTile = { value: tile };
        const shared = 'varying vec4 vAfFinish;\n' + (tile ? 'varying vec2 vAfUV;\n' : '');
        shader.vertexShader = shared + 'attribute vec4 afSurface;\n' + shader.vertexShader.replace(
            '#include <color_vertex>', `#include <color_vertex>
            vAfFinish = afSurface * vec4(1.0/255.0, 1.0/255.0, 1.0/128.0, 1.0);
            ${tile ? coordinates : ''}`
        );
        shader.fragmentShader = shared + (tile ? 'uniform sampler2D afTile;\n' : '') + shader.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
                diffuseColor.rgb *= vAfFinish.z;
                ${tile ? grain : ''}`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
                roughnessFactor = ${tile ? 'clamp(vAfFinish.x - .12 * afDetail, .20, 1.0)' : 'vAfFinish.x'};`)
            .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
                metalnessFactor = vAfFinish.y;`);
    };
    return material;
}
