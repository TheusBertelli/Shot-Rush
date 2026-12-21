import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isPlayerResource, verifyGameResources } from '../../../desktop/resource-profile.mjs';

test('player profile keeps runtime assets and excludes development paths', () => {
    const pkg = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url)));
    const filters = pkg.build.extraResources.find(x => x.from === 'public').filter;
    for (const pattern of ['!labs/**', '!js/labs/**', '!audio/custom/**']) assert.ok(filters.includes(pattern));
    for (const path of ['public/index.html', 'public/js/main.js', 'public/js/network/lan.js', 'public/audio/ag-ui-click.wav', 'public/data/maps/foundry-ffa.json', 'server/gameplay/snapshot.py', 'server/data/navigation/foundry-ffa.json']) assert.equal(isPlayerResource(path), true, path);
    for (const path of ['public/audio.zip', 'public/animation-preview.html', 'public/js/tools/ai-preview.js', 'public/labs/animation-preview.html', 'public/js/labs/baseline132/viewmodel.js', 'public/audio/custom/foo.wav', 'server/__pycache__/app.cpython.pyc', 'server/a.pyc', 'docs/audit.md', 'workspace/archive/audio/audio.zip']) assert.equal(isPlayerResource(path), false, path);
});

test('post-build profile rejects missing, modified or extra game resources', () => {
    const temp = mkdtempSync(join(tmpdir(), 'afterglow-profile-'));
    const source = join(temp, 'source'), game = join(temp, 'game');
    function put(root, relative, content = 'valid') {
        const target = join(root, relative);
        mkdirSync(join(target, '..'), { recursive: true });
        writeFileSync(target, content);
    }
    try {
        for (const root of [source, game]) for (const name of ['public/index.html','server/app.py','LICENSE','THIRD_PARTY_NOTICES.md']) put(root, name);
        put(source, 'public/labs/preview.html');
        put(source, 'server/__pycache__/app.pyc');
        assert.equal(verifyGameResources(source, game), 2);
        put(game, 'public/index.html', 'modified');
        assert.throws(() => verifyGameResources(source, game), /ausente ou alterado/);
        put(game, 'public/index.html');
        put(game, 'public/labs/preview.html');
        assert.throws(() => verifyGameResources(source, game), /inesperado/);
        rmSync(join(game, 'public/labs'), { recursive: true });
        rmSync(join(game, 'server/app.py'));
        assert.throws(() => verifyGameResources(source, game), /ausente ou alterado/);
    } finally { rmSync(temp, { recursive: true, force: true }); }
});
