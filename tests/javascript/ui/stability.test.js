import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createPlayer,stepPlayer,blocked,rampSupport,RULES} from '../../../public/js/engine/physics.js';import {Input,keyPolicy} from '../../../public/js/entities/input.js';
const maps=['foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge'].map(n=>JSON.parse(fs.readFileSync(new URL(`../../../public/data/maps/${n}.json`,import.meta.url))));
const step=(p,cmd,m)=>{stepPlayer(p,cmd,m);assert(!blocked(m,p.x,p.z,p.y,p.height));assert(p.y>=0);assert(Math.abs(p.x)<=m.width/2-RULES.radius+1e-5);assert(Math.abs(p.z)<=m.depth/2-RULES.radius+1e-5);};
for(const m of maps){test(`${m.id}: random movement never intersects solids or leaves bounds`,()=>{let seed=123;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);const p=createPlayer(m.spawns[0]);let cmd={};for(let i=0;i<12000;i++){if(i%45===0){p.yaw=rand()*Math.PI*2;cmd={forward:rand()<.8,left:rand()<.3,right:rand()<.3,shift:true,sprint:rand()<.6,crouch:rand()<.3,jump:rand()<.3};}const x=p.x,z=p.z;step(p,{...cmd,jump:i%45===0&&cmd.jump},m);assert(Math.hypot(p.x-x,p.z-z)<.13,"unexpected recovery during valid movement");}});
 test(`${m.id}: recover corrupt coordinates without losing game state`,()=>{const p={...createPlayer(m.spawns[0]),x:999,y:-5,hp:73,kills:4};step(p,{},m);assert.equal(p.hp,73);assert.equal(p.kills,4);});
 for(const r of m.ramps)test(`${m.id}/${r.id}: landing at both lateral edges and blocking high sides`,()=>{const z=(r.z0+r.z1)/2;for(const side of [-1,1]){const x=r.x+side*(r.w/2+.16),top=rampSupport(r,x,z);assert(top>0);const p={...createPlayer({x,y:top+.8,z}),grounded:false,vy:-2};for(let i=0;i<150;i++)step(p,{},m);assert(Math.abs(p.y-top)<1e-4);const q={...createPlayer({x:r.x+side*(r.w/2+.35),y:0,z}),yaw:0};if(!blocked(m,q.x,q.z,q.y,q.height)){for(let i=0;i<30;i++)step(q,side>0?{left:true}:{right:true},m);assert(q.x*side>=(r.x+side*r.w/2)*side);}}});}
test('Ctrl allows movement while non-movement browser shortcuts remain blocked',()=>{
 for(const code of ['KeyC','KeyW','KeyB','KeyR','Tab','Space','ControlLeft','ControlRight'])assert.equal(keyPolicy({code}),'game');
 for(const code of ['KeyW','KeyA','KeyS','KeyD','KeyC','ControlLeft','ControlRight','ShiftLeft','Space'])assert.equal(keyPolicy({code,ctrlKey:true}),'game');
 for(const code of ['KeyR','KeyB','Digit1','Tab','KeyT','F5'])assert.equal(keyPolicy({code,ctrlKey:true}),'block');
 assert.equal(keyPolicy({code:'KeyW',altKey:true}),'block');assert.equal(keyPolicy({code:'KeyW',metaKey:true}),'block');assert.equal(keyPolicy({code:'F5'}),'block');assert.equal(keyPolicy({code:'Escape'}),'pass');
});
test('held Ctrl + WASD keeps crouch and movement, in either order, until release',()=>{
 const oldDoc=globalThis.document,oldWin=globalThis.window;
 const doc=new EventTarget(),win=new EventTarget(),canvas=new EventTarget();
 globalThis.document=doc;globalThis.window=win;win.parent=win;win.document=doc;doc.documentElement={dataset:{}};doc.pointerLockElement=canvas;
 const input=new Input(canvas,()=>{});
 function key(type,code,ctrlKey=false,repeat=false){const e=new Event(type,{cancelable:true});Object.assign(e,{code,ctrlKey,repeat});doc.dispatchEvent(e);return e;}
 try{
  for(const ctrl of ['ControlLeft','ControlRight']){
   for(const [code,dir] of [['KeyW','forward'],['KeyA','left'],['KeyS','back'],['KeyD','right']]){
    input.clear();assert(key('keydown',ctrl,true).defaultPrevented);assert(key('keydown',code,true).defaultPrevented);
    assert(input.sample(false).crouch);assert(input.movement(false)[dir]);
    assert(key('keydown','KeyR',true).defaultPrevented);assert(!input.consumeCombat().reload);assert(input.movement(false).crouch&&input.movement(false)[dir]);
    key('keyup',ctrl);assert(!input.sample(false).crouch);assert(input.movement(false)[dir]);key('keyup',code);assert(!input.movement(false)[dir]);
    key('keydown',code);key('keydown',ctrl,true);assert(input.sample(false).crouch&&input.movement(false)[dir]);key('keyup',code,true);assert(input.movement(false).crouch&&!input.movement(false)[dir]);key('keyup',ctrl);
   }
  }
  key('keydown','KeyC');key('keydown','ControlLeft',true);key('keyup','ControlLeft');assert(input.sample(false).crouch);key('keyup','KeyC');assert(!input.sample(false).crouch);
  key('keydown','ControlLeft',true);key('keydown','KeyW',true);key('keydown','Space',true);assert(input.movement(false).crouch);assert(input.sample(false).jump);assert(!input.sample(false).jump);
  doc.dispatchEvent(new Event('pointerlockchange'));assert(!input.sample(false).crouch&&!input.movement(false).forward);
  doc.pointerLockElement=null;assert(!key('keydown','KeyW',true).defaultPrevented);assert(!input.movement(false).forward);
 }finally{globalThis.document=oldDoc;globalThis.window=oldWin;}
});
