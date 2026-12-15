// Run with Node >=22, without a browser. No FPS or GPU claims.
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
import {Navigation} from '../../public/js/world/navigation.js';
import {indexStaticMap} from '../../public/js/world/spatial-index.js';
import {createPlayer,stepPlayer} from '../../public/js/engine/physics.js';
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
for(const id of ['foundry','industrial-zone','outpost']){
 const raw=fs.readFileSync(new URL(`../../public/data/maps/${id}.json`,import.meta.url),'utf8');
 const nav=[[],[]],movement=[[],[]];
 for(let trial=0;trial<6;trial++)for(const n of [trial%2,1-trial%2]){
  const map=JSON.parse(raw);let t=performance.now();if(n)indexStaticMap(map);new Navigation(map);const elapsed=performance.now()-t;if(trial)nav[n].push(elapsed);
  const p=createPlayer(map.spawns[0]);t=performance.now();for(let i=0;i<30000;i++)stepPlayer(p,{forward:i%160<100,back:i%160>=100,left:i%90<40,crouch:i%180<30,jump:i%120===0,shift:i%200<30},map);if(trial)movement[n].push(performance.now()-t);
 }
 console.log(JSON.stringify({map:id,navMs:nav.map(median),movement30kMs:movement.map(median)}));
}
