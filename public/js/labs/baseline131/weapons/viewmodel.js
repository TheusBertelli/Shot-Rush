import * as THREE from '/vendor/three.module.js';
import {WEAPONS,isScoped} from '../../../weapons/config.js';
import {animationPose,smoothHandling,damp,shotPresentation,strafeRoll} from '../../../weapons/animation.js';
import {choreography,createChoreography,applyOffset,attachedHand} from './choreography.js';
import {projectedMuzzle} from '../../../weapons/tracer-origin.js';
import {bevelBox} from '../../../engine/forms.js';
const FORWARD=new THREE.Vector3(0,0,1),PISTOL_HANDLE=[0,.045,-.07],RIFLE_HANDLE=[.065,.04,-.09],OTHER_HANDLE=[.01,.025,.015],BOLT_GRIP=[.035,-.025,.015];
const ZERO_OFFSET=Object.freeze([0,0,0,0,0,0]),EMPTY_POSE=Object.freeze({reload:0,draw:0,mag:0,chamber:0,cycle:0,slash:0,lift:0,knifeRoll:0,shell:0});
const materials={walnut:new THREE.MeshStandardMaterial({color:0x67402b,roughness:.56}),woodHighlight:new THREE.MeshStandardMaterial({color:0xb17b4d,roughness:.62}),blued:new THREE.MeshStandardMaterial({color:0x333d43,metalness:.72,roughness:.33}),steelEdge:new THREE.MeshStandardMaterial({color:0x69777e,metalness:.70,roughness:.42}),wood:new THREE.MeshStandardMaterial({color:0x98613b,roughness:.72}),dark:new THREE.MeshStandardMaterial({color:0x242b30,roughness:.62}),metal:new THREE.MeshStandardMaterial({color:0x566269,roughness:.40,metalness:.65}),grip:new THREE.MeshStandardMaterial({color:0x393c36,roughness:.95}),glove:new THREE.MeshStandardMaterial({color:0x323c38,roughness:1}),sleeve:new THREE.MeshStandardMaterial({color:0x59635b,roughness:1}),accent:new THREE.MeshStandardMaterial({color:0xb9ca72,roughness:.7})};
// Merge immutable detail meshes by material within each animated subassembly.
// Moving parts keep their own transforms, and no WebGL extension is required.
function compact(g){for(const child of [...g.children])if(child.isGroup)compact(child);const buckets=new Map();for(const m of g.children){if(!m.isMesh||Array.isArray(m.material)||m.material.transparent||!m.geometry.attributes.normal||!m.geometry.attributes.uv)continue;const key=m.material;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(m);}for(const [material,list] of buckets){if(list.length<2)continue;const data={position:[],normal:[],uv:[]};for(const m of list){m.updateMatrix();const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrix);for(const k of Object.keys(data)){const src=geo.attributes[k].array;for(let i=0;i<src.length;i++)data[k].push(src[i]);}geo.dispose();m.geometry.dispose();g.remove(m);}const geo=new THREE.BufferGeometry();for(const [k,v] of Object.entries(data))geo.setAttribute(k,new THREE.Float32BufferAttribute(v,k==='uv'?2:3));geo.computeBoundingSphere();g.add(new THREE.Mesh(geo,material));}}
function box(g,w,h,d,x,y,z,mat='dark',rot=0){const m=new THREE.Mesh((Math.min(w,h,d)>.025?bevelBox(w,h,d):new THREE.BoxGeometry(w,h,d)),materials[mat]);m.position.set(x,y,z);m.rotation.x=rot;g.add(m);return m;}
function tube(g,r,len,x,y,z,mat='metal',end=r){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,end,len,16),materials[mat]);m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m;}
const bladeSteel=new THREE.MeshStandardMaterial({color:0xb7c4c8,metalness:.85,roughness:.27,side:THREE.DoubleSide});
const bladeEdge=new THREE.MeshStandardMaterial({color:0xe2edf0,metalness:.72,roughness:.20,side:THREE.DoubleSide});
// Original stylized virtual knife: a broad readable blade with distinct facets and guard.
function knifeModel(g){const tool=new THREE.Group();g.add(tool);
 const grip=box(tool,.053,.048,.16,0,0,-.025,'grip');
 for(let i=0;i<6;i++)box(tool,.057,.051,.010,0,0,.035-i*.022,'dark');
 box(tool,.065,.053,.025,0,0,.062,'metal');box(tool,.105,.038,.027,0,0,-.112,'metal');
 // Width along X, length along -Z. Ridge and bevel are non-coplanar, mirrored on both faces.
 const outline=[[-.040,-.126],[-.047,-.238],[-.031,-.333],[.011,-.408],[.043,-.320],[.050,-.195],[.033,-.126]];
 const inner=[[-.025,-.135],[-.029,-.236],[-.018,-.325],[.010,-.375],[.026,-.313],[.032,-.199],[.020,-.135]];
 const parts=[[],[]];function tri(a,b,c,mat,sign){const normalY=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);parts[mat].push(...a,...(normalY*sign<0?c:b),...(normalY*sign<0?b:c));}const pt=(q,y)=>[q[0],y,q[1]];
 for(const sign of [-1,1]){const center=[.002,sign*.011,-.245];for(let i=0;i<outline.length;i++){const j=(i+1)%outline.length;const a=pt(outline[i],0),b=pt(outline[j],0),c=pt(inner[i],sign*.008),d=pt(inner[j],sign*.008);tri(a,b,d,1,sign);tri(a,d,c,1,sign);tri(c,d,center,0,sign);}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(parts.flat(),3));geo.computeVertexNormals();geo.addGroup(0,parts[0].length/3,0);geo.addGroup(parts[0].length/3,parts[1].length/3,1);tool.add(new THREE.Mesh(geo,[bladeSteel,bladeEdge]));
 // Roll the knife toward the camera, so the broad face is visible rather than edge-on.
 tool.rotation.set(.70,.70,-.45);tool.position.set(-.015,.04,-.02);
 const hand=new THREE.Group();tool.add(hand);hand.position.set(.01,-.035,.035);hand.rotation.set(-.12,.10,-.15);box(hand,.095,.088,.103,.008,-.018,0,'glove');for(let i=0;i<4;i++)box(hand,.029,.023,.062,.047,-.047+i*.022,-.018,'glove');box(hand,.034,.047,.065,-.036,.016,-.018,'glove',-.27);box(hand,.11,.10,.048,.015,-.053,.075,'grip');box(hand,.12,.115,.27,.055,-.10,.19,'sleeve',-.30);
 compact(g);tool.userData.home=tool.position.clone();tool.userData.angle=tool.rotation.clone();return {g,flash:{visible:false},tool};}
// Each model has an independent silhouette and moving subassemblies.
function ring(g,outer,inner,z,y,mat='metal',length=.035){const sh=new THREE.Shape();sh.absarc(0,0,outer,0,Math.PI*2,false);const hole=new THREE.Path();hole.absarc(0,0,inner,0,Math.PI*2,true);sh.holes.push(hole);const geo=new THREE.ExtrudeGeometry(sh,{depth:length,bevelEnabled:false,curveSegments:16});const m=new THREE.Mesh(geo,materials[mat]);m.position.set(0,y,z-length/2);g.add(m);return m;}
function sideProfile(g,points,width,mat='dark'){const sh=new THREE.Shape();points.forEach(([z,y],i)=>i?sh.lineTo(z,y):sh.moveTo(z,y));sh.closePath();const geo=new THREE.ExtrudeGeometry(sh,{depth:width,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1,steps:1});geo.translate(0,0,-width/2);const m=new THREE.Mesh(geo,materials[mat]);m.rotation.y=-Math.PI/2;g.add(m);return m;}
function hand(g,x,y,z,left=false){const h=new THREE.Group();if(!left)g.userData.rightHand=h;h.position.set(x,y,z);g.add(h);box(h,.080,.083,.105,0,0,0,'glove',-.16);for(let i=0;i<4;i++)box(h,.025,.019,.058,(left?-.043:.043),.023-i*.019,-.016,'glove',-.22);box(h,.032,.046,.070,left?.033:-.033,.020,-.010,'grip',-.35);box(h,.107,.108,.037,0,-.035,.075,'grip',-.28);h.userData.sleeve=box(h,.11,.12,.30,left?-.06:.036,-.10,.19,'sleeve',-.35);return h;}
function model(w,legacy=false){const g=new THREE.Group();if(w.kind==='knife')return knifeModel(g);let slide=null,magazine=null,mechanism=null,support=null,muzzle=[0,.04,-.4];const group=()=>{const a=new THREE.Group();g.add(a);return a;};const accent=new THREE.MeshStandardMaterial({color:w.color,roughness:.45,metalness:.35});const badge=(x,y,z,h=.015,d=.12)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.003,h,d),accent);m.position.set(x,y,z);g.add(m);};
 if(w.kind==='pistol'){
  // Compact slide over a sculpted polymer frame; independent slide and magazine.
  sideProfile(g,[[.045,-.025],[-.28,-.025],[-.28,.023],[-.04,.023],[.045,.007]],.070,'grip');
  sideProfile(g,[[.032,-.018],[-.063,-.018],[-.035,-.185],[.048,-.168]],.066,'grip');
  slide=group();box(slide,.078,.056,.30,0,.048,-.12,'metal');box(slide,.065,.014,.28,0,.081,-.12,'dark');for(let i=0;i<6;i++)for(const x of [-.040,.040])box(slide,.005,.032,.008,x,.049,.004-i*.014,'dark');
  tube(g,.018,.275,0,.042,-.13,'dark');ring(g,.025,.014,-.274,.042,'metal',.018);for(const x of [-.023,.023])box(slide,.013,.014,.018,x,.089,.006,'dark');box(slide,.010,.016,.016,0,.09,-.25,'accent');
  box(g,.060,.012,.08,0,-.045,-.10,'dark');box(g,.014,.049,.013,0,-.066,-.139,'dark');box(g,.06,.012,.075,0,-.093,-.102,'dark');
  magazine=group();magazine.position.set(0,-.17,.006);box(magazine,.052,.105,.057,0,.040,0,'metal');box(magazine,.065,.018,.070,0,-.012,0,'dark');support=hand(g,-.057,-.11,-.005,true);hand(g,.015,-.12,.015);muzzle=[0,.042,-.30];
 }else if(w.kind==='smg'){
  sideProfile(g,[[.09,-.045],[-.35,-.045],[-.42,-.018],[-.42,.060],[-.04,.084],[.09,.047]],.088,'dark');box(g,.095,.034,.36,0,.066,-.15,'metal');
  sideProfile(g,[[.09,.04],[.26,.035],[.29,-.045],[.25,-.075],[.09,-.045]],.052,'grip');box(g,.081,.112,.034,0,-.012,.28,'dark');
  sideProfile(g,[[.025,-.045],[-.055,-.045],[-.022,-.19],[.057,-.17]],.067,'grip');magazine=group();magazine.position.set(0,-.09,-.19);box(magazine,.061,.17,.075,0,-.059,0,'metal',-.12);box(magazine,.073,.018,.087,0,-.145,.016,'dark');
  for(let i=0;i<7;i++){box(g,.096,.012,.022,0,.091,-.07-i*.045,'metal');for(const x of [-.047,.047])box(g,.006,.025,.018,x,.001,-.23-i*.026,'grip');}tube(g,.021,.12,0,.024,-.46,'metal');ring(g,.027,.016,-.52,.024,'dark',.035);box(g,.045,.036,.028,0,.103,-.33,'dark');box(g,.012,.022,.018,0,.124,-.33,'accent');badge(.046,.02,-.13);badge(-.046,.02,-.13);if(!legacy){mechanism=group();mechanism.position.set(-.051,.055,-.24);box(mechanism,.028,.022,.055,-.012,0,0,'metal');}hand(g,.016,-.12,.012);support=hand(g,-.049,-.065,-.30,true);muzzle=[0,.024,-.56];
 }else if(w.kind==='rifle'){
  // Original stylized wood-and-steel rifle skin, separate animated magazine and mechanism.
  sideProfile(g,[[.055,-.035],[-.282,-.035],[-.304,.025],[-.268,.079],[.04,.079],[.065,.047]],.091,'blued');
  sideProfile(g,[[.048,.073],[-.252,.073],[-.237,.102],[.014,.105],[.048,.091]],.088,'dark');
  for(const x of [-.047,.047]){box(g,.004,.047,.252,x,.023,-.109,'metal');box(g,.006,.009,.258,x,.051,-.111,'steelEdge');for(const z of [.021,-.053,-.244]){const rivet=new THREE.Mesh(new THREE.SphereGeometry(.005,8,5),materials.steelEdge);rivet.scale.x=.45;rivet.position.set(x*1.06,.012,z);g.add(rivet);}}
  sideProfile(g,[[.058,.053],[.17,.039],[.305,.014],[.336,-.064],[.30,-.084],[.133,-.042],[.058,-.027]],.077,'wood');box(g,.087,.105,.018,0,-.033,.328,'dark',-.20);
  sideProfile(g,[[-.278,-.036],[-.495,-.035],[-.514,-.005],[-.495,.036],[-.278,.037]],.094,'walnut');
  sideProfile(g,[[-.283,.038],[-.48,.038],[-.492,.069],[-.473,.085],[-.293,.082]],.066,'wood');
  // Subtle wood inlays, contrasting banding and sculpted top silhouette.
  for(const x of [-.049,.049])for(let i=0;i<3;i++){const line=box(g,.002,.003,.145,x,-.017+i*.012,-.386,i===1?'woodHighlight':'wood');line.rotation.x=.035*(i-1);}
  for(const x of [-.039,.039]){box(g,.002,.003,.13,x,.001,.192,'woodHighlight',.12);box(g,.002,.003,.12,x,-.014,.192,'walnut',.12);}
  box(g,.102,.078,.021,0,.003,-.505,'blued');box(g,.101,.078,.02,0,.005,-.285,'dark');
  tube(g,.017,.204,0,.045,-.592,'blued');ring(g,.023,.012,-.689,.045,'steelEdge',.022);
  box(g,.039,.024,.060,0,.071,-.636,'dark');box(g,.012,.034,.016,0,.101,-.644,'steelEdge');box(g,.038,.015,.044,0,.092,-.263,'blued');
  sideProfile(g,[[.035,-.037],[-.031,-.037],[-.014,-.157],[.069,-.145]],.063,'walnut');for(let i=0;i<3;i++)box(g,.065,.009,.045,0,-.087-i*.019,.017+i*.006,'wood');
  magazine=group();magazine.position.set(0,-.04,-.15);sideProfile(magazine,[[.044,0],[-.062,0],[-.073,-.077],[-.108,-.137],[-.156,-.174],[-.108,-.216],[-.045,-.181],[.001,-.104]],.069,'blued');
  for(const x of [-.036,.036]){sideProfile(magazine,[[.013,-.025],[-.012,-.025],[-.034,-.095],[-.085,-.167],[-.072,-.177],[-.018,-.102]],.003,'steelEdge').position.x=x;}
  box(magazine,.073,.012,.060,0,-.190,-.115,'dark',-.55);
  mechanism=group();box(mechanism,.018,.026,.076,.052,.054,-.125,'dark');box(mechanism,.030,.014,.028,.064,.056,-.10,'steelEdge');
  support=hand(g,-.035,-.05,-.36,true);hand(g,.015,-.10,.015);muzzle=[0,.045,-.704];
 }else if(w.kind==='sniper'){
  sideProfile(g,[[.23,-.08],[.23,.030],[.04,.062],[-.37,.037],[-.48,-.015],[-.48,-.053],[-.17,-.066],[-.02,-.11],[.10,-.13]],.078,'grip');box(g,.085,.09,.30,0,.01,-.115,'metal');tube(g,.026,.42,0,.034,-.47,'metal');tube(g,.019,.18,0,.034,-.72,'dark');ring(g,.031,.015,-.82,.034,'metal',.06);
  tube(g,.040,.23,0,.147,-.20,'dark');tube(g,.058,.071,0,.147,-.36,'metal');tube(g,.050,.058,0,.147,-.07,'metal');ring(g,.050,.035,-.399,.147,'dark',.023);ring(g,.043,.030,-.033,.147,'dark',.018);box(g,.060,.065,.047,0,.089,-.10,'metal');box(g,.060,.065,.047,0,.089,-.29,'metal');const turret=box(g,.034,.038,.035,0,.202,-.21,'metal');tube(g,.012,.06,.054,.03,-.01,'metal');mechanism=group();mechanism.position.set(.055,.031,-.08);box(mechanism,.041,.026,.065,.017,0,0,'metal');box(mechanism,.027,.047,.025,.039,-.017,0,'grip');magazine=group();magazine.position.set(0,-.08,-.16);box(magazine,.06,.096,.11,0,-.020,0,'metal');badge(.044,.012,-.13);hand(g,.015,-.12,.025);support=hand(g,-.045,-.071,-.34,true);muzzle=[0,.034,-.87];
 }else if(w.kind==='lmg'){
  sideProfile(g,[[.12,-.07],[.12,.058],[-.26,.072],[-.49,.04],[-.49,-.055],[-.11,-.071]],.12,'metal');box(g,.132,.045,.32,0,.084,-.11,'dark');box(g,.11,.09,.19,0,-.005,.19,'grip');box(g,.126,.135,.045,0,-.019,.29,'dark');box(g,.073,.16,.08,0,-.11,.02,'grip',-.19);
  tube(g,.044,.30,0,.012,-.45,'dark');tube(g,.025,.24,0,.012,-.68,'metal');ring(g,.038,.019,-.81,.012,'dark',.055);for(let i=0;i<6;i++)for(const x of [-.062,.062])box(g,.007,.024,.026,x,.02,-.24-i*.037,'dark');
  magazine=group();magazine.position.set(.022,-.12,-.20);box(magazine,.19,.17,.20,0,-.035,0,'grip');box(magazine,.198,.023,.208,0,.060,0,'metal');for(let i=0;i<5;i++)box(magazine,.20,.012,.012,0,-.04,.085-i*.041,'dark');mechanism=group();mechanism.position.set(.071,.045,-.16);box(mechanism,.039,.022,.055,0,0,0,'dark');for(let i=0;i<6;i++)box(g,.125,.012,.019,0,.113,-.04-i*.038,'metal');badge(.065,.034,-.10,.023,.16);hand(g,.02,-.12,.012);support=hand(g,-.061,-.087,-.41,true);muzzle=[0,.012,-.85];
 }else if(w.kind==='shotgun'){
  sideProfile(g,[[.23,-.075],[.23,.022],[.07,.057],[-.25,.057],[-.30,-.045],[-.05,-.065]],.083,'metal');box(g,.09,.12,.20,0,-.017,.20,'grip');box(g,.10,.135,.036,0,-.018,.315,'dark');tube(g,.025,.51,0,.033,-.53,'metal');tube(g,.022,.38,0,-.027,-.47,'dark');ring(g,.031,.018,-.79,.033,'dark',.04);box(g,.065,.15,.08,0,-.10,.02,'grip',-.18);mechanism=group();mechanism.position.set(0,-.03,-.43);box(mechanism,.10,.085,.22,0,0,0,'grip');for(let i=0;i<7;i++)box(mechanism,.105,.089,.009,0,0,.09-i*.03,'dark');box(g,.012,.016,.025,0,.065,-.72,'accent');magazine=group();magazine.position.set(0,-.072,-.16);tube(magazine,.012,.063,0,0,0,'accent');ring(magazine,.014,.012,.032,0,'metal',.013);magazine.visible=false;hand(g,.018,-.12,.014);support=hand(g,-.055,-.062,-.43,true);muzzle=[0,.033,-.82];
 }else if(w.kind==='launcher'){
  // Wide cylindrical fictional launcher; no reused rifle receiver.
  tube(g,.082,.63,0,.045,-.27,'grip');for(const z of [.037,-.17,-.46,-.60])ring(g,.098,.067,z,.045,'metal',.042);ring(g,.108,.071,-.64,.045,'dark',.075);ring(g,.103,.070,.07,.045,'dark',.06);box(g,.11,.04,.35,0,-.056,-.23,'dark');box(g,.07,.16,.08,0,-.13,-.10,'grip',-.18);box(g,.07,.13,.075,0,-.11,-.39,'grip',.13);box(g,.11,.07,.13,0,.145,-.21,'dark');box(g,.04,.04,.025,0,.194,-.22,'accent');for(const x of [-.083,.083])badge(x,.045,-.30,.035,.15);magazine=group();magazine.position.set(0,.045,.09);tube(magazine,.057,.13,0,0,.01,'metal');ring(magazine,.061,.045,.08,0,'grip',.025);hand(g,.022,-.14,-.085);support=hand(g,-.052,-.10,-.40,true);muzzle=[0,.045,-.71];
 }
 // Small contrasting cosmetic details remain in the existing silhouette.
 if(w.kind==='pistol'){for(const x of [-.036,.036])box(g,.004,.013,.074,x,-.016,-.19,'steelEdge');}
 if(['smg','lmg','sniper','shotgun'].includes(w.kind)){for(const x of [-.044,.044]){box(g,.004,.018,.11,x,.008,-.13,'steelEdge');box(g,.006,.019,.026,x,-.018,-.07,'dark');}}
 if(w.kind==='launcher'){for(const x of [-.083,.083]){box(g,.006,.022,.13,x,.015,-.30,'metal');box(g,.006,.012,.07,x,.065,-.30,'accent');}}
 const right=g.userData.rightHand;const arms=[];if(!legacy){for(const h of [support,right]){if(!h)continue;const sleeve=h.userData.sleeve;const carrier=new THREE.Group();g.add(carrier);carrier.attach(sleeve);const home=sleeve.position.clone(),rotation=sleeve.quaternion.clone(),anchor=new THREE.Vector3(0,0,.15).applyQuaternion(rotation).add(home);arms.push({h,sleeve,home,rotation,anchor});}}
 compact(g);
 const flash=new THREE.Group();const glow=new THREE.Mesh(new THREE.SphereGeometry(1,8,5),new THREE.MeshBasicMaterial({color:0xffaa46,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.set(w.kind==='launcher'?.12:.066,.062,.16);glow.position.z=-.065;flash.add(glow);const core=new THREE.Mesh(new THREE.SphereGeometry(1,7,4),new THREE.MeshBasicMaterial({color:0xfff1c4,transparent:true,opacity:.92,depthWrite:false}));core.scale.set(.032,.032,.092);core.position.z=-.035;flash.add(core);flash.position.set(...muzzle);flash.visible=false;g.add(flash);for(const part of [slide,magazine,mechanism,support,right])if(part){part.userData.home=part.position.clone();part.userData.angle=part.rotation.clone();}return {g,flash,slide,magazine,mechanism,support,right,arms};}
export class ViewModel{
 constructor({legacy=false}={}){this.legacy=legacy;this.choreography=createChoreography();this.handTarget=new THREE.Vector3();this.armVector=new THREE.Vector3();this.armRotation=new THREE.Quaternion();this.wrist=new THREE.Vector3();this.scene=new THREE.Scene();this.scene.add(new THREE.HemisphereLight(0xe8f3ff,0x857560,1.5));const light=new THREE.DirectionalLight(0xffe7ce,2.5);light.position.set(-1,2,1);this.scene.add(light);const rim=new THREE.DirectionalLight(0xbcd8ff,1.0);rim.position.set(1,.5,-2);this.scene.add(rim);this.camera=new THREE.PerspectiveCamera(63,1,.025,5);this.models=Array(WEAPONS.length).fill(null);this.flash=0;this.swayX=0;this.swayY=0;this.ads=0;this.idleTime=0;this.runBlend=0;this.bobBlend=0;this.visualKick=0;this.shotWeapon=null;this.flashDuration=0;this.strafe=0;this.tip=new THREE.Vector3();}
 setEnvironment(texture){this.scene.environment=texture;}
 inspect(){this.inspectLeft=this.legacy?1.2:1.65;}
 reset(){this.activeIndex=undefined;this.handlingPose=undefined;this.handlingIndex=undefined;this.flashPending=false;this.shotWeapon=null;this.flashDuration=0;this.strafe=0;this.inspectLeft=0;this.flash=this.swayX=this.swayY=this.ads=this.idleTime=this.runBlend=this.bobBlend=this.visualKick=0;}
 shot(w){const profile=shotPresentation(w?.kind);this.inspectLeft=0;this.shotWeapon=w?.id??null;this.flashPending=true;this.flash=this.flashDuration=profile.flash;this.visualKick=Math.min(1,(this.visualKick??0)+profile.kick);}
 update(dt,a,player,aim,dx,dy,bob,reduced=false){
  if(this.activeIndex!==a.index){this.inspectLeft=0;this.activeIndex=a.index;}
  if(this.shotWeapon!==null&&this.shotWeapon!==a.weapon.id){this.flash=0;this.flashPending=false;this.visualKick=0;this.shotWeapon=null;}
  this.inspectLeft=aim||a.reloadLeft||a.drawLeft?0:Math.max(0,(this.inspectLeft??0)-dt);const inspect=this.legacy?Math.sin(Math.PI*this.inspectLeft/1.2):0;if(this.flashPending)this.flashPending=false;else this.flash=Math.max(0,this.flash-dt);this.idleTime+=dt;this.runBlend+=(Number(Math.hypot(player.vx,player.vz)>6.5&&!aim&&!a.reloadLeft&&a.attackAge>.15)-this.runBlend)*(1-Math.exp(-dt*10));this.ads+=(Number(aim)-this.ads)*(1-Math.exp(-dt*16));
  this.strafe=reduced?0:damp(this.strafe,strafeRoll(player,aim),dt,14);
  const mouseScale=1/(60*Math.max(dt,1/240));this.swayX=damp(this.swayX,Math.max(-.045,Math.min(.045,-dx*.002*mouseScale)),dt,12);this.swayY=damp(this.swayY,Math.max(-.035,Math.min(.035,dy*.002*mouseScale)),dt,12);
  this.visualKick*=Math.exp(-dt*shotPresentation(a.weapon.kind).decay);this.bobBlend+=(bob-this.bobBlend)*(1-Math.exp(-dt*18));const breath=Math.sin(this.idleTime*2.1)*.0025,run=this.runBlend;bob=this.bobBlend*(a.attackAge<.15?.3:1);const pose=this.legacy?smoothHandling(this,animationPose(a),a.index,dt):EMPTY_POSE,knife=a.weapon.kind==='knife',scoped=isScoped(a.weapon),{reload,draw,mag,chamber,cycle,slash,lift,knifeRoll,shell}=this.legacy?pose:EMPTY_POSE,motion=this.legacy?null:choreography(a,this.inspectLeft,aim,this.choreography);
  for(let i=0;i<this.models.length;i++){
   if(!this.models[i]&&i===a.index){this.models[i]=model(a.weapon,this.legacy);this.scene.add(this.models[i].g);}
   if(!this.models[i])continue;const m=this.models[i],{g,flash}=m;g.visible=i===a.index&&!(scoped&&aim&&!a.reloadLeft&&!a.drawLeft);if(i!==a.index)continue;
   const z=knife?-.49:scoped?-.39:a.weapon.kind==='launcher'?-.44:-.39,focus=this.ads*(knife?0:1);
   g.position.set((knife?.22:.24)*(1-focus)+.035*focus+this.swayX*(1-focus*.95)+(knife?-.20*slash:0)+run*.035,-(knife?.24:.23)-focus*.095+bob*(1-focus*.9)-reload*.095-draw*.19+this.swayY*(1-focus*.9)+(knife?.065*lift:0)+breath*(1-focus)-run*.04,z+(knife?-.075*lift:a.recoil*.065+this.visualKick*.022)+draw*.035);
   g.rotation.set(-a.recoil*.075-this.visualKick*.035+reload*.34+draw*.40+(knife?-.12+.23*lift:0),this.swayX*.8+(knife?-.22+.85*slash:0)-reload*.15,reload*.36+(knife?-.12+knifeRoll:0)-draw*.12-run*.12);
   g.rotation.z+=inspect*.72+this.strafe;g.rotation.y+=inspect*.48;g.position.x-=inspect*.08;
   if(m.tool){m.tool.rotation.set(.86-.28*lift,.52+.20*slash,-.55+.28*slash);}
   if(m.magazine){m.magazine.position.copy(m.magazine.userData.home);if(a.weapon.kind==='shotgun'){m.magazine.visible=!!a.reloadLeft&&shell>.04;m.magazine.position.y-=.12*shell;m.magazine.position.z+=.04*shell;}else if(a.weapon.kind==='launcher'){m.magazine.position.z+=mag*.24;m.magazine.position.y-=mag*.04;}else{m.magazine.position.y-=mag*.21;m.magazine.position.x-=mag*.055;}m.magazine.rotation.copy(m.magazine.userData.angle);m.magazine.rotation.z-=mag*.26;}
   if(m.support){m.support.position.copy(m.support.userData.home);m.support.position.x-=.055*reload;m.support.position.y-=.075*mag;m.support.position.z+=.12*reload;m.support.rotation.copy(m.support.userData.angle);m.support.rotation.x+=reload*.18;m.support.rotation.z-=reload*.20;if(a.weapon.kind==='shotgun')m.support.position.z+=cycle*.14-shell*.05;}
   if(m.slide&&a.weapon.kind==='pistol'){m.slide.position.copy(m.slide.userData.home);m.slide.position.z+=Math.max(cycle,chamber)*.048;}
   if(m.mechanism){m.mechanism.position.copy(m.mechanism.userData.home);m.mechanism.position.z+=Math.max(cycle,chamber)*(scoped?.10:a.weapon.kind==='shotgun'?.14:.045);m.mechanism.rotation.copy(m.mechanism.userData.angle);if(scoped)m.mechanism.rotation.z+=Math.max(cycle,chamber)*.55;}
   if(motion){
    const r=motion.root;g.position.x+=r[0];g.position.y+=r[1];g.position.z+=r[2];g.rotation.x+=r[3];g.rotation.y+=r[4];g.rotation.z+=r[5];
    if(m.tool){m.tool.rotation.set(.86-.22*Math.abs(motion.knifeTool),.52+.65*motion.knifeTool,-.55+.72*motion.knifeTool);}
    if(m.magazine){applyOffset(m.magazine,motion.mag);if(a.weapon.kind==='shotgun')m.magazine.visible=motion.shell;}
    if(m.support)applyOffset(m.support,ZERO_OFFSET);if(m.right)applyOffset(m.right,ZERO_OFFSET);
    const mech=m.mechanism??m.slide;if(mech)applyOffset(mech,motion.mechanism);
    attachedHand(a.weapon.kind==='launcher'?m.right:m.support,m.magazine,motion.grip,motion.hand,this.handTarget);
    if(a.weapon.kind==='shotgun'){// Hand remains on the pump while it travels, including the end-of-reload gesture.
     if(m.support)m.support.position.z+=motion.mechanism[2]*(1-motion.hand);
    }else if(mech){const offset=a.weapon.kind==='pistol'?PISTOL_HANDLE:a.weapon.kind==='rifle'?RIFLE_HANDLE:OTHER_HANDLE;attachedHand(m.support,mech,offset,motion.actionHand,this.handTarget);attachedHand(m.right,mech,BOLT_GRIP,motion.rightHand,this.handTarget);}
    for(const arm of m.arms??[]){const {h,sleeve,home,rotation,anchor}=arm;const amount=Math.min(1,h.position.distanceTo(h.userData.home)*9);sleeve.position.copy(home);sleeve.quaternion.copy(rotation);sleeve.scale.z=1;if(amount>0.001){this.wrist.set(0,-.045,.075).applyQuaternion(h.quaternion).add(h.position);this.armVector.subVectors(anchor,this.wrist);const length=this.armVector.length();if(length>.01){sleeve.position.lerp(this.handTarget.copy(anchor).lerp(this.wrist,.5),amount);sleeve.quaternion.slerp(this.armRotation.setFromUnitVectors(FORWARD,this.armVector.multiplyScalar(1/length)),amount);sleeve.scale.z=1+(Math.min(.65,Math.max(.10,length))/.30-1)*amount;}}}
   }
   flash.visible=this.flash>0&&!knife&&!a.drawLeft; if(!knife&&flash.visible){const f=Math.max(.42,this.flash/Math.max(.001,this.flashDuration));flash.scale.set(f,f,.6+.4*f);}
  }
 }

 muzzleWorld(camera,index){const m=this.models[index];if(!m?.g.visible||!m.flash?.isObject3D)return null;m.g.updateMatrixWorld(true);camera.updateMatrixWorld(true);const tip=m.flash.getWorldPosition(this.tip);return camera.localToWorld(tip.set(...projectedMuzzle(tip.toArray(),this.camera.fov,camera.fov))).toArray();}
 render(renderer,aspect){if(this.camera.aspect!==aspect){this.camera.aspect=aspect;this.camera.updateProjectionMatrix();}const old=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(this.scene,this.camera);renderer.autoClear=old;}
}
