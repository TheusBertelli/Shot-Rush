import test from 'node:test';
import assert from 'node:assert/strict';
import {awardView,multiView,presentAwards,presentAssist,clearHitFeedback,assistDelta} from '../../../public/js/ui/hit-feedback.js';
import {spawnProtectionHUD} from '../../../public/js/ui/combat-hud.js';
import {AudioManager} from '../../../public/js/audio/audio.js';
import {FFA_LABELS} from '../../../public/js/entities/ffa-performance.js';
const all=[...Object.keys(FFA_LABELS),'assist'];
test('all 11 secondary awards have distinct glyphs and none controls the skull stage', () => {
    assert.equal(new Set(all.map(k => awardView(k).glyph)).size, 11);
    for (const key of all) assert.equal(awardView(key).stage, undefined);
    assert.equal(awardView('assist', 2).detail, '+100 PTS');
    assert.equal(awardView('streak-3').detail, 'ELIMINAÇÕES SEM MORRER');
    assert.equal(awardView('unknown'), null);
    assert.equal(awardView('constructor'), null);
    assert.equal(multiView({ multi: 1, streak: 3 }, ['BOT']).label, 'TRIPLO ABATE');
});
test('standalone assists aggregate without touching the primary banner or replaying sound', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const assist = { hidden: true }, primary = { hidden: true };
    const previous = globalThis.document;
    globalThis.document = { getElementById: id => id === 'assist-confirm' ? assist : primary };
    const played = [], audio = { award: key => played.push(key) };
    try {
        presentAssist(1, audio);
        presentAssist(1, audio);
        assert.equal(assist.hidden, false);
        assert.equal(assist.textContent, '2 ASSISTÊNCIAS · +100 PTS');
        assert.equal(primary.hidden, true);
        assert.deepEqual(played, ['assist']);
        t.mock.timers.tick(1900);
        assert.equal(assist.hidden, true);
        presentAwards(['revenge'], audio);
        clearHitFeedback();
        t.mock.timers.tick(15000);
        assert.deepEqual(played, ['assist']);
    }
    finally {
        clearHitFeedback();
        globalThis.document = previous;
    }
});
test('assist deltas are nonnegative and spawn protection explicitly counts down',()=>{assert.equal(assistDelta(2,3),1);assert.equal(assistDelta(5,0),0);const el={hidden:true};globalThis.document={getElementById:()=>el};try{spawnProtectionHUD(1.43,true);assert.match(el.textContent,/1.5s/);spawnProtectionHUD(0,true);assert.equal(el.hidden,true);spawnProtectionHUD(1,false);assert.equal(el.hidden,true);}finally{delete globalThis.document;}});
test('original synthesized award samples are distinct, bounded, cached, and on feedback route',()=>{const a=new AudioManager();a.ctx={state:'running',sampleRate:48000,createBuffer(ch,n){const data=Array.from({length:ch},()=>new Float32Array(n));return {getChannelData:i=>data[i]};}};const played=[];a.sample=(k,...p)=>{played.push(k);return true;};for(const k of all)a.award(k);assert.equal(played.length,11);const sig=[];for(const k of played){const b=a.samples.get(k)[0],d=b.getChannelData(0);assert.ok(d.every(v=>Number.isFinite(v)&&Math.abs(v)<1));sig.push(Array.from(d.slice(500,520)).join(','));}assert.ok(new Set(sig).size>=5);const b=a.samples.get('confirm-award-assist')[0];a.award('assist');assert.equal(a.samples.get('confirm-award-assist')[0],b);});
