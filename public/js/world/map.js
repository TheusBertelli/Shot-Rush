export const MAPS={foundry:'foundry',oasis:'oasis',metro:'metro',outpost:'outpost',courtyard:'courtyard','industrial-zone':'industrial-zone',maze:'maze',compound:'compound',resoforge:'resoforge'};
export async function loadMap(id='foundry'){
  const res=await fetch(`/js/world/${MAPS[id]||MAPS.foundry}.json`);
  if(!res.ok) throw new Error('Não foi possível carregar o mapa.');
  return res.json();
}
export function rampHeight(r,z){return r.h0+(r.h1-r.h0)*Math.max(0,Math.min(1,(z-r.z0)/(r.z1-r.z0)));}
export function chooseSpawn(map,enemies=[]){
  if(!enemies.length) return map.spawns[1];
  return map.spawns.reduce((best,s)=>{
    const score=p=>Math.min(...enemies.map(e=>(e.x-p.x)**2+(e.z-p.z)**2));
    return score(s)>score(best)?s:best;
  });
}
