import { modelKey } from '../../../public/js/models/contract.js';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {normalizeSettings,graphicPresets,defaults,particleLimit} from '../../../public/js/ui/settings.js';import {graphicsOptions} from '../../../public/js/engine/graphics.js';import {weaponGlyphs,scoreboardModel} from '../../../public/js/ui/score-hud.js';import {WEAPONS} from '../../../public/js/weapons/config.js';import {AdaptiveResolution} from '../../../public/js/engine/performance.js';
test('legacy quality profiles migrate to explicit controls without losing preferences',()=>{for(const q of Object.keys(graphicPresets)){const s=normalizeSettings({quality:q,volume:.2,crossStyle:'dot'});for(const k of Object.keys(graphicPresets[q]))assert.equal(s[k],graphicPresets[q][k]);assert.equal(s.quality,q);assert.equal(s.volume,.2);assert.equal(s.crossStyle,'dot');}});
test('independent graphics choices survive normalization and round trip',()=>{const s=normalizeSettings({quality:'high',renderScale:85,shadows:'off',antialias:false,surfaceDetail:'ultra',particles:'low',adaptiveResolution:false});assert.equal(s.quality,'custom');assert.deepEqual(normalizeSettings(JSON.parse(JSON.stringify(s))),s);assert.deepEqual(graphicsOptions(s),{scale:.85,shadow:0,aniso:12,bump:1,textureSize:1024,reliefSize:512,roughnessSize:512,antialias:false,adaptive:false});assert.equal(particleLimit(s),2);});
test('invalid graphics values clamp or fall back without mutating defaults',()=>{const s=normalizeSettings({renderScale:999,shadows:'bad',antialias:0,particles:'bad'});assert.equal(s.renderScale,150);assert.equal(s.shadows,'medium');assert.equal(s.antialias,true);assert.equal(particleLimit(s),4);assert.equal(defaults.renderScale,100);const a=new AdaptiveResolution(.5);for(let i=0;i<120;i++)a.sample(.05);assert.equal(a.scale,.5);});
test('every weapon has its own original SVG silhouette',()=>{const paths=WEAPONS.map(w=>weaponGlyphs[modelKey(w)]);assert.equal(new Set(paths).size,WEAPONS.length);assert.ok(paths.every(p=>typeof p==='string'&&p.startsWith('M')));});
test('scoreboard model retains ranks and ties, marks own slot and disconnected players',()=>{const data=[{id:'a',nick:'Alpha',rank:1,kills:5,deaths:2,team:'blue'},{id:'b',nick:'Bravo',rank:1,kills:5,deaths:2,team:'red',connected:false}];const rows=scoreboardModel(data,p=>p.id==='b');assert.deepEqual(rows.map(p=>[p.name,p.rank,p.self,p.connected]),[['Alpha',1,false,true],['VOCÊ',1,true,false]]);assert.equal(data[1].nick,'Bravo');});
for (const name of ['index', 'lan']) {
    test(`${name} contains six settings categories, vitals and scoreboard context`, () => {
        const s = fs.readFileSync(new URL(`../../../public/${name}.html`, import.meta.url), 'utf8');
        assert.equal((s.match(/data-settings-tab=/g) || []).length, 6);
        assert.equal((s.match(/data-settings-category=/g) || []).length, 6);
        const icons = [...s.matchAll(/<svg[^>]*class="([^"]+)"[^>]*>/g)]
            .map(match => match[1].split(/\s+/)).filter(classes => classes.includes('vital-icon'));
        assert.equal(icons.length, 2);
        assert.equal(icons.filter(classes => classes.includes('shield-svg')).length, 1);
        assert.match(s, /id="score-context"/);
        assert.match(s, /command-hud\.css/);
    });
}
