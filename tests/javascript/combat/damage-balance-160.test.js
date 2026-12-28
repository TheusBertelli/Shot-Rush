import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WEAPONS,validLoadout,BUDGET,MAX_SLOTS,KNIFE} from '../../../public/js/weapons/config.js';
import {damageFor} from '../../../public/js/weapons/ballistics.js';
import {absorb,armorCap} from '../../../public/js/weapons/survival.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const before=read('../../fixtures/combat/damage-balance-baseline.json'), fixture=read('../../fixtures/combat/damage-balance-fixture.json');
const by=id=>WEAPONS.find(w=>w.id===id);
const damage=(w,d,mult=1)=>damageFor(w,{distance:d,part:{mult}});
test('only the documented virtual balance attributes change',()=>{
 const expected={"comet": {"damage": 150, "splashScale": 0.846}, "smg": {"spread": 0.0058, "description": "Leve e ágil. Spray curto, com pouca subida.", "falloff": 0.4}, "pistol": {"spread": 0.0039}, "atlas": {"cost": 4, "spread": 0.009, "description": "Fogo contínuo. A mira estabiliza o spray prolongado."}, "ak": {"cost": 5, "description": "Rajadas precisas. Puxe para baixo e compense o arco lateral.", "falloffStart": 16, "falloff": 0.6}, "laser": {"cost": 4, "damage": 38}};
 assert.deepEqual(WEAPONS.slice(before.length).map(w=>[w.id,w.damage,w.mag,w.cost]),
    [['m4a1',34,30,5],['revolver',56,6,2]]);
 assert.deepEqual(WEAPONS.slice(0,before.length),before.map(w=>({...w,...expected[w.id]})));
 assert.deepEqual(WEAPONS,read('../../../server/data/rules.json').weapons);
});
test('all inventory choices and armor use the revised prices within eight credits',()=>{
 assert.equal(BUDGET,8);assert.equal(MAX_SLOTS,2);
 for(let a=0;a<WEAPONS.length;a++)for(let b=0;b<WEAPONS.length;b++)for(let vest=0;vest<=2;vest++){
  assert.equal(validLoadout([a,b],vest),a!==KNIFE&&b!==KNIFE&&a!==b&&WEAPONS[a].cost+WEAPONS[b].cost+vest<=8);
 }
});
test('calibration preserves close-range game thresholds and makes distinct range curves',()=>{
 const old=id=>before.find(w=>w.id===id);
 assert.equal(damage(by('ak'),3),damage(old('ak'),3));
 assert.equal(damage(by('smg'),3),damage(old('smg'),3));
 assert.ok(damage(by('smg'),24)>damage(old('smg'),24));
 assert.ok(damage(by('ak'),40)<damage(old('ak'),40));
 assert.ok(damage(by('laser'),16)>damage(old('laser'),16));
});
test('fictional damage curves are monotonic, finite and respect cover attenuation',()=>{
 for(const w of WEAPONS.filter(w=>!w.blast))for(const mult of [.75,1,2.5]){
  let prev=Infinity;
  for(let d=0;d<=w.range;d+=.25){
   const hit={distance:d,part:{mult}},n=damageFor(w,hit);
   assert.ok(Number.isFinite(n)&&n>=0&&n<=prev);prev=n;
   if(w.penetration!=='none')assert.ok(damageFor(w,{...hit,penetrationFactor:.5})<=n);
  }
 }
});
test('fixed knife damage is independent of hit region, as in server',()=>{
 for(const mult of [.75,1,2.5])assert.equal(damage(by('knife'),1,mult),by('knife').damage);
});
test('armor absorption keeps existing rules across all synthetic samples',()=>{
 for(const s of fixture.samples){
  const n=damageFor(by(s.id),{distance:s.distance,part:{mult:s.mult},penetrationFactor:s.factor});
  assert.equal(n,s.after);
  for(const vest of [0,1,2]){const cap=armorCap(vest),a={hp:100,armor:cap,quiet:5};assert.equal(absorb(a,n),Math.min(cap,n));assert.equal(a.hp,Math.max(0,100-Math.max(0,n-cap)));assert.equal(a.armor,Math.max(0,cap-n));assert.equal(a.quiet,0);}
 }
});
