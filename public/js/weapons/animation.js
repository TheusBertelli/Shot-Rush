// Pure normalized animation curves, driven by simulation time rather than FPS.
import {drawTime} from './arsenal.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function curve(t,keys){if(t<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++){const [b,y]=keys[i],[a,x]=keys[i-1];if(t<=b)return x+(y-x)*smooth((t-a)/(b-a));}return keys.at(-1)[1];}
export function damp(a,b,dt,rate=18){return a+(b-a)*(-Math.expm1(-Math.max(0,dt)*rate));}
export function smoothHandling(state,pose,index,dt){const changed=state.handlingIndex!==index;const last=state.handlingPose??pose;const result={};for(const [k,v] of Object.entries(pose))result[k]=changed?v:damp(last[k]??v,v,dt,k==='cycle'?42:k==='draw'?24:26);state.handlingIndex=index;state.handlingPose=result;return result;}
export function animationPose(a){const w=a.weapon,draw=smooth(a.drawLeft/drawTime(w)),r=a.reloadLeft?clamp(1-a.reloadLeft/w.reload):0;
 const reload=a.reloadLeft?curve(r,[[0,0],[.18,1],[.68,1],[1,0]]):0;
 const mag=a.reloadLeft?curve(r,[[0,0],[.18,0],[.36,1],[.52,1],[.72,0],[1,0]]):0;
 const chamber=a.reloadLeft?curve(r,[[0,0],[.72,0],[.84,1],[.95,0],[1,0]]):0;
 const t=a.attackAge,cycle=w.kind==='sniper'?curve(t,[[0,0],[.10,0],[.22,1],[.43,1],[.58,0]]):w.kind==='shotgun'?curve(t,[[0,0],[.13,0],[.28,1],[.42,1],[.60,0]]):curve(t,[[0,0],[.018,1],[.085,0]]);
 const k=w.kind==='knife'?clamp(t/w.interval):1,sign=a.attackVariant?1:-1;
 const slash=curve(k,[[0,0],[.13,-.26],[.38,1],[.56,.70],[1,0]]),lift=curve(k,[[0,0],[.13,.45],[.38,1],[.62,.35],[1,0]]);
 return {draw,reload,mag,chamber,cycle,slash:slash*sign,lift,knifeRoll:slash*sign*.64};}
