// Ember Tactical: authored procedural materials; no downloaded assets.
// Color values are sRGB. Height and roughness are linear data, not colors.
export const surfaceProfiles = Object.freeze({
    low: Object.freeze({ aniso: 2, bump: 0, textureSize: 256, reliefSize: 0, roughnessSize: 0 }),
    medium: Object.freeze({ aniso: 4, bump: .45, textureSize: 512, reliefSize: 256, roughnessSize: 0 }),
    high: Object.freeze({ aniso: 8, bump: .75, textureSize: 1024, reliefSize: 512, roughnessSize: 256 }),
    ultra: Object.freeze({ aniso: 12, bump: 1, textureSize: 1024, reliefSize: 512, roughnessSize: 512 })
});
const definitions = {
    propWood: ['#e1d9cb', '#a99b86', '#f4eee2', .91, 0, 'propWood'], propMetal: ['#d9dcd9', '#969c9a', '#f0f1ed', .79, .16, 'propMetal'], propStone: ['#deddd5', '#a5a49c', '#f0eee4', .94, 0, 'propStone'],
    plaster: ['#b7b5a9', '#807e73', '#ded9ca', .94, 0, 'plaster'], redbrick: ['#a16c59', '#64463d', '#c29177', .93, 0, 'brick'],
    red: ['#995b50', '#563a35', '#c28672', .78, .12, 'paint'], blue: ['#4c728d', '#2f4659', '#89a3b5', .78, .12, 'paint'],
    concrete: ['#92928a', '#646a67', '#b3b2a5', .92, 0, 'concrete'], metal: ['#59696e', '#343f44', '#93a2a2', .73, .28, 'metal'],
    crate: ['#9b805d', '#584737', '#bfa47b', .88, 0, 'crate'], floor: ['#777e77', '#505752', '#a2a59a', .91, 0, 'concrete'],
    deck: ['#66777d', '#39484e', '#99a9ac', .76, .26, 'deck'], sandstone: ['#c2a77e', '#967d5c', '#e1cba2', .94, 0, 'stone'],
    brick: ['#626b75', '#3b414c', '#919ba2', .93, 0, 'brick'], wood: ['#aa8b66', '#6c523b', '#cdb08a', .9, 0, 'wood'],
    stone: ['#c0beb1', '#8e9287', '#dfded0', .9, 0, 'stone'], orange: ['#ad754c', '#704b35', '#d5a174', .8, .13, 'paint'],
    green: ['#75816a', '#53604e', '#98a18a', .87, .03, 'paint'], snow: ['#d8e3e7', '#a9bec9', '#f0f5f6', .97, 0, 'snow'],
    sand: ['#c7b28c', '#a58e68', '#e0cda5', .98, 0, 'sand'], asphalt: ['#414b52', '#30383e', '#69747a', .96, 0, 'asphalt']
};
export const surfaceKinds = Object.freeze([...Object.keys(definitions).filter(k => !k.startsWith('prop')), 'crateLow', 'crateTall']);
export function surfaceDefinition(kind) {
    const row = definitions[kind === 'crateLow' || kind === 'crateTall' ? 'crate' : kind] ?? definitions.concrete;
    return { base: row[0], dark: row[1], light: row[2], roughness: row[3], metalness: row[4], pattern: row[5] };
}
export function surfaceSpec(kind, p = surfaceProfiles.medium) {
    const d = surfaceDefinition(kind), aspect = kind === 'crateTall' ? 1.85 / 1.5 : kind === 'crateLow' ? 1.2 / 1.25 : 1;
    const size = p.textureSize ?? 512, relief = (p.reliefSize ?? 0) && ((p.bump >= .75 && !['snow', 'sand', 'asphalt'].includes(d.pattern)) || ['metal', 'deck', 'crate'].includes(d.pattern)) ? p.reliefSize : 0;
    const rough = (p.roughnessSize ?? 0) && ['metal', 'deck', 'paint', 'stone', 'concrete'].includes(d.pattern) ? p.roughnessSize : 0;
    return { ...d, width: size, height: Math.round(size * aspect), relief, rough, aspect, bumpScale: (d.pattern === 'crate' ? .023 : d.pattern === 'deck' ? .016 : .012) * (p.bump ?? 0), key: `${size}:${relief}:${rough}` };
}
export function estimateSurfaceBytes(spec) {
    let pixels = spec.width * spec.height;
    for (const n of [spec.relief, spec.rough])
        if (n)
            pixels += n * Math.round(n * spec.aspect);
    return Math.ceil(pixels * 4 * 4 / 3);
}
