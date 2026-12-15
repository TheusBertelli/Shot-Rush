// Conservative broad phase for immutable, shipped maps. Narrow-phase collision
// and navigation rules remain the source of truth. Preserve original order.
const CELL = 4, PADDING = 1; // covers physics radius and navigation footprint
const indexes = new WeakMap(), empty = Object.freeze([]);
function grid(items, bounds) {
    const cells = new Map();
    for (const item of items) {
        const [x, X, z, Z] = bounds(item);
        for (let ix = Math.floor((x - PADDING) / CELL); ix <= Math.floor((X + PADDING) / CELL); ix++)
            for (let iz = Math.floor((z - PADDING) / CELL); iz <= Math.floor((Z + PADDING) / CELL); iz++) {
                let row = cells.get(ix);
                if (!row)
                    cells.set(ix, row = new Map());
                let list = row.get(iz);
                if (!list)
                    row.set(iz, list = []);
                list.push(item);
            }
    }
    return cells;
}
export function indexStaticMap(map) {
    if (!indexes.has(map))
        indexes.set(map, {
            blocks: grid(map.blocks, b => [b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2]),
            ramps: grid(map.ramps, r => [r.x - r.w / 2, r.x + r.w / 2, r.z0, r.z1])
        });
    return map;
}
function candidates(map, key, x, z) {
    const index = indexes.get(map);
    if (!index || !Number.isFinite(x) || !Number.isFinite(z))
        return map[key];
    return index[key].get(Math.floor(x / CELL))?.get(Math.floor(z / CELL)) ?? empty;
}
export const nearbyBlocks = (map, x, z) => candidates(map, 'blocks', x, z);
export const nearbyRamps = (map, x, z) => candidates(map, 'ramps', x, z);
