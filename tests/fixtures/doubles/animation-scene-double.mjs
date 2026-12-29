// Lightweight scene-transform test double. Does not implement Three.js geometry,
// materials, rasterization or GPU APIs. Rotation math is used to verify the
// actual ViewModel's object transforms and camera-space anchor positions.
export class Vector3{
 constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){Object.assign(this,{x,y,z});return this;}copy(v){return this.set(v.x,v.y,v.z);}clone(){return new Vector3(this.x,this.y,this.z);}add(v){return this.set(this.x+v.x,this.y+v.y,this.z+v.z);}sub(v){return this.set(this.x-v.x,this.y-v.y,this.z-v.z);}addVectors(a,b){return this.copy(a).add(b);}subVectors(a,b){return this.copy(a).sub(b);}multiplyScalar(s){return this.set(this.x*s,this.y*s,this.z*s);}lerp(v,t){return this.set(this.x+(v.x-this.x)*t,this.y+(v.y-this.y)*t,this.z+(v.z-this.z)*t);}length(){return Math.hypot(this.x,this.y,this.z);}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z);}toArray(){return [this.x,this.y,this.z];}applyQuaternion(q){const {x,y,z}=this,{x:a,y:b,z:c,w}=q;const tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);return this.set(x+w*tx+b*tz-c*ty,y+w*ty+c*tx-a*tz,z+w*tz+a*ty-b*tx);}}
export class Quaternion{
 constructor(x=0,y=0,z=0,w=1){this.set(x,y,z,w);}set(x,y,z,w){Object.assign(this,{x,y,z,w});return this;}copy(q){return this.set(q.x,q.y,q.z,q.w);}clone(){return new Quaternion().copy(this);}normalize(){const d=Math.hypot(this.x,this.y,this.z,this.w)||1;return this.set(this.x/d,this.y/d,this.z/d,this.w/d);}premultiply(q){const {x,y,z,w}=this;return this.set(q.w*x+q.x*w+q.y*z-q.z*y,q.w*y-q.x*z+q.y*w+q.z*x,q.w*z+q.x*y-q.y*x+q.z*w,q.w*w-q.x*x-q.y*y-q.z*z);}setFromEuler(e){const c1=Math.cos(e.x/2),c2=Math.cos(e.y/2),c3=Math.cos(e.z/2),s1=Math.sin(e.x/2),s2=Math.sin(e.y/2),s3=Math.sin(e.z/2);
    if (e.order === 'ZXY')
        return this.set(s1*c2*c3-c1*s2*s3,c1*s2*c3+s1*c2*s3,c1*c2*s3+s1*s2*c3,c1*c2*c3-s1*s2*s3);
    return this.set(s1*c2*c3+c1*s2*s3,c1*s2*c3-s1*c2*s3,c1*c2*s3+s1*s2*c3,c1*c2*c3-s1*s2*s3);}setFromUnitVectors(a,b){const d=a.x*b.x+a.y*b.y+a.z*b.z+1;if(d<1e-8)return this.set(-a.y,a.x,0,0).normalize();return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x,d).normalize();}slerp(q,t){const dot=this.x*q.x+this.y*q.y+this.z*q.z+this.w*q.w,sgn=dot<0?-1:1;return this.set(this.x+(sgn*q.x-this.x)*t,this.y+(sgn*q.y-this.y)*t,this.z+(sgn*q.z-this.z)*t,this.w+(sgn*q.w-this.w)*t).normalize();}angleTo(q){return 2*Math.acos(Math.min(1,Math.abs(this.x*q.x+this.y*q.y+this.z*q.z+this.w*q.w)));}}
export class Euler extends Vector3 {
    constructor(x=0, y=0, z=0, order='XYZ') { super(x,y,z); this.order = order; }
    set(x,y,z,order=this.order) { this.order = order; return super.set(x,y,z); }
    copy(v) { return this.set(v.x,v.y,v.z,v.order); }
    clone() { return new Euler(this.x,this.y,this.z,this.order); }
}
export class Object3D{constructor(){this.position=new Vector3();this.rotation=new Euler();this.scale=new Vector3(1,1,1);this.userData={};this.children=[];this.visible=true;this.isObject3D=true;this._quaternion=new Quaternion();}get quaternion(){// Direct Euler changes overwrite the computed orientation; explicit quaternion operations are used for detached sleeves only.
 const e=this.rotation.toArray().join(',');if(e!==this.lastEuler){this._quaternion.setFromEuler(this.rotation);this.lastEuler=e;}return this._quaternion;}add(...objects){for(const o of objects){o.parent?.remove(o);o.parent=this;this.children.push(o);}return this;}remove(o){this.children=this.children.filter(c=>c!==o);o.parent=null;}localToWorld(v){v.set(v.x*this.scale.x,v.y*this.scale.y,v.z*this.scale.z).applyQuaternion(this.quaternion).add(this.position);return this.parent?this.parent.localToWorld(v):v;}getWorldPosition(v){return this.localToWorld(v.set(0,0,0));}attach(o){const pos=o.getWorldPosition(new Vector3());this.add(o);o.position.copy(pos);return this;}updateMatrixWorld(){this.updateMatrix();for(const o of this.children)o.updateMatrixWorld();}updateMatrix(){this.matrixWorld=new Matrix4();this.matrix=this.matrixWorld;}}
export class Group extends Object3D{constructor(){super();this.isGroup=true;}}export class Scene extends Group{}export class PerspectiveCamera extends Object3D{constructor(fov,aspect,near,far){super();Object.assign(this,{fov,aspect,near,far});}updateProjectionMatrix(){}}
export class Geometry{constructor(){this.attributes={};}translate(){return this;}rotateX(){return this;}setAttribute(k,v){this.attributes[k]=v;}computeVertexNormals(){}addGroup(){}dispose(){}}
export const CapsuleGeometry=Geometry,PlaneGeometry=Geometry,BoxGeometry=Geometry,CylinderGeometry=Geometry,BufferGeometry=Geometry,ExtrudeGeometry=Geometry,SphereGeometry=Geometry;
export class Float32BufferAttribute{constructor(array,itemSize){Object.assign(this,{array,itemSize});}}
export class Shape{constructor(){this.holes=[];}moveTo(){}lineTo(){}closePath(){}absarc(){}}export class Path extends Shape{}
export class Mesh extends Object3D {
    constructor(geometry, material) {
        super();
        Object.assign(this, { geometry, material, isMesh: true });
        this.updateMorphTargets();
    }
    updateMorphTargets() {
        const targets = this.geometry?.morphAttributes?.position;
        if (targets) this.morphTargetInfluences = targets.map(() => 0);
    }
}
export class MeshStandardMaterial{constructor(p){Object.assign(this,p);}}export class MeshBasicMaterial extends MeshStandardMaterial{constructor(p){super(p);if(typeof p?.color==='number')this.color=new Color().set(p.color);}}
export class DirectionalLight extends Object3D{}export class HemisphereLight extends Object3D{}
export const DoubleSide=2,AdditiveBlending=2;

export class Matrix4{constructor(){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}copy(m){this.elements=m.elements.slice();return this;}multiplyMatrices(a,b){const x=a.elements,y=b.elements;const out=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=x[k*4+r]*y[c*4+k];this.elements=out;return this;}}
export class Color{set(x){this.value=x;this.intensity=1;return this;}setHex(x){return this.set(x);}multiplyScalar(x){this.intensity*=x;return this;}}
export class InstancedMesh extends Mesh{constructor(g,m,capacity){super(g,m);this.capacity=capacity;this.instanceMatrix={setUsage(){}};this.instanceColor={};this.count=0;}setMatrixAt(i){if(i>=this.capacity)throw Error('InstancedMesh capacity');}setColorAt(i){if(i>=this.capacity)throw Error('InstancedMesh capacity');}}
export class CanvasTexture{constructor(canvas){this.canvas=canvas;}}export class SpriteMaterial extends MeshBasicMaterial{}export class Sprite extends Object3D{constructor(material){super();this.material=material;}}
export const DynamicDrawUsage=35048,BackSide=1,SRGBColorSpace='srgb';

export class Sphere{constructor(center=new Vector3(),radius=0){this.center=center;this.radius=radius;}set(center,radius){this.center.copy(center);this.radius=radius;return this;}}
export class Frustum{setFromProjectionMatrix(m){const a=m.elements;this.planes=[];for(let i=0;i<3;i++)for(const sign of [-1,1]){const p=[a[3]+sign*a[i],a[7]+sign*a[i+4],a[11]+sign*a[i+8],a[15]+sign*a[i+12]],n=Math.hypot(...p.slice(0,3));this.planes.push(p.map(v=>v/n));}return this;}intersectsSphere(s){return this.planes.every(p=>p[0]*s.center.x+p[1]*s.center.y+p[2]*s.center.z+p[3]>=-s.radius);}}
