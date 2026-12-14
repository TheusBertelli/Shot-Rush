import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {WorldResources} from '../public/js/engine/world-resources.js';
import {updateDecorationLOD} from '../public/js/engine/decoration-lod.js';
const resource=(props={})=>({count:0,dispose(){this.count++;},...props});
const group=items=>({traverse(fn){for(const item of items)fn(item);}});
test('arena inventory deduplicates all resource types and disposes dormant bump textures once',()=>{
 const map=resource({isTexture:true,anisotropy:8}),bump=resource({isTexture:true,anisotropy:8}),m=resource({map,bumpMap:bump,bumpScale:.02,userData:{},envMapIntensity:1}),g=resource(),inst=resource({geometry:g,material:m,isInstancedMesh:true});
 const w=new WorldResources(group([inst,{geometry:g,material:[m,m]}]));assert.deepEqual(w.snapshot(),{geometries:1,materials:1,textures:2,instances:1,decorations:0,visibleDecorations:0});w.applyQuality({bump:0,aniso:2},4);assert.equal(m.bumpMap,null);assert.equal(map.anisotropy,2);w.dispose();w.dispose();for(const r of [map,bump,m,g,inst])assert.equal(r.count,1);
});
test('quality round-trip restores the same texture and original scale, clamps anisotropy',()=>{
 const bump=resource({isTexture:true,anisotropy:1}),m=resource({bumpMap:bump,bumpScale:.024,userData:{}}),w=new WorldResources(group([{material:m}]));w.applyQuality({bump:0,aniso:2},4);assert.equal(m.bumpMap,null);w.applyQuality({bump:.75,aniso:12},4);assert.equal(m.bumpMap,bump);assert.equal(bump.anisotropy,4);assert.ok(Math.abs(m.bumpScale-.018)<1e-12);w.applyQuality({bump:1,aniso:12},4);assert.equal(m.bumpScale,.024);
});
test('decoration LOD is opt-in, reversible and hysteretic, Ultra never removes panels',()=>{
 const panel={visible:true,userData:{decorativeLOD:true},position:{x:0,z:0}},wall={visible:true,userData:{},position:{x:0,z:0}},w=new WorldResources(group([panel,wall]));updateDecorationLOD(w.decorations,49,0,'low');assert.equal(panel.visible,false);assert.equal(wall.visible,true);updateDecorationLOD(w.decorations,45,0,'low');assert.equal(panel.visible,false);updateDecorationLOD(w.decorations,40,0,'low');assert.equal(panel.visible,true);updateDecorationLOD(w.decorations,1000,0,'ultra');assert.equal(panel.visible,true);
});
test('build creates materials only for nonempty batches; LOD opt-in for signs and architectural batches',()=>{const s=fs.readFileSync(new URL('../public/js/world/build.js',import.meta.url),'utf8');assert.match(s,/if\(!b.position.length\)continue;/);assert.match(s,/new THREE.Mesh\(geo,material\(k\)\)/);assert.equal((s.match(/decorativeLOD=true/g)||[]).length,2);assert.match(s,/if\(b.tier>=0\)\{mesh.userData.decorativeLOD=true/);assert.match(s,/sectorGeo,sm\);panel.userData.decorativeLOD=true/);});
test('graphics laboratory uses actual renderer, fixed capture, explicit release and no game settings persistence',()=>{const html=fs.readFileSync(new URL('../public/graphics-preview.html',import.meta.url),'utf8'),js=fs.readFileSync(new URL('../public/js/tools/graphics-preview.js',import.meta.url),'utf8');assert.equal((html.match(/<option value="(?:foundry|metro|oasis|outpost|courtyard|industrial-zone|maze|compound|resoforge)"/g)||[]).length,9);assert.match(js,/import\('\.\.\/engine\/renderer\.js'\)/);assert.match(js,/arena\.dispose\(\)/);assert.match(js,/now-captureStart>=60000/);assert.doesNotMatch(js,/saveSettings|localStorage/);});
