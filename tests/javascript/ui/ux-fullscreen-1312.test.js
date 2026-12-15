import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../../'+p,import.meta.url),'utf8');
test('Electron view navigation does not open the server chooser, native fullscreen has sender guard',()=>{
 const s=read('desktop/main.mjs');assert.doesNotMatch(s,/shouldChooseLan\(/);assert.match(s,/desktop:fullscreen[\s\S]*?validGameSender[\s\S]*?setFullScreen/);assert.match(s,/enter-full-screen/);assert.match(s,/leave-full-screen/);assert.equal((s.match(/backgroundColor:\s*'#1b1816'/g)||[]).length,3);assert.doesNotMatch(s,/dialog\.showMessageBox/);assert.match(s,/if\s*\(!window\s*\|\|\s*window\.isDestroyed\(\)\)\s*\{\s*dialog\.showErrorBox/);assert.match(s,/event\.sender\s*===\s*wc\s*&&\s*event\.senderFrame\s*===\s*wc\.mainFrame\s*&&\s*reply\s*===\s*id/);
});
test('both preloads render in-document modals with trusted actions and focus',()=>{for(const n of ['game','connect']){const s=read('desktop/'+n+'-preload.cjs');assert.match(s,/ipcRenderer\.on\?\.\('desktop:modal'/);assert.match(s,/aria-modal/);assert.match(s,/e\.isTrusted/);assert.match(s,/previous\?\.focus/);assert.match(s,/\[\s*'Escape',\s*'Enter',\s*'Tab'\s*\]/);}});
test('metal foley is quieter than the quieter median stone or wood reference',()=>{
 const report=JSON.parse(read('docs/audio-mastering-0518.json'));for(const [kind,count] of [['step',4],['land',2]]){const rms=mat=>Array.from({length:count},(_,i)=>report[`ag-${kind}-${mat}-${i+1}.wav`].rms).sort((a,b)=>a-b);const median=a=>(a[count/2-1]+a[count/2])/2;const target=Math.min(median(rms('stone')),median(rms('wood')));for(const n of rms('metal'))assert.ok(n<=target*10**(-1.7/20));}
});

test('physical metal ramp ascent and descent do not generate landing or duplicate steps',async()=>{
 const {createPlayer,stepPlayer,FIXED_DT}=await import('../../../public/js/engine/physics.js');const {motionAudio}=await import('../../../public/js/audio/motion.js');const {footMaterial}=await import('../../../public/js/world/surfaces.js');
 const map={width:40,depth:40,blocks:[{x:0,y:0,z:8,w:6,d:4,h:2,material:'metal'}],ramps:[{x:0,w:6,z0:0,z1:6,h0:0,h1:2,material:'metal'}],spawns:[]};const p=createPlayer({x:0,y:0,z:-1,yaw:Math.PI}),state={};let time=0,last=-Infinity,metal=0,maxY=0;
 for(const [direction,n] of [[Math.PI,180],[0,180]]){p.yaw=direction;for(let i=0;i<n;i++){const before=[p.x,p.z];const cmd={forward:true};stepPlayer(p,cmd,map,FIXED_DT);time+=FIXED_DT;maxY=Math.max(maxY,p.y);for(const e of motionAudio(state,p,FIXED_DT,cmd,before)){assert.notEqual(e.type,'land');assert.ok(time-last>=.22-1e-8);last=time;if(footMaterial(map,p)==='metal')metal++;}}}
 assert.ok(maxY>1.9);assert.ok(metal>=4);assert.ok(p.y<1);
});
