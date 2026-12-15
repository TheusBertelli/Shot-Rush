import test from 'node:test';
import assert from 'node:assert/strict';
import {AudioManager} from '../../../public/js/audio/audio.js';
import {sessionAudio,gameFrameURL,publicGameURL,gameRoute} from '../../../public/js/audio/session.js';
import {impulseResponse,polyphonyGain,acousticProfile} from '../../../public/js/audio/mix.js';
const param=()=>({value:0,cancelAndHoldAtTime(){},setTargetAtTime(v){this.value=v;},setValueAtTime(v){this.value=v;}});
function audioFixture(){const a=new AudioManager();a.ctx={state:'running',currentTime:10};a.samples.set('menu',[{duration:48}]);let starts=0,stops=0;a.startLoop=(id,key)=>{starts++;a.loops.set(id,{src:{loop:true},gain:{gain:param()}});};a.stopLoop=id=>{stops++;a.loops.delete(id);};a.music={gain:param()};return {a,starts:()=>starts,stops:()=>stops};}
test('Solo and Multiplayer acquire the same persistent audio instance, with one music source',()=>{const {a,starts,stops}=audioFixture(),parent={afterglowAudio:a},doc=()=>({addEventListener(){},defaultView:null});const solo={parent,document:doc(),location:{href:'http://host:3000/?view=solo&frame=1'}},lan={parent,document:doc(),location:{href:'http://host:3000/lan.html?frame=1'}};const first=sessionAudio(solo);first.setMode(true);const source=first.loops.get('menu').src;for(let i=0;i<20;i++){const next=sessionAudio(i%2?solo:lan);assert.equal(next,first);next.setMode(true);next.syncMusic();assert.equal(next.loops.get('menu').src,source);}assert.equal(starts(),1);assert.equal(stops(),0);assert.equal(a.musicTarget,.72);});
test('rapid fade reversals, zero volume, result and disconnect never replace menu source',()=>{const {a,starts,stops}=audioFixture();a.syncMusic();const source=a.loops.get('menu').src;for(let i=0;i<20;i++){a.setMode(false);assert.equal(a.musicTarget,0);a.setMode(true);assert.equal(a.musicTarget,.72);}a.setMusicVolume(0);a.setMusicVolume(.25);a.stopAll(true);a.resultUntil=20;a.syncMusic();assert.equal(a.musicTarget,0);a.setMode(true);assert.equal(a.musicTarget,0);a.ctx.currentTime=21;a.syncMusic();assert.equal(a.musicTarget,.72);assert.equal(a.loops.get('menu').src,source);assert.equal(starts(),1);assert.equal(stops(),0);a.shutdown();assert.equal(stops(),1);});
test('public and internal game URLs retain same-origin route and Solo selection',()=>{const base='http://host:3000/lan.html?frame=1';assert.equal(gameFrameURL('/?view=solo',base).href,'http://host:3000/?view=solo&frame=1');assert.equal(publicGameURL('/?view=solo&frame=1',base).href,'http://host:3000/?view=solo');assert.equal(publicGameURL('https://other.test/',base),null);assert.throws(()=>gameFrameURL('/audio/foo.wav',base));assert.equal(gameRoute('/lan.html',{parent:{afterglowAudio:{}},location:{href:base}}),'http://host:3000/lan.html?frame=1');});
test('reverb has normalized stereo energy, bounded wet send and decreasing voice gain',()=>{const ctx={sampleRate:44100,createBuffer(ch,n){const data=Array.from({length:ch},()=>new Float32Array(n));return {getChannelData:i=>data[i]};}};const b=impulseResponse(ctx);let energy=0;for(let ch=0;ch<2;ch++)for(const x of b.getChannelData(ch))energy+=x*x;assert.ok(Math.abs(energy-2)<1e-5);assert.ok(acousticProfile(100,'explosion').wet<.12);assert.equal(polyphonyGain(1),1);assert.ok(polyphonyGain(40)<polyphonyGain(10));assert.ok(polyphonyGain(40)>.1);});

test('navigation and fullscreen stay owned by the persistent shell',async()=>{
 const {navigateGame,enterGameFullscreen}=await import('../../../public/js/audio/session.js');const routes=[];let requests=0,childRequests=0;
 const host={afterglowAudio:{},afterglowNavigate:u=>routes.push(u),document:{fullscreenElement:null,documentElement:{requestFullscreen:async()=>{requests++;host.document.fullscreenElement=host.document.documentElement;}}}};
 const view={parent:host,location:{href:'http://host:3000/?frame=1'},document:{documentElement:{requestFullscreen:()=>childRequests++}}};
 await enterGameFullscreen(view);navigateGame('/lan.html',view);await enterGameFullscreen(view);navigateGame('/?view=solo',view);
 assert.equal(requests,1);assert.equal(childRequests,0);assert.equal(view.location.href,'http://host:3000/?frame=1');assert.deepEqual(routes,['http://host:3000/lan.html?frame=1','http://host:3000/?view=solo&frame=1']);
 let native=0;host.afterglowDesktopFullscreen={enter:async()=>{native++;return true;}};await enterGameFullscreen(view);assert.equal(native,1);assert.equal(requests,1);
});

test('fullscreen enter, exit and toggle use shell and native bridge consistently',async()=>{
 const {enterGameFullscreen,exitGameFullscreen,toggleGameFullscreen}=await import('../../../public/js/audio/session.js');const calls=[];
 const host={afterglowAudio:{},afterglowDesktopFullscreen:Object.fromEntries(['enter','exit','toggle'].map(k=>[k,async()=>{calls.push(k);return true;}]))};const view={parent:host};
 await enterGameFullscreen(view);await exitGameFullscreen(view);await toggleGameFullscreen(view);assert.deepEqual(calls,['enter','exit','toggle']);
 delete host.afterglowDesktopFullscreen;host.document={fullscreenElement:null,documentElement:{requestFullscreen:async()=>{host.document.fullscreenElement=host.document.documentElement;}},exitFullscreen:async()=>{host.document.fullscreenElement=null;}};await toggleGameFullscreen(view);assert.ok(host.document.fullscreenElement);await toggleGameFullscreen(view);assert.equal(host.document.fullscreenElement,null);
});
