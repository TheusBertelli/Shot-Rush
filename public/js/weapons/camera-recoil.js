import {recoilStance} from './config.js';
import {steady} from './survival.js';
// Mouse angles are the base; weapon recoil is a transient offset, never a permanent aim change.
const limit=p=>Math.max(-1.48,Math.min(1.48,p));
export function aimAngles(p,r=p){return {yaw:p.yaw+(r.recoilYaw||0),pitch:limit(p.pitch+(r.recoilPitch||0))};}
export function kickAim(p,r,pitch,yaw){r.recoilPitch=Math.max(0,Math.min(1.48-p.pitch,(r.recoilPitch||0)+pitch));r.recoilYaw=(r.recoilYaw||0)+yaw;}
export function recoverAim(r,dt){const decay=Math.exp(-8*Math.max(0,dt));for(const k of ['recoilPitch','recoilYaw']){const v=(r[k]||0)*decay;r[k]=Math.abs(v)<1e-5?0:v;}}
export function resetAim(r){r.recoilPitch=r.recoilYaw=0;}
// Opposing mouse movement cancels the offset first. Recovery cannot undo manual correction.
export function moveAim(p,r,dyaw,dpitch){for(const [axis,delta,key] of [['yaw',dyaw,'recoilYaw'],['pitch',dpitch,'recoilPitch']]){let offset=r[key]||0,remaining=delta;if(offset*delta<0){const cancel=Math.sign(delta)*Math.min(Math.abs(delta),Math.abs(offset));r[key]=offset+cancel;remaining-=cancel;}p[axis]+=remaining;}p.pitch=limit(p.pitch);r.recoilPitch=Math.min(r.recoilPitch||0,1.48-p.pitch);}

export function weaponKick(p,r,w,ads,chain,held){
 const stance=recoilStance(p),lmg=w.kind==='lmg',stability=lmg?steady(w,held):1;
 kickAim(p,r,w.kick*(ads?.72:1)*stability*stance,(lmg?(chain<7?.65:Math.sin(chain*.48))*stability:Math.sin(chain*1.9))*w.side*stance);
}
