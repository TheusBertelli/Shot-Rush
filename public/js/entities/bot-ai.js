import {createPlayer,stepPlayer,RULES} from '../engine/physics.js';
import {navigationFor,traversable,navSurface} from '../world/navigation.js';
import {cast,worldOccluded} from '../weapons/ballistics.js';
import {equipArmor,recoverHealth,mobility} from '../weapons/survival.js';
import {motionAudio} from '../audio/motion.js';
import {Arsenal} from '../weapons/arsenal.js';
import {KNIFE,WEAPONS} from '../weapons/config.js';
export const DIFFICULTIES=Object.freeze({easy:{reaction:.70,error:.13,speed:.78,damage:.32,burst:.27,pause:.65,head:.01,vision:28},medium:{reaction:.43,error:.075,speed:.90,damage:.46,burst:.40,pause:.43,head:.06,vision:36},hard:{reaction:.26,error:.045,speed:1,damage:.60,burst:.54,pause:.29,head:.13,vision:44},insane:{reaction:.15,error:.026,speed:1.10,damage:.76,burst:.65,pause:.20,head:.20,vision:52}});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const height=p=>p.height??RULES.height;
const eye=p=>[p.x,p.y+height(p)-RULES.eyeOffset,p.z];
const torso=p=>[p.x,p.y+height(p)*.66,p.z];
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const turn=(a,b,step)=>a+Math.max(-step,Math.min(step,angle(a,b)));
const look=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const position=p=>({x:p.x,y:p.y,z:p.z});
export function visible(map,from,to){const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2],n=Math.hypot(dx,dy,dz);return n<.01||!worldOccluded(map,from,[dx/n,dy/n,dz/n],n-.008);}
export function safeSpawn(map,opponents=[],friends=[],team=null,history=[],rng=Math.random,deaths=[]){
 const group=(team?(map.tdmSpawns??map.spawns):map.spawns).filter(s=>!team||s.team===team),occupied=[...opponents,...friends].filter(p=>p.hp!==0),enemies=opponents.filter(p=>p.hp!==0);
 const clearance=s=>Math.min(100,...occupied.map(p=>dist(s,p))),enemyDistance=s=>Math.min(100,...enemies.map(p=>dist(s,p)));
 const safe=group.filter(s=>clearance(s)>=8&&enemyDistance(s)>=12),free=group.filter(s=>clearance(s)>=3);const pool=safe.length?safe:free.length?free:group.filter(s=>clearance(s)>=Math.max(...group.map(clearance))-.01);
 const score=s=>Math.min(32,enemyDistance(s))+Math.min(18,clearance(s))-(enemies.some(p=>dist(s,p)<32&&visible(map,[s.x,s.y+1.5,s.z],eye(p)))?24:0)-deaths.reduce((n,p)=>n+(dist(s,p)<7?10:0),0);
 const ranked=pool.map(s=>({s,score:score(s)})).sort((a,b)=>b.score-a.score);const good=ranked.filter(x=>x.score>=ranked[0].score-5);const fresh=good.filter(x=>!history.some(p=>dist(p,x.s)<.1));const candidates=(fresh.length?fresh:good).slice(0,4);return candidates[Math.min(candidates.length-1,Math.floor(rng()*candidates.length))].s;
}
const kits=[[0,1],[5,1],[2,0],[3,0],[4,1],[5,0],[1,2],[3,1],[6,1],[6,0],[4]];
export const opponents=(a,b)=>a!==b&&(!a.team||a.team!==b.team);
export function preferredWeapon(a,d){const score=i=>{const w=WEAPONS[i],s=a.slots[i];if(i===KNIFE)return d<1.8?5:-12;if(!s.ammo&&!s.reserve)return -100;const ideal={pistol:9,smg:7,shotgun:4,sniper:24,lmg:15,launcher:15}[w.kind]||10;if(d>w.range||w.blast&&d<5)return -90;return 8-Math.abs(d-ideal)/(w.kind==='shotgun'?2:5)+(s.ammo?1:-3)+(i===a.index?1.2:0);};return a.equipped.reduce((best,i)=>score(i)>score(best)?i:best,a.index);}
export class BotSquad{
 constructor(map,count=3,difficulty='medium',onEvent=()=>{},rng=Math.random,mode='ffa'){Object.assign(this,{map,onEvent,rng,mode});this.deathSpots=[];this.actorScratch=[];this.rankScratch=Array.from({length:9},()=>({t:null,d:0,score:0}));this.rules=DIFFICULTIES[difficulty]||DIFFICULTIES.medium;this.nav=navigationFor(map);this.items=Array.from({length:Math.max(1,Math.min(8,mode==='tdm'?5:count|0))},(_,i)=>({id:`BOT ${String(i+1).padStart(2,'0')}`,number:i,team:mode==='tdm'?(i<2?'blue':'red'):null,kit:kits[i%kits.length]}));this.reset();}
 spawnPoint(occupied,team=null,actor=null){let s=safeSpawn(this.map,occupied.filter(p=>!team||p.team!==team),occupied.filter(p=>team&&p.team===team),team,actor?.spawnHistory??[],this.rng,this.deathSpots);if(!team&&occupied.some(p=>dist(s,p)<3)){const nearby=this.nav.walkable.filter(n=>n.y===0&&(!team||(team==='blue'?n.z<0:n.z>0))&&occupied.every(p=>dist(n,p)>=3));if(nearby.length){const separation=n=>Math.min(...occupied.map(p=>dist(n,p)));const n=nearby.reduce((a,b)=>separation(a)>=separation(b)?a:b);s={...s,x:n.x,y:n.y,z:n.z};}}if(actor)actor.spawnHistory=[s,...(actor.spawnHistory??[])].slice(0,3);return s;}
 reset(player=null){this.deathSpots=[];const used=[];for(const b of this.items){b.kills=0;b.deaths=0;b.assists=0;b.spawnHistory=[];this.spawn(b,player,used);used.push(b);}}
 spawn(b,player,others){const occupied=[...others,...(player&&player.hp!==0?[player]:[])];const s=this.spawnPoint(occupied,b.team,b);if(b.generation)b.kit=kits[(b.number+b.generation*3)%kits.length];Object.assign(b,createPlayer(s),{hp:100,scaleY:1,respawn:0,brain:'PATROL',think:.05+b.number*.035,scan:.03+b.number*.019,reaction:0,aimHead:false,seen:false,target:null,memory:0,lastKnown:null,lastThreat:null,path:[],goal:null,burst:0,pause:0,strafe:this.rng()<.5?-1:1,stuck:0,lastPos:position(s),stepSound:0,audioMotion:{},protect:2,investigate:0,coverLeft:0,coverCooldown:0,shotWait:0,repath:0,weaponThink:.35+b.number*.08,moveThink:0,cachedMove:null});equipArmor(b,Math.min(2,8-b.kit.reduce((n,i)=>n+WEAPONS[i].cost,0)));b.generation=(b.generation??0)+1;b.arsenal=new Arsenal(this.map,[],e=>{if(e.type==='shot'||e.type==='launch')this.hear(e.origin,b);this.onEvent(b,e);},this.rng,b.kit);b.arsenal.damageScale=this.rules.damage;b.arsenal.owner=b;b.arsenal.aiControlled=true;b.arsenal.selfSplash=.65;b.arsenal.onDamage=e=>{if(e.killed)this.noteDeath(e.target);this.onEvent(b,{type:'damage',...e});};}
 noteDeath(t){this.deathSpots.push({...position(t),ttl:10});if(this.deathSpots.length>24)this.deathSpots.shift();}
 hear(origin,source=null){for(const b of this.items){if(b===source||source&&b.team&&source.team===b.team||b.hp<=0||b.seen||Math.hypot(b.x-origin[0],b.z-origin[2])>=24)continue;b.lastKnown={x:origin[0],y:Math.max(0,origin[1]-1.5),z:origin[2]};b.memory=4;b.investigate=1;}}
 plan(b,target){b.goal=position(target);b.path=this.nav.path(b,target);while(b.path.length>1&&dist(b,b.path[0])<.45&&Math.abs(b.y-b.path[0].y)<.45)b.path.shift();}
 patrol(b){const nodes=this.nav.walkable;let n;for(let i=0;i<12;i++){n=nodes[Math.floor(this.rng()*nodes.length)];if(n&&dist(b,n)>6)break;}if(n)this.plan(b,n);}
 cover(b,target){let best=null,score=Infinity;const p=eye(target);for(let i=0;i<42;i++){const n=this.nav.walkable[Math.floor(this.rng()*this.nav.walkable.length)];if(!n)continue;const d=dist(b,n);if(d<2||d>14||visible(this.map,[n.x,n.y+1.35,n.z],p))continue;const v=d-.15*dist(n,target);if(v<score){best=n;score=v;}}if(best)this.plan(b,best);else this.patrol(b);}
 chooseTarget(b,candidates){const previous=b.target,rank=this.rankScratch;let count=0;for(const t of candidates){if(!opponents(b,t)||!(t.hp>0)||t.protect>0)continue;const d=dist(b,t);if(d>=this.rules.vision)continue;let allies=0;if(b.team)for(const o of this.items)if(o!==b&&o.team===b.team&&o.target===t&&o.hp>0)allies++;const score=d-(t===previous?4:0)-(b.lastThreat?.id===t.id?5:0)+allies*2.2;const entry=rank[count];let i=count++;while(i>0&&rank[i-1].score>score){rank[i]=rank[i-1];i--;}entry.t=t;entry.d=d;entry.score=score;rank[i]=entry;}
  for(let i=0;i<count;i++){const {t,d}=rank[i],facing=Math.abs(angle(b.yaw,look(b,t)));if(facing>1.2&&d>=4&&t!==previous&&b.lastThreat?.id!==t.id)continue;if(visible(this.map,eye(b),torso(t)))return t;}return null;}

 tick(dt,player,proxy,enabled=true){for(let i=this.deathSpots.length-1;i>=0;i--)if((this.deathSpots[i].ttl-=dt)<=0)this.deathSpots.splice(i,1);if(proxy){proxy.height=height(player);if(!enabled&&proxy.hp>0)proxy.protect=Math.max(proxy.protect||0,.001);else if(enabled&&proxy.protect===.001)proxy.protect=0;}const actors=this.actorScratch;actors.length=0;if(proxy)actors.push(proxy);for(const b of this.items)actors.push(b);
 let scanBudget=1,thinkBudget=1,repathBudget=1;for(const b of this.items){const a=b.arsenal;a.targets.length=0;for(const t of actors)if(t!==b)a.targets.push(t);
  if(b.hp<=0){a.advanceProjectiles(dt);b.respawn-=dt;if(b.respawn<=0)this.spawn(b,proxy,this.items.filter(t=>t!==b&&t.hp>0));continue;}
  recoverHealth(b,dt);for(const k of ['protect','memory','reaction','investigate','pause','burst','coverLeft','coverCooldown','shotWait','repath','weaponThink','moveThink'])b[k]=Math.max(0,b[k]-dt);b.think-=dt;b.scan-=dt;
  if(b.lastThreat){b.lastKnown=position(b.lastThreat);b.memory=4;b.investigate=1;b.scan=0;}
  if(scanBudget>0&&(b.scan<=0||b.target?.hp<=0||b.target?.protect>0)){scanBudget--;b.scan=.13+b.number*.006;const next=this.chooseTarget(b,actors);if(next!==b.target){if(next){b.reaction=this.rules.reaction*(.85+this.rng()*.3);b.aimHead=this.rng()<this.rules.head;}b.burst=0;b.pause=0;b.think=0;}b.target=next;if(next){b.lastKnown=position(next);b.memory=4;}b.lastThreat=null;}
  const target=b.target,sight=!!target&&target.hp>0&&!(target.protect>0);b.seen=sight;const d=sight?dist(b,target):Infinity;
  // Switch away from exhausted equipment, or use the lighter option when close to an enemy.
  let w=a.weapon;if(sight&&b.weaponThink<=0&&!a.drawLeft&&!a.reloadLeft){b.weaponThink=.65+this.rng()*.35;a.select(preferredWeapon(a,d));w=a.weapon;}if(w.kind!=='knife'&&!a.slot.ammo&&!a.slot.reserve){const next=a.equipped.find(i=>i!==a.index&&(i===KNIFE||a.slots[i].ammo||a.slots[i].reserve));if(next!=null)a.select(next);}else if(sight&&w.kind==='launcher'&&d<5){const next=a.equipped.find(i=>i!==a.index&&i!==KNIFE&&(a.slots[i].ammo||a.slots[i].reserve));if(next!=null)a.select(next);}w=a.weapon;
  if(b.think<=0&&thinkBudget>0){thinkBudget--;b.think=.32+b.number*.019;const old=b.brain;const retreat=sight&&b.hp<32&&b.coverCooldown<=0;if(retreat){b.coverLeft=7;b.coverCooldown=10;}
   const needCover=b.coverLeft>0||a.reloadLeft>0;
   b.brain=sight?(needCover?'COVER':'ENGAGE'):b.memory>0&&b.lastKnown?'INVESTIGATE':'PATROL';
   if(b.brain==='COVER'){if(old!=='COVER'||!b.path.length)this.cover(b,target);}
   else if(b.brain==='INVESTIGATE'){if(!b.goal||dist(b.goal,b.lastKnown)>1.5||old!==b.brain)this.plan(b,b.lastKnown);else if(!b.path.length){b.memory=0;this.patrol(b);}}
   else if(b.brain==='PATROL'){if(old!==b.brain||!b.path.length)this.patrol(b);}
   else if(old!==b.brain||this.rng()<.35)b.strafe*=-1;
   if(dist(b,b.lastPos)<.13&&b.path.length){if(++b.stuck>=3){b.path=[];b.goal=null;b.stuck=0;if(sight)this.plan(b,target);else this.patrol(b);}}else b.stuck=0;b.lastPos=position(b);
  }
  const dir=sight?look(b,target):b.yaw;if(sight){const y=target.y+height(target)*(b.aimHead?.92:.65);b.yaw=turn(b.yaw,dir,dt*6);b.pitch+=Math.max(-dt*5,Math.min(dt*5,Math.atan2(y-eye(b)[1],Math.max(.05,d))-b.pitch));}
  let move=null,crouch=false;const combat=b.brain==='ENGAGE'&&sight;
  if(combat){const desired=w.kind==='knife'?1.15:w.kind==='launcher'?12:w.kind==='sniper'?18:w.kind==='lmg'?11:w.kind==='shotgun'?3.8:6;const sign=w.kind==='knife'?(d>1.25?1:0):d>desired+3?1:d<desired-1.5?-1:0;const forward=[-Math.sin(dir),-Math.cos(dir)],side=[Math.cos(dir),-Math.sin(dir)],strafe=w.kind==='knife'?.15:w.kind==='sniper'?.32:.7;const mx=forward[0]*sign+side[0]*b.strafe*strafe,mz=forward[1]*sign+side[1]*b.strafe*strafe;const next={x:b.x+mx*.8,y:b.y,z:b.z+mz*.8};next.y=navSurface(this.map,next.x,next.z,b.y)??b.y;if(b.moveThink>0?b.cachedMove===true: (b.moveThink=.045,b.cachedMove=traversable(this.map,b,next)))move=next;else{if(b.repath<=0)b.strafe*=-1;if(repathBudget>0&&b.repath<=0&&(!b.path.length||!b.goal||dist(b.goal,target)>2)){repathBudget--;this.plan(b,target);b.repath=.45;}while(b.path.length&&dist(b,b.path[0])<.4&&Math.abs(b.y-b.path[0].y)<.45)b.path.shift();move=b.path[0]||null;}crouch=w.kind==='sniper'&&d>12||w.kind==='lmg'&&d>16;}
  else {while(b.path.length&&dist(b,b.path[0])<.32&&Math.abs(b.y-b.path[0].y)<.45)b.path.shift();if(b.path.length)move=b.path[0];if(!sight&&move)b.yaw=turn(b.yaw,look(b,move),dt*5);else if(!sight&&b.lastKnown)b.yaw=turn(b.yaw,look(b,b.lastKnown),dt*5);}
  const holdPosition=combat&&['rifle','sniper','lmg'].includes(w.kind)&&(b.burst>0||(b.reaction<=0&&b.pause<=0));if(holdPosition)move=null;const yaw=b.yaw;if(move){let sx=0,sz=0;for(const other of actors){if(other===b||other.hp<=0||Math.abs(other.y-b.y)>1)continue;const dd=dist(b,other);if(dd>.01&&dd<1.25){sx+=(b.x-other.x)/dd*(1.25-dd);sz+=(b.z-other.z)/dd*(1.25-dd);}}const dx=move.x-b.x,dz=move.z-b.z,len=Math.hypot(dx,dz)||1;const adjusted={x:b.x+dx/len+sx*.65,y:b.y,z:b.z+dz/len+sz*.65};if(sx||sz){adjusted.y=navSurface(this.map,adjusted.x,adjusted.z,b.y);if(adjusted.y!==null&&Math.abs(adjusted.y-b.y)<=RULES.step)move=adjusted;}b.yaw=look(b,move);}const before=[b.x,b.z];stepPlayer(b,{forward:!!move,crouch,shift:combat,sprint:false,speedScale:mobility(w,combat,b.vest)*this.rules.speed},this.map,dt);b.yaw=yaw;b.scaleY=b.height/RULES.height;
  for(const e of motionAudio(b.audioMotion,b,dt,{shift:combat,sprint:false,crouch},before))this.onEvent(b,{...e,origin:[b.x,b.y,b.z]});
  if(combat&&b.reaction<=0&&Math.abs(angle(b.yaw,dir))<.20&&b.pause<=0&&b.burst<=0){b.aimHead=this.rng()<this.rules.head;b.burst=this.rules.burst;b.pause=b.burst+this.rules.pause;}
  let fire=combat&&b.reaction<=0&&b.burst>0&&Math.abs(angle(b.yaw,dir))<.20&&d<=w.range&&!a.reloadLeft&&!a.drawLeft&&(w.auto||a.slot.cooldown<=dt+1e-8)&&b.shotWait<=0&&!(w.kind==='launcher'&&d<4.5)&&visible(this.map,eye(b),torso(target));
  if(fire&&holdPosition&&Math.hypot(b.vx,b.vz)>RULES.accuracyThreshold*RULES.sprint*mobility(w,true,b.vest))fire=false;
  if(fire&&b.team){const from=eye(b),to=torso(target),vec=to.map((v,i)=>v-from[i]),length=Math.hypot(...vec),friendly=actors.filter(t=>t!==b&&t.team===b.team&&t.hp>0);if(length>.01&&cast(this.map,friendly,from,vec.map(v=>v/length),length).target)fire=false;}
  const baseYaw=b.yaw,basePitch=b.pitch;if(fire){b.protect=0;const err=this.rules.error*(.6+this.rng()*.8);b.yaw+=(this.rng()-.5)*2*err;b.pitch+=(this.rng()-.5)*2*err;b.shotWait=w.auto?0:w.interval+.06;}
  if(!fire)a.buffer=0;a.tick(dt,{fire:fire,press:fire,ads:true,reload:!combat&&a.slot.ammo<a.weapon.mag*.3},b,eye(b));b.yaw=baseYaw;b.pitch=basePitch;
 }}
}
