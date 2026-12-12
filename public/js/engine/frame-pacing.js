// Caps callback work without changing the fixed simulation or network steps.
export const FPS_LIMITS=Object.freeze(['0','30','60','75','90','120','144','165','240']);
export class FramePacer{
 constructor(){this.reset();}
 reset(){this.limit=null;this.deadline=null;}
 allow(now,limit){const hz=FPS_LIMITS.includes(String(limit))?Number(limit):0;
  if(!hz){this.reset();return true;}
  const period=1000/hz;
  if(this.limit!==hz||this.deadline===null||now-this.deadline>period*2){this.limit=hz;this.deadline=now+period;return true;}
  if(now+.25<this.deadline)return false;
  this.deadline+=period;if(this.deadline<=now)this.deadline=now+period;return true;
 }
}
