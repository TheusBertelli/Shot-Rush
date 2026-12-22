import fs from 'node:fs';
const root=new URL('../../',import.meta.url),out=new URL('server/data/',root);fs.mkdirSync(new URL('navigation/',out),{recursive:true});
const RULES=JSON.parse(fs.readFileSync(new URL('rules.json',out))).physics;
fs.writeFileSync(new URL('public/js/engine/movement-rules.js',root),'// Generated from server/data/rules.json by tools/generators/generate-lan-data.mjs. Do not edit.\nexport const RULES=Object.freeze('+JSON.stringify(RULES)+');\n');
const {MAPS,DUEL_MAPS} = await import('../../public/js/world/map.js');
const {PENETRATION_MATERIALS,PENETRATION_RULES} = await import('../../public/js/world/surfaces.js');
const {WEAPONS,PENETRATION_CLASSES} = await import('../../public/js/weapons/config.js');
const {PARTS} = await import('../../public/js/weapons/ballistics.js');
const {navigationFor} = await import('../../public/js/world/navigation.js');
fs.writeFileSync(new URL('rules.json',out),JSON.stringify({weapons:WEAPONS,physics:RULES,parts:PARTS,penetration:{classes:PENETRATION_CLASSES,materials:PENETRATION_MATERIALS,...PENETRATION_RULES}}));
for(const f of [...Object.keys(MAPS),...Object.keys(MAPS).map(id=>id+'-ffa'),'switchyard','cistern',...DUEL_MAPS]){const map=JSON.parse(fs.readFileSync(new URL(`public/data/maps/${f}.json`,root)));const nav=navigationFor(map);fs.writeFileSync(new URL(`navigation/${map.id}.json`,out),JSON.stringify({nodes:nav.nodes,walkable:nav.walkable.map(n=>n.id)}));}
