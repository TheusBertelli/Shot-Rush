import * as THREE from '/vendor/three.module.js';
// Linear-light bloom, sixth-resolution blur, single-sample HDR scene. No extra world render or external addon.
const vertexShader = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`;
const extractShader = `varying vec2 vUv; uniform sampler2D source; uniform vec2 texel; uniform float threshold;
vec3 bright(vec3 c){float l=max(max(c.r,c.g),c.b);return c*smoothstep(threshold,threshold+0.6,l);}
void main(){vec2 d=texel*2.5;vec3 c=bright(texture2D(source,vUv+vec2(d.x,d.y)).rgb)+bright(texture2D(source,vUv+vec2(-d.x,d.y)).rgb)+bright(texture2D(source,vUv+vec2(d.x,-d.y)).rgb)+bright(texture2D(source,vUv-d).rgb);gl_FragColor=vec4(c*0.25,1.0);}`;
const blurShader = `varying vec2 vUv; uniform sampler2D source; uniform vec2 direction;
void main(){vec3 c=texture2D(source,vUv).rgb*0.227027; c+=(texture2D(source,vUv+direction*1.384615).rgb+texture2D(source,vUv-direction*1.384615).rgb)*0.316216; c+=(texture2D(source,vUv+direction*3.230769).rgb+texture2D(source,vUv-direction*3.230769).rgb)*0.070270;gl_FragColor=vec4(c,1.0);}`;
const compositeShader = `varying vec2 vUv; uniform sampler2D source; uniform sampler2D glow; uniform vec2 texel; uniform float aa;
void main(){vec3 base=texture2D(source,vUv).rgb;
// Cheap edge-only spatial AA. Avoid a second multisampled HDR framebuffer and resolves.
if(aa>0.5){vec3 l=texture2D(source,vUv-vec2(texel.x,0.0)).rgb;vec3 r=texture2D(source,vUv+vec2(texel.x,0.0)).rgb;vec3 u=texture2D(source,vUv+vec2(0.0,texel.y)).rgb;vec3 d=texture2D(source,vUv-vec2(0.0,texel.y)).rgb;vec3 lum=vec3(.299,.587,.114);float h=abs(dot(l-r,lum)),v=abs(dot(u-d,lum));float edge=smoothstep(.10,.40,max(h,v));base=mix(base,h>v?(l+r)*.5:(u+d)*.5,edge*.33);}
vec3 b=texture2D(glow,vUv).rgb;gl_FragColor=vec4(base+min(b,vec3(4.0))*0.22,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function material(fragmentShader, uniforms, toneMapped = false) {
    return new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, toneMapped, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
}
export class ArenaBloom {
    constructor(renderer) {
        this.renderer = renderer;
        this.hdr = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
        const type = this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
        const target = (depthBuffer) => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
        this.source = target(true);
        this.a = target(false);
        this.b = target(false);
        this.extract = material(extractShader, { source: { value: this.source.texture }, texel: { value: new THREE.Vector2() }, threshold: { value: this.hdr ? 1.15 : .75 } });
        this.blur = material(blurShader, { source: { value: null }, direction: { value: new THREE.Vector2() } });
        this.composite = material(compositeShader, { source: { value: this.source.texture }, glow: { value: this.a.texture }, texel: { value: new THREE.Vector2() }, aa: { value: 0 } }, true);
        this.scene = new THREE.Scene();
        this.camera = new THREE.Camera();
        this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.extract);
        this.quad.frustumCulled = false;
        this.scene.add(this.quad);
        this.size = new THREE.Vector2();
        this.maxSamples = 0;
    }
    begin(aa) {
        const r = this.renderer;
        r.getDrawingBufferSize(this.size);
        const w = Math.max(1, this.size.x), h = Math.max(1, this.size.y);
        if (this.source.width !== w || this.source.height !== h) {
            this.source.setSize(w, h);
            this.a.setSize(Math.max(1, Math.ceil(w / 6)), Math.max(1, Math.ceil(h / 6)));
            this.b.setSize(this.a.width, this.a.height);
        }
        this.extract.uniforms.texel.value.set(1 / w, 1 / h);
        this.composite.uniforms.texel.value.set(1 / w, 1 / h);
        this.composite.uniforms.aa.value = aa ? 1 : 0;
        r.setRenderTarget(this.source);
    }
    pass(target, mat, timer, stage) {
        timer?.beginStage(stage);
        try {
            this.quad.material = mat;
            this.renderer.setRenderTarget(target);
            this.renderer.render(this.scene, this.camera);
        }
        finally {
            timer?.endStage(stage);
        }
    }
    present(timer) {
        const r = this.renderer, old = r.autoClear;
        try {
            r.autoClear = false;
            this.pass(this.a, this.extract, timer, 'extract');
            this.blur.uniforms.source.value = this.a.texture;
            this.blur.uniforms.direction.value.set(1 / this.a.width, 0);
            this.pass(this.b, this.blur, timer, 'blurHorizontal');
            this.blur.uniforms.source.value = this.b.texture;
            this.blur.uniforms.direction.value.set(0, 1 / this.b.height);
            this.pass(this.a, this.blur, timer, 'blurVertical');
            this.pass(null, this.composite, timer, 'composite');
        }
        finally {
            r.setRenderTarget(null);
            r.autoClear = old;
        }
    }
    dispose() {
        for (const resource of [this.source, this.a, this.b, this.extract, this.blur, this.composite, this.quad.geometry])
            resource.dispose();
    }
}
