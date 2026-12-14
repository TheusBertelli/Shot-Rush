import {exposedFaces} from './surfaces.js';
// Ember Tactical — closed, inward-built components. CPU-only, deterministic.
// All coordinates are inside the authoritative block; shallow recesses are visual only.
export const PILOTS=new Set(['foundry','metro']);
export const families=['wood','equipment','container','panel','lamp','column'];
export function propFamily(b){
 if(b.material==='crate')return 'wood';
 if(b.material.startsWith('lamp'))return 'lamp';
 if(/^support|^pillar_|_post\d/.test(b.id))return 'column';
 if(/^cover_/.test(b.id)&&b.material==='metal')return Math.max(b.w,b.d)>=4?'container':'equipment';
 if(/^base_(red|blue)_/.test(b.id)&&b.material==='metal')return 'panel';
 return null;
}
export function selectProps(map){return PILOTS.has(map.id)?map.blocks.filter(b=>propFamily(b)):[];}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
const color=h=>[lin(h>>16&255),lin(h>>8&255),lin(h&255)];
const wood=[0xa78050,0x987449,0xb28b5b,0xaa8455,0x9e794d];
const palettes={industrial:{body:0x59696c,trim:0x343e42,light:0x819092,accent:0xb8864e},neon:{body:0x526675,trim:0x293943,light:0x8a9ba2,accent:0x729ca9}};
const axes=[{n:[1,0,0],u:[0,0,-1],v:[0,1,0]},{n:[-1,0,0],u:[0,0,1],v:[0,1,0]},{n:[0,0,1],u:[1,0,0],v:[0,1,0]},{n:[0,0,-1],u:[-1,0,0],v:[0,1,0]},{n:[0,1,0],u:[1,0,0],v:[0,0,-1]},{n:[0,-1,0],u:[1,0,0],v:[0,0,1]}];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const abs=a=>a.map(Math.abs);
function face(b,a){const half=[b.w/2,b.h/2,b.d/2],center=[b.x,b.y+b.h/2,b.z];const depth=dot(abs(a.n),half);return {...a,w:2*dot(abs(a.u),half),h:2*dot(abs(a.v),half),depth,point:(x,y,z)=>center.map((c,i)=>c+a.u[i]*x+a.v[i]*y+a.n[i]*(depth+z))};}
// Three rings: full back, full shoulder and inset front. Side faces, front and
// rear caps are closed; front bevel gives actual highlights, not painted bars.
function component(out,f,x,y,w,h,back,front,bevel,material,tint,kind){
 if(w<.006||h<.006||front-back<.001)return;
 const b=clamp(bevel,0,Math.min(w,h)*.23),bd=Math.min(b,(front-back)*.55);
 const ring=(inset,z)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>f.point(clamp(x+sx*(w/2-inset),-f.w/2-z,f.w/2+z),clamp(y+sy*(h/2-inset),-f.h/2-z,f.h/2+z),z));
 const rings=[ring(0,back),ring(0,front-bd),ring(b,front)];
 const faces=[[...rings[0]].reverse(),rings[2]];
 for(let k=0;k<2;k++){if(k===1&&bd<1e-8)continue;for(let i=0;i<4;i++){const j=(i+1)%4;faces.push([rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]]);}}
 out.push({kind,material,tint,faces,backCount:1,faceIndex:f.index});
}
// Folded sheet: a single continuous corrugation with a closed rear and ends.
// It replaces dozens of stacked rectangular ribs with a consistent profile.
function foldedSheet(out,f,W,H,r,tint){
 const n=Math.max(3,Math.round(W/.38)),pitch=W/n,front=[];
 for(let i=0;i<n;i++){const x=-W/2+i*pitch;for(const [t,z] of [[0,-r*.68],[.24,-.005],[.66,-.005],[.88,-r*.68]])front.push([x+t*pitch,z]);}
 front.push([W/2,-r*.68]);const back=[],shell=[];
 for(let i=0;i<front.length-1;i++){const [x,z]=front[i],[X,Z]=front[i+1],lo=-H/2,hi=H/2,B=-r;
  const a=f.point(x,lo,z),b=f.point(X,lo,Z),c=f.point(X,hi,Z),d=f.point(x,hi,z),A=f.point(x,lo,B),B0=f.point(X,lo,B),C=f.point(X,hi,B),D=f.point(x,hi,B);
  back.push([A,D,C,B0]);shell.push([a,b,c,d],[A,B0,b,a],[d,c,C,D]);if(i===0)shell.push([A,a,d,D]);if(i===front.length-2)shell.push([b,B0,C,c]);
 }
 out.push({kind:'folded sheet',material:'metal',tint,faceIndex:f.index,faces:[...back,...shell],backCount:back.length});
}
function fastener(out,f,x,y,r,back,front,tint){
 const ring=z=>Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return f.point(x+Math.cos(a)*r,y+Math.sin(a)*r,z);});const A=ring(back),B=ring(front),faces=[[...A].reverse(),B];for(let i=0;i<6;i++){const j=(i+1)%6;faces.push([A[i],A[j],B[j],B[i]]);}out.push({kind:'fastener',material:'metal',tint,faces,backCount:1,faceIndex:f.index});
}
export function modelProp(b,theme='industrial',family=propFamily(b),variant=0){
 if(!family)return [];const p=palettes[theme]??palettes.industrial,parts=[],min=Math.min(b.w,b.h,b.d),r=Math.min(.055,min*.20),bevel=Math.min(.012,r*.25);
 for(let i=0;i<axes.length;i++){
  const f={...face(b,axes[i]),index:i},W=f.w,H=f.h,top=i===4,bottom=i===5,side=i<4;
  const add=(x,y,w,h,back,front,bev,mat,tint,kind)=>component(parts,f,x,y,w,h,back,front,bev,mat,tint,kind);
  // Closed recessed substrate for each face. Edges use a shared inset core;
  // external rails reach the collision plane, not beyond it.
  const coreMat=family==='wood'?'wood':'metal',coreColor=family==='wood'?0x725334:p.trim;
  const margin=.002;
  // six faces of the same core, avoiding coincident duplicate internal faces.
  parts.push({kind:'core',faceIndex:i,material:coreMat,tint:coreColor,faces:[[f.point(-W/2+r,-H/2+r,-r),f.point(W/2-r,-H/2+r,-r),f.point(W/2-r,H/2-r,-r),f.point(-W/2+r,H/2-r,-r)]]});
  const panel=(x,y,w,h,mat,tint,kind,front=-.008)=>add(x,y,w,h,-r,front,bevel,mat,tint,kind);
  const edge=Math.min(.13,W*.18,H*.18),innerW=W-2*edge,innerH=H-2*edge;
  // End caps prevent open-looking tops and maintain cover height.
  if(family==='lamp'){
   const gap=Math.min(.008,W*.08,H*.08);
   if(bottom){const end=Math.min(.10,W*.14),rail=H*.17;for(const s of [-1,1]){add(0,s*(H-rail)/2,W-2*gap,rail-gap,-r,0,.002,'metal',p.trim,'housing');add(s*(W-end)/2,0,end-gap,H-2*rail,-r,0,.002,'metal',p.trim,'end cap');}add(0,0,W-2*end-.002,H-2*rail-.002,-r,-.002,.002,'emissive',b.material==='lampCyan'?0x9ddce4:0xffd3a0,'diffuser');}
   else add(0,0,W-2*gap,H-2*gap,-r,0,Math.min(.004,bevel),'metal',p.trim,'housing');
   continue;
  }
  if(family==='wood'){
   // Plank grain runs horizontally on walls and along the lid. Frames have
   // actual thickness. Gaps expose the dark recessed wooden substrate.
   const n=top||bottom?Math.max(3,Math.round(H/.23)):Math.max(3,Math.round(innerH/.20));
   const pitch=innerH/n;
   for(let j=0;j<n;j++)panel(0,-innerH/2+(j+.5)*pitch,innerW-.008,pitch-.006,'wood',wood[(j+i+variant)%wood.length],'plank',-r*.42);
   for(const s of [-1,1]){
    add(0,s*(H-edge)/2,W-2*margin,edge-.005,-r,0,bevel,'wood',0xb18b58,'cross rail');
    add(s*(W-edge)/2,0,edge-.005,innerH-.006,-r,0,bevel,'wood',0x967044,'upright');
   }
   // Small hex heads on the end of actual boards, recessed below the frame.
   if(side&&innerW>.35&&pitch>.09){for(const sx of [-1,1])for(const sy of [-1,1])fastener(parts,f,sx*(innerW/2-.065),sy*(innerH/2-pitch*.5),.014,-r*.45,-r*.22,0x494b47);}
   continue;
  }
  if(family==='column'){
   const tone=b.material==='concrete'?0xa2a29a:p.body,mat=b.material==='concrete'?'stone':'metal';
   panel(0,0,W-2*margin,H-2*margin,mat,tone,'shaft',side?-r*.45:0);
   if(side){for(const s of [-1,1])add(0,s*(H-edge)/2,W-2*margin,edge*.78,-r,0,bevel,'metal',p.trim,'end collar');}
   continue;
  }
  // Metal enclosures: structural rails and skins. Door only at the shorter end.
  const door=side&&W<=Math.min(b.w,b.d)+.001&&(family!=='container'||i===0||i===2);
  for(const s of [-1,1]){add(0,s*(H-edge)/2,W-2*margin,edge-.004,-r,0,bevel,'metal',p.trim,'header');add(s*(W-edge)/2,0,edge-.004,innerH-.005,-r,0,bevel,'metal',p.trim,'corner post');}
  if(top||bottom){panel(0,0,innerW-.005,innerH-.005,'metal',p.body,'roof skin',-.002);continue;}
  if(family==='container'&&!door){
   foldedSheet(parts,f,innerW-.008,innerH-.008,r,p.body);
  }else if(family==='container'&&door){
   for(const s of [-1,1]){panel(s*innerW/4,0,innerW/2-.012,innerH-.008,'metal',p.body,'door leaf',-r*.45);add(s*innerW*.13,0,.045,innerH*.89,-r,0,.005,'metal',p.light,'locking rod');for(const t of [-1,1])add(s*innerW*.45,t*innerH*.32,.10,.12,-r,0,.006,'metal',p.trim,'hinge');}
  }else if(family==='equipment'){
   panel(0,0,innerW-.008,innerH-.008,'metal',p.body,'enclosure skin',-r*.6);
   panel(0,innerH*.30,innerW*.94,innerH*.28,'metal',p.light,'lid',-.004);
   if(door){for(const s of [-1,1])add(s*innerW*.27,innerH*.13,.075,.13,-r,0,.006,'metal',p.trim,'latch');}
  }else{
   const n=Math.max(1,Math.round(innerW/1.3)),pitch=innerW/n;
   for(let j=0;j<n;j++)panel(-innerW/2+(j+.5)*pitch,0,pitch-.012,innerH-.008,'metal',j%3===0?p.light:p.body,'architectural cladding',-.003);
  }
 }
 return parts;
}
export function propBatches(blocks,theme,allBlocks=blocks){const batches=new Map(),visible=new Set(exposedFaces(allBlocks).map(f=>`${f.id}:${f.axis}:${f.sign}`));for(const b of blocks){for(const part of modelProp(b,theme,propFamily(b),[...b.id].reduce((n,c)=>n+c.charCodeAt(0),0)%5)){const axis=axes[part.faceIndex].n.findIndex(v=>v!==0),sign=axes[part.faceIndex].n[axis];if(part.kind!=='core'&&!visible.has(`${b.id}:${axis}:${sign}`))continue;let batch=batches.get(part.material);if(!batch){batch={kind:part.material,position:[],color:[],uv:[]};batches.set(part.material,batch);}const c=color(part.tint);for(const f of part.kind==='core'?part.faces:part.faces.slice(part.backCount??1)){const a=f[0],d=f[1].map((v,i)=>v-a[i]),e=f[2].map((v,i)=>v-a[i]);const n=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]];if(Math.hypot(...n)<1e-10)continue;const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));for(let t=1;t<f.length-1;t++)for(const j of [0,t,t+1]){const v=f[j];batch.position.push(...v);batch.color.push(...c);const u=axis===0?v[2]:v[0],vv=axis===1?v[2]:v[1];batch.uv.push(...(part.kind==='upright'?[vv,u]:[u,vv]));}}}}return [...batches.values()];}
