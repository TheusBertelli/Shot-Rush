// Graphics-only setting. Do not confuse with weapon dispersion bloom.
export function bloomMode(value) {
    return value === true ? 'local' : value === 'local' || value === 'full' ? value : 'off';
}
export const BLOOM_STAGES = Object.freeze(['scene', 'extract', 'blurHorizontal', 'blurVertical', 'composite']);
// A small shared radial texture per owning scene, created only when needed.
// Sprites retain normal depth testing and do not write depth or light the scene.
export function glowTexture(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d'), g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.85)');
    g.addColorStop(.23, 'rgba(255,255,255,.36)');
    g.addColorStop(.55, 'rgba(255,255,255,.10)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
}
export function glowSprite(THREE, texture, color) {
    const material = new THREE.SpriteMaterial({ map: texture, color, transparent: true, opacity: 0, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const sprite = new THREE.Sprite(material);
    sprite.visible = false;
    return sprite;
}
