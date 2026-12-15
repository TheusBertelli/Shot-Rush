import fs from 'node:fs';import {MAPS} from '../../public/js/world/map.js';import {navigationFor,traversable} from '../../public/js/world/navigation.js';import {blocked,RULES} from '../../public/js/engine/physics.js';import {cast} from '../../public/js/weapons/ballistics.js';import {indexStaticMap} from '../../public/js/world/spatial-index.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=n=>({x:n.x,y:n.y,z:n.z});
const visible=(m,a,b)=>{const d=distance(a,b);return d>0&&!cast(m,[],[a.x,1.6,a.z],[(b.x-a.x)/d,0,(b.z-a.z)/d],d).world;};
for(const base of Object.keys(MAPS))for(const mode of ['tdm','ffa']){
 const id=base+(mode==='ffa'?'-ffa':''),file=`public/data/maps/${id}.json`,m=JSON.parse(fs.readFileSync(file));const map=indexStaticMap(m),nav=navigationFor(map);const ground=nav.walkable.filter(n=>n.y===0&&n.edges.length>=4);
 const safe=n=>!blocked(map,n.x,n.z,n.y,RULES.height)&&Math.abs(n.x)<m.width/2-1.5&&Math.abs(n.z)<m.depth/2-1.5&&[[-.5,0],[.5,0],[0,-.5],[0,.5]].every(([dx,dz])=>!blocked(map,n.x+dx,n.z+dz,n.y,RULES.height));
 const candidates=ground.filter(n=>n.x%2===0&&n.z%2===0&&safe(n)).map(n=>({...point(n),cover:Array.from({length:8},(_,i)=>cast(map,[],[n.x,1.6,n.z],[Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4)],6)).filter(h=>h.world&&h.distance<=5).length})).filter(n=>n.cover>0);
 if(mode==='ffa'){
  const chosen=[];for(let i=0;i<24;i++){const q=i%4;let best=null,score=-Infinity;for(const n of candidates){if(quadrantOf(n)!==q||chosen.some(a=>distance(n,a)<3.8))continue;const spacing=Math.min(20,...chosen.map(a=>distance(n,a))),los=chosen.filter(a=>distance(n,a)<24&&visible(map,n,a)).length;const v=spacing-3*los+Math.min(n.cover,3)*1.2;if(v>score){score=v;best=n;}}if(!best)throw Error(`${id}: no spawn ${i}`);chosen.push(best);}
  m.spawns=chosen.map(n=>{const dir=Array.from({length:8},(_,i)=>{const yaw=i*Math.PI/4;const hit=cast(map,[],[n.x,1.6,n.z],[-Math.sin(yaw),0,-Math.cos(yaw)],10);return {yaw,d:hit.distance};}).sort((a,b)=>b.d-a.d)[0];return {...point(n),yaw:dir.yaw};});
 }else{for(const s of m.spawns)if(blocked(map,s.x,s.z,s.y,RULES.height))Object.assign(s,point(nav.nearest(s)));}
 for(const s of m.tdmSpawns)if(blocked(map,s.x,s.z,s.y,RULES.height))throw Error(id+' blocked TDM spawn');
 for(const a of [...m.waypoints,...m.arenaDesign.landmarks]){const n=nav.nearest(a);Object.assign(a,point(n));}
 if(mode==='ffa'){
  const pool=candidates.filter(n=>m.spawns.every(s=>distance(n,s)>2)).map(n=>({...n,motionAxis:['x','z'].find(axis=>[-1.4,1.4].every(v=>traversable(map,n,{...n,[axis]:n[axis]+v})))})).filter(n=>n.motionAxis);
  const selected=[];for(let i=0;i<8;i++){const options=pool.filter(n=>quadrantOf(n)===i%4&&selected.every(s=>distance(n,s)>4));const best=options.sort((a,b)=>Math.min(20,...selected.map(s=>distance(b,s)))-Math.min(20,...selected.map(s=>distance(a,s))))[0];if(!best)throw Error(id+' insufficient targets');selected.push(best);}
  m.trainingTargets=selected.map((n,i)=>({id:`T-${i+1}`,...point(n),motionAxis:n.motionAxis}));
 }else for(const t of m.trainingTargets)if(blocked(map,t.x,t.z,t.y,RULES.height))Object.assign(t,point(nav.nearest(t)));
 fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');console.log(id,m.spawns.length,m.trainingTargets.length,nav.walkable.length);
}
function quadrantOf(n){return (n.x>=0?1:0)+(n.z>=0?2:0);}
