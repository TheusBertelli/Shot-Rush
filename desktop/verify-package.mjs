// Run on Windows after electron-builder, against actual packaged resources.
import {createServer} from 'node:net';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {GameServer,pythonCommand} from './server-process.mjs';
const resources=fileURLToPath(new URL('../dist/win-unpacked/resources/',import.meta.url));
for(const relative of ['game/public/vendor/three.module.js','game/public/vendor/THREE-LICENSE.txt','game/public/audio/manifest.json','game/server/data/rules.json','python/LICENSE.txt','python/python.exe'])if(!existsSync(join(resources,relative)))throw Error(`Recurso ausente: ${relative}`);
const socket=createServer();await new Promise((resolve,reject)=>{socket.once('error',reject);socket.listen(0,'127.0.0.1',resolve);});const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
const server=new GameServer({root:join(resources,'game'),command:pythonCommand(true,resources),port,log:console.log});
try{
 const {origin,status}=await server.start();if(!status.threeReady)throw Error('Three.js ausente.');
 const response=await fetch(origin);if(!response.ok||!(await response.text()).includes('player-shell.js'))throw Error('Player shell indisponível.');
 const ws=new WebSocket(origin.replace('http:','ws:')+'/ws');try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('WS timeout')),3000);ws.addEventListener('open',()=>ws.send('{"t":"hello","v":1}'),{once:true});ws.addEventListener('message',e=>{clearTimeout(timer);try{if(JSON.parse(e.data).t!=='welcome')throw Error('Resposta WS inválida');resolve();}catch(error){reject(error);}},{once:true});ws.addEventListener('error',()=>{clearTimeout(timer);reject(Error('WS indisponível'));},{once:true});});}finally{ws.close();}
 console.log('Recursos empacotados, servidor integrado e WebSocket: OK');
}finally{await server.stop();}

// Exercise the Windows bind conflict using the packaged interpreter, not a mock.
const occupied=createServer();await new Promise((resolve,reject)=>{occupied.once('error',reject);occupied.listen(0,'127.0.0.1',resolve);});
const preferred=occupied.address().port;
const spare=createServer();await new Promise((resolve,reject)=>{spare.once('error',reject);spare.listen(0,'127.0.0.1',resolve);});const alternate=spare.address().port;await new Promise(resolve=>spare.close(resolve));
try{
 const result=await server.startAvailable({lan:true,ports:[preferred,alternate]});
 if(server.port!==alternate||!result.status.threeReady||!result.status.lanUrls.every(url=>new URL(url).port===String(alternate))||!occupied.listening)throw Error('Fallback LAN empacotado incorreto.');
 console.log('Conflito de porta e fallback LAN com Python integrado: OK');
}finally{try{await server.stop();}finally{await new Promise(resolve=>occupied.close(resolve));}}
