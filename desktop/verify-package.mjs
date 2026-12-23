// Run on Windows after electron-builder, against actual packaged resources.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { GameServer, pythonCommand } from './server-process.mjs';
import { reservePort, withCleanup, verifyWebSocket } from './verify-helpers.mjs';
import { verifyGameResources } from './resource-profile.mjs';
async function verifyPackage() {
    const resources = fileURLToPath(new URL('../dist/win-unpacked/resources/', import.meta.url));
    const source = fileURLToPath(new URL('../', import.meta.url));
    for (const relative of ['game/public/js/ui/strings.js', 'game/public/js/ui/locale.js', 'game/public/js/entities/gamepad.js', 'game/public/js/ui/gamepad.js', 'game/public/music/board-win.wav', 'game/public/music/round-win.wav', 'game/public/music/round-loss.wav', 'game/public/music/silent-extraction.mp3',
        'game/public/music/board-loss.wav', 'game/public/music/board-tie.wav', 'game/public/vendor/three.module.js', 'game/public/vendor/THREE-LICENSE.txt', 'game/public/favicon.png', 'game/public/player-shell.html', 'game/public/css/desktop-modal.css', 'game/public/css/menu-experience.css', 'game/public/css/match-result.css', 'game/public/js/world/prop-models.js', 'game/public/js/world/prop-render.js', 'game/public/js/engine/surface-library.js', 'game/public/js/engine/surface-art.js', 'game/public/js/engine/textures.js', 'game/public/js/engine/world-resources.js', 'game/public/js/engine/decoration-lod.js', 'game/public/js/entities/ai-foundation.js', 'game/public/js/entities/ai-config.js', 'game/server/ai_foundation.py', 'game/server/ai_combat.py', 'game/server/ai_adaptation.py', 'game/public/js/entities/ai-adaptation.js', 'game/public/js/entities/ai-combat.js', 'game/server/tactical_navigation.py', 'game/public/js/world/tactical-navigation.js', 'game/server/data/ai-foundation.json', 'game/public/audio/manifest.json', 'game/server/data/rules.json', 'game/public/data/maps/foundry.json', 'game/public/data/maps/foundry-ffa.json', 'game/server/data/navigation/foundry.json', 'game/server/data/navigation/foundry-ffa.json', 'python/LICENSE.txt', 'python/python.exe'])
        if (!existsSync(join(resources, relative)))
            throw Error(`Recurso ausente: ${relative}`);
    for (const relative of ['public/labs/audio-preview.html', 'public/labs/animation-preview.html', 'public/labs/ai-preview.html', 'public/labs/graphics-preview.html', 'public/labs/materials-preview.html', 'public/labs/props-preview.html', 'public/js/labs/props-preview.js', 'public/js/labs/materials-preview.js', 'public/js/labs/graphics-preview.js', 'public/js/labs/ai-preview.js', 'public/labs/tactical-preview.html'])
        if (!existsSync(join(source, relative)))
            throw Error(`Laboratório ausente no código-fonte: ${relative}`);
    verifyGameResources(source, join(resources, 'game'));
    // Verify every official layout and its generated LAN navigation graph.
    for (const id of ['foundry', 'oasis', 'metro', 'outpost', 'courtyard', 'industrial-zone', 'maze', 'compound', 'resoforge']) {
        for (const key of [id, id + '-ffa'])
            for (const relative of [`game/public/data/maps/${key}.json`, `game/server/data/navigation/${key}.json`]) {
                if (!existsSync(join(resources, relative)))
                    throw Error(`Recurso ausente: ${relative}`);
            }
    }
    // Icons are in app.asar, not game/public extraResources.
    const require = createRequire(import.meta.url);
    const asar = require('@electron/asar');
    const archive = join(resources, 'app.asar');
    const expected = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
    const actual = JSON.parse(asar.extractFile(archive, 'package.json').toString('utf8'));
    if (actual.name !== expected.name || actual.version !== expected.version || actual.productName !== expected.productName)
        throw Error('Identidade incorreta no app.asar.');
    if (!existsSync(join(resources, '..', expected.productName + '.exe')))
        throw Error('Executável principal ausente.');
    // @electron/asar traverses each directory by path.sep (backslash on Windows).
    const resource = name => {
        const relative = join('desktop', 'assets', name);
        const bytes = asar.extractFile(archive, relative);
        if (!bytes.equals(readFileSync(join(source, relative))))
            throw Error('Ícone divergente no app.asar: ' + name);
        return bytes;
    };
    const ico = resource('icon.ico'), png = resource('icon.png');
    if (ico.readUInt16LE(2) !== 1 || ico.readUInt16LE(4) < 7 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a')
        throw Error('Icones oficiais invalidos no app.asar.');
    const bank = join(resources, 'game/public/audio');
    const names = JSON.parse(readFileSync(join(bank, 'manifest.json'), 'utf8'));
    if (!Array.isArray(names) || names.length !== 198 || new Set(names).size !== names.length)
        throw Error('Manifesto de audio invalido.');
    for (const name of names) {
        if (!/^ag-[a-z0-9-]+\.wav$/.test(name))
            throw Error(`Nome invalido: ${name}`);
        const wav = readFileSync(join(bank, name));
        if (wav.length < 44 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE')
            throw Error(`WAV invalido: ${name}`);
    }
    for (const variant of ['win', 'loss', 'tie']) {
        const wav = readFileSync(join(resources, 'game/public/music', 'board-' + variant + '.wav'));
        if (wav.toString('ascii', 8, 12) !== 'WAVE' || wav.readUInt32LE(40) !== wav.length - 44)
            throw Error('Trilha de placar inválida: ' + variant);
    }
    const socket = await reservePort('127.0.0.1');
    const port = socket.port;
    await socket.close();
    const server = new GameServer({ root: join(resources, 'game'), command: pythonCommand(true, resources), port, log: console.log });
    await withCleanup(async () => {
        const { origin, status } = await server.start();
        if (status.buildVersion !== expected.version || status.protocol !== 1)
            throw Error('Servidor integrado de outra versão.');
        if (!status.threeReady)
            throw Error('Three.js ausente.');
        const response = await fetch(origin, { signal: AbortSignal.timeout(3000) });
        if (!response.ok || !(await response.text()).includes('player-shell.js'))
            throw Error('Player shell indisponível.');
        await verifyWebSocket(origin);
        console.log('Recursos empacotados, servidor integrado e WebSocket: OK');
    }, () => server.stop());
    // Reserve the same wildcard address as LAN, not just loopback. This matters
    // on Windows, where wildcard and specific-address binds have distinct rules.
    const occupied = await reservePort('0.0.0.0');
    await withCleanup(async () => {
        const spare = await reservePort('0.0.0.0');
        const alternate = spare.port;
        await spare.close();
        console.log(`Teste LAN: porta ocupada ${occupied.port}; alternativa ${alternate}.`);
        await withCleanup(async () => {
            const result = await server.startAvailable({ lan: true, ports: [occupied.port, alternate] });
            if (server.port !== alternate)
                throw Error(`Fallback LAN incorreto: esperada porta ${alternate}, obtida ${server.port}.`);
            if (!result.status.threeReady || !result.status.lanUrls.every(url => new URL(url).port === String(alternate)) || !occupied.server.listening)
                throw Error('Fallback LAN empacotado incorreto.');
            await verifyWebSocket(result.origin);
            console.log('Conflito de porta e fallback LAN com Python integrado: OK');
        }, () => server.stop());
    }, () => occupied.close());
}
try {
    await verifyPackage();
    console.log('Validação do pacote concluída.');
}
catch (error) {
    console.error('Falha na validação do pacote:', error);
    process.exitCode = 1;
}
