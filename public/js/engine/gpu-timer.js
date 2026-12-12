// Asynchronous WebGL2 timer queries, no gl.finish/readPixels or blocking waits.
// Unsupported/disjoint timing is reported as unavailable, never estimated.
export class GpuTimer{
 constructor(gl){this.gl=gl;this.ext=typeof gl.createQuery==='function'?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null;this.pending=[];this.active=null;this.counter=0;}
 get supported(){return !!this.ext;}
 begin(enabled,epoch,onResult){if(!this.ext)return;const gl=this.gl,e=this.ext;if(!enabled){if(this.pending.length||this.active)this.clear();return;}if(++this.counter%8!==0)return;
  if(gl.isContextLost?.()){this.pending=[];this.active=null;return;}
  if(gl.getParameter(e.GPU_DISJOINT_EXT)){this.clear();return;}
  while(this.pending.length&&gl.getQueryParameter(this.pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
   const {query,epoch:tag}=this.pending.shift(),ns=gl.getQueryParameter(query,gl.QUERY_RESULT);gl.deleteQuery(query);
   if(enabled&&tag===epoch&&Number.isFinite(ns)&&ns>=0)onResult(ns/1e6);
  }
  if(this.active||this.pending.length>=4)return;
  const query=gl.createQuery();if(!query)return;gl.beginQuery(e.TIME_ELAPSED_EXT,query);this.active={query,epoch};
 }
 end(){if(!this.active)return;this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push(this.active);this.active=null;}
 clear(){if(this.active)this.end();for(const p of this.pending)this.gl.deleteQuery(p.query);this.pending=[];}
}
export function graphicsIdentity(gl){const ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),vendor:gl.getParameter(ext?.UNMASKED_VENDOR_WEBGL??gl.VENDOR),webgl:gl.getParameter(gl.VERSION),timerQuery:typeof gl.createQuery==='function'&&!!gl.getExtension('EXT_disjoint_timer_query_webgl2')};}
