import test from 'node:test';import assert from 'node:assert/strict';
import {WEAPONS} from '../../../public/js/weapons/config.js';import {impulse,recoverHealth,equipArmor} from '../../../public/js/weapons/survival.js';
import {PREP_SECONDS,RESULT_SECONDS} from '../../../public/js/ui/match-phase.js';import fs from 'node:fs';
test('new economy and virtual projectile parameters agree with LAN',()=>{const w=JSON.parse(fs.readFileSync(new URL('../../../server/data/rules.json',import.meta.url))).weapons;assert.deepEqual(WEAPONS,w);assert.deepEqual([w[4].cost,w[1].cost,w[5].cost],[5,1,3]);assert.equal(w[4].projectileSpeed,24*1.18);assert.equal(w[4].knockback,12);assert.equal(w[4].knockup,6);});
test('full impulse and fractional light vest recovery',()=>{const a={x:1,z:0,hp:50};const w=WEAPONS[4];impulse(a,[0,0,0],w.damage*w.splashScale,w);assert.equal(a.vx,12);assert.equal(a.vy,6);equipArmor(a,1);a.armor=0;recoverHealth(a,6.5);assert.equal(a.hp,52);assert.equal(a.armor,.5);});
test('phase display timing',()=>{assert.equal(PREP_SECONDS,3);assert.equal(RESULT_SECONDS,3.8);});
