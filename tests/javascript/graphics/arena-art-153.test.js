import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {MAPS} from '../../../public/js/world/map.js';
import {artFor,planArenaArt,planRampArt,planBackdrop,artBatches} from '../../../public/js/world/arena-art.js';
import {updateDecorationLOD} from '../../../public/js/engine/decoration-lod.js';
const maps=Object.keys(MAPS).map(id=>JSON.parse(fs.readFileSync(new URL(`../../../public/data/maps/${id}.json`,import.meta.url),'utf8')));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

test('nine art profiles are distinct and deterministically generated without mutating maps',()=>{assert.equal(new Set(maps.map(m=>artFor(m).style)).size,9);for(const map of maps){const before=JSON.stringify(map);const a=artBatches(map);assert.deepEqual(a,artBatches(map));assert.equal(JSON.stringify(map),before);assert.ok(a.length>0&&a.length<=10);assert.ok(a.reduce((n,b)=>n+b.position.length/9,0)<=2250);}});

test('architectural kits remain anchored to exposed physical faces, within local bounds and conservative depth',()=>{for(const m of maps){for(const {points,face:f,kind,tier} of planArenaArt(m)){assert.equal(points.length,4);const axis=f.axis,sign=f.sign,depths=points.map(p=>(p[axis]-f.plane)*sign);for(const d of depths)assert.ok(d>=-1e-8&&d<=0.05+1e-8);for(const p of points){assert.ok(p[f.u]>=Math.min(f.rect[0],f.rect[1])-1e-8&&p[f.u]<=Math.max(f.rect[0],f.rect[1])+1e-8);assert.ok(p[f.v]>=Math.min(f.rect[2],f.rect[3])-1e-8&&p[f.v]<=Math.max(f.rect[2],f.rect[3])+1e-8);}const a=sub(points[1],points[0]),b=sub(points[2],points[0]),n=cross(a,b);assert.ok(n[axis]*sign>0);const normal=[0,0,0];normal[axis]=sign;assert.ok(Math.abs(dot(a,normal))<0.051*len(a));assert.equal(tier<0,kind==='lamp-cap');assert.ok(!['red','blue'].includes(f.material));}}});

function len(a){return Math.hypot(a[0],a[1],a[2]);}

test('decorative batches stay finite and close to their face origins, without exaggerated protrusion',()=>{for(const m of maps){for(const p of planArenaArt(m)){const ds=p.points.map(q=>Math.abs(q[p.face.axis]-p.face.plane));assert.ok(Math.max(...ds)<=0.05+1e-8);}for(const b of artBatches(m)){assert.equal(b.position.length,b.color.length);assert.equal(b.position.length%18,0);assert.ok(b.color.every(v=>Number.isFinite(v)&&v>=0&&v<=1));for(let i=0;i<b.position.length;i+=3)assert.ok(Math.hypot(b.position[i],b.position[i+2])<=b.radius+1e-8);}}});

test('all external scenery is entirely outside the playable rectangle',()=>{for(const m of maps){const b=planBackdrop(m);assert.ok(b.length>=8&&b.length<=12);for(const p of b)assert.ok(Math.abs(p.z)-p.d/2>m.depth/2+5);}});

test('LOD respects region bounds and detail tier while maximum shows every batch',()=>{const obj={position:{x:0,z:0},visible:true,userData:{lodRadius:12,lodFactor:.58}};updateDecorationLOD([obj],30,0,'low');assert.equal(obj.visible,true);updateDecorationLOD([obj],41,0,'low');assert.equal(obj.visible,false);updateDecorationLOD([obj],38,0,'low');assert.equal(obj.visible,false);updateDecorationLOD([obj],30,0,'low');assert.equal(obj.visible,true);updateDecorationLOD([obj],9999,0,'ultra');assert.equal(obj.visible,true);});

test('ramp markings are entirely on the inclined physical top, not new rails',()=>{for(const m of maps){const art=planRampArt(m);assert.equal(art.length,2*m.ramps.length);for(const p of art){const r=p.ramp;for(const [x,y,z] of p.points){assert.ok(x>=r.x-r.w/2&&x<=r.x+r.w/2&&z>=r.z0&&z<=r.z1);assert.ok(Math.abs(y-(r.h0+(r.h1-r.h0)*(z-r.z0)/(r.z1-r.z0)))<1e-9);}}}});
