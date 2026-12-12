// Hysteresis avoids resizing the drawing buffer every frame. Samples are real wall time.
export class AdaptiveResolution{
 constructor(cap=1){this.reset(cap);}
 reset(cap){this.cap=cap;this.scale=cap;this.time=0;this.frames=0;this.fast=0;}
 sample(elapsed,target=60){if(!Number.isFinite(elapsed)||elapsed<=0)return null;this.time+=Math.min(elapsed,.25);this.frames++;if(this.time<1.5)return null;const fps=this.frames/this.time;this.time=0;this.frames=0;let next=this.scale;if(fps<44*Math.min(60,target)/60){this.fast=0;next=Math.max(Math.min(this.cap,.60),this.scale-.10);}else if(fps>58*Math.min(60,target)/60){if(++this.fast>=3){next=Math.min(this.cap,this.scale+.05);this.fast=0;}}else this.fast=0;if(Math.abs(next-this.scale)<.001)return null;this.scale=next;return next;}
}
