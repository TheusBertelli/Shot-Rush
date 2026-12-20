import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {AudioManager} from '../../../public/js/audio/audio.js';import {sampleKey,motionAudio,voicePitch,closestOnSegment} from '../../../public/js/audio/motion.js';import {footMaterial,impactMaterial} from '../../../public/js/world/surfaces.js';import {WEAPONS} from '../../../public/js/weapons/config.js';import {cast} from '../../../public/js/weapons/ballistics.js';import {normalizeSettings,defaults} from '../../../public/js/ui/settings.js';
import {acousticProfile,category,decodePcmWave} from '../../../public/js/audio/mix.js';
const dir=new URL('../../../public/audio/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',dir))),keys=manifest.map(sampleKey);
test('bundled assets cover each weapon and required variations, with valid PCM16 headers',()=>{assert.equal(manifest.length,new Set(manifest).size);for(const w of WEAPONS){const key=w.id==='laser'?'laser':w.kind;assert.equal(keys.filter(k=>k==='shot-'+key).length,3);assert.ok(keys.includes('equip-'+key));if(w.kind!=='knife')for(const action of ['reload','stage1','stage2','stage3','loaded','empty'])assert.ok(keys.includes(action+'-'+key));}for(const mat of ['metal','stone','sand','snow','wood']){assert.equal(keys.filter(k=>k==='step-'+mat).length,4);assert.equal(keys.filter(k=>k==='impact-'+mat).length,4);assert.equal(keys.filter(k=>k==='land-'+mat).length,2);}for(const name of manifest){const b=fs.readFileSync(new URL(name,dir));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.readUInt32LE(24),48000);assert.equal(b.readUInt16LE(20),1);assert.equal(b.readUInt16LE(22),/^(ag-menu|ag-confirm-|ag-count-|ag-result-|ag-ui-)/.test(name)?2:1);assert.equal(b.readUInt16LE(34),16);assert.equal(b.toString('ascii',36,40),'data');assert.equal(b.readUInt32LE(40),b.length-44);const cap=10**((/ag-(menu|rocket-loop)\.wav$/.test(name)?-6:-3)/20);for(let i=44;i<b.length;i+=2)assert.ok(Math.abs(b.readInt16LE(i))/32768<=cap);}assert.equal(keys.filter(k=>k==='hurt').length,5);assert.equal(keys.filter(k=>k==='death').length,4);assert.equal(keys.filter(k=>k==='body').length,4);});
test('materials follow map floor, elevated blocks and exact shot surface',()=>{const m={theme:'desert',blocks:[{x:0,y:0,z:0,w:3,h:1,d:3,material:'wood'}],ramps:[]};assert.equal(footMaterial(m,{x:4,y:0,z:0}),'sand');assert.equal(footMaterial(m,{x:0,y:1,z:0}),'wood');const hit=cast(m,[],[0,.5,3],[0,0,-1],8);assert.equal(impactMaterial(m,hit),'wood');assert.equal(footMaterial({...m,theme:'arctic'},{x:4,y:0,z:0}),'snow');assert.equal(impactMaterial(m,{point:[0,1,0],normal:[0,1,0]}),'wood');});
test('steps are grounded, distance-based and respect actual movement state; landing is proportional',()=>{
 const s={},dt=1/120,cmd={shift:false,sprint:false};let count=0;
 for(let i=0;i<120;i++)count+=motionAudio(s,{x:(i+1)*5.8*dt,z:0,vx:5.8,vz:0,height:1.72,grounded:true},dt,cmd,[i*5.8*dt,0]).length;
 assert.equal(count,3);assert.deepEqual(motionAudio(s,{x:6,z:0,vx:5,vy:-6,height:1.72,grounded:false},dt),[]);
 const e=motionAudio(s,{x:6.03,z:0,vx:5,vy:0,height:1.72,grounded:true},dt);assert.deepEqual(e,[{type:'land',strength:.75}]);assert.equal(s.distance,0);
 assert.deepEqual(motionAudio(s,{x:6.03,z:0,vx:0,height:1.72,grounded:true},dt),[]);
});
test('damage reactions have a per-actor cooldown, break is immediate and lethal damage avoids double vocalization',()=>{const a=new AudioManager();a.ctx={state:'running',currentTime:1};const played=[];a.sample=(k,...args)=>{played.push(k);return true;};a.damage('A',null,{health:20});a.damage('A',null,{health:10,armorBreak:true});a.damage('B',null,{shield:10});a.ctx.currentTime=1.31;a.damage('A',null,{health:10});a.damage('A',null,{health:10,killed:true});a.death(null,'A');assert.deepEqual(played,['hurt','armor-break','armor','hurt','death','body']);assert.equal(voicePitch('A'),voicePitch('A'));assert.notEqual(voicePitch('A'),voicePitch('B'));});
test('shotgun groups material impacts and never repeats one per pellet',()=>{const a=new AudioManager();const p=[];a.sample=(key)=>{p.push(key);return true;};const hit={point:[0,0,0],world:true,material:'wood'};a.impacts({weapon:{kind:'shotgun'},hit,pelletHits:Array.from({length:9},()=>({hit}))},true);assert.deepEqual(p,['impact-wood']);});
test('loop reconciliation stops orphaned rockets; safe manifest keys and volume migration',()=>{const a=new AudioManager();a.loops.set('rocket:old',{});a.loops.set('menu',{});const stops=[],starts=[];a.stopLoop=id=>{stops.push(id);a.loops.delete(id);};a.rocket=(id,pos)=>starts.push(id);a.rockets([{id:'new',pos:[0,0,0]}]);assert.deepEqual(stops,['rocket:old']);assert.deepEqual(starts,['new']);assert.equal(sampleKey('../evil.wav'),null);assert.equal(normalizeSettings({volume:.4}).musicVolume,defaults.musicVolume);assert.equal(normalizeSettings({musicVolume:2}).musicVolume,1);assert.deepEqual(closestOnSegment([0,0,0],[0,0,10],[1,0,5]),{t:.5,point:[0,0,5]});});

test('acoustic distance filters and sends are monotonic and categories isolated',()=>{const near=acousticProfile(1,'weapons'),far=acousticProfile(45,'weapons');assert.ok(far.cutoff<near.cutoff);assert.ok(far.wet>near.wet);assert.equal(acousticProfile(45,'world').wet,0);assert.equal(category('shot-rifle'),'weapons');assert.equal(category('death'),'vocals');assert.equal(category('step-wood'),'movement');assert.equal(category('menu'),'music');assert.equal(category('confirm-kill'),'feedback');});
test('PCM fallback preserves mono spatial audio and stereo cues and rejects invalid headers',()=>{const b=fs.readFileSync(new URL('ag-shot-smg-1.wav',dir));const ctx={createBuffer(ch,n,sr){const data=Array.from({length:ch},()=>new Float32Array(n));return {numberOfChannels:ch,length:n,sampleRate:sr,getChannelData:i=>data[i]};}};const raw=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),q=decodePcmWave(ctx,raw);assert.equal(q.numberOfChannels,1);assert.equal(q.sampleRate,48000);const stereo=fs.readFileSync(new URL('ag-confirm-kill-5.wav',dir));const st=decodePcmWave(ctx,stereo.buffer.slice(stereo.byteOffset,stereo.byteOffset+stereo.byteLength));assert.equal(st.numberOfChannels,2);assert.ok(st.getChannelData(0).some((x,i)=>x!==st.getChannelData(1)[i]));assert.throws(()=>decodePcmWave(ctx,raw.slice(0,44)));});

test('silent walking emits no step even when Shift behavior is inverted; running emits sound',()=>{for(const sprint of [false,true]){const state={},dt=1/120;for(let i=0;i<240;i++)assert.deepEqual(motionAudio(state,{x:(i+1)*3*dt,z:0,vx:3,height:1.72,grounded:true},dt,{shift:!sprint,sprint},[i*3*dt,0]),[]);let n=0;for(let i=0;i<120;i++)n+=motionAudio(state,{x:6+(i+1)*5.8*dt,z:0,vx:5.8,height:1.72,grounded:true},dt,{shift:sprint,sprint},[6+i*5.8*dt,0]).length;assert.equal(n,3);}});
test('footstep displacement excludes blocked movement, teleport, air and landing overlap',()=>{const dt=1/120,s={distance:1.74,mode:'run'},p={x:0,z:0,vx:5.8,vz:0,grounded:true,height:1.72};assert.deepEqual(motionAudio(s,p,dt,null,[0,0]),[]);assert.equal(s.distance,0);p.x=10;assert.deepEqual(motionAudio(s,p,dt,null,[0,0]),[]);assert.equal(s.distance,0);p.grounded=false;p.vy=-7;motionAudio(s,p,dt);p.grounded=true;p.vy=0;p.x+=.04;assert.deepEqual(motionAudio(s,p,dt),[{type:'land',strength:.875}]);assert.ok(s.cooldown>=.18);});
test('crouch steps are sparse and reversing or stopping cannot emit double steps',()=>{const dt=1/120,s={},p={x:0,z:0,vx:1.972,vz:0,height:1.12,grounded:true,moveMode:'crouch'};let times=[];for(let i=0;i<360;i++){const before=[p.x,p.z];p.x+=p.vx*dt;if(motionAudio(s,p,dt,{crouch:true},before).length)times.push(i*dt);}assert.equal(times.length,5);assert.ok(times.slice(1).every((t,i)=>t-times[i]>=.42));const before=[p.x,p.z];p.vx=0;assert.deepEqual(motionAudio(s,p,dt,null,before),[]);assert.equal(s.distance,0);p.vx=-1.972;p.x+=p.vx*dt;assert.deepEqual(motionAudio(s,p,dt,null,before),[]);});
test('all 20 footsteps are natural duration, mono, unclipped and within peak limits',()=>{const steps=manifest.filter(n=>n.startsWith('ag-step-'));assert.equal(steps.length,20);for(const name of steps){const b=fs.readFileSync(new URL(name,dir)),seconds=(b.length-44)/2/48000;assert.ok(seconds>=.18&&seconds<=.28,name);let max=0;for(let i=44;i<b.length;i+=2)max=Math.max(max,Math.abs(b.readInt16LE(i)));assert.equal(b.readUInt16LE(22),1);assert.ok(max>1000&&max/32768<.40,name);}});
test('footsteps use dry routing, subdued local gain and silent walk',()=>{const a=new AudioManager(),calls=[];a.sample=(...args)=>{calls.push(args);return true;};a.footstep(null,'walk','stone');a.footstep(null,'run','stone');a.footstep([1,0,0],'run','stone');a.footstep(null,'crouch','stone');assert.equal(calls.length,3);assert.ok(calls[0][2]<calls[1][2]);assert.ok(calls[2][2]<calls[0][2]);assert.equal(acousticProfile(0,'world').wet,0);});

test('short ramp contacts do not emit land and real landings have a cooldown',()=>{
 const s={},dt=1/120,p={x:0,z:0,vx:5,vy:0,grounded:true,moveMode:'run'};
 motionAudio(s,p,dt);for(let i=0;i<10;i++){p.grounded=false;p.vy=-2.1;assert.deepEqual(motionAudio(s,p,dt),[]);p.grounded=true;p.vy=0;assert.deepEqual(motionAudio(s,p,dt),[]);}
 p.grounded=false;p.vy=-6;motionAudio(s,p,dt);p.grounded=true;p.vy=0;assert.equal(motionAudio(s,p,dt)[0].type,'land');p.grounded=false;p.vy=-6;motionAudio(s,p,dt);p.grounded=true;p.vy=0;assert.deepEqual(motionAudio(s,p,dt),[]);
});

test('wooden crate contacts use the wood bank, with distinct dry steps and heavier landings', async () => {
    const { footMaterial } = await import('../../../public/js/world/surfaces.js');
    const map = { blocks: [{ x: 0, y: 0, z: 0, h: 1, w: 2, d: 2, material: 'crate' }], ramps: [] };
    assert.equal(footMaterial(map, { x: 0, y: 1, z: 0 }), 'wood');
    assert.equal(footMaterial(map, { x: 2, y: 0, z: 0 }), 'stone');
    const sounds = manifest.filter(n => /^ag-(step|land)-wood-/.test(n));
    assert.equal(sounds.length, 6);
    const buffers = sounds.map(name => fs.readFileSync(new URL(name, dir)));
    for (const [i, pcm] of buffers.entries()) {
        assert.ok(!buffers.slice(0, i).some(b => b.equals(pcm)));
        let energy = 0, tail = 0;
        for (let j = 44; j < pcm.length; j += 2) {
            const power = (pcm.readInt16LE(j) / 32768) ** 2;
            energy += power;
            if (j >= 44 + .10 * 48000 * 2) tail += power;
        }
        const rms = Math.sqrt(2 * energy / (pcm.length - 44));
        const step = sounds[i].startsWith('ag-step-');
        assert.ok(step ? rms > .03 && rms < .063 : rms > .134 && rms < .15, sounds[i]);
        assert.ok(tail / energy < (step ? .035 : .15), sounds[i]);
    }
});
