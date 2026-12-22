import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MAPS} from '../../../public/js/world/map.js';
import {Navigation,navSurfaces,traversable} from '../../../public/js/world/navigation.js';
import {createPlayer,stepPlayer,blocked,RULES} from '../../../public/js/engine/physics.js';
import {floorKind,footMaterial,impactMaterial} from '../../../public/js/world/surfaces.js';
import {cast} from '../../../public/js/weapons/ballistics.js';
import { mapPosition, bindMapStepper } from '../../../public/js/ui/arena-preview.js';
const get=id=>JSON.parse(fs.readFileSync(new URL(`../../../public/data/maps/${id}.json`,import.meta.url)));
const ids=['foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge'];

test('all nine arenas share one order and retain distinct layouts and themes', () => {
    assert.deepEqual(Object.keys(MAPS), ids);
    const dims = new Set(), themes = new Set();
    for (const [i, id] of ids.entries()) {
        assert.equal(mapPosition(id), '0' + (i + 1) + ' / 09');
        const m = get(id);
        assert.equal(m.id, id);
        assert.equal(m.tags.length, 3);
        dims.add([m.width, m.depth].join('x'));
        themes.add(m.theme);
    }
    assert.equal(dims.size, 9);
    assert.equal(themes.size, 9);
});

test('map buttons follow current permissions even after the host changes', () => {
    const buttons = [new EventTarget(), new EventTarget()];
    const changes = [];
    let field = { value: 'foundry', disabled: false, dispatchEvent: e => changes.push(e.bubbles) };
    const refresh = bindMapStepper({ querySelectorAll: () => buttons }, () => field);
    refresh();
    for (const id of [...ids.slice(1), ids[0]]) {
        buttons[1].onclick();
        assert.equal(field.value, id);
    }
    buttons[0].onclick();
    assert.equal(field.value, 'resoforge');
    field = { ...field, value: 'outpost', disabled: true };
    refresh();
    assert.ok(buttons.every(button => button.disabled));
    buttons[1].onclick();
    assert.equal(field.value, 'outpost');
    assert.deepEqual(changes, Array(10).fill(true));
});

for(const id of ids)test(`${id}: waypoints connected, TDM frontal cover, safe navigation levels and exact LAN graph`,()=>{
 const m=get(id),nav=new Navigation(m),data=JSON.parse(fs.readFileSync(new URL(`../../../server/data/navigation/${id}.json`,import.meta.url)));
 assert.deepEqual(nav.nodes,data.nodes);assert.deepEqual(nav.walkable.map(n=>n.id),data.walkable);
 for(const s of [...m.spawns,...m.tdmSpawns,...m.waypoints,...m.trainingTargets]){assert.ok(!blocked(m,s.x,s.z,s.y,RULES.height));const n=nav.nearest(s);assert.ok(n&&Math.hypot(n.x-s.x,n.z-s.z)<1.5&&Math.abs(n.y-s.y)<.1);assert.ok(nav.path(m.spawns[0],s).length);}
 for(const s of m.tdmSpawns){const h=cast(m,[],[s.x,1.6,s.z],[0,0,-Math.sign(s.z)],6);assert.ok(h.world,`unprotected ${s.team} spawn`);}
 for(const n of nav.walkable){assert.ok(!blocked(m,n.x,n.z,n.y,RULES.height));assert.ok(n.edges.length);}
});
test('Foundry has connected ground and mezzanine; all four ramps physically ascend to the upper level',()=>{
 const m=get('foundry'),nav=new Navigation(m);assert.deepEqual(navSurfaces(m,0,0),[0,3.5]);assert.equal(m.ramps.length,4);
 for(const x of [-17,0,17]){const n=nav.nearest({x,y:3.5,z:0});assert.equal(n.y,3.5);const path=nav.path(m.spawns[0],n);assert.ok(path.some(p=>p.y===0));assert.ok(path.some(p=>p.y===3.5));}
 for(const r of m.ramps){const north=r.h0<r.h1,p=createPlayer({x:r.x,y:0,z:north?r.z0-.75:r.z1+.75,yaw:north?Math.PI:0});let peak=0;for(let i=0;i<Math.ceil((r.z1-r.z0+2)/RULES.walk*120)+40;i++){stepPlayer(p,{forward:true},m);peak=Math.max(peak,p.y);assert.ok(!blocked(m,p.x,p.z,p.y,p.height));}assert.ok(peak>=3.49,`${r.id} unreachable physically`);}
});
test('Metro track is lower than both walkable platforms, with a covered station',()=>{
 const m=get('metro');assert.equal(navSurfaces(m,0,0)[0],0);for(const x of [-8,8])assert.deepEqual(navSurfaces(m,x,0),[.72]);assert.ok(cast(m,[],[0,1.8,0],[0,1,0],8).world);
});
test('Outpost indoor and snow yard footsteps/impacts, plus Compound team floor materials',()=>{
 const m=get('outpost');for(const [x,expected] of [[-16,'stone'],[3,'snow']]){assert.equal(footMaterial(m,{x,y:0,z:0}),expected);assert.equal(impactMaterial(m,cast(m,[],[x,2,0],[0,-1,0],4)),expected);}
 const c=get('compound');assert.equal(floorKind(c,0,-26),'blue');assert.equal(floorKind(c,0,26),'red');assert.equal(footMaterial(c,{x:0,y:0,z:26}),'stone');
});

test('Resoforge is rotationally symmetric in its physical cover, ramps and team bases',()=>{const m=get('resoforge'),eq=(a,b)=>Math.abs(a-b)<1e-7;for(const b of m.blocks)assert.ok(m.blocks.some(q=>eq(q.x,-b.x)&&eq(q.z,-b.z)&&eq(q.y,b.y)&&eq(q.w,b.w)&&eq(q.d,b.d)&&eq(q.h,b.h)),b.id);for(const r of m.ramps)assert.ok(m.ramps.some(q=>eq(q.x,-r.x)&&eq(q.w,r.w)&&eq(q.z0,-r.z1)&&eq(q.z1,-r.z0)&&eq(q.h0,r.h1)&&eq(q.h1,r.h0)),r.id);for(const s of m.tdmSpawns)assert.ok(m.tdmSpawns.some(q=>q.team!==s.team&&eq(q.x,-s.x)&&eq(q.z,-s.z)));});

import {DAY_PROFILES,arenaFixtures,NIGHT} from '../../../public/js/engine/night-light.js';
test('eight daylight profiles and Metro night profile use distinct lighting and finite local fixtures',()=>{assert.equal(Object.keys(DAY_PROFILES).length,8);assert.equal(new Set(Object.values(DAY_PROFILES).map(p=>p.position.join(','))).size,8);assert.ok(NIGHT.ambient>0);for(const id of ids){const m=get(id);if(m.theme!=='neon')assert.ok(DAY_PROFILES[m.theme]);for(const l of arenaFixtures(m)){assert.ok(l.range<=12&&l.power>0&&l.y>0);}}});
