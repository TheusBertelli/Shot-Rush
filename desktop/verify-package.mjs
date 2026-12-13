// Run on Windows after electron-builder, against actual packaged resources.
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {GameServer,pythonCommand} from './server-process.mjs';
import {reservePort,withCleanup,verifyWebSocket} from './verify-helpers.mjs';

async function verifyPackage(){
  const resources=fileURLToPath(new URL('../dist/win-unpacked/resources/',import.meta.url));
  for(const relative of ['game/public/vendor/three.module.js','game/public/vendor/THREE-LICENSE.txt','game/public/favicon.png','game/public/audio/manifest.json','game/server/data/rules.json','python/LICENSE.txt','python/python.exe'])if(!existsSync(join(resources,relative)))throw Error(`Recurso ausente: ${relative}`);
  const socket=await reservePort('127.0.0.1');
  const port=socket.port;await socket.close();
  const server=new GameServer({root:join(resources,'game'),command:pythonCommand(true,resources),port,log:console.log});
  await withCleanup(async()=>{
    const {origin,status}=await server.start();if(!status.threeReady)throw Error('Three.js ausente.');
    const response=await fetch(origin,{signal:AbortSignal.timeout(3000)});if(!response.ok||!(await response.text()).includes('player-shell.js'))throw Error('Player shell indisponível.');
    await verifyWebSocket(origin);
    console.log('Recursos empacotados, servidor integrado e WebSocket: OK');
  },()=>server.stop());

  // Reserve the same wildcard address as LAN, not just loopback. This matters
  // on Windows, where wildcard and specific-address binds have distinct rules.
  const occupied=await reservePort('0.0.0.0');
  await withCleanup(async()=>{
    const spare=await reservePort('0.0.0.0');
    const alternate=spare.port;await spare.close();
    console.log(`Teste LAN: porta ocupada ${occupied.port}; alternativa ${alternate}.`);
    await withCleanup(async()=>{
      const result=await server.startAvailable({lan:true,ports:[occupied.port,alternate]});
      if(server.port!==alternate)throw Error(`Fallback LAN incorreto: esperada porta ${alternate}, obtida ${server.port}.`);
      if(!result.status.threeReady||!result.status.lanUrls.every(url=>new URL(url).port===String(alternate))||!occupied.server.listening)throw Error('Fallback LAN empacotado incorreto.');
      await verifyWebSocket(result.origin);
      console.log('Conflito de porta e fallback LAN com Python integrado: OK');
    },()=>server.stop());
  },()=>occupied.close());
}

try{await verifyPackage();console.log('Validação do pacote concluída.');}
catch(error){console.error('Falha na validação do pacote:',error);process.exitCode=1;}
