import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const read = file => readFileSync(new URL('../../../' + file, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json'));

test('product, author and release targets match between unsigned and signed builds', () => {
    const signed = createRequire(import.meta.url)('../../../tools/desktop/signed-build.cjs');
    assert.equal(pkg.productName, 'Shot Rush');
    assert.equal(pkg.author, 'Estagiario da Silva');
    assert.equal(signed.productName, pkg.productName);
    assert.equal(signed.win.signExecutable, true);
    assert.equal(signed.forceCodeSigning, true);
    assert.deepEqual(signed.win.target, pkg.build.win.target);
    for (const file of ['public/index.html', 'public/lan.html']) {
        const html = read(file);
        assert.doesNotMatch(html, /afterglow|arena systems/i);
        assert.match(html, /class="brand-symbol"[^>]*><svg/);
        assert.ok(html.includes(pkg.author));
    }
});

test('release only on matching pushed tags, after package verification', () => {
    const ci = read('.github/workflows/desktop-windows.yml');
    const publish = ci.slice(ci.indexOf('\n  release:'));
    assert.ok(publish.includes("github.event_name == 'push' && github.ref_type == 'tag'"));
    assert.ok(publish.includes('needs: [checks, build]'));
    assert.match(ci, /GITHUB_REF_NAME" != "v\$version"/);
    assert.equal(ci.split('contents: write').length, 2);
    assert.match(publish, /sha256sum --check --strict/);
    assert.match(publish, /gh release create .*--verify-tag/);
    assert.doesNotMatch(ci, /--clobber|--force\b|ignore-integrity/);
});
