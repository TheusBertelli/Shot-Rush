// Bounded, local-only measurements of actual rendered frame intervals.
export class FrameProfile{
 constructor(capacity=600){this.capacity=capacity;this.reset();}
 reset(){this.samples=[];this.next=0;this.lastCalls=0;this.lastScale=1;}
 sample(seconds,calls=0,scale=1){if(!Number.isFinite(seconds)||seconds<=0||seconds>1)return;const ms=seconds*1000;this.samples[this.next]=ms;this.next=(this.next+1)%this.capacity;this.lastCalls=calls;this.lastScale=scale;}
 summary(){if(!this.samples.length)return null;const sorted=[...this.samples].sort((a,b)=>a-b),n=sorted.length,mean=sorted.reduce((a,b)=>a+b,0)/n,p95=sorted[Math.ceil(n*.95)-1];return {frames:n,averageFPS:Math.round(1000/mean),p95FrameMs:Math.round(p95*10)/10,slowFrames:Math.round(100*sorted.filter(v=>v>33.3334).length/n),drawCalls:this.lastCalls,renderScale:Math.round(this.lastScale*100)};}
}
export const frameProfile=new FrameProfile();
export function profileText(ping=null){const p=frameProfile.summary();return p?`${p.averageFPS} FPS · ${p.p95FrameMs} ms P95 · ${p.drawCalls} CALLS · ${p.renderScale}%${ping===null?'':` · ${ping} ms LAN`}`:'— FPS';}
export function bindProfileExport(settings,mode){document.getElementById('export-profile')?.addEventListener('click',()=>{const report={version:'1.0.0',mode,quality:settings.quality,graphics:{renderScale:settings.renderScale,shadows:settings.shadows,antialias:settings.antialias,surfaceDetail:settings.surfaceDetail,particles:settings.particles,adaptiveResolution:settings.adaptiveResolution},adaptiveResolution:settings.adaptiveResolution,viewport:{width:innerWidth,height:innerHeight},metrics:frameProfile.summary()};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='afterglow-desempenho.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});}
