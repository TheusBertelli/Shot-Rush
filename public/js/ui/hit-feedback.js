// Combat confirmation is independent of predicted muzzle effects. One event per trigger/impact.
export function confirmation(e){
 if(!e||!(e.damage>0)||!['shot','impact'].includes(e.type))return null;
 const kind=e.confirmedKind??(e.hit?.target?(e.killed?'kill':e.weapon?.kind!=='knife'&&e.hit?.part?.zone==='head'?'head':'body'):null);
 if(!['body','head','kill'].includes(kind))return null;
 return {kind,names:(e.eliminated??(kind==='kill'&&e.hit?.target?[e.hit.target.nick??e.hit.target.id]:[])).filter(n=>typeof n==='string')};
}
const rank={body:1,head:2,kill:3};
export function markerState(previous,kind,now){const duration={body:145,head:215,kill:390};if(previous&&previous.until>now&&rank[previous.kind]>rank[kind])return previous;return {kind,until:now+duration[kind]};}
let state=null,markerTimer,noticeTimer;
export function clearHitFeedback(){clearTimeout(markerTimer);clearTimeout(noticeTimer);state=null;for(const id of ['hitmarker','kill-confirm']){const el=document.getElementById(id);if(el)el.hidden=true;}}
export function presentConfirmation(e,audio){const c=confirmation(e);if(!c)return;const marker=document.getElementById('hitmarker'),now=performance.now();const prior=state;state=markerState(state,c.kind,now);if(marker&&state!==prior){marker.dataset.kind=state.kind;marker.hidden=false;clearTimeout(markerTimer);markerTimer=setTimeout(()=>{marker.hidden=true;state=null;},Math.max(0,state.until-now));}audio.confirm(c.kind,e.headKill===true,e.multi??1,e.streak??1,c.names.length||1);
 if(c.kind==='kill'&&c.names.length){const notice=document.getElementById('kill-confirm');if(notice){notice.querySelector('strong').textContent=c.names.join(' · ')+(e.wallbangKill?' · WALLBANG':'');notice.hidden=false;notice.getAnimations?.().forEach(a=>a.cancel());if(!document.documentElement.classList.contains('reduced-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)notice.animate([{opacity:0,transform:'translate(-50%, 6px)'},{opacity:1,transform:'translate(-50%, 0)'}],{duration:160,easing:'ease-out'});clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.hidden=true,1450);}}
}
