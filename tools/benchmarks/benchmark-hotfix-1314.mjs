// Node CPU-only benchmark. Usage: node tools/benchmarks/benchmark-hotfix-1314.mjs /path/to/1.3.13
// Run on an otherwise idle machine. No renderer/driver, FPS or GPU claims.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {performance} from 'node:perf_hooks';
const current=fileURLToPath(new URL('../..',import.meta.url)),baseline=process.argv[2];if(!baseline)throw Error('Informe a pasta da versão 1.3.13');
const modules=await Promise.all([baseline,current].map(async root=>{const imp=p=>import(pathToFileURL(path.resolve(root,'public/js',p)));return {root,ai:await imp('entities/bot-ai.js'),index:await imp('world/spatial-index.js'),physics:await imp('engine/physics.js'),raw:fs.readFileSync(path.resolve(root,'public/data/maps/metro.json'),'utf8')};}));
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const median=a=>{const b=[...a].sort((x,y)=>x-y),i=Math.floor(b.length/2);return b.length%2?b[i]:(b[i-1]+b[i])/2;};
function squadRun(m,seed){const map=m.index.indexStaticMap(JSON.parse(m.raw)),p=Object.assign(m.physics.createPlayer(map.spawns[0]),{hp:100,protect:0,id:'player'}),s=new m.ai.BotSquad(map,8,'medium',()=>{},random(seed));for(let i=0;i<360;i++)s.tick(1/120,p,p);let t=performance.now();for(let i=0;i<2400;i++){p.hp=100;s.tick(1/120,p,p);}return performance.now()-t;}
const raw=JSON.parse(modules[0].raw),rng=random(1923),rays=Array.from({length:10000},()=>[[raw.width*(rng()-.5),rng()*5,raw.depth*(rng()-.5)],[raw.width*(rng()-.5),rng()*5,raw.depth*(rng()-.5)]]);
function losRun(m){const map=m.index.indexStaticMap(JSON.parse(m.raw));let clear=0;const t=performance.now();for(const [a,b] of rays)if(m.ai.visible(map,a,b))clear++;return {ms:performance.now()-t,clear};}
const bot=[[],[]],los=[[],[]];for(let trial=0;trial<7;trial++)for(const i of [trial%2,1-trial%2]){const b=squadRun(modules[i],321+trial),l=losRun(modules[i]);if(trial){bot[i].push(b);los[i].push(l);}}
console.log(JSON.stringify({scenario:'Metro FFA, 8 bots; 2400 steps per sample; six alternating measured trials',botMs:bot,botMedianMs:bot.map(median),los10000Ms:los.map(x=>x.map(v=>v.ms)),losMedianMs:los.map(x=>median(x.map(v=>v.ms))),clearCounts:los.map(x=>x.map(v=>v.clear))},null,2));
