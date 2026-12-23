import test from 'node:test';
import assert from 'node:assert/strict';
import {audioProfile,validatePack,loadCustomPack,loadSlot} from '../../../public/js/audio/custom-bank.js';
import {AudioManager} from '../../../public/js/audio/audio.js';
const slot='ag-confirm-kill-1.wav',step='ag-step-stone-1.wav',stock=[slot,step];
const pack={schema:1,revision:'local_123',tracks:[slot,step]};
const response=(data,ok=true)=>({ok,json:async()=>data,arrayBuffer:async()=>data});
test('pack accepts exact stock names only, never paths or arbitrary URLs',()=>{
 const p=validatePack({...pack,tracks:[slot,slot,'../../../'+step,'ag-fake.wav','https://example.com/'+step]},stock);
 assert.deepEqual([...p],[[slot,'./audio/custom/'+slot+'?pack=local_123']]);
 assert.equal(validatePack({...pack,revision:'../x'},stock).size,0);
});
test('original profile avoids fetching the pack; absent manifest falls back',async()=>{
 let requests=0;const f=async()=>{requests++;return response(null,false);};
 assert.equal(audioProfile({getItem:()=> 'original'}),'original');
 assert.equal(audioProfile({getItem:()=> null}),'original');assert.equal(audioProfile({getItem:()=> 'custom'}),'custom');
 assert.equal((await loadCustomPack(stock,f,'original')).size,0);assert.equal(requests,0);
 assert.equal((await loadCustomPack(stock,f,'custom')).size,0);assert.equal(requests,1);
 assert.equal((await loadCustomPack(stock,async()=>response(pack),'custom')).size,2);
});
test('slot chooses valid custom audio, and preserves exact variant key',async()=>{
 const custom=validatePack(pack,stock), urls=[];
 const b=await loadSlot(slot,custom,async()=>({duration:3}),async u=>{urls.push(u);return response('bytes');});
 assert.equal(b.afterglowSource,'custom');assert.equal(b.afterglowName,slot);assert.equal(urls.length,1);
});
test('missing, corrupt or overlong replacement retries original slot',async()=>{
 const custom=validatePack(pack,stock);
 for(const scenario of ['missing','corrupt','long']){
  const urls=[];const b=await loadSlot(slot,custom,async data=>{if(data==='bad'&&scenario==='corrupt')throw Error('decode');return {duration:data==='bad'?100:1};},async u=>{urls.push(u);return u.includes('/custom/')?response('bad',scenario!=='missing'):response('good');});
  assert.equal(b.afterglowSource,'original');assert.equal(urls.length,2);
 }
 assert.equal(await loadSlot(slot,custom,async()=>{throw Error('invalid');},async()=>response(null)),null);
});
test('actual AudioManager loads the mixed bank once per manifest slot',async()=>{
 const a=new AudioManager();a.ctx={decodeAudioData:async b=>({duration:b.byteLength/10})};
 const originalFetch=globalThis.fetch;const storageDescriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');const calls=[];
 try{Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=> 'custom'}});globalThis.fetch=async u=>{calls.push(u);if(u.endsWith('/manifest.json'))return response(stock);if(u.endsWith('/pack.json'))return response({...pack,tracks:[slot]});return response(new ArrayBuffer(10));};
 await a.loadSamples();assert.equal(a.samples.get('confirm-kill-1').length,1);assert.equal(a.samples.get('confirm-kill-1')[0].afterglowSource,'custom');assert.equal(a.samples.get('step-stone')[0].afterglowSource,'original');assert.equal(calls.filter(u=>u.includes('/audio/')).length,4);
 assert.deepEqual(calls.filter(u=>u.includes('/music/')).sort(),['./music/round-loss.wav','./music/round-win.wav']);
 for (const outcome of ['win', 'loss']) assert.equal(a.samples.get('result-round-'+outcome).length,1);
 }finally{globalThis.fetch=originalFetch;if(storageDescriptor)Object.defineProperty(globalThis,'localStorage',storageDescriptor);else delete globalThis.localStorage;}
});
