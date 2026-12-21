// Compare identical viewpoints in a reference build and the current source tree.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAPS } from '../../public/js/world/map.js';
import { blocked, RULES } from '../../public/js/engine/physics.js';
import { cast } from '../../public/js/weapons/ballistics.js';
import { indexStaticMap } from '../../public/js/world/spatial-index.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const base = resolve(process.argv[2] ?? root);
const read = (dir, file) => JSON.parse(readFileSync(resolve(dir, file), 'utf8'));
const results = [];
for (const name of Object.keys(MAPS)) {
    for (const id of [name, name + '-ffa']) {
        const layout = 'public/data/maps/' + id + '.json';
        const maps = [base, root].map(dir => indexStaticMap(read(dir, layout)));
        const graph = read(base, 'server/data/navigation/' + id + '.json');
        const counts = [0, 0];
        let rays = 0;
        for (const i of graph.walkable) {
            const { x, y, z } = graph.nodes[i];
            if (y !== 0 || x % 2 || z % 2 || Math.abs(z) >= maps[0].depth / 2 - 6) continue;
            if (maps.some(map => blocked(map, x, z, 0, RULES.height))) continue;
            for (let k = 0; k < 24; k++) {
                const dir = [Math.cos(k * Math.PI / 12), 0, Math.sin(k * Math.PI / 12)];
                for (let j = 0; j < maps.length; j++) {
                    if (cast(maps[j], [], [x, 1.6, z], dir, 30).distance >= 30) counts[j]++;
                }
                rays++;
            }
        }
        results.push({ id, rays, reference: counts[0], current: counts[1] });
    }
}
console.log(JSON.stringify(results, null, 2));
