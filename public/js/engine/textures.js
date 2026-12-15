import * as THREE from '/vendor/three.module.js';
import { renderSurface } from './surface-art.js';
import { surfaceProfiles } from './surface-library.js';
export function makeSurface(kind, profile = surfaceProfiles.medium) {
    const { spec, color, height, roughness } = renderSurface(kind, profile);
    const texture = (canvas, srgb = false) => {
        if (!canvas)
            return null;
        const t = new THREE.CanvasTexture(canvas);
        if (srgb)
            t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = spec.pattern === 'crate' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        t.anisotropy = profile.aniso;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        return t;
    };
    return { map: texture(color, true), bumpMap: texture(height), roughnessMap: texture(roughness), roughness: spec.roughness, metalness: spec.metalness, bumpScale: spec.bumpScale };
}
export function makeTexture(kind) {
    const { map, bumpMap, roughnessMap } = makeSurface(kind);
    bumpMap?.dispose();
    roughnessMap?.dispose();
    return map;
}
