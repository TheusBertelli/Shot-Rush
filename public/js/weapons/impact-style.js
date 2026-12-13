// Cosmetic surface response only. Never used for raycasts or damage.
const wood=new Set(['crate','wood']),metal=new Set(['metal','deck','orange','steel']);
const STYLES=Object.freeze({wood:Object.freeze({color:0xc19a68,size:1.35,life:.22,speed:2.4}),metal:Object.freeze({color:0xffe2ab,size:.85,life:.16,speed:3.6}),stone:Object.freeze({color:0xb2aaa1,size:1.15,life:.19,speed:2.2}),target:Object.freeze({color:0xffc675,size:1,life:.16,speed:2})});
export function impactStyle(hit){return STYLES[hit.world?(wood.has(hit.material)?'wood':metal.has(hit.material)?'metal':'stone'):'target'];}
export function impactNormal(normal,direction){const n=normal??direction?.map(v=>-v)??[0,1,0];const length=Math.hypot(...n);return Number.isFinite(length)&&length>1e-6?n.map(v=>v/length):[0,1,0];}
