import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {AudioManager} from '../../../public/js/audio/audio.js';import {sampleKey} from '../../../public/js/audio/motion.js';import {killCue,outcomeFor} from '../../../public/js/audio/cues.js';import {resultModel,RESULT_SECONDS} from '../../../public/js/ui/match-result.js';import {confirmation} from '../../../public/js/ui/hit-feedback.js';
import {SoloMatch} from '../../../public/js/entities/solo.js';import {Arsenal} from '../../../public/js/weapons/arsenal.js';
const bank=new URL('../../../public/audio/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',bank)));
const newNames=[...manifest.filter(n=>/^ag-step-/.test(n)),...['body','head','kill-1','kill-2','kill-3','kill-4','kill-5','kill-6','kill-7','kill-8','kill-9','kill-10'].map(k=>`ag-confirm-${k}.wav`),...['win','loss','tie'].map(k=>`ag-result-${k}.wav`)];
test('35 movement, confirmation and result cues are PCM16 spatial mono or cue stereo, non-silent, no clipping or DC',()=>{assert.equal(newNames.length,35);for(const n of newNames){assert.ok(manifest.includes(n),n);const b=fs.readFileSync(new URL(n,bank));assert.equal(b.readUInt16LE(20),1);assert.equal(b.readUInt16LE(22),n.startsWith('ag-step-')?1:2);assert.equal(b.readUInt32LE(24),48000);assert.equal(b.readUInt16LE(34),16);let sum=0,peak=0;for(let i=44;i<b.length;i+=2){const x=b.readInt16LE(i)/32768;sum+=x;peak=Math.max(peak,Math.abs(x));}assert.ok(peak>.1&&peak<.708,n);assert.ok(Math.abs(sum/((b.length-44)/2))<.005,n);assert.ok(Math.abs(b.readInt16LE(44))<=1,n);assert.ok(Math.abs(b.readInt16LE(b.length-2))<=1,n);}});
test('kill bank keys are not collapsed into variants and cap at 10+',()=>{assert.deepEqual([1,2,3,4,5,6,7,8,9,10,11].map(killCue),[1,2,3,4,5,6,7,8,9,10,10].map(n=>`confirm-kill-${n}`));for(let i=1;i<=10;i++)assert.equal(sampleKey(`ag-confirm-kill-${i}.wav`),`confirm-kill-${i}`);assert.equal(sampleKey('ag-step-metal-3.wav'),'step-metal');});
test('confirmed progression, reset to 1, layered headshot and multi-victim event',()=>{const a=new AudioManager(),played=[];a.sample=(...args)=>{played.push(args);return true;};for(let i=1;i<=7;i++)a.confirm('kill',false,1,i);a.confirm('kill',false,1,1);assert.deepEqual(played.map(p=>p[0]),[1,2,3,4,5,6,7,1].map(n=>`confirm-kill-${n}`));played.length=0;a.confirm('kill',true,2,3,2);assert.deepEqual(played.map(p=>p[0]),['confirm-head','confirm-kill-2','confirm-kill-3']);assert.ok(played[2][4]>played[1][4]);});
test('body confirmations coalesce within cooldown but confirmed kill is never suppressed by body',()=>{const a=new AudioManager(),played=[];a.ctx={state:'running',currentTime:1};a.applyMix=()=>{};a.sample=k=>{played.push(k);return true;};a.confirm('body');a.confirm('body');a.confirm('kill',false,1,1);a.ctx.currentTime+=.04;a.confirm('body');clearTimeout(a.duckTimer);assert.deepEqual(played,['confirm-body','confirm-kill-1','confirm-body']);});
test('local arsenal owns sequence, resets on new round, predicted event cannot confirm',()=>{const a=new Arsenal({blocks:[],ramps:[]},[],()=>{},()=>0);a.streak=7;a.reset();assert.equal(a.streak,0);assert.equal(confirmation({type:'shot',damage:0,confirmedKind:'kill'}),null);assert.equal(confirmation({type:'shot',damage:20,confirmedKind:'kill',eliminated:['b']}).kind,'kill');});
test('result model handles TDM both teams and FFA ranks, shared leaders',()=>{const rows=[{id:'b',rank:1,kills:15},{id:'a',rank:2,kills:13}];for(const team of ['blue','red']){const r=resultModel({mode:'tdm',map:'Foundry',rows,team,scores:{blue:15,red:13},outcome:team==='blue'?'VITÓRIA':'DERROTA'});assert.equal(r.leftLabel,'ALIADOS');assert.equal(r.left,team==='blue'?15:13);assert.equal(r.right,team==='blue'?13:15);}const a=resultModel({mode:'ffa',rows,self:'a',outcome:'DERROTA'});assert.equal(a.leftLabel,'SEU PLACAR · #2');assert.equal(a.right,15);const b=resultModel({mode:'ffa',rows,self:'b',outcome:'VITÓRIA'});assert.equal(b.rightLabel,'2º LUGAR');assert.equal(b.right,13);assert.equal(outcomeFor(['a','b'],'a'),'EMPATE');assert.equal(RESULT_SECONDS,3.8);});
test('solo outcomes: local team wins, loses and ties; FFA tied lead is a tie',()=>{const s=new SoloMatch({mode:'tdm'});for(const [winner,outcome] of [['blue','VITÓRIA'],['red','DERROTA'],['tie','EMPATE']]){s.winner=winner;assert.equal(s.outcome,outcome);}const f=new SoloMatch({mode:'ffa'});f.results=[{player:true,rank:1},{rank:1}];assert.equal(f.outcome,'EMPATE');});

test('new kill fades only the preceding phrase and drops its future notes', () => {
    const a = new AudioManager();
    const stopped = [], fades = [], played = [];
    a.ctx = { state: 'running', currentTime: 4 };
    a.applyMix = () => {};
    a.smooth = (param, level, tau) => fades.push([param, level, tau]);
    a.sample = (...args) => { played.push(args); return true; };
    for (const [key, start] of [['confirm-kill-6', 3.91], ['confirm-kill-7', 4.03],
        ['confirm-head', 3.97], ['step-metal', 3.92], ['result-win', 3]]) {
        const src = { stop: time => stopped.push([key, time]) };
        a.activeSamples.set(src, { key, start, gain: { gain: key }, stop: () => stopped.push([key, 'cancel']) });
    }
    a.confirm('kill', false, 3, 10, 3);
    clearTimeout(a.duckTimer);
    assert.deepEqual(fades, [['confirm-kill-6', 0, .012]]);
    assert.deepEqual(stopped, [['confirm-kill-6', 4.075], ['confirm-kill-7', 'cancel']]);
    assert.deepEqual(played.map(p => [p[0], p[4], p[6]]), [
        ['confirm-kill-8', 0, true], ['confirm-kill-9', .18, true], ['confirm-kill-10', .36, false]
    ]);
});
