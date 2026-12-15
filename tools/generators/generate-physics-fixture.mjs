import fs from 'node:fs';
import {createPlayer,stepPlayer,applyTag} from '../../public/js/engine/physics.js';
import {WEAPONS,dispersion} from '../../public/js/weapons/config.js';
import {MAPS} from '../../public/js/world/map.js';
const root=new URL('../../',import.meta.url),file=new URL('tests/fixtures/physics/physics-lan-fixture.json',root),read=id=>JSON.parse(fs.readFileSync(new URL(`public/data/maps/${id}.json`,root)));
const cases=JSON.parse(fs.readFileSync(file)).filter(c=>!c.tactical).map(c=>({...c,mapId:c.map==='foundry'?'legacy-foundry':c.map}));
for(const id of [...Object.keys(MAPS),...Object.keys(MAPS).map(id=>id+'-ffa')]){
 const map=read(id),start=createPlayer(map.spawns[0]),actions=[];
 for(let i=0;i<360;i++)actions.push({yaw:Math.PI*(i%120)/120,pitch:0,forward:i<110||i>=240,right:i>=110&&i<130,left:i>=130&&i<150,shift:i>=190&&i<220,sprint:false,crouch:i>=20&&i<45||i>=50&&i<65||i>=70&&i<100||i>=160&&i<210,jump:[0,100,190,270].includes(i),...(i===120?{tagWeapon:6}:i===260?{tagWeapon:0}:{})});
 cases.push({map:id,mapId:id,tactical:true,weapon:6,start,actions});
}
const fields=['x','y','z','vx','vy','vz','height','coyote','grounded','crouchFatigue','crouchHeld','airTuck','jumpStamina','landLeft','landStrength','tagLeft','tagStrength','moveMode','moveMax'];
for(const c of cases){const p={...c.start},map=read(c.mapId==='legacy-foundry'?'arena':c.mapId);c.checkpoints=[];for(const [i,cmd] of c.actions.entries()){p.yaw=cmd.yaw;if(cmd.tagWeapon!=null)applyTag(p,WEAPONS[cmd.tagWeapon]);stepPlayer(p,{...cmd,speedScale:WEAPONS[c.weapon].speed},map);if(i%15===0||i===c.actions.length-1)c.checkpoints.push({index:i,state:Object.fromEntries(fields.map(k=>[k,p[k]])),spread:dispersion(WEAPONS[c.weapon],p,false)});}c.end=Object.fromEntries(fields.map(k=>[k,p[k]]));}
fs.writeFileSync(file,JSON.stringify(cases));
const {predict}=await import('../../public/js/network/sync.js');
const networkMap=read('foundry-ffa'),networkStart={...createPlayer(networkMap.spawns[0]),kit:[3,1],weapon:3,vest:2,gen:1,hp:100,connected:true};
const actions=Array.from({length:100},(_,i)=>({seq:i+1,yaw:Math.PI/3,pitch:0,forward:i<25||i>75,right:i>=25&&i<40,left:i>=40&&i<53,shift:i>70,sprint:false,crouch:i>=35&&i<43||i>=45&&i<53,ads:i<18||i>85,jump:i===35||i===72,...(i===18?{select:1}:i===58?{select:2}:i===80?{cycle:1}:{}),...(i===25?{tagWeapon:6}:i===40?{tagWeapon:0}:{})}));
const np={...networkStart},states=[];for(const cmd of actions){if(cmd.tagWeapon!=null)applyTag(np,WEAPONS[cmd.tagWeapon]);predict(np,cmd,networkMap,np.weapon);states.push(Object.fromEntries([...fields,'weapon'].map(k=>[k,np[k]])));}
fs.writeFileSync(new URL('tests/fixtures/physics/movement-network-fixture.json',root),JSON.stringify({map:'foundry',start:networkStart,actions,states}));
