import test from 'node:test';
import assert from 'node:assert/strict';
import {currentActorEvent,currentTargetEvent,hasFreshHurt} from '../../../public/js/network/combat-feedback.js';
import {clearLifeFeedback,damageDirection} from '../../../public/js/ui/combat-hud.js';
import {AudioManager} from '../../../public/js/audio/audio.js';
import {presentConfirmation,presentAwards} from '../../../public/js/ui/hit-feedback.js';

test('local confirmation and damage ignore stale generations, keep legacy protocol events',()=>{
 const local={gen:5};
 for(const gen of [4,5,6]){
  assert.equal(currentActorEvent({actorGen:gen},local),gen===5);
  assert.equal(currentTargetEvent({targetGen:gen},local),gen===5);
 }
 assert.equal(currentActorEvent({},local),true);
 assert.equal(currentTargetEvent({},local),true);
 assert.equal(currentActorEvent({},null),false);
});
test('old-life hurt cannot suppress the fallback to confirmed snapshot damage',()=>{
 const events=[{type:'hurt',target:'me',eventId:12,targetGen:4},{type:'hurt',target:'other',eventId:13,targetGen:5},{type:'hurt',target:'me',eventId:9,targetGen:5}];
 assert.equal(hasFreshHurt(events,10,'me',{gen:5}),false);
 events.push({type:'hurt',target:'me',eventId:14,targetGen:5});
 assert.equal(hasFreshHurt(events,10,'me',{gen:5}),true);
 assert.equal(hasFreshHurt(events,14,'me',{gen:5}),false);
});
test('life boundary clears hit marker, medal and directional damage immediately',()=>{
 const els=Object.fromEntries(['hitmarker','kill-confirm','damage-dir'].map(id=>[id,{hidden:true,style:{},dataset:{}}]));
 globalThis.document={getElementById:id=>els[id]};
 try{
  damageDirection({x:0,z:0,yaw:0},{x:1,z:0});presentAwards(['revenge'],{});
  presentConfirmation({type:'shot',damage:2,confirmedKind:'body'},{confirm(){}});
  for(const id of ['hitmarker','damage-dir'])assert.equal(els[id].hidden,false);
  clearLifeFeedback();for(const el of Object.values(els))assert.equal(el.hidden,true);
 }finally{clearLifeFeedback();delete globalThis.document;}
});

test('life boundary cancels only local confirmation audio, not world or results',()=>{
 const a=new AudioManager(),stopped=[];a.lastConfirm={body:1,head:1};
 for(const key of ['confirm-kill-2','confirm-body','shot-rifle','result-win','menu'])a.activeSamples.set(key,{key,stop(){stopped.push(key);a.activeSamples.delete(key);}});
 a.resetConfirmations();assert.deepEqual(stopped,['confirm-kill-2','confirm-body']);assert.equal(a.lastConfirm.body,-Infinity);assert.equal(a.lastConfirm.head,-Infinity);assert.equal(a.activeSamples.size,3);
});
