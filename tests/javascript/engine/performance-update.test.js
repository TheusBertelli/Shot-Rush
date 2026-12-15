import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {indexStaticMap,nearbyBlocks,nearbyRamps} from '../../../public/js/world/spatial-index.js';
import {MAPS,loadMap} from '../../../public/js/world/map.js';
import {blocked,createPlayer,stepPlayer,RULES} from '../../../public/js/engine/physics.js';
import {Navigation} from '../../../public/js/world/navigation.js';
import {FrameProfile} from '../../../public/js/engine/profile.js';
const get=id=>JSON.parse(fs.readFileSync(new URL(`../../../public/data/maps/${id}.json`,import.meta.url)));
for(const id of Object.keys(MAPS))test(`${id}: indexed collision and navigation preserve exact results`,()=>{
 const original=get(id),map=indexStaticMap(get(id));
 // Grid boundaries, both sides of each collider, multiple elevations.
 for(const b of original.blocks)for(const x of [b.x-b.w/2-.31,b.x,b.x+b.w/2+.31])for(const z of [b.z-b.d/2-.31,b.z,b.z+b.d/2+.31])for(const y of [0,b.y,b.y+b.h])assert.equal(blocked(map,x,z,y,RULES.height),blocked(original,x,z,y,RULES.height));
 const nav=new Navigation(map),data=JSON.parse(fs.readFileSync(new URL(`../../../server/data/navigation/${id}.json`,import.meta.url)));assert.deepEqual(nav.nodes,data.nodes);assert.deepEqual(nav.walkable.map(n=>n.id),data.walkable);
 const a=createPlayer(map.spawns[0]),b=createPlayer(original.spawns[0]);for(let i=0;i<1200;i++){const cmd={forward:i%160<100,back:i%160>=100,left:i%90<40,shift:i%200<30,crouch:i%180<30,jump:i%120===0};stepPlayer(a,cmd,map);stepPlayer(b,cmd,original);assert.deepEqual(a,b);}
 assert.ok(nearbyBlocks(map,0,0).length<=map.blocks.length);assert.ok(nearbyRamps(map,0,0).length<=map.ramps.length);
});
test('map loads share in-flight work, cache at most three maps and retry errors',async()=>{
 const old=globalThis.fetch;let calls=0,fail=true;
 globalThis.fetch=async url=>{calls++;const id=url.split('/').at(-1).split('.')[0];if(id==='metro'&&fail){fail=false;return {ok:false};}return {ok:true,json:async()=>get(id)};};
 try{const [a,b]=await Promise.all([loadMap('foundry'),loadMap('foundry')]);assert.equal(a,b);assert.equal(calls,1);assert.equal(await loadMap('foundry'),a);await assert.rejects(loadMap('metro'));await loadMap('metro');await loadMap('oasis');await loadMap('outpost');assert.notEqual(await loadMap('foundry'),a);assert.equal(calls,6);}finally{globalThis.fetch=old;}
});
test('extended profile records bounded CPU samples and graphics counters',()=>{const p=new FrameProfile(3),info={render:{triangles:50,lines:1,points:2},memory:{geometries:3,textures:4}};p.sample(.01,2,1,info,5);p.sample(.02,2,1,info,6);p.sample(.03,2,1,info,7);p.sample(.04,2,1,info,8);assert.deepEqual(p.extended(),{p99FrameMs:40,onePercentLowFPS:25,cpuFrameP95Ms:8,cpuSamples:3,resources:{triangles:50,lines:1,points:2,geometries:3,textures:4}});p.reset();assert.equal(p.extended(),null);});
