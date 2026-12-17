import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer,createConnection} from 'node:net';
import {reservePort,withCleanup} from '../../../desktop/verify-helpers.mjs';
import {fileURLToPath} from 'node:url';
import {GameServer,lanOrigin,allowsRequest,pythonCommand} from '../../../desktop/server-process.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
async function reserve(host='127.0.0.1'){const s=createServer();await new Promise((resolve,reject)=>{s.once('error',reject);s.listen(0,host,resolve);});return {s,port:s.address().port};}
const close=s=>new Promise(resolve=>s.close(resolve));
test('desktop accepts private IPv4 and rejects public or ambiguous endpoints',()=>{
 for(const [address,expected] of [['192.168.1.10','http://192.168.1.10:3000'],['10.0.0.5:4567','http://10.0.0.5:4567'],['172.31.2.3','http://172.31.2.3:3000']])assert.equal(lanOrigin(address),expected);
 for(const address of ['8.8.8.8','172.32.0.1','localhost','127.0.0.1','192.168.01.2','192.168.1.1:65536','192.168.1.1:0','192.168.1.1/path','https://192.168.1.1','192.168.1.1@evil.com'])assert.throws(()=>lanOrigin(address));
});
test('desktop restricts network to selected origin and game WebSocket',()=>{
 const origin='http://127.0.0.1:3000';for(const url of [origin+'/',origin+'/audio/a.wav','ws://127.0.0.1:3000/ws'])assert.equal(allowsRequest(url,origin),true);
 for(const url of ['http://127.0.0.1:3001/','https://example.com','file:///secret','ws://127.0.0.1:3000/other','http://127.0.0.1:3000@evil.com/','http://user@127.0.0.1:3000/','data:text/html,x'])assert.equal(allowsRequest(url,origin),false);
});
test('desktop launches Python, serves player shell and WebSocket, releases port',async()=>{
 const {s,port}=await reserve();await close(s);let crashes=0;const server=new GameServer({root,command:pythonCommand(false),port,onUnexpectedExit:()=>crashes++});
 try{
  const {origin,status}=await server.start({requireAssets:false});assert.equal(status.version,'1.0.0');assert.deepEqual(status.lanUrls,[]);assert.match(await (await fetch(origin)).text(),/player-shell\.js/);
  const ws=new WebSocket(origin.replace('http:','ws:')+'/ws');try{const msg=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('WS timeout')),3000);ws.addEventListener('open',()=>ws.send('{"t":"hello","v":1}'),{once:true});ws.addEventListener('message',e=>{clearTimeout(timer);resolve(JSON.parse(e.data));},{once:true});ws.addEventListener('error',()=>{clearTimeout(timer);reject(Error('WS error'));},{once:true});});assert.equal(msg.t,'welcome');}finally{ws.close();}
  await server.stop();assert.equal(server.child,null);assert.equal(crashes,0);
  const free=await reserve();await close(free.s);
  const again=await server.startAvailable({lan:true,requireAssets:false,ports:[port,free.port]});assert.equal(again.status.protocol,1);assert.ok([port,free.port].includes(server.port));
 }finally{await server.stop();}
 assert.equal(server.child,null);
 // Windows may keep recently closed TCP endpoints in TIME_WAIT. The child
 // is gone, but immediately rebinding this address is not a portable test.
 if(process.platform!=='win32'){const probe=createServer();await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(port,'0.0.0.0',resolve);});await close(probe);}
});
test('desktop refuses to attach to a process already occupying its port',async()=>{
 const {s,port}=await reserve();const server=new GameServer({root,command:pythonCommand(false),port});try{await assert.rejects(server.start({requireAssets:false}));assert.equal(server.child,null);}finally{await server.stop();await close(s);}
});

import {isPanelSender,shouldChooseLan} from '../../../desktop/desktop-policy.mjs';
import {readFileSync} from 'node:fs';
test('desktop LAN navigation never triggers server chooser',()=>{
 const origin='http://127.0.0.1:3000';
 assert.equal(shouldChooseLan('local',origin+'/lan.html?frame=1',origin),false);
 for(const mode of ['lan','remote',null])assert.equal(shouldChooseLan(mode,origin+'/lan.html',origin),false);
 for(const url of [origin+'/?view=solo',origin+'/js/lan.html','http://192.168.1.4:3000/lan.html','bad'])assert.equal(shouldChooseLan('local',url,origin),false);
});
test('desktop IPC rejects untrusted window, subframe and non-panel URL',()=>{
 const url='file:///desktop/connect.html',frame={url},wc={mainFrame:frame};
 assert.equal(isPanelSender({sender:wc,senderFrame:frame},wc,url),true);
 assert.equal(isPanelSender({sender:{},senderFrame:frame},wc,url),false);
 assert.equal(isPanelSender({sender:wc,senderFrame:{url}},wc,url),false);
 assert.equal(isPanelSender({sender:wc,senderFrame:frame},wc,'file:///wrong'),false);
 assert.equal(isPanelSender({},null,url),false);
});
test('desktop package has 1.6.2-hotfix.1l identity and preserves engine protocol compatibility',()=>{
 const pkg=JSON.parse(readFileSync(new URL('../../../package.json',import.meta.url)));
 assert.equal(pkg.version,'1.6.2-hotfix.1l');assert.equal(pkg.build.win.signExecutable,false);assert.notEqual(pkg.build.win.signAndEditExecutable,false);
 assert.equal(pkg.build.win.icon,'desktop/assets/icon.ico');
 const ico=readFileSync(new URL('../../../desktop/assets/icon.ico',import.meta.url));assert.equal(ico.readUInt16LE(2),1);assert.ok(ico.readUInt16LE(4)>=6);
 assert.ok(pkg.build.files.includes('desktop/splash.*'));assert.ok(pkg.build.files.includes('desktop/assets/**'));
 const preload=readFileSync(new URL('../../../desktop/game-preload.cjs',import.meta.url),'utf8');assert.match(preload,/exposeInMainWorld\('afterglowDesktopFullscreen'/);assert.match(preload,/e\.isTrusted/);
});

import {PortInUseError} from '../../../desktop/server-process.mjs';
test('occupied port has a short typed error without a Python shutdown crash',async()=>{
 const {s,port}=await reserve('0.0.0.0');const logs=[];const server=new GameServer({root,command:pythonCommand(false),port,log:x=>logs.push(x)});
 try{
  await assert.rejects(server.start({lan:true,requireAssets:false}),error=>error instanceof PortInUseError&&error.message===`A porta ${port} está em uso.`);
  assert.equal(server.child,null);assert.equal(s.listening,true);
  assert.match(logs.join(''),/AFTERGLOW_BIND_IN_USE/);assert.doesNotMatch(logs.join(''),/Fatal Python error|Traceback/);
 }finally{await server.stop();await close(s);}
});
test('desktop falls back to a free port and publishes that port to LAN clients',async()=>{
 const held=await reserve('0.0.0.0'),free=await reserve('0.0.0.0');await close(free.s);
 const server=new GameServer({root,command:pythonCommand(false)});
 try{
  const {origin,status}=await server.startAvailable({lan:true,requireAssets:false,ports:[held.port,free.port],retryDelay:0});
  assert.equal(origin,`http://127.0.0.1:${free.port}`);assert.equal(server.port,free.port);
  assert.equal(status.protocol,1);assert.ok(status.lanUrls.every(url=>new URL(url).port===String(free.port)));assert.equal(held.s.listening,true);
  const ws=new WebSocket(origin.replace('http:','ws:')+'/ws');
  try{const msg=await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('WS timeout')),3000);ws.addEventListener('open',()=>ws.send('{"t":"hello","v":1}'),{once:true});ws.addEventListener('message',e=>{clearTimeout(timeout);resolve(JSON.parse(e.data));},{once:true});});assert.equal(msg.t,'welcome');}finally{ws.close();}
 }finally{await Promise.all([server.stop(),server.stop()]);await close(held.s);}
 assert.equal(server.child,null);
});
test('desktop reports exhausted ports without touching other listeners',async()=>{
 const a=await reserve(),b=await reserve(),server=new GameServer({root,command:pythonCommand(false)});
 try{await assert.rejects(server.startAvailable({lan:true,requireAssets:false,ports:[a.port,b.port],retryDelay:0}),/As portas .* estão ocupadas/);assert.equal(server.child,null);assert.ok(a.s.listening&&b.s.listening);}
 finally{await server.stop();await Promise.all([close(a.s),close(b.s)]);}
});
test('desktop cancels port fallback when application is closing',async()=>{
 const held=await reserve(),controller=new AbortController(),server=new GameServer({root,command:pythonCommand(false),log:line=>{if(line.includes('ocupada;'))controller.abort();}});
 try{await assert.rejects(server.startAvailable({requireAssets:false,ports:[held.port],retryDelay:100,signal:controller.signal}),{name:'AbortError'});assert.equal(server.child,null);}
 finally{await server.stop();await close(held.s);}
});

test('package verifier releases a reservation even after an unexpected TCP probe',async()=>{
 const reservation=await reservePort();
 try{
  const client=createConnection({host:'127.0.0.1',port:reservation.port});
  client.on('error',()=>{});
  await new Promise(resolve=>client.once('connect',resolve));
  await reservation.close();
  client.destroy();
  await reservation.close();
  assert.equal(reservation.server.listening,false);
 }finally{await reservation.close();}
});
test('package verifier preserves original errors during cleanup',async()=>{
 const original=Error('original failure'),cleanup=Error('cleanup failure');
 await assert.rejects(withCleanup(async()=>{throw original;},async()=>{throw cleanup;}),e=>e instanceof AggregateError&&e.errors[0]===original&&e.errors[1]===cleanup);
 await assert.rejects(withCleanup(async()=>{throw original;},async()=>{}),e=>e===original);
});
