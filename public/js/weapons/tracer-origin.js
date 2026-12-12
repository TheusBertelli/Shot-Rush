// The viewmodel has its own projection. Match its on-screen muzzle in world camera space.
export function projectedMuzzle(tip,viewFov,worldFov){const ratio=Math.tan(worldFov*Math.PI/360)/Math.tan(viewFov*Math.PI/360);return [tip[0]*ratio,tip[1]*ratio,tip[2]];}
