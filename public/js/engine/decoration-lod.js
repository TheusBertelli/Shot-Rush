// Only opt-in, non-collidable decorative panels. Never use for actors,
// structural geometry, spawn markers, lighting or combat effects.
const LIMITS={low:48,medium:70,high:95,ultra:Infinity};
export function updateDecorationLOD(items,x,z,detail){
 const limit=LIMITS[detail]??LIMITS.medium;
 for(const item of items){
  const dx=item.position.x-x,dz=item.position.z-z;
  const threshold=limit*(item.visible?1:.85);
  item.visible=dx*dx+dz*dz<=threshold*threshold;
 }
}
