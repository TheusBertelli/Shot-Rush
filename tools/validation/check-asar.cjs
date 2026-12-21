// Cheap native path regression test before downloading the Windows runtime.
const asar = require('@electron/asar');
const { mkdirSync, copyFileSync, mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const assert = require('node:assert/strict');

async function check() {
    const dir = mkdtempSync(join(tmpdir(), 'shot-rush-'));
    try {
        const input = join(dir, 'input'), archive = join(dir, 'app.asar');
        const paths = ['icon.ico', 'icon.png'].map(name => join('desktop', 'assets', name));
        mkdirSync(join(input, 'desktop', 'assets'), { recursive: true });
        for (const relative of paths) copyFileSync(relative, join(input, relative));
        await asar.createPackage(input, archive);
        for (const relative of paths)
            assert.deepEqual(asar.extractFile(archive, relative), readFileSync(relative));
        console.log('ASAR icons OK', process.platform);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
