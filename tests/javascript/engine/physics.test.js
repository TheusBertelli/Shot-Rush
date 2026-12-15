import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createPlayer,stepPlayer,FIXED_DT,RULES} from '../../../public/js/engine/physics.js';import {chooseSpawn} from '../../../public/js/world/map.js';
const map=JSON.parse(fs.readFileSync(new URL('../../../public/data/maps/arena.json',import.meta.url)));
const empty={blocks:[],ramps:[]};const run=(p,input,n,m=empty)=>{for(let i=0;i<n;i++)stepPlayer(p,input,m,FIXED_DT);return p;};
test('movement forward, normalized diagonal and counter-strafe',()=>{const a=createPlayer({x:0,y:0,z:0}),b=createPlayer({x:0,y:0,z:0});run(a,{forward:true},240);run(b,{forward:true,right:true},240);assert(a.z < -10);assert(Math.abs(Math.hypot(b.vx,b.vz)-RULES.walk)<.001);run(a,{back:true},20);assert(a.vz>0);});
test('wall blocking and sliding',()=>{const p=createPlayer({x:0,y:0,z:2});const m={blocks:[{x:0,z:0,y:0,w:20,d:1,h:4}],ramps:[]};run(p,{forward:true,right:true},100,m);assert(p.z>=.5+RULES.radius-.001);assert(p.x>2);});
test('jump, gravity, landing',()=>{const p=createPlayer({x:0,y:0,z:0});stepPlayer(p,{jump:true},empty);run(p,{},24);assert(p.y>.7);run(p,{},120);assert.equal(p.y,0);assert(p.grounded);});
test('crouch transitions and prevents standing through ceiling',()=>{const p=createPlayer({x:0,y:0,z:0});run(p,{crouch:true},60);assert.equal(p.height,RULES.crouchHeight);const m={blocks:[{x:0,z:0,y:1.3,w:2,d:2,h:.3}],ramps:[]};run(p,{},60,m);assert(p.height<=1.30001);});
test('ramp climb and descent along eastern route',()=>{const p=createPlayer({x:11.8,y:0,z:-14,yaw:Math.PI});run(p,{forward:true},205,map);assert(p.z>-5);assert(p.y>2.35);run(p,{forward:true},390,map);assert(p.z>13);assert(p.y<.05);});
test('spawn farthest from enemy',()=>{const enemy={x:-17,z:-25};const s=chooseSpawn(map,[enemy]);assert.equal(s.team,'red');assert.equal(s.x,17);});
test('all spawns outside solid blocks',()=>{for(const s of map.spawns)for(const b of map.blocks)assert(!(Math.abs(s.x-b.x)<b.w/2+RULES.radius&&Math.abs(s.z-b.z)<b.d/2+RULES.radius&&b.y<1.72),`${s.x},${s.z} inside ${b.id}`);});

test('jump height allows all tactical crates, but not arena walls',()=>{
 const p=createPlayer({x:0,y:0,z:0});let peak=0;
 stepPlayer(p,{jump:true},empty);
 for(let i=0;i<120;i++){peak=Math.max(peak,p.y);stepPlayer(p,{},empty);}
 assert(peak>Math.max(...map.blocks.filter(b=>b.material==='crate').map(b=>b.h))+.12);
 assert(peak<1.5);assert.equal(p.y,0);
});
for(const crate of map.blocks.filter(b=>b.material==='crate')){
 test(`crate ${crate.id}: blocks walking, supports jumping, standing and stepping off`,()=>{
  // Exercise the actual map, including the platform underneath elevated cover.
  const p=createPlayer({x:crate.x,y:crate.y,z:crate.z+crate.d/2+RULES.radius+.16});
  run(p,{forward:true},36,map);
  assert(p.z>=crate.z+crate.d/2+RULES.radius-.002,'walked through crate');
  assert(Math.abs(p.y-crate.y)<.001);
  stepPlayer(p,{forward:true,jump:true},map);
  // Approach until sufficiently inside the leading edge, then brake in mid-air.
  for(let i=0;i<150;i++){
   const forward=p.z>crate.z+.30;
   stepPlayer(p,{forward},map);
   if(p.grounded&&Math.abs(p.y-(crate.y+crate.h))<.001)break;
  }
  assert(p.grounded,'did not land');assert(Math.abs(p.y-crate.y-crate.h)<.001,`landed at ${p.y}`);
  run(p,{},60,map);assert(p.grounded);assert(Math.abs(p.y-crate.y-crate.h)<.001);
  // Move back off the front face onto its original supporting floor.
  run(p,{back:true},75,map);run(p,{},120,map);
  assert(p.grounded);assert(Math.abs(p.y-crate.y)<.001,`did not return to base: ${p.y}`);
 });
}
test('jumping against a tall wall never crosses it',()=>{
 const m={blocks:[{x:0,z:0,y:0,w:20,d:1,h:3.8}],ramps:[]};
 const p=createPlayer({x:0,y:0,z:1});run(p,{forward:true},30,m);
 stepPlayer(p,{forward:true,jump:true},m);run(p,{forward:true},160,m);
 assert(p.z>=.5+RULES.radius-.001);assert.equal(p.y,0);
});

test('tactical friction stops in 150–220 ms; counter-strafe reaches zero much faster',()=>{
 const p=createPlayer({x:0,y:0,z:0});run(p,{right:true},120);assert.equal(p.vx,RULES.sprint);
 let n=0;while(p.vx>1e-8&&n<120){run(p,{},1);n++;}assert.ok(n*FIXED_DT>=.15&&n*FIXED_DT<=.22);
 run(p,{right:true},120);let k=0;while(p.vx>1e-8&&k<120){run(p,{left:true},1);k++;}assert.ok(k*FIXED_DT<.09);assert.ok(Math.abs(p.vx)<1e-8);run(p,{left:true},1);assert.ok(p.vx<0);
});
test('inverted shift and default run use the same walk ratio; knife bonus remains above 100%',()=>{
 for(const sprint of [false,true]){const p=createPlayer({x:0,y:0,z:0});run(p,{forward:true,shift:!sprint,sprint},120);assert.ok(Math.abs(Math.hypot(p.vx,p.vz)-RULES.sprint*.52)<1e-8);assert.equal(p.moveMode,'walk');run(p,{forward:true,shift:sprint,sprint,speedScale:1.18},120);assert.ok(Math.abs(Math.hypot(p.vx,p.vz)-RULES.sprint*1.18)<1e-8);}
});
test('crouch fatigue slows repeated presses and recovers after a quiet second',()=>{
 const p=createPlayer({x:0,y:0,z:0});run(p,{crouch:true},1);const first=RULES.height-p.height;run(p,{},1);run(p,{crouch:true},1);assert.ok(RULES.height-p.height<first);run(p,{},150);run(p,{crouch:true},1);assert.ok(Math.abs(RULES.height-p.height-first)<1e-8);
});
test('crouch jump raises feet without scaling torso, and landing penalty recovers',()=>{
 const p=createPlayer({x:0,y:0,z:0});run(p,{right:true},120);run(p,{right:true,jump:true},1);let peak=0;
 while(!p.grounded){run(p,{crouch:true},1);peak=Math.max(peak,p.y);}assert.ok(peak>1.85&&peak<1.95);assert.equal(p.height,RULES.crouchHeight);assert.ok(p.landLeft>.29);assert.ok(p.jumpStamina<1);assert.ok(Math.abs(p.vx)<RULES.sprint);
 const stamina=p.jumpStamina;run(p,{jump:true},1);assert.ok(p.vy<RULES.jump-RULES.gravity*FIXED_DT);assert.ok(p.jumpStamina<stamina);run(p,{},200);assert.equal(p.landLeft,0);assert.equal(p.jumpStamina,1);
});
test('air strafe bends flight without boosting beyond the configured speed cap',()=>{
 const p=createPlayer({x:0,y:0,z:0});run(p,{forward:true},120);run(p,{forward:true,jump:true},1);const before=p.vx;
 for(let i=0;i<55;i++){p.yaw+=.009;run(p,{right:true},1);assert.ok(Math.hypot(p.vx,p.vz)<=RULES.sprint*RULES.airSpeedCap+1e-8);}assert.ok(p.vx>before+1);assert.ok(!p.grounded);
});

test('running crouch-jump reaches a 1.85 m crate without intersecting its hull',async()=>{
 const {blocked}=await import('../../../public/js/engine/physics.js');const m={blocks:[{x:0,y:0,z:0,w:1.5,h:1.85,d:1.5}],ramps:[]};
 const p=createPlayer({x:0,y:0,z:2.9});p.vz=-RULES.sprint;run(p,{forward:true,jump:true},1,m);for(let i=0;i<160;i++){run(p,{forward:true,crouch:true},1,m);assert.ok(!blocked(m,p.x,p.z,p.y,p.height));if(p.grounded&&p.y>1.8)break;}assert.ok(p.grounded);assert.equal(p.y,1.85);
});
test('grounded ramp traversal retains horizontal speed and does not trigger a landing slowdown',()=>{
 const m={blocks:[{x:0,y:0,z:2.5,w:6,d:5,h:2}],ramps:[{x:0,w:6,z0:-5,z1:0,h0:0,h1:2}]};const p=createPlayer({x:0,y:0,z:-7,yaw:Math.PI});run(p,{forward:true},25,m);assert.ok(p.grounded);
 while(p.z<1){run(p,{forward:true},1,m);assert.ok(p.grounded);assert.equal(p.landLeft,0);assert.ok(Math.abs(Math.hypot(p.vx,p.vz)-RULES.sprint)<1e-8);}
 assert.equal(p.y,2);run(p,{},30,m);p.yaw=0;run(p,{forward:true},30,m);while(p.z> -5.5){run(p,{forward:true},1,m);assert.ok(p.grounded);assert.equal(p.landLeft,0);assert.ok(Math.abs(Math.hypot(p.vx,p.vz)-RULES.sprint)<1e-8);}
 assert.equal(p.y,0);
});
