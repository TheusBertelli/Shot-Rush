import * as THREE from '/vendor/three.module.js';
// Linear-light bloom, quarter-resolution blur. No extra world render or external addon.
const vertexShader=`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`;
const extractShader=`varying vec2 vUv; uniform sampler2D source; uniform vec2 texel; uniform float threshold;
vec3 bright(vec3 c){float l=max(max(c.r,c.g),c.b);return c*smoothstep(threshold,threshold+0.6,l);}
void main(){vec2 d=texel*1.5;vec3 c=bright(texture2D(source,vUv+vec2(d.x,d.y)).rgb)+bright(texture2D(source,vUv+vec2(-d.x,d.y)).rgb)+bright(texture2D(source,vUv+vec2(d.x,-d.y)).rgb)+bright(texture2D(source,vUv-d).rgb);gl_FragColor=vec4(c*0.25,1.0);}`;
const blurShader=`varying vec2 vUv; uniform sampler2D source; uniform vec2 direction;
void main(){vec3 c=texture2D(source,vUv).rgb*0.227027; c+=(texture2D(source,vUv+direction*1.384615).rgb+texture2D(source,vUv-direction*1.384615).rgb)*0.316216; c+=(texture2D(source,vUv+direction*3.230769).rgb+texture2D(source,vUv-direction*3.230769).rgb)*0.070270;gl_FragColor=vec4(c,1.0);}`;
const compositeShader=`varying vec2 vUv; uniform sampler2D source; uniform sampler2D glow;
void main(){vec3 base=texture2D(source,vUv).rgb;vec3 b=texture2D(glow,vUv).rgb;gl_FragColor=vec4(base+min(b,vec3(4.0))*0.22,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function material(fragmentShader,uniforms,toneMapped=false){return new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,toneMapped,depthTest:false,depthWrite:false,blending:THREE.NoBlending});}
export class ArenaBloom{
 constructor(renderer){this.renderer=renderer;this.hdr=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float');const type=this.hdr?THREE.HalfFloatType:THREE.UnsignedByteType;const target=(depthBuffer)=>new THREE.WebGLRenderTarget(1,1,{type,depthBuffer,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});this.source=target(true);this.a=target(false);this.b=target(false);this.extract=material(extractShader,{source:{value:this.source.texture},texel:{value:new THREE.Vector2()},threshold:{value:this.hdr?1.15:.75}});this.blur=material(blurShader,{source:{value:null},direction:{value:new THREE.Vector2()}});this.composite=material(compositeShader,{source:{value:this.source.texture},glow:{value:this.a.texture}},true);this.scene=new THREE.Scene();this.camera=new THREE.Camera();this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.extract);this.quad.frustumCulled=false;this.scene.add(this.quad);this.size=new THREE.Vector2();this.maxSamples=0;
  if(renderer.capabilities.isWebGL2){const gl=renderer.getContext();try{const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,this.hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);const depth=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES);this.maxSamples=Math.max(0,...Array.from(supported||[]).filter(n=>n<=4&&Array.from(depth||[]).includes(n)));}catch{this.maxSamples=0;}}
 }
 begin(aa){const r=this.renderer;r.getDrawingBufferSize(this.size);const w=Math.max(1,this.size.x),h=Math.max(1,this.size.y),samples=aa?this.maxSamples:0;if(this.source.samples!==samples){this.source.dispose();this.source.samples=samples;}if(this.source.width!==w||this.source.height!==h){this.source.setSize(w,h);this.a.setSize(Math.max(1,Math.ceil(w/4)),Math.max(1,Math.ceil(h/4)));this.b.setSize(this.a.width,this.a.height);this.extract.uniforms.texel.value.set(1/w,1/h);}else this.extract.uniforms.texel.value.set(1/w,1/h);r.setRenderTarget(this.source);}
 pass(target,mat){this.quad.material=mat;this.renderer.setRenderTarget(target);this.renderer.render(this.scene,this.camera);}
 present(){const r=this.renderer,old=r.autoClear;try{r.autoClear=true;this.pass(this.a,this.extract);this.blur.uniforms.source.value=this.a.texture;this.blur.uniforms.direction.value.set(1/this.a.width,0);this.pass(this.b,this.blur);this.blur.uniforms.source.value=this.b.texture;this.blur.uniforms.direction.value.set(0,1/this.b.height);this.pass(this.a,this.blur);this.pass(null,this.composite);}finally{r.setRenderTarget(null);r.autoClear=old;}}
 dispose(){for(const resource of [this.source,this.a,this.b,this.extract,this.blur,this.composite,this.quad.geometry])resource.dispose();}
}
