import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
// Test the real pipeline's orchestration without requiring a GPU or Three.js download.
const fake=`
class Resource {dispose(){this.disposed=(this.disposed||0)+1;}}
class Target extends Resource {constructor(width,height,options){super();Object.assign(this,{width,height,options,samples:0,texture:{}});}setSize(width,height){Object.assign(this,{width,height});}}
class Vector2 {set(x,y){this.x=x;this.y=y;return this;}}
class ShaderMaterial extends Resource {constructor(options){super();Object.assign(this,options);}}
class Scene {add(mesh){this.mesh=mesh;}}
class Mesh {constructor(geometry,material){Object.assign(this,{geometry,material});}}
const THREE={WebGLRenderTarget:Target,Vector2,ShaderMaterial,Scene,Mesh,Camera:class{},PlaneGeometry:Resource,HalfFloatType:'half',UnsignedByteType:'byte',LinearFilter:'linear',NoBlending:'none'};
`;
const source=fs.readFileSync(new URL('../../../public/js/engine/bloom.js',import.meta.url),'utf8').replace(/^import .*;\n/,fake);
const {ArenaBloom}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
function renderer(hdr=true){const gl={RENDERBUFFER:1,RGBA16F:2,RGBA8:3,DEPTH_COMPONENT24:4,SAMPLES:5,getInternalformatParameter:(target,format)=>format===2?[2]:[4,2]};return {capabilities:{isWebGL2:true},extensions:{has:()=>hdr},getContext:()=>gl,autoClear:false,width:1366,height:768,getDrawingBufferSize(v){return v.set(this.width,this.height);},setRenderTarget(t){this.target=t;},passes:[],render(scene){this.passes.push({target:this.target,material:scene.mesh.material,source:scene.mesh.material.uniforms.source.value});}};}
test('bloom renders source once, uses sixth resolution ping-pong targets and restores output',()=>{const r=renderer(),b=new ArenaBloom(r);b.begin(true);assert.equal(b.source.samples,0);assert.equal(r.target,b.source);assert.equal(b.composite.uniforms.aa.value,1);assert.deepEqual([b.a.width,b.a.height],[228,128]);assert.deepEqual([b.b.width,b.b.height],[228,128]);b.present();assert.deepEqual(r.passes.map(p=>p.target),[b.a,b.b,b.a,null]);assert.deepEqual(r.passes.map(p=>p.source),[b.source.texture,b.a.texture,b.b.texture,b.source.texture]);assert.equal(r.target,null);assert.equal(r.autoClear,false);r.width=800;r.height=600;b.begin(false);assert.equal(b.composite.uniforms.aa.value,0);assert.equal(b.source.samples,0);assert.deepEqual([b.a.width,b.a.height],[134,100]);b.dispose();for(const resource of [b.source,b.a,b.b,b.extract,b.blur,b.composite,b.quad.geometry])assert.ok(resource.disposed);});
test('bloom uses unsigned byte target and single sampling when HDR unavailable',()=>{const r=renderer(false),b=new ArenaBloom(r);b.begin(true);assert.equal(b.source.options.type,'byte');assert.equal(b.source.samples,0);assert.equal(b.extract.uniforms.threshold.value,.75);b.dispose();});
test('AA toggling at constant size does not reallocate HDR source, and blur has bounded pixel budget',()=>{const r=renderer(),b=new ArenaBloom(r);b.begin(true);const before=b.source.disposed;b.begin(false);b.begin(true);assert.equal(b.source.disposed,before);assert.equal(b.source.samples,0);assert.ok(b.a.width*b.a.height<r.width*r.height/30);assert.equal(b.composite.uniforms.aa.value,1);assert.equal(b.composite.uniforms.texel.value.x,1/r.width);});
