// Arena-owned resources only. Shared resources within a group are disposed once.
// Do not use this inventory across independently owned scenes.
export class WorldResources {
 constructor(group){
  this.group=group;this.geometries=new Set();this.materials=new Set();this.textures=new Set();this.instances=new Set();this.decorations=[];this.disposed=false;
  group.traverse(o=>{
   if(o.isInstancedMesh)this.instances.add(o);
   if(o.geometry)this.geometries.add(o.geometry);
   if(o.userData?.decorativeLOD===true)this.decorations.push(o);
   if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(this.materials.has(m))continue;this.materials.add(m);
    if(m.userData?.bumpTexture)this.textures.add(m.userData.bumpTexture);
    for(const v of Object.values(m))if(v?.isTexture)this.textures.add(v);
   }
  });
 }
 applyQuality(p,max){
  for(const m of this.materials){
   if(m.bumpMap||m.userData.bumpTexture){
    m.userData.bumpTexture??=m.bumpMap;m.userData.baseBump??=m.bumpScale;
    const tex=p.bump?m.userData.bumpTexture:null;
    if(m.bumpMap!==tex){m.bumpMap=tex;m.needsUpdate=true;}
    m.bumpScale=m.userData.baseBump*p.bump;
   }
   for(const key of ['map','bumpMap'])if(m[key]){const a=Math.min(max,p.aniso);if(m[key].anisotropy!==a){m[key].anisotropy=a;m[key].needsUpdate=true;}}
   if('envMapIntensity' in m)m.envMapIntensity=.48;
  }
 }
 snapshot(){return {geometries:this.geometries.size,materials:this.materials.size,textures:this.textures.size,instances:this.instances.size,decorations:this.decorations.length,visibleDecorations:this.decorations.filter(o=>o.visible).length};}
 dispose(){if(this.disposed)return;this.disposed=true;for(const set of [this.instances,this.geometries,this.materials,this.textures]){for(const o of set)o.dispose();set.clear();}this.decorations.length=0;}
}
