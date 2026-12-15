// Offline only. Candidate positions come from the real connected navigation graph.
import fs from 'node:fs';import {MAPS} from '../../public/js/world/map.js';import {cast} from '../../public/js/weapons/ballistics.js';import {indexStaticMap} from '../../public/js/world/spatial-index.js';
const read=p=>JSON.parse(fs.readFileSync(p));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const visible=(m,a,b)=>{const d=distance(a,b);return d>0&&!cast(m,[],[a.x,1.6,a.z],[(b.x-a.x)/d,0,(b.z-a.z)/d],d).world;};
for(const id of Object.keys(MAPS)){
 const file=`public/data/maps/${id}.json`,m=read(file),map=indexStaticMap(m),g=read(`server/data/navigation/${id}.json`),ground=g.walkable.map(i=>g.nodes[i]).filter(n=>Math.abs(n.y)<.001),clear=ground.filter(n=>n.edges.length>=4&&Math.abs(n.x)<m.width/2-1.5&&Math.abs(n.z)<m.depth/2-8&&!m.blocks.some(b=>Math.abs(n.x-b.x)<b.w/2+.44&&Math.abs(n.z-b.z)<b.d/2+.31&&b.y<1.74&&b.y+b.h>0)&&!m.ramps.some(r=>Math.abs(n.x-r.x)<r.w/2+.7&&n.z>r.z0-.7&&n.z<r.z1+.7));
 const candidates=clear.filter(n=>n.x%2===0&&n.z%2===0).map(n=>{const rays=Array.from({length:8},(_,i)=>cast(map,[],[n.x,1.6,n.z],[Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4)],8));return {x:n.x,y:0,z:n.z,cover:rays.filter(h=>h.world&&h.distance<=5).length};}).filter(n=>n.cover>=1);
 // Keep a verified Foundry regression start on the western floor. Other starts
 // are chosen by separation, occlusion and local cover, not by lane or objective.
 const chosen=[];if(id==='foundry')chosen.push({...m.spawns[0],cover:1});
 while(chosen.length<16){const side=chosen.filter(n=>n.z<0).length<=chosen.filter(n=>n.z>=0).length?-1:1;
  let best=null,score=-Infinity;for(const n of candidates){if((n.z<0?-1:1)!==side||chosen.some(q=>distance(n,q)<4))continue;const spacing=Math.min(18,...chosen.map(q=>distance(n,q))),los=chosen.reduce((s,q)=>s+(distance(n,q)<24&&visible(map,n,q)?1:0),0);const v=spacing-3*los+Math.min(n.cover,3)*.8;if(v>score){best=n;score=v;}}
  if(!best)throw Error(id+' insufficient safe spawn candidates');chosen.push(best);
 }
 m.spawns=chosen.map(({x,z})=>({x,y:0,z,yaw:Math.atan2(x,z),team:z<0?'blue':'red'}));
 // Resolve authored landmarks to a reachable node, preferring intended height.
 for(const p of m.arenaDesign.landmarks){let best=null,d=Infinity;for(const i of g.walkable){const n=g.nodes[i],v=(n.x-p.x)**2+(n.z-p.z)**2+9*(n.y-p.y)**2;if(v<d){best=n;d=v;}}if(d>9)throw Error(id+' inaccessible landmark '+p.name+' '+d);Object.assign(p,{x:best.x,y:best.y,z:best.z});}
 // Keep valid original patrol points; choose distributed replacements where needed.
 const pool=ground.filter(n=>n.edges.length>=4),nearest=p=>pool.reduce((a,n)=>distance(n,p)<distance(a,p)?n:a,pool[0]);
 const used=new Set(),patrol=[];for(const p of m.waypoints){const n=nearest(p);if(used.has(n.id))continue;used.add(n.id);patrol.push({id:`w${patrol.length}`,x:n.x,y:n.y,z:n.z});}
 for(const p of m.arenaDesign.landmarks){patrol.push({id:`w${patrol.length}`,x:p.x,y:p.y,z:p.z});}
 m.waypoints=patrol;m.trainingTargets=chosen.filter((_,i)=>i%2===0).map((n,i)=>({id:`T-${i+1}`,x:n.x,y:0,z:n.z}));
 fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');console.log(id,chosen.length,patrol.length);
}
