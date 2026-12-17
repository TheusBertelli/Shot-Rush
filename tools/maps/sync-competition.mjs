// Rebuild only derived data. The authored layouts and spawn positions live in public/data/maps.
import { execFileSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MAPS } from '../../public/js/world/map.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const path = file => new URL('../../' + file, import.meta.url);
const run = script => execFileSync(process.execPath, ['tools/' + script + '.mjs'], { cwd: root });
run('generators/generate-lan-data');
run('generators/generate-physics-fixture');
run('generators/generate-initial-preview');
const audit = run('maps/audit-tactical-layout');
writeFileSync(path('public/data/maps/tactical-audit.json'), audit);
writeFileSync(path('public/js/world/tactical-audit.json'), audit);
for (const arena of Object.keys(MAPS)) {
    for (const file of [arena + '.json', arena + '-ffa.json']) {
        copyFileSync(path('public/data/maps/' + file), path('public/js/world/' + file));
        copyFileSync(path('server/data/navigation/' + file), path('server/data/' + file));
    }
}
for (const name of ['movement-network-fixture.json', 'physics-lan-fixture.json'])
    copyFileSync(path('tests/fixtures/physics/' + name), path('tests/' + name));
