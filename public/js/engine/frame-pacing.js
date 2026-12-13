// Caps callback work without changing the fixed simulation or network steps.
export const FPS_LIMITS=Object.freeze(['0','30','60','75','90','120','144','165','240']);
export class FramePacer{
 constructor(){this.reset();}
 reset(){this.limit=null;this.deadline=null;}
 delay(now){return this.deadline===null?0:Math.max(0,this.deadline-now);}
 allow(now,limit,unlocked=false){const hz=FPS_LIMITS.includes(String(limit))?Number(limit):0;
  if(!hz){this.reset();return true;}
  const period=1000/hz;
  if(this.limit!==hz||this.deadline===null||now-this.deadline>period*2){this.limit=hz;this.deadline=now+period;return true;}
  if(unlocked){if(now<this.deadline)return false;this.deadline=now+period;return true;}
  if(now+.25<this.deadline)return false;
  this.deadline+=period;if(this.deadline<=now)this.deadline=now+period;return true;
 }
}

// Temporary ceiling for the experimental native uncapped mode. Keep web and
// synchronized presentation unchanged; a fast GPU is not proof of smooth pacing.
export function effectiveFrameLimit(requested,unlocked){
 const hz=FPS_LIMITS.includes(String(requested))?Number(requested):0;
 return String(unlocked?Math.min(hz||120,120):hz);
}
export function unlockedPresentation(root){
 // Read only when the preload updates the dataset; avoid parsing JSON every frame.
 return root?.dataset.agFrameUnlocked==='true';
}
// At the display refresh rate, let the compositor supply the clock rather than
// occasionally discarding an otherwise valid VSync callback due to timer jitter.
export function synchronizedGateLimit(requested,root,unlocked){
 const hz=Number(root?.dataset.agDisplayHz),limit=Number(requested);
 return !unlocked&&hz>0&&limit>=hz-1?'0':requested;
}
export function queueFrame(callback,pacer,unlocked,{clock=()=>performance.now(),raf=requestAnimationFrame,timer=setTimeout}={}){
 // Exactly one scheduler. Schedule after frame work, never chain timer + rAF
 // in experimental mode. Round up, and never busy-poll or catch up in bursts.
 if(unlocked)timer(()=>callback(clock()),Math.max(1,Math.ceil(pacer.delay(clock()))));else raf(callback);
}
// Presentation-only pose history. Never write interpolated coordinates into
// the simulation, and snap on replacement (respawn/map change) or pause.
export class VisualPose{
 constructor(){this.reset();}
 reset(){this.owner=null;this.previous={x:0,y:0,z:0,height:0};}
 beforeStep(p){this.owner=p;const q=this.previous;q.x=p.x;q.y=p.y;q.z=p.z;q.height=p.height;}
 sample(p,alpha){if(this.owner!==p)return p;const t=Math.max(0,Math.min(1,alpha)),q=this.previous;return {...p,x:q.x+(p.x-q.x)*t,y:q.y+(p.y-q.y)*t,z:q.z+(p.z-q.z)*t,height:q.height+(p.height-q.height)*t};}
}
