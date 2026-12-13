import {killStages} from '../audio/cues.js';
// Combat confirmation is independent of predicted muzzle effects. One event per trigger/impact.
export function confirmation(e){
 if(!e||!(e.damage>0)||!['shot','impact'].includes(e.type))return null;
 const kind=e.confirmedKind??(e.hit?.target?(e.killed?'kill':e.weapon?.kind!=='knife'&&e.hit?.part?.zone==='head'?'head':'body'):null);
 if(!['body','head','kill'].includes(kind))return null;
 return {kind,names:(e.eliminated??(kind==='kill'&&e.hit?.target?[e.hit.target.nick??e.hit.target.id]:[])).filter(n=>typeof n==='string')};
}
const rank={body:1,head:2,kill:3};
export function markerState(previous,kind,now){const duration={body:145,head:215,kill:390};if(previous&&previous.until>now&&rank[previous.kind]>rank[kind])return previous;return {kind,until:now+duration[kind]};}
const labels=['ABATE CONFIRMADO','ABATE DUPLO','TRIPLO ABATE','QUATRO ABATES','ACE'];
const durations=[1450,1650,1800,2050,2500];
export function killPresentation(streak,stage=Math.min(5,Math.max(1,streak))){return {stage,label:labels[stage-1],duration:durations[stage-1],count:streak};}
// Distinct compositor-only entrance motions; a fresh animation on every confirmed kill.
export const killMotions=[
 [{opacity:0,transform:'scale(.48)'},{opacity:1,transform:'scale(1.12)',offset:.56},{opacity:1,transform:'scale(1)'}],
 [{opacity:0,transform:'scale(.8) rotate(-36deg)'},{opacity:1,transform:'scale(1.09) rotate(5deg)',offset:.68},{opacity:1,transform:'scale(1) rotate(0)'}],
 [{opacity:0,transform:'translateY(15px) scale(.65)'},{opacity:1,transform:'translateY(-6px) scale(1.15)',offset:.55},{opacity:1,transform:'translateY(0) scale(1)'}],
 [{opacity:0,transform:'scaleX(.25) scaleY(1.25)'},{opacity:1,transform:'scaleX(1.2) scaleY(.92)',offset:.5},{opacity:1,transform:'scale(1)'}],
 [{opacity:0,transform:'scale(.35) rotate(30deg)'},{opacity:1,transform:'scale(1.28) rotate(-5deg)',offset:.42},{opacity:1,transform:'scale(.96)',offset:.75},{opacity:1,transform:'scale(1)'}]
];
let state=null,markerTimer,noticeTimer,stageTimers=[],animations=[];
function cancelNotice(){clearTimeout(noticeTimer);for(const t of stageTimers)clearTimeout(t);stageTimers.length=0;for(const a of animations)a.cancel();animations.length=0;}
export function clearHitFeedback(){clearTimeout(markerTimer);cancelNotice();state=null;for(const id of ['hitmarker','kill-confirm']){const el=document.getElementById(id);if(el)el.hidden=true;}}
function showKill(notice,streak,stage,names,wallbang){
 clearTimeout(noticeTimer);for(const a of animations)a.cancel();animations.length=0;
 const view=killPresentation(streak,stage);notice.dataset.stage=String(stage);notice.dataset.streak=String(streak);notice.querySelector('.kc-label').textContent=view.label;notice.querySelector('strong').textContent=names.join(' · ')+(wallbang?' · WALLBANG':'')+(streak>5?` · ${streak} ABATES`:'');notice.hidden=false;
 const reduced=document.documentElement.classList.contains('reduced-motion')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(!reduced){const emblem=notice.querySelector('.kc-emblem'),orbit=notice.querySelector('.kc-orbit'),rays=notice.querySelector('.kc-rays');const speed=[230,330,380,440,620][stage-1];
  if(emblem?.animate)animations.push(emblem.animate(killMotions[stage-1],{duration:speed,easing:'cubic-bezier(.16,.8,.25,1)'}));
  if(orbit?.animate)animations.push(orbit.animate([{opacity:0,transform:`rotate(${stage%2?'-':'+'}${stage*24}deg) scale(1.35)`},{opacity:1,transform:'rotate(0) scale(1)'}],{duration:speed+100,easing:'ease-out'}));
  if(stage>=3&&rays?.animate)animations.push(rays.animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:0,transform:'scale(1.45)'}],{duration:speed+280,easing:'ease-out'}));
 }
 noticeTimer=setTimeout(()=>{notice.hidden=true;},view.duration);
}
export function presentConfirmation(e,audio){const c=confirmation(e);if(!c)return;const marker=document.getElementById('hitmarker'),now=performance.now();const prior=state;state=markerState(state,c.kind,now);if(marker&&state!==prior){marker.dataset.kind=state.kind;marker.hidden=false;clearTimeout(markerTimer);markerTimer=setTimeout(()=>{marker.hidden=true;state=null;},Math.max(0,state.until-now));}audio.confirm(c.kind,e.headKill===true,e.multi??1,e.streak??1,c.names.length||1);
 if(c.kind==='kill'&&c.names.length){const notice=document.getElementById('kill-confirm');if(!notice)return;cancelNotice();for(const {streak,stage,delay} of killStages(e.streak??1,c.names.length)){if(!delay)showKill(notice,streak,stage,c.names,e.wallbangKill);else stageTimers.push(setTimeout(()=>showKill(notice,streak,stage,c.names,e.wallbangKill),delay));}}
}
