// Player resource contract: compare the packaged game against the source tree.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export function isPlayerResource(relative) {
    const path = relative.replaceAll('\\', '/');
    if (path.startsWith('public/')) {
        if (path === 'public/audio.zip' || /^public\/[^/]+-preview\.html$/.test(path)) return false;
        return !['public/js/tools/', 'public/labs/', 'public/js/labs/', 'public/audio/custom/'].some(prefix => path.startsWith(prefix));
    }
    if (path.startsWith('server/')) {
        return !path.split('/').includes('__pycache__') && !path.endsWith('.pyc');
    }
    return false;
}

function* files(root, path) {
    for (const entry of readdirSync(join(root, path), { withFileTypes: true })) {
        const name = `${path}/${entry.name}`;
        if (entry.isDirectory()) yield* files(root, name);
        else if (entry.isFile()) yield name;
        else throw Error(`Recurso não regular: ${name}`);
    }
}

export function verifyGameResources(source, game) {
    const expected = new Set();
    for (const tree of ['public', 'server']) {
        for (const file of files(source, tree)) {
            if (!isPlayerResource(file)) continue;
            expected.add(file);
            const target = join(game, file);
            if (!existsSync(target) || !readFileSync(target).equals(readFileSync(join(source, file))))
                throw Error(`Recurso ausente ou alterado: ${file}`);
        }
        for (const file of files(game, tree)) {
            if (!expected.has(file)) throw Error(`Recurso inesperado no pacote: ${file}`);
        }
    }
    for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
        if (!readFileSync(join(game, file)).equals(readFileSync(join(source, file))))
            throw Error(`Licença alterada: ${file}`);
    }
    return expected.size;
}
