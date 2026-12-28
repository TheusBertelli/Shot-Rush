import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {WEAPONS} from '../../../public/js/weapons/config.js';import {drawTime} from '../../../public/js/weapons/arsenal.js';import {choreography,createChoreography} from '../../../public/js/weapons/choreography.js';
import {WORLD_WEAPONS} from '../../../public/js/weapons/world-model.js';import {WORLD_WEAPONS as OLD_WORLD} from '../../../public/js/labs/baseline132/weapons/world-model.js';
import {Vector3} from '../../fixtures/doubles/weapon-bounds-double.mjs';
const double=new URL('../../fixtures/doubles/weapon-bounds-double.mjs',import.meta.url);
async function load(rel){const url=new URL('../../../public/js/'+rel,import.meta.url),source=fs.readFileSync(url,'utf8').replace("'/vendor/three.module.js'",JSON.stringify(double.href)).replace(/import\s*\{\s*bevelBox\s*\}\s*from\s*'[^']+';/,'const bevelBox=(w,h,d)=>new THREE.BoxGeometry(w,h,d);').replace(/from '(\.\.?\/[^']+)'/g,(_,path)=>`from '${new URL(path,url).href}'`);return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).ViewModel;}
const [ViewModel,Baseline]=await Promise.all([load('weapons/viewmodel.js'),load('labs/baseline132/weapons/viewmodel.js')]);
const player={vx:0,vz:0,yaw:0},a=(i,t=1)=>({index:i,weapon:WEAPONS[i],reloadLeft:WEAPONS[i].reload*(1-t),drawLeft:0,attackAge:Infinity,attackVariant:0,recoil:0});
function sample(v,i,t,dt){v.update(dt,a(i,t),player,false,0,0,0,true);return v.models[i];}
function projected(model, aspect = 16/9) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, near = Infinity, meshes = 0;
    const excluded = new Set([model.right, model.support, model.knifeHand, model.flash]);
    for (const arm of model.arms ?? []) {
        for (const node of [arm.upper, arm.lower, arm.cuff]) excluded.add(node);
    }
    const scale = Math.tan(63 * Math.PI / 360);
    function include(p) {
        near = Math.min(near, -p.z);
        if (p.z >= -.025) return;
        const x = p.x / (-p.z * scale * aspect), y = p.y / (-p.z * scale);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
    }
    function walk(o) {
        if (!o.visible) return;
        if (excluded.has(o)) {
            if (model.magazine?.parent === o) walk(model.magazine);
            return;
        }
        const bounds = o.geometry?.bounds;
        const positions = o.geometry?.attributes?.position;
        if (o.isMesh) meshes++;
        if (bounds) {
            for (let k = 0; k < 8; k++) {
                include(o.localToWorld(new Vector3(bounds[k&1?3:0], bounds[k&2?4:1], bounds[k&4?5:2])));
            }
        } else if (positions?.count) {
            // ProfileGeometry returns real indexed buffers even under the scene double.
            for (let k = 0; k < positions.count; k++) {
                include(o.localToWorld(new Vector3(positions.getX(k), positions.getY(k), positions.getZ(k))));
            }
        }
        for (const c of o.children) walk(c);
    }
    walk(model.g);
    const area = 25 * Math.max(0, Math.min(1,x1)-Math.max(-1,x0)) * Math.max(0, Math.min(1,y1)-Math.max(-1,y0));
    return { area, center: x0 <= 0 && x1 >= 0 && y0 <= 0 && y1 >= 0, near, meshes };
}
test('Precision late reload uses dominant hand, no large local pose discontinuity and unchanged ADS visibility',()=>{const v=new ViewModel(),old=new Baseline(),w=WEAPONS[2],dt=w.reload/1000;sample(v,2,1,dt);sample(old,2,1,dt);let prior=null,max=0,active=0,oldCross=0;for(let k=0;k<=1000;k++){const t=k/1000,m=sample(v,2,t,dt);const priorModel=sample(old,2,t,dt);if(t<.65)continue;assert.equal(v.choreography.actionHand,0);const inside=(p,min,max)=>p.x>min[0]&&p.x<max[0]&&p.y>min[1]&&p.y<max[1]&&p.z>min[2]&&p.z<max[2];const receiver=[[-.0425,-.035,-.265],[.0425,.055,.035]],scope=[[-.058,.089,-.399],[.058,.205,-.033]];if(inside(priorModel.support.position,...receiver))oldCross++;for(const h of [m.right,m.support]){assert.equal(inside(h.position,...receiver),false,'palm center inside receiver proxy');assert.equal(inside(h.position,...scope),false,'palm center inside scope proxy');}for(const arm of m.arms){assert.ok(arm.reachError<1e-7);assert.ok(Math.abs(arm.elbow.distanceTo(arm.start)-.46)<1e-8);}if(v.choreography.rightHand>.25){active++;assert.ok(m.right.position.x>.04,'dominant hand stays outboard');}if(prior)max=Math.max(max,m.right.position.distanceTo(prior));prior=m.right.position.clone();}assert.ok(active>100);assert.ok(oldCross>0,'baseline crossing reproduced');assert.ok(max<.006,`max hand step ${max}`);v.update(.016,a(2),player,true,0,0,0);old.update(.016,a(2),player,true,0,0,0);assert.equal(v.models[2].g.visible,old.models[2].g.visible);assert.equal(v.models[2].g.visible,false);assert.deepEqual(v.models[2].flash.position.toArray(),[0,.034,-.85]);console.log('Precision baseline palm center in receiver proxy:',oldCross,'samples; new: 0. Max right palm step:',max.toFixed(6));});
test('Comet projected primitive bounds decrease at idle and across a full reload; muzzle local origin preserved',()=>{const old=new Baseline(),v=new ViewModel(),i=4,w=WEAPONS[i];const x=projected(sample(old,i,1,1/60)),y=projected(sample(v,i,1,1/60));let before=0,after=0,near=Infinity;for(let k=0;k<=250;k++){const t=k/250;before=Math.max(before,projected(sample(old,i,t,w.reload/250)).area);const p=projected(sample(v,i,t,w.reload/250));after=Math.max(after,p.area);near=Math.min(near,p.near);}console.log('Comet approximate projected bbox (16:9)',{oldIdle:x.area,newIdle:y.area,oldPeak:before,newPeak:after,newIdleCenter:y.center,minDepth:near});assert.ok(y.area>0 && Number.isFinite(near));assert.ok(y.area<x.area);assert.ok(after<before);assert.equal(y.center,false);assert.ok(near>.025);assert.deepEqual(v.models[i].flash.position.toArray(),[0,.045,-.6775]);});
test('all reload tracks continuous, seat at 68%, contact established before extraction',()=>{const p=createChoreography();for(const w of WEAPONS.filter(w=>w.reload)){let previous=null;for(let k=0;k<=2000;k++){const t=k/2000;choreography(a(WEAPONS.indexOf(w),t),0,false,p);const pose=[...p.root,...p.mag,...p.mechanism,p.hand,p.actionHand,p.rightHand];if(previous)assert.ok(Math.max(...pose.map((v,i)=>Math.abs(v-previous[i])))<.03,w.id);previous=pose;if(w.kind!=='shotgun'&&t===.68)assert.ok(Math.hypot(...p.mag)<1e-8,w.id);if(w.kind!=='shotgun'&&t<.28)assert.ok(Math.hypot(...p.mag)<1e-8,w.id);if(w.kind==='shotgun'?p.shell:Math.hypot(...p.mag)>1e-8)assert.ok(p.hand>.99999,w.id);}}});
test('eight world models preserve muzzle and limit additional instance parts',()=>{for(const [kind,w] of Object.entries(WORLD_WEAPONS)){const old=OLD_WORLD[kind];if(!old){assert.ok(['laser','revolver','m4a1'].includes(kind));assert.ok(w.parts.length<=32);assert.ok(w.parts.every(p=>p.w>0&&p.h>0&&p.d>0));continue;}assert.ok(Math.abs(w.tip[2]-old.tip[2])<.07);assert.equal(w.tip[1],old.tip[1]);assert.ok(w.parts.length-old.parts.length<=2,kind);assert.ok(w.parts.length<18,kind);assert.ok(w.parts.every(p=>p.w>0&&p.h>0&&p.d>0));console.log(`${kind}: ${old.parts.length} → ${w.parts.length} world parts`);}});

test('all weapon branches expose their functional visual anchors and keep raw primitive count bounded',()=>{const v=new ViewModel(),old=new Baseline();for(let i=0;i<WEAPONS.length;i++){const m=sample(v,i,1,1/60),b=sample(old,i,1,1/60);assert.ok(m.sockets.grip);if(WEAPONS[i].kind!=='knife'){assert.ok(m.sockets.foregrip&&m.sockets.magazine&&m.sockets.muzzle);assert.equal(m.sockets.muzzle,m.flash);}const x=projected(b).meshes,y=projected(m).meshes;assert.ok(y-x<=15);console.log(`${WEAPONS[i].id}: ${x} → ${y} raw weapon meshes (no compaction in double)`);}});

test('Comet equip path has a smaller peak projected bounding box and keeps weapon primitives in front of the near plane',()=>{const v=new ViewModel(),old=new Baseline(),i=4,duration=drawTime(WEAPONS[i]);let maxOld=0,maxNew=0,near=Infinity;for(let k=0;k<=250;k++){const state={...a(i),drawLeft:duration*(1-k/250)};for(const m of [old,v])m.update(duration/250,state,player,false,0,0,0,true);const p=projected(v.models[i]),q=projected(old.models[i]);maxOld=Math.max(maxOld,q.area);maxNew=Math.max(maxNew,p.area);near=Math.min(near,p.near);}console.log('Comet equip approximate peak bbox:',maxOld.toFixed(2),maxNew.toFixed(2),'minimum depth',near.toFixed(3));assert.ok(maxNew>0 && Number.isFinite(near));assert.ok(maxNew<maxOld);assert.ok(near>.025);});
