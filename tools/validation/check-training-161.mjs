// Scene integration using shipped Three.js, without WebGL or a browser canvas.
import assert from 'node:assert/strict';import fs from 'node:fs';
import * as THREE from '../../public/vendor/three.module.js';
import {indexStaticMap} from '../../public/js/world/spatial-index.js';import {MAPS} from '../../public/js/world/map.js';
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const three=new URL('../../public/vendor/three.module.js',import.meta.url).href;
const forms=data(fs.readFileSync(new URL('../../public/js/engine/forms.js',import.meta.url),'utf8').replace('/vendor/three.module.js',three));
const url=new URL('../../public/js/entities/targets.js',import.meta.url);
const source=fs.readFileSync(url,'utf8').replace('/vendor/three.module.js',three).replace('../engine/forms.js',forms).replace(/from '(\.\.?\/[^']+)'/g,(_,p)=>`from '${new URL(p,url).href}'`);
const {Targets}=await import(data(source));globalThis.document={createElement:()=>({getContext:()=>({clearRect(){},fillRect(){},fillText(){}})})};
for(const id of Object.keys(MAPS)){const map=indexStaticMap(JSON.parse(fs.readFileSync(new URL(`../../public/data/maps/${id}-ffa.json`,import.meta.url))));const scene=new THREE.Scene(),t=new Targets(scene,map);const ref=t.items;assert.equal(ref.length,8);t.configure({exercise:'tracking',count:3,movement:'evasive',speed:2,vest:2});assert.equal(ref.length,3);assert.equal(t.pool.filter(x=>x.mesh.visible).length,3);assert.ok(ref.every(x=>x.hp===100&&x.armor===50));for(let i=0;i<240;i++)t.tick(1/120);t.configure({exercise:'flick'});const first=ref[0];t.tick(.1);t.recordHit(first);t.recordHit(first);assert.equal(t.reactionCount,1);first.hp=0;t.tick(1/120);assert.equal(ref.length,0);assert.equal(first.mesh.visible,false);t.tick(.36);assert.equal(ref.length,1);assert.notEqual(ref[0],first);assert.equal(ref[0].hp,100);t.configure({exercise:'reaction'});assert.equal(ref.length,0);t.tick(2);assert.equal(ref.length,1);t.configure({exercise:'recoil',vest:1});ref[0].hp=0;ref[0].respawn=2;t.tick(2.1);assert.equal(ref[0].hp,100);assert.equal(ref[0].armor,25);assert.equal(t.items,ref);console.log(id,'OK');}
