// The night profile is visual only. Local luminaires have a finite range and no shadow maps.
export const NIGHT = { sky: 0xc2d9ff, ground: 0x9da7b8, hemi: 1.95, ambient: .54, sun: 0xc5dbff, sunPower: 1.65, exposure: 1.19, fog: 0x687d98, near: 25, far: 86 };
export function nightFixtures(map) {
    if (map.theme !== "neon")
        return [];
    const lamps = map.blocks.filter(b => b.material.startsWith("lamp"));
    const all = lamps.map(b => ({ x: b.x, y: b.y - .32, z: b.z, color: b.material === "lampCyan" ? 0x9ee7ff : 0xffd2a1, power: 30, range: 12 }));
    for (const side of [-1, 1])
        for (const z of [-map.depth * .15, 0, map.depth * .15])
            all.push({ x: side * (map.width / 2 - 1.5), y: 3.25, z, color: side < 0 ? 0xa7e4ff : 0xffd6af, power: 22, range: 11 });
    return all;
}
// Direction, fill and exposure are intentionally distinct across daylight arenas.
// Interior fixtures are reused by the same six-light pool as the night profile.
export const DAY_PROFILES = Object.freeze({
    industrial: { sky: 0xc5def0, ground: 0x92918a, hemi: 1.48, ambient: .18, sun: 0xffe9d1, power: 2.35, position: [-27, 38, -18], exposure: 1.04 },
    desert: { sky: 0xd9edff, ground: 0xc6ab83, hemi: 1.50, ambient: .10, sun: 0xffe3bb, power: 2.85, position: [-31, 46, -20], exposure: 1.02 },
    arctic: { sky: 0xd7eaff, ground: 0xabc2ce, hemi: 1.48, ambient: .16, sun: 0xe0efff, power: 2.20, position: [-18, 29, 25], exposure: 1.03 },
    modern: { sky: 0xd7efff, ground: 0xb2ae94, hemi: 1.43, ambient: .14, sun: 0xffeed6, power: 2.55, position: [26, 36, -22], exposure: 1.03 },
    yard: { sky: 0xd5e9f3, ground: 0xa6a08e, hemi: 1.44, ambient: .13, sun: 0xffe8ca, power: 2.45, position: [-30, 32, 20], exposure: 1.03 },
    maze: { sky: 0xe2eaf2, ground: 0xb4a092, hemi: 1.55, ambient: .15, sun: 0xffe9d8, power: 2.15, position: [-18, 43, -24], exposure: 1.03 },
    compound: { sky: 0xd9eaff, ground: 0xa6a7a1, hemi: 1.43, ambient: .12, sun: 0xffefd6, power: 2.55, position: [-29, 40, -12], exposure: 1.02 },
    forge: { sky: 0xd5deed, ground: 0xb09d83, hemi: 1.48, ambient: .14, sun: 0xffdbb1, power: 2.40, position: [25, 30, 23], exposure: 1.03 },
});
export function arenaFixtures(map) {
    if (map.theme === 'neon')
        return nightFixtures(map);
    return map.blocks.filter(b => b.material.startsWith('lamp')).map(b => ({ x: b.x, y: b.y - .32, z: b.z, color: b.material === 'lampCyan' ? 0xb2e4f3 : 0xffd9b4, power: 18, range: 11 }));
}
export function localLightLimit(detail) {
    return detail === 'low' ? 2 : detail === 'medium' ? 4 : 6;
}
// Partial nearest selection, stable ties by source order. Scratch allocated on map change.
export function nearestFixtures(fixtures, x, z, indices, distances, count) {
    for (let i = 0; i < count; i++) {
        indices[i] = -1;
        distances[i] = Infinity;
    }
    for (let j = 0; j < fixtures.length; j++) {
        const f = fixtures[j], d = (f.x - x) ** 2 + (f.z - z) ** 2;
        for (let i = 0; i < count; i++) {
            if (d >= distances[i])
                continue;
            for (let k = count - 1; k > i; k--) {
                indices[k] = indices[k - 1];
                distances[k] = distances[k - 1];
            }
            indices[i] = j;
            distances[i] = d;
            break;
        }
    }
}
