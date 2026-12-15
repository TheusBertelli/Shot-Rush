// Primitive bounds only, not a renderer or a Three.js triangulation substitute.
export * from './animation-scene-double.mjs';
import {Geometry,Shape as BaseShape,Path as BasePath} from './animation-scene-double.mjs';
export class BoxGeometry extends Geometry{constructor(w=1,h=1,d=1){super();this.bounds=[-w/2,-h/2,-d/2,w/2,h/2,d/2];}}
export class CylinderGeometry extends Geometry{constructor(r=1,b=1,h=1){super();const a=Math.max(r,b);this.bounds=[-a,-h/2,-a,a,h/2,a];}}
export class SphereGeometry extends Geometry{constructor(r=1){super();this.bounds=[-r,-r,-r,r,r,r];}}
export class Shape extends BaseShape{constructor(){super();this.points=[];}moveTo(x,y){this.points.push([x,y]);}lineTo(x,y){this.points.push([x,y]);}absarc(x,y,r){this.points.push([x-r,y-r],[x+r,y+r]);}}
export class Path extends Shape{}
export class ExtrudeGeometry extends Geometry{constructor(shape,o){super();const xs=shape.points.map(p=>p[0]),ys=shape.points.map(p=>p[1]),b=o.bevelEnabled?o.bevelSize??0:0,d=o.bevelEnabled?o.bevelThickness??0:0;this.bounds=[Math.min(...xs)-b,Math.min(...ys)-b,-d,Math.max(...xs)+b,Math.max(...ys)+b,o.depth+d];}translate(x,y,z){this.bounds=this.bounds.map((v,i)=>v+[x,y,z][i%3]);return this;}}
