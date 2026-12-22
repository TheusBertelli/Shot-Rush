import { indexStaticMap } from './spatial-index.js';
export const DUEL_MAPS = Object.freeze(['relay', 'kiln']);
export const MAPS = { foundry: 'foundry', oasis: 'oasis', metro: 'metro', outpost: 'outpost', courtyard: 'courtyard', 'industrial-zone': 'industrial-zone', maze: 'maze', compound: 'compound', resoforge: 'resoforge' };
// Bounded LRU of successful immutable map loads; share in-flight requests.
const maps = new Map(), pending = new Map(), CACHE_LIMIT = 3;
export const mapKey = (id = 'foundry', mode = 'tdm') => {
    const base = String(id).replace(/-ffa$/, '');
    if (mode === 'tdm' && DUEL_MAPS.includes(base)) return base;
    return (Object.hasOwn(MAPS, base) ? base : 'foundry') + ((mode === 'ffa' || mode === 'bots' || mode === 'training' || mode === 'moving' || String(id).endsWith('-ffa')) ? '-ffa' : '');
};
export async function loadMap(id = 'foundry', mode = 'tdm') {
    const key = mapKey(id, mode);
    if (maps.has(key)) {
        const map = maps.get(key);
        maps.delete(key);
        maps.set(key, map);
        return map;
    }
    if (pending.has(key))
        return pending.get(key);
    const job = (async () => {
        const res = await fetch(`/data/maps/${key}.json`);
        if (!res.ok)
            throw new Error('Não foi possível carregar o mapa.');
        const map = indexStaticMap(await res.json());
        maps.set(key, map);
        while (maps.size > CACHE_LIMIT)
            maps.delete(maps.keys().next().value);
        return map;
    })();
    pending.set(key, job);
    try {
        return await job;
    }
    finally {
        pending.delete(key);
    }
}
export function rampHeight(r, z) {
    return r.h0 + (r.h1 - r.h0) * Math.max(0, Math.min(1, (z - r.z0) / (r.z1 - r.z0)));
}
export function chooseSpawn(map, enemies = []) {
    if (!enemies.length)
        return map.spawns[1];
    return map.spawns.reduce((best, s) => {
        const score = p => Math.min(...enemies.map(e => (e.x - p.x) ** 2 + (e.z - p.z) ** 2));
        return score(s) > score(best) ? s : best;
    });
}
