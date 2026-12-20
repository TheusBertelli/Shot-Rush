import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {audioProfile,PROFILE_KEY,loadSlot,loadCustomPack} from '../../../public/js/audio/custom-bank.js';
const read=p=>fs.readFileSync(new URL('../../../'+p,import.meta.url));
const provenance=JSON.parse(read('docs/audio-author-tracks-137.json')).tracks;
const current=JSON.parse(read('docs/audio-mastering-138.json'));
const manifest=JSON.parse(read('public/audio/manifest.json'));
test('six author confirmations remain exact; four footsteps are refined official files included in stock manifest and build resources',()=>{
 assert.equal(Object.keys(provenance).length,10);assert.equal(manifest.length,193);
 for(const [name,track] of Object.entries(provenance)){assert.ok(manifest.includes(name));assert.equal(createHash('sha256').update(read('public/audio/'+name)).digest('hex'),(name.startsWith('ag-step-')?current[name].sha256:track.sha256),name);}
 const pkg=JSON.parse(read('package.json')),resource=pkg.build.extraResources.find(r=>r.from==='public');assert.ok(resource.filter.includes('**/*'));assert.ok(resource.filter.includes('!audio/custom/**'));
});
test('old personal selection is not migrated; default loads official track with cache version',async()=>{
 const storage={getItem:key=>key==='afterglow.audio.profile'?'custom':null};assert.notEqual(PROFILE_KEY,'afterglow.audio.profile');assert.equal(audioProfile(storage),'original');
 const names=Object.keys(provenance);const custom=await loadCustomPack(names,()=>{throw Error('custom pack should not be fetched');},audioProfile(storage));assert.equal(custom.size,0);
 const n=names[0];let requested;const result=await loadSlot(n,custom,async data=>{assert.equal(createHash('sha256').update(data).digest('hex'),provenance[n].sha256);return {duration:provenance[n].seconds};},async url=>{requested=url;return {ok:true,arrayBuffer:async()=>read('public/audio/'+n)};});assert.equal(requested,`./audio/${n}?v=1.6.2-hotfix.1p`);assert.equal(result.afterglowSource,'original');
});
