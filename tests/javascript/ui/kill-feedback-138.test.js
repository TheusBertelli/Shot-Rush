import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {killStages,killCue} from '../../../public/js/audio/cues.js';
import {killPresentation,killMotions,presentConfirmation,clearHitFeedback} from '../../../public/js/ui/hit-feedback.js';
import {AudioManager} from '../../../public/js/audio/audio.js';
const read=p=>fs.readFileSync(new URL('../../../'+p,import.meta.url));
test('five distinctive stages, repeated Ace, shared schedule for multiple victims',()=>{assert.deepEqual([1,2,3,4,5,6,7].map(n=>killStages(n)[0].stage),[1,2,3,4,5,5,5]);assert.deepEqual(killStages(5,3).map(x=>[x.stage,x.delay]),[[3,0],[4,180],[5,360]]);assert.equal(new Set(killMotions.map(JSON.stringify)).size,5);assert.equal(killPresentation(7).label,'7 ABATES');assert.equal(killPresentation(7).count,7);assert.equal(killCue(7),'confirm-kill-5');});
test('HUD only reacts to confirmed kills and clears on reset, respects reduced motion',()=>{const child=()=>({textContent:'',animate(){throw Error('reduced motion must not animate');}});const children={'.kc-label':child(),strong:child()};const notice={hidden:true,dataset:{},querySelector:k=>children[k]};const marker={hidden:true,dataset:{}};globalThis.document={getElementById:id=>id==='hitmarker'?marker:notice,documentElement:{classList:{contains:()=>true}}};try{const played=[];const audio={confirm:(...args)=>played.push(args)};presentConfirmation({type:'shot',damage:0,confirmedKind:'kill',streak:5},audio);assert.equal(notice.hidden,true);for(let n=1;n<=6;n++){presentConfirmation({type:'shot',damage:100,confirmedKind:'kill',multi:n,streak:n,eliminated:['Bot']},audio);assert.equal(notice.dataset.stage,String(Math.min(n,5)));assert.equal(notice.hidden,false);}assert.equal(played.length,6);assert.match(children.strong.textContent,/Bot/);clearHitFeedback();assert.equal(notice.hidden,true);assert.equal(marker.hidden,true);}finally{clearHitFeedback();delete globalThis.document;}});
test('four stone steps have one main attack and a subdued late contact; unchanged official kills',()=>{const r=JSON.parse(read('docs/audio-mastering-138.json'));for(let i=1;i<=4;i++){const k=`ag-step-stone-${i}.wav`,b=read('public/audio/'+k);let early=0,late=0;for(let j=0;j<7680;j++){const v=b.readInt16LE(44+j*2);if(j<3840)early+=v*v;else late+=v*v;}assert.ok(Math.sqrt(late/early)<.25,k);assert.ok(r[k].lateEarlyRmsAfter<r[k].lateEarlyRmsBefore*.25,k);assert.equal(r[k].clippedSamples,0);}});
test('footstep variants do not repeat for the same actor even when random is constant',()=>{const a=new AudioManager(),variants=[];a.samples.set('step-stone',[1,2,3,4]);a.sample=(k,p,v,rate,delay,i)=>{variants.push(i);return true;};for(let i=0;i<20;i++)a.footstep(null,'run','stone');assert.ok(variants.slice(1).every((v,i)=>v!==variants[i]));});
test('both HUDs have identical, separate skull, award and assist markup without pips', () => {
    const markup = ['index', 'lan'].map(page => {
        const html = read(`public/${page}.html`).toString();
        for (const id of ['kill-confirm', 'award-confirm', 'assist-confirm']) {
            assert.equal(html.split('id="' + id + '"').length, 2);
            assert.match(html, new RegExp('id="' + id + '"[^>]*role="status"'));
        }
        const block = html.slice(html.indexOf('<div class="combat-notices">'), html.indexOf('id="match-header"'));
        for (const cls of ['kc-emblem', 'kc-orbit', 'kc-skull', 'kc-label', 'kc-award-label'])
            assert.ok(block.includes(cls));
        assert.doesNotMatch(block.slice(0, block.indexOf('id="award-confirm"')), /kc-award-glyph/);
        assert.doesNotMatch(html, /kc-pips/);
        return block;
    });
    assert.equal(markup[0], markup[1]);
    assert.doesNotMatch(read('public/css/combat-feedback.css').toString(), /kc-pips/);
});
