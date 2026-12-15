"""Deterministic, native arena layouts. All structural pieces are collision solids.
Coordinates are metres; a single source feeds browser rendering and LAN physics.
No external assets or arbitrary overlapping decorative geometry.
"""
import json, math
from architecture import architecture
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]/'public/data/maps'
class Arena:
 def __init__(self,id,name,w,d,theme,tags,wall='concrete',floor=None):
  self.m=dict(id=id,name=name,width=w,depth=d,theme=theme,tags=tags,blocks=[],ramps=[],floorMaterial=floor or {'industrial':'floor','desert':'sand','neon':'asphalt','arctic':'snow','modern':'stone'}.get(theme,'floor'))
  self.w=w; self.d=d; self.B=self.m['blocks']; self.R=self.m['ramps']; W=w/2;D=d/2
  for name,x0,x1,z0,z1 in [('north',-W,W,-D-.5,-D+.5),('south',-W,W,D-.5,D+.5),('west',-W-.5,-W+.5,-D+.5,D-.5),('east',W-.5,W+.5,-D+.5,D-.5)]:self.box(name,x0,x1,z0,z1,0,4.5,wall,penetrationBlocked=True)
 def box(self,id,x0,x1,z0,z1,y0,y1,mat,**kw):
  assert x1>x0 and z1>z0 and y1>y0,id
  b=dict(id=id,x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0,y=y0,h=y1-y0,material=mat,**kw)
  if y0>=2.5 and not kw.get('walkable'):b['overhead']=True
  self.B.append(b);return b
 def b(self,id,x,z,w,d,h,mat='concrete',y=0,**kw):return self.box(id,x-w/2,x+w/2,z-d/2,z+d/2,y,y+h,mat,**kw)
 def covers(self,items):
  for i,v in enumerate(items):self.b('cover_'+str(i),*v)
 def ramp(self,id,x,w,z0,z1,h0,h1,mat='metal'):self.R.append(dict(id=id,x=x,w=w,z0=z0,z1=z1,h0=h0,h1=h1,material=mat))
 def deck(self,id,x,z,w,d,h,run=6,mat='metal',north=True,south=True):
  self.b(id,x,z,w,d,h,mat,walkable=True)
  if north:self.ramp(id+'_north',x,w,z-d/2-run,z-d/2,0,h,mat)
  if south:self.ramp(id+'_south',x,w,z+d/2,z+d/2+run,h,0,mat)
 def lamp(self,id,x,z,y,w=2,mat='lampWarm'):self.b('arch059_'+id,x,z,w,.15,.07,mat,y-.07,archDetail=True)
 def roof(self,id,x0,x1,z0,z1,h,mat,posts,wallmat=None,lamp=None):
  # Posts are within the roof rectangle; roofs bear on their top faces.
  for i,(x,z,pw,pd) in enumerate(posts):self.b('arch059_'+id+'_post'+str(i),x,z,pw,pd,h,wallmat or mat)
  self.box('arch059_'+id+'_roof',x0,x1,z0,z1,h,h+.28,mat,roofShade=True)
  if lamp:self.lamp(id+'_light',(x0+x1)/2,(z0+z1)/2,h,min(3,x1-x0-1),lamp)
 def room(self,id,x0,x1,z0,z1,h,mat,door=4,roofmat=None,lamp=None):
  # Side walls and two gapped end walls; fully supported roof and through route.
  t=.55;mid=(x0+x1)/2
  self.box(id+'_west',x0,x0+t,z0,z1,0,h,mat);self.box(id+'_east',x1-t,x1,z0,z1,0,h,mat)
  for side,z in [('n',z0),('s',z1-t)]:
   for j,(a,b) in enumerate([(x0+t,mid-door/2),(mid+door/2,x1-t)]):self.box(id+'_'+side+str(j),a,b,z,z+t,0,h,mat)
  self.box('arch059_'+id+'_roof',x0,x1,z0,z1,h,h+.3,roofmat or mat,roofShade=True)
  if lamp:
   for i,z in enumerate([z0+(z1-z0)*.25,z0+(z1-z0)*.75]):self.lamp(id+'_light'+str(i),mid,z,h,2.5,lamp)
 def base(self,mat,roof=True,teamColors=False):
  W=self.w/2;D=self.d/2
  for sign,team in [(-1,'blue'),(1,'red')]:
   z=sign*(D-7);m=team if teamColors else mat
   if teamColors:next(b for b in self.B if b['id']==('north' if sign<0 else 'south'))['material']=team
   for i,x in enumerate([-W*.72,-W*.24,W*.24,W*.72]):
    # Screens aligned to each spawn, with multiple exit lanes.
    self.b(f'base_{team}_{i}',x,z,self.w*.15,.8,4.5 if roof else 2.9,m,penetrationBlocked=True)
   if roof:
    a,b=sorted((sign*D,z-sign*.4));self.box(f'arch059_{team}_base_roof',-W,W,a,b,4.5,4.78,mat,roofShade=True)
    if self.m['theme'] not in ('desert','village'):
     for i,x in enumerate([-W*.5,W*.5]):self.lamp(f'{team}_base_lamp{i}',x,sign*(D-3.8),4.5,2,'lampCyan' if self.m['theme']=='neon' and sign<0 else 'lampWarm')
 def finish(self):
  # All cover crates are discrete, proportionate modules. Preserve the
  # original obstacle centre and footprint envelope; mirrored layouts stay mirrored.
  old=self.B[:];self.B.clear()
  for b in old:
   if b['material']!='crate':self.B.append(b);continue
   tall=self.m['id'] in ('oasis','industrial-zone','compound') and b['w']<=2.5 and b['d']<=3
   size,h=(1.50,1.85) if tall else (1.25,1.20)
   nx=max(1,int(b['w']/size+.15));nz=max(1,int(b['d']/size+.15))
   for ix in range(nx):
    for iz in range(nz):
     self.b(f"{b['id']}_crate{ix}_{iz}",b['x']+(ix-(nx-1)/2)*size,b['z']+(iz-(nz-1)/2)*size,size,size,h,'crate',b['y'])
  w,d=self.w,self.d;B,R=self.B,self.R
  def clear(x,z):return abs(x)<w/2-1 and abs(z)<d/2-1 and all(abs(x-b['x'])>b['w']/2+.78 or abs(z-b['z'])>b['d']/2+.78 or b['y']>=2.1 for b in B) and all(abs(x-r['x'])>r['w']/2+.78 or z<r['z0']-.78 or z>r['z1']+.78 for r in R)
  base=[]
  for sign,team in [(-1,'blue'),(1,'red')]:
   for x in [-w*.36,-w*.12,w*.12,w*.36]:
    z=sign*(d/2-3);assert clear(x,z),(self.m['id'],x,z);base.append(dict(x=x,y=0,z=z,yaw=math.pi if sign<0 else 0,team=team))
  candidates=[(x,z) for x in range(-int(w/2)+2,int(w/2)-1,2) for z in range(-int(d/2)+2,int(d/2)-1,2) if clear(x,z)]
  sp=[]
  for sign in [-1,1]:
   half=[p for p in candidates if p[1]*sign>0 and abs(p[1])<d/2-5];chosen=[]
   for _ in range(8):
    x,z=max(half,key=lambda p:min([math.hypot(p[0]-q[0],p[1]-q[1]) for q in chosen] or [100])-0.04*abs(p[1]));chosen.append((x,z));half.remove((x,z));sp.append(dict(x=x,y=0,z=z,yaw=math.atan2(x,z),team='blue' if sign<0 else 'red'))
  self.m.update(spawns=sp,tdmSpawns=base,waypoints=[dict(id=f'w{i}',x=x,y=0,z=z) for i,(x,z) in enumerate(candidates[::max(1,len(candidates)//32)])],trainingTargets=[dict(id=f'T-{i+1:02}',x=s['x'],y=0,z=s['z']) for i,s in enumerate(sp[::2])])
  (ROOT/(self.m['id']+'.json')).write_text(json.dumps(architecture(self.m),indent=2)+'\n', encoding='utf-8')

# 01: high cross-shaped mezzanine, ground routes beneath it, two ramp approaches.
a=Arena('foundry','FOUNDRY / 01',54,66,'industrial',['Galpão industrial','Dois níveis','Passarelas cruzadas'],'metal');a.base('metal')
a.box('cross_long',-3,3,-12,12,3.12,3.5,'metal',walkable=True);a.box('cross_west',-19,-3,-3,3,3.12,3.5,'metal',walkable=True);a.box('cross_east',3,19,-3,3,3.12,3.5,'metal',walkable=True)
for i,(x,z) in enumerate([(-2.6,-10),(2.6,10),(-18,-2.6),(18,2.6),(-5,2.6),(5,-2.6)]):a.b('support'+str(i),x,z,.65,.65,3.12,'metal')
a.ramp('north_access',0,6,-23,-12,0,3.5);a.ramp('south_access',0,6,12,23,3.5,0)
# Edge rails only on transverse wings; keep junction and approaches clear.
for side in [-1,1]:
 for z in [-2.87,2.87]:
  if side*z>0:
   # Leave the entrance to the extra wing ramp open.
   a.b(f'rail{side}_{z}',side*9.15,z,12.3,.26,.75,'metal',3.5)
  else:a.b(f'rail{side}_{z}',side*11,z,16,.26,.75,'metal',3.5)
a.ramp('west_access',-17,3.4,-12,-3,0,3.5);a.ramp('east_access',17,3.4,3,12,3.5,0)
a.roof('hall',-23,23,-8,8,7.1,'metal',[(-22.5,-7.5,1,1),(-22.5,7.5,1,1),(22.5,-7.5,1,1),(22.5,7.5,1,1)],lamp='lampWarm')
a.covers([(-12,-15,5,8,2.8,'metal'),(12,15,5,8,2.8,'metal'),(-12,14,4,6,2.8,'metal'),(13,-15,4,6,2.8,'metal'),(-9,0,2.6,2,1.2,'crate'),(10,0,2.6,2,1.2,'crate'),(-21,16,2,3,1.2,'crate'),(21,-16,2,3,1.2,'crate')]);a.finish()
# 02: wide open court; offset arcades, long unobstructed outer flanks.
a=Arena('oasis','OASIS / 02',70,56,'desert',['Deserto aberto','Linhas longas','Pátio e arcos'],'sandstone');a.base('sandstone')
for i,x in enumerate([-12,0,12]):
 a.b('arch_jamb'+str(i),x,-4,1.2,1.4,3.6,'sandstone')
for i,x in enumerate([-6,6]):a.b('arch059_arch'+str(i),x,-4,12,1.4,.65,'sandstone',3.6,roofShade=False)
a.room('west_arcade',-24,-14,3,15,3.7,'sandstone',5);
# Windowed wall with open firing aperture; structural sill, jambs and lintel.
for side in [-1,1]:
 x=side*12;z=side*11
 a.b(f'window_sill{side}',x,z,5,.65,.85,'sandstone')
 for j,dx in enumerate([-2.2,2.2]):a.b(f'window_pier{side}_{j}',x+dx,z,.6,.65,2.1,'sandstone',.85)
 a.b(f'window_lintel{side}',x,z,5,.65,.5,'sandstone',2.95)
a.room('east_arcade',13,22,-18,-7,3.7,'sandstone',4)
a.deck('lookout',20,10,5,5,1.8,6,'sandstone');a.covers([(-7,9,5,1.2,1.1,'sandstone'),(6,13,4,1.3,1.6,'sandstone'),(-21,-13,4,2,1.2,'sandstone'),(24,-2,2,4,1.15,'sandstone'),(-30,9,2,3,1.2,'crate'),(30,-11,2,3,1.2,'crate'),(2,-15,5,1,1.3,'sandstone')]);a.finish()
# 03: lower central track at y=0 between raised platforms. Continuous station roof.
a=Arena('metro','METRO / 03',40,54,'neon',['Estação coberta','Trilho rebaixado','Combate próximo'],'brick');a.base('metal')
for side in [-1,1]:
 x=side*8;a.deck('platform_'+str(side),x,0,6,24,.72,4,'stone')
 for z in [-16.5,-9,0,9,16.5]:a.b(f'pillar_{side}_{z}',side*13,z,.9,.9,4.2,'concrete')
# Roof spans pillars outside the raised platform footprints.
a.box('arch059_station_roof',-13.45,13.45,-17,17,4.2,4.55,'metal',roofShade=True)
for z in [-13,-7,0,7,13]:a.lamp('station_'+str(z),0,z,4.2,3,'lampCyan')
a.covers([(-16,-14,3,1,2.9,'brick'),(16,14,3,1,2.9,'brick'),(-16,5,1,5,3,'brick'),(16,-5,1,5,3,'brick'),(-2,-6,1,3,1.25,'metal'),(2,6,1,3,1.25,'metal'),(-4,19,3,1,2.5,'metal'),(4,-19,3,1,2.5,'metal')]);a.finish()
# 04: asymmetrical hangar on west; snowy yard on east, raised storage.
a=Arena('outpost','OUTPOST / 04',62,64,'arctic',['Hangar e neve','Assimétrico','Interior / exterior'],'metal');a.base('metal')
a.room('hangar',-27,-5,-20,20,5.4,'metal',8,'metal','lampWarm')
# Side portals are provided by splitting the east wall into three segments.
a.B[:]=[b for b in a.B if b['id']!='hangar_east']
for i,(z0,z1) in enumerate([(-20,-12),(-6,6),(12,20)]):a.box('hangar_east'+str(i),-5.55,-5,z0,z1,0,5.4,'orange')
a.deck('yard_storage',17,0,5,8,2.0,7,'metal');
# Recessed-feeling snow channel relative to its low banks; no negative ground.
for x in [7,13]:a.b(f'bank{x}',x,0,2,7,.55,'snow')
# Raised rectangular utility duct with legs, leaving the walkway underneath open.
for z in [-5,5]:a.b(f'duct_support{z}',28.5,z,.65,.65,2.9,'orange')
a.b('utility_duct',28.5,0,.75,10.65,.55,'metal',2.9)
a.covers([(-20,-8,4,3,1.2,'crate'),(-12,9,4,3,1.2,'orange'),(-19,8,2,4,2.4,'orange'),(7,-12,7,1.1,1.2,'concrete'),(12,13,7,1.1,1.2,'concrete'),(25,-8,2,5,2.6,'orange'),(25,11,2,4,2.2,'metal'),(4,5,3,3,1.25,'crate')]);a.m['floorZones']=[dict(x=-16,z=0,w=21,d=39,material='floor')];a.finish()
# 05: raised garden/monument and ring circulation, with four independent galleries.
a=Arena('courtyard','COURTYARD / 05',54,58,'modern',['Praça moderna','Rotas circulares','Galerias cobertas'],'stone');a.base('stone')
a.deck('monument',0,0,6,6,1.8,5,'stone');a.b('monument_sculpture',0,0,1.2,1.2,1.6,'stone',1.8)
for side in [-1,1]:
 x=side*19;a.roof('gallery'+str(side),x-3,x+3,-15,15,3.6,'wood',[(x+dx,z,.7,.7) for dx in [-2.6,2.6] for z in [-14.6,0,14.6]],'stone')
 for z in [-11,11]:a.b(f'planter{side}_{z}',side*9,z,3,5,.48,'stone');a.b(f'plant{side}_{z}',side*9,z,2.7,4.7,.6,'green',.48)
a.covers([(-10,0,3,2,1.3,'stone'),(10,0,3,2,1.3,'stone'),(-5,-15,3,1.3,1.2,'stone'),(5,15,3,1.3,1.2,'stone')]);a.finish()
# 06: four low industrial buildings around a cross-court, long outside loops.
a=Arena('industrial-zone','INDUSTRIAL ZONE / 06',58,56,'yard',['Pátio industrial','Quatro galpões','Média distância'],'concrete','floor');a.base('metal')
for x in [-12,12]:
 for z in [-9,9]:
  tag=f'unit{x}_{z}';a.room(tag,x-4.5,x+4.5,z-4,z+4,3.6,'plaster',3.4,'metal')
  for side in [-1,1]:
   for dz in [-1.8,1.8]:a.b(f'{tag}_shutter{side}_{dz}',x+side*4.55,z+dz,.1,1.2,1.15,'wood',1.25)
for side in [-1,1]:
 for z in [-15,0,15]:a.b(f'hedge{side}_{z}',side*25,z,1.8,3,.45,'stone');a.b(f'shrub{side}_{z}',side*25,z,1.5,2.7,.65,'green',.45)
a.deck('loading_dock',0,0,4,4,1.6,5,'concrete');a.covers([(-5,-16,2,2,1.2,'crate'),(5,16,2,2,1.2,'crate'),(-20,-1,3,2,1.2,'crate'),(20,1,3,2,1.2,'crate'),(-3,12,2,2,1.1,'crate'),(3,-12,2,2,1.1,'crate')]);a.finish()
# 07: staggered grid, no dead-end lanes, short sight lines and small central pocket.
a=Arena('maze','MAZE TDM / 07',44,46,'maze',['Labirinto tático','Quinas curtas','Ritmo rápido'],'redbrick','floor');a.base('redbrick',teamColors=True)
for row,z in enumerate([-12,-6,0,6,12]):
 for col,x in enumerate([-15,-7.5,7.5,15]):
  if (row+col)%2==0:a.b(f'maze_{row}_{col}',x,z,5,.7,2.9,'redbrick')
  else:a.b(f'maze_{row}_{col}',x,z,.7,4.5,2.9,'redbrick')
for i,(x,z) in enumerate([(-3,-10),(3,10),(-3,5),(3,-5)]):a.b('short_'+str(i),x,z,1.2,2,1.2,'crate')
a.deck('central_pocket',0,0,3,3,1.65,4,'concrete');a.finish()
# 08: classic opposed color bases and a central raised compound with through corridor.
a=Arena('compound','COMPOUND / 08',56,60,'compound',['Vermelho × Azul','Pátio de concreto','TDM clássico'],'redbrick','floor');a.base('concrete',teamColors=True)
a.deck('central_hold',0,0,8,8,2,7,'stone');a.covers([(-18,-17,8,1,2.8,'concrete'),(18,17,8,1,2.8,'concrete'),(18,-17,8,1,2.8,'concrete'),(-18,17,8,1,2.8,'concrete'),(-15,-5,3,7,2.6,'redbrick'),(15,5,3,7,2.6,'redbrick'),(-15,5,3,2,1.2,'crate'),(15,-5,3,2,1.2,'crate'),(-7,-13,2.5,2,1.25,'crate'),(7,13,2.5,2,1.25,'crate'),(-23,3,3,3,1.2,'metal'),(23,-3,3,3,1.2,'metal')]);a.m['floorZones']=[dict(x=0,z=-26,w=55,d=7,material='blue'),dict(x=0,z=26,w=55,d=7,material='red')];a.finish()
# 09: bright industrial training-yard style; a raised central bridge and staggered flanks.
a=Arena('resoforge','RESOFORGE / 09',46,66,'forge',['Industrial low-poly','Domínio elevado','Rotas mistas'],'orange','asphalt');a.base('concrete',teamColors=True)
a.deck('central_forge',0,0,7,14,2.4,8,'orange');
for side in [-1,1]:
 x,z=side*15,-side*19;mat='red' if side>0 else 'blue'
 a.b('vehicle_base'+str(side),x,z,2.6,4.6,.75,mat);a.b('vehicle_cabin'+str(side),x,z-side*.25,1.8,2.4,.55,mat,.75)
a.deck('west_rise',-16,-8,4,5,1.65,5,'concrete',south=False);a.deck('east_rise',16,8,4,5,1.65,5,'concrete',north=False)
a.covers([(-9,-15,2,3,4.5,'orange'),(9,15,2,3,4.5,'orange'),(-9,12,3,2,1.2,'crate'),(9,-12,3,2,1.2,'crate'),(-18,14,3,5,1.5,'blue'),(18,-14,3,5,1.5,'red'),(-10,0,1.3,4,2.6,'concrete'),(10,0,1.3,4,2.6,'concrete'),(-18,1,2,2,1.15,'crate'),(18,-1,2,2,1.15,'crate'),(-5,20,2,2,1.15,'crate'),(5,-20,2,2,1.15,'crate')]);a.finish()
