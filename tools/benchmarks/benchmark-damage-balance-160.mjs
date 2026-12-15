// Deterministic fictional game balance audit, not a real-world weapon model.
import fs from 'node:fs';
import {WEAPONS} from '../../public/js/weapons/config.js';
import {damageFor} from '../../public/js/weapons/ballistics.js';
const base=JSON.parse(fs.readFileSync(new URL('../../tests/fixtures/combat/damage-balance-baseline.json',import.meta.url),'utf8'));
const samples=[];
for(const w of WEAPONS.filter(w=>!w.blast)){
 const before=base.find(v=>v.id===w.id);
 const distances=w.kind==='knife'?[1]:[3,8,16,24,40,60,80].filter(d=>d<=w.range);
 for(const distance of distances) for(const mult of [.75,1,2.5]) for(const factor of [1,.5]){
  if(factor!==1&&w.penetration==='none')continue;
  const h={distance,part:{mult},penetrationFactor:factor};
  samples.push({id:w.id,distance,mult,factor,before:damageFor(before,h),after:damageFor(w,h)});
 }
}
// A simplified game timing model, excluding miss probability, reloads and regeneration.
// Do not use it for the variable-cadence LMG, projectile launcher or pellet pattern.
const nominalTimings=[];
for(const w of WEAPONS.filter(w=>['smg','ak','laser'].includes(w.id))){
 const old=base.find(v=>v.id===w.id);
 for(const distance of [3,16,24,40])for(const totalPoints of [100,125,150]){
  const calc=v=>{const pointsPerHit=damageFor(v,{distance,part:{mult:1}}),hits=Math.ceil(totalPoints/pointsPerHit);return {hits,nominalSeconds:Number(((hits-1)*v.interval).toFixed(4))};};
  nominalTimings.push({id:w.id,distance,totalPoints,before:calc(old),after:calc(w)});
 }
}
console.log(JSON.stringify({version:'1.6.0-hotfix.2',units:'fictional arena game points',assumptions:'Full virtual life and shield; identical torso-region hits; no misses, reload, recovery, protection or network latency; nominal interval without simulation tick quantization.',samples,nominalTimings},null,2));
