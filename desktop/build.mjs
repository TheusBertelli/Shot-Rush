import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pythonCommand } from './server-process.mjs';
if (process.platform !== 'win32' || process.arch !== 'x64')
    throw Error('Execute a compilação em Windows x64.');
const root = fileURLToPath(new URL('../', import.meta.url));
const run = (exe, args) => {
    const r = spawnSync(exe, args, { cwd: root, stdio: 'inherit', windowsHide: true });
    if (r.error)
        throw r.error;
    if (r.status !== 0)
        process.exit(r.status || 1);
};
if (!existsSync(new URL('../node_modules/electron/dist/electron.exe', import.meta.url)))
    run(process.execPath, ['node_modules/electron/install.js']);
if (!existsSync(new URL('../node_modules/electron/dist/electron.exe', import.meta.url)))
    throw Error('Electron ausente. Execute preparar_desktop.bat.');
const python = pythonCommand(false);
run(python.exe, [...python.args, 'tools/desktop/prepare-desktop.py']);
const builder = ['node_modules/electron-builder/cli.js', '--win', '--x64', '--publish', 'never'];
if (process.env.WIN_CSC_LINK) {
    builder.push('--config', 'tools/desktop/signed-build.cjs');
}
run(process.execPath, builder);
run(process.execPath, ['desktop/verify-package.mjs']);
