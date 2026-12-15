// Cross-platform discovery: no dependence on shell glob expansion.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = fileURLToPath(new URL('../../', import.meta.url));
const domains = readdirSync(join(root, 'tests/javascript'), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
const categories = [...domains, 'integration'];
const requested = process.argv.slice(2);
if (requested.includes('--list')) {
  console.log(categories.join('\n'));
  process.exit(0);
}
if (requested.some(domain => !categories.includes(domain))) {
  console.error(`Unknown test category. Available: ${categories.join(', ')}`);
  process.exit(2);
}
const selected = requested.length ? [...new Set(requested)] : categories;
const files = selected.flatMap(domain => {
  const dir = domain === 'integration' ? 'tests/integration/javascript' : `tests/javascript/${domain}`;
  return readdirSync(join(root, dir)).filter(name => name.endsWith('.test.js')).sort().map(name => `${dir}/${name}`);
});
if (!files.length) process.exit(2);
const result = spawnSync(process.execPath, ['--test', ...files], { cwd: root, stdio: 'inherit' });
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
