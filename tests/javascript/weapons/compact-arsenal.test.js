import test from 'node:test';import assert from 'node:assert/strict';
import {WEAPONS,KNIFE,MAX_SLOTS,BUDGET,validLoadout,restoreLoadout,serializeLoadout,dispersion} from '../../../public/js/weapons/config.js';
import {damageFor} from '../../../public/js/weapons/ballistics.js';
import {Arsenal} from '../../../public/js/weapons/arsenal.js';
const [smg,pistol,sniper,lmg,launcher,shotgun,rifle,knife]=WEAPONS;
test('only requested archetypes remain, eight credits and two paid slots',()=>{assert.deepEqual(WEAPONS.map(w=>w.kind),['smg','pistol','sniper','lmg','launcher','shotgun','rifle','knife','rifle','rifle','pistol']);assert.equal(MAX_SLOTS,2);assert.equal(BUDGET,8);assert.equal(KNIFE,7);assert.equal(knife.cost,0);});
test('all possible pairs obey the budget, symmetric order, no duplicate weapons',()=>{let pairs=0;for(let a=0;a<WEAPONS.length;a++)for(let b=a+1;b<WEAPONS.length;b++){if(a===KNIFE||b===KNIFE)continue;const legal=WEAPONS[a].cost+WEAPONS[b].cost<=8;assert.equal(validLoadout([a,b]),legal);assert.equal(validLoadout([b,a]),legal);if(legal)pairs++;}assert.equal(pairs,31);for(let a=0;a<WEAPONS.length;a++){if(a===KNIFE)continue;assert.ok(validLoadout([a]));assert.ok(!validLoadout([a,a]));}assert.ok(!validLoadout([0,1,2]));});
test('saved equipment uses stable IDs; prior index arrays migrate without reinterpretation',()=>{assert.deepEqual(restoreLoadout(['comet','pistol'],[0,1,3]),[4,1]);assert.deepEqual(restoreLoadout(null,[0,1,3]),[0,1]);assert.deepEqual(restoreLoadout(null,[14,3,9]),[4,1]);assert.deepEqual(restoreLoadout(null,[12,14,4]),[2]);assert.deepEqual(restoreLoadout(null,[99,'x',-1]),[0,1]);assert.deepEqual(serializeLoadout([3,1]),['atlas','pistol']);assert.ok(validLoadout(restoreLoadout(['comet','atlas'],null)));});
test('balance: SMG trades sustained damage for mobility; LMG retains range and capacity, pistol trades speed for lower output',()=>{const hit=(w,d)=>damageFor(w,{distance:d,part:{mult:1}});const ttk=(w,d)=>(Math.ceil(100/hit(w,d))-1)*w.interval;assert.ok(smg.speed>lmg.speed&&smg.cost<lmg.cost);assert.ok(ttk(smg,5)<ttk(pistol,5));assert.ok(ttk(lmg,40)<ttk(smg,40));assert.ok(lmg.mag>smg.mag&&lmg.reload>smg.reload);assert.ok(pistol.speed>smg.speed&&pistol.reload<smg.reload);assert.equal(hit(sniper,40),125);assert.ok(sniper.interval>1&&launcher.mag===1&&launcher.reserve===3);assert.ok(knife.speed>pistol.speed);});
test('scoped sniper movement penalty and clean ADS; knife has zero spread',()=>{const p={vx:0,vz:0,grounded:true,height:1.72};for(const w of WEAPONS.slice(0,KNIFE))assert.ok(dispersion(w,p,true)<dispersion(w,p,false));assert.ok(dispersion(sniper,{...p,vx:5},true)>dispersion(smg,{...p,vx:5},true));assert.equal(dispersion(knife,p,true),0);});
test('one equipped firearm still gives direct access to knife, vacant slot does not change weapon',()=>{const p={yaw:0,pitch:0,vx:0,vz:0,height:1.72,grounded:true},a=new Arsenal({blocks:[],ramps:[]},[],()=>{},()=>0,[4]);a.tick(1/120,{select:1},p,[0,1,0]);assert.equal(a.index,4);a.tick(1/120,{select:2},p,[0,1,0]);assert.equal(a.index,KNIFE);a.tick(1/120,{cycle:1},p,[0,1,0]);assert.equal(a.index,4);});

test('M4A1 and R-357 persist across modes and share the same eight-credit budget', async () => {
    const { exerciseConfig } = await import('../../../public/js/entities/training-session.js');
    const kit = [9,10];
    assert.deepEqual(serializeLoadout(kit), ['m4a1','revolver']);
    assert.deepEqual(restoreLoadout(serializeLoadout(kit)),kit);
    assert.equal(validLoadout(kit,1),true);
    assert.equal(validLoadout(kit,2),false);
    for (const weapon of kit) assert.equal(exerciseConfig({weapon}).weapon,weapon);
    for (const weapon of [KNIFE,11,9.5,'10']) assert.equal(exerciseConfig({weapon}).weapon,-1);
});
