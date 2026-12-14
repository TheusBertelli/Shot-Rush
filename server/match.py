"""Authoritative simulation for the fictional LAN arena. No client hit or position claims."""
import json, math, random, heapq
from pathlib import Path
from collections import deque
from functools import lru_cache
from .spatial import index_static_map, nearby
from .ai_foundation import AI, confidence, in_view, hearing_range, sound_position, choose_action
from .ai_adaptation import new_adaptation, observe_encounter, adaptation_bias
from .ai_combat import role_for, ideal_distance, profile as combat_profile, aim_step, new_combat, reset_combat, update_combat, record_shot, shot_pitch, accept_radio
from .tactical_navigation import TacticalNavigation, reached, track_progress
DATA=Path(__file__).parent/'data'
CONFIG=json.loads((DATA/'rules.json').read_text(encoding='utf-8'))
W=CONFIG['weapons']; R=CONFIG['physics']; PARTS=CONFIG['parts']; PEN=CONFIG['penetration']; KNIFE=next(i for i,w in enumerate(W) if w['kind']=='knife')
DT=1/R['fixedHz']; TICK=1/R['netHz']; EPS=R['collisionEpsilon']
MAPS={k:k for k in ('foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge')}
LEGACY_MAPS={'legacy-foundry':'arena','switchyard':'switchyard','cistern':'cistern'}
KITS=[[0,1],[5,1],[2,0],[3,0],[4,1],[5,0],[1,2],[3,1],[6,1],[6,0],[4],[8,0]]
DIFF={name:tuple(p[k] for k in ('reaction','error','speed','damage')) for name,p in AI['difficulty'].items()}
def clamp(x,a,b):return max(a,min(b,x))
def approach(x,y,n):return min(y,x+n) if x<y else max(y,x-n)
def valid_kit(k,vest=0):return isinstance(k,list) and 1<=len(k)<=2 and all(type(i) is int and 0<=i<len(W) and i!=KNIFE for i in k) and len(set(k))==len(k) and type(vest) is int and vest in (0,1,2) and sum(W[i]['cost'] for i in k)+vest<=8
def equip_armor(a,vest):
    a.update(vest=vest,armorMax=25*vest,armor=25*vest,quiet=0)
def regenerate(a,dt):
    if a['hp']<=0:return
    a['quiet']+=dt;t=min(dt,max(0,a['quiet']-5));a['hp']=min(100,a['hp']+6*t);a['armor']=min(a['armorMax'],a['armor']+a['armorMax']*.06*t)
def mobility(w,ads,vest):return (R['lmgAdsSpeed'] if w['kind']=='lmg' and ads else w['speed'])*(R['heavyArmorSpeed'] if vest==2 else 1)
def interval(w,held,ads):return 1/(11 if ads else 8.5+2.5*min(1,held/1.8)) if w['kind']=='lmg' else w['interval']
def steady(w,held):return 1-.25*min(1,held/2.5) if w['kind']=='lmg' else 1
def knock(a,point,n,w):
    if a['hp']<=0 or n<=0:return
    dx,dz=a['x']-point[0],a['z']-point[2];d=math.hypot(dx,dz);f=min(1,n/(w['damage']*w['splashScale']));a['vx']+=(dx/d if d else 0)*w['knockback']*f;a['vz']+=(dz/d if d else 0)*w['knockback']*f;a['vy']=max(a['vy'],w['knockup']*f);a['grounded']=False;a['coyote']=0
def num(x,default=0):return x if type(x) in (int,float) and abs(x)<1e10 and math.isfinite(x) else default
def dist(a,b):return math.hypot(a['x']-b['x'],a['z']-b['z'])
def eye(a):return [a['x'],a['y']+a['height']-R['eyeOffset'],a['z']]
def ramp(r,z):return r['h0']+(r['h1']-r['h0'])*clamp((z-r['z0'])/(r['z1']-r['z0']),0,1)
def overlap(x,z,b):return abs(x-b['x'])<b['w']/2+R['radius']-EPS and abs(z-b['z'])<b['d']/2+R['radius']-EPS
def ramp_support(r,x,z):
    radius=R['radius'];eps=EPS
    if x+radius<=r['x']-r['w']/2+eps or x-radius>=r['x']+r['w']/2-eps or z+radius<=r['z0']+eps or z-radius>=r['z1']-eps:return None
    return ramp(r,clamp(z+(radius if r['h1']>=r['h0'] else -radius),r['z0'],r['z1']))
def surfaces(m,x,z):
    return [0]+[b['y']+b['h'] for b in nearby(m,'blocks',x,z) if overlap(x,z,b)]+[h for r in nearby(m,'ramps',x,z) if (h:=ramp_support(r,x,z)) is not None]
def floor(m,x,z,maxy):return max(h for h in surfaces(m,x,z) if h<=maxy+EPS)
def inside_bounds(m,x,z):return abs(x)<=m.get('width',math.inf)/2-R['radius']+EPS and abs(z)<=m.get('depth',math.inf)/2-R['radius']+EPS
def blocked(m,x,z,y,h):
    if not inside_bounds(m,x,z):return True
    if any(overlap(x,z,b) and y<b['y']+b['h']-EPS and y+h>b['y']+EPS for b in nearby(m,'blocks',x,z)):return True
    return any(y<top-EPS and y+h>0 for r in nearby(m,'ramps',x,z) if (top:=ramp_support(r,x,z)) is not None)
def recover(p,m):
    finite=all(math.isfinite(p[k]) for k in ('x','y','z','vx','vy','vz','height'))
    if finite and p['y']>=-EPS and inside_bounds(m,p['x'],p['z']) and not blocked(m,p['x'],p['z'],p['y'],p['height']):return
    if finite and inside_bounds(m,p['x'],p['z']):
        y=max(surfaces(m,p['x'],p['z']))
        if -EPS<=y-p['y']<=R['step']+EPS and not blocked(m,p['x'],p['z'],y,p['height']):p.update(y=y,vy=0,grounded=True);return
    pool=[s for s in m.get('tdmSpawns',[]) if s['team']==p.get('team')] if p.get('team') and m.get('tdmSpawns') else m.get('spawns',[])
    spawn=next((s for s in pool if not blocked(m,s['x'],s['z'],s['y'],R['height'])),None)
    if spawn:
        if p.get('team'):p['yaw']=spawn.get('yaw',p.get('yaw',0))
        p.update(x=spawn['x'],y=spawn['y'],z=spawn['z'],vx=0,vy=0,vz=0,height=R['height'],grounded=True,coyote=0,**movement_state())
def movement_state():return dict(crouchFatigue=0,crouchHeld=False,airTuck=0,jumpStamina=1,landLeft=0,landStrength=0,tagLeft=0,tagStrength=0,moveMode='run',moveMax=R['sprint'])
def is_walking(a):return bool(a.get('shift'))!=bool(a.get('sprint'))
def tag_factor(p):return max(R['tagMin'],1-p.get('tagStrength',0)*p.get('tagLeft',0)/R['tagTime'])
def apply_tag(p,w):
    strength=R['tagStrength'].get(w['kind'],0)
    if strength:p.update(tagStrength=max(strength,p.get('tagStrength',0)*p.get('tagLeft',0)/R['tagTime']),tagLeft=R['tagTime'])
def movement_penalty(w,p,ads):
    maximum=R['sprint']*mobility(w,ads,p.get('vest',0));ratio=math.hypot(p.get('vx',0),p.get('vz',0))/maximum
    mode=p.get('moveMode','run');threshold=R['accuracyThreshold']
    if mode=='walk':threshold=R['slow']/R['sprint']
    elif mode=='crouch':threshold=R['crouch']/R['sprint']
    amount=clamp((ratio-threshold)/(1-threshold),0,1)
    return w['move']*amount+(0 if p['grounded'] else w['air'])
def crouch_ratio(p):return clamp((R['height']-p.get('height',R['height']))/(R['height']-R['crouchHeight']),0,1)
def dispersion(w,p,ads,bloom=0):
    return ((w['spread']*R['adsAccuracy'].get(w['kind'],R['adsAccuracy']['default']) if ads else w['spread'])+movement_penalty(w,p,ads)+bloom)*(1-(1-R['crouchAccuracy'])*crouch_ratio(p))

def move(p,a,m,speed):
    for k,v in movement_state().items():p.setdefault(k,v)
    recover(p,m)
    p['tagLeft']=max(0,p['tagLeft']-DT);p['landLeft']=max(0,p['landLeft']-DT);p['crouchFatigue']=max(0,p['crouchFatigue']-DT*R['crouchRecovery'])
    crouching=bool(a.get('crouch'))
    if crouching and not p['crouchHeld']:p['crouchFatigue']=min(1,p['crouchFatigue']+R['crouchFatigueAdd'])
    fatigue_factor=max(R['crouchFatigueFloor'],1-max(0,p['crouchFatigue']-R['crouchFatigueAdd']));p['crouchHeld']=crouching
    h=approach(p['height'],R['crouchHeight'] if crouching else R['height'],DT*R['crouchRate']*fatigue_factor)
    if p['grounded']:p['airTuck']=0
    if not p['grounded']:
        tuck=R['crouchTuck']*clamp((R['height']-h)/(R['height']-R['crouchHeight']),0,1);y=p['y']+tuck-p['airTuck']
        if y>=0 and not blocked(m,p['x'],p['z'],y,h):p.update(y=y,height=h,airTuck=tuck)
    elif h<=p['height'] or not blocked(m,p['x'],p['z'],p['y'],h):p['height']=h
    f=int(bool(a.get('forward')))-int(bool(a.get('back')));s=int(bool(a.get('right')))-int(bool(a.get('left')));length=math.hypot(f,s)
    if length:f/=length;s/=length
    walking=is_walking(a);p['moveMode']='crouch' if crouching else 'walk' if walking else 'run';maximum=R['sprint']*clamp(speed,R['minMobility'],R['maxMobility']);p['moveMax']=maximum
    landing=1-(1-R['landingMin'])*p['landStrength']*p['landLeft']/R['landingTime']
    speed=maximum*(R['crouch']/R['sprint'] if crouching else R['slow']/R['sprint'] if walking else 1)*tag_factor(p)*landing
    sn,cs=math.sin(p['yaw']),math.cos(p['yaw']);dx,dz=s*cs-f*sn,-f*cs-s*sn;vel=math.hypot(p['vx'],p['vz'])
    if p['grounded']:
        p['jumpStamina']=min(1,p['jumpStamina']+DT*R['jumpStaminaRecovery']);reversing=bool(length) and vel>EPS and (p['vx']*dx+p['vz']*dz)/vel<R['counterDot'];drop=R['friction']*max(vel,R['stopSpeed'])*DT;ratio=max(0,vel-drop)/vel if vel else 0
        p['vx']*=ratio;p['vz']*=ratio;vel=math.hypot(p['vx'],p['vz'])
        if length:
            if reversing:
                if vel>EPS:
                    brake=min(vel,R['counterAccel']*DT);p['vx']*=1-brake/vel;p['vz']*=1-brake/vel
                else:p['vx']=p['vz']=0
            else:
                ex,ez=dx*speed-p['vx'],dz*speed-p['vz'];n=math.hypot(ex,ez);gain=min(1,R['accel']*DT/n) if n else 0;p['vx']+=ex*gain;p['vz']+=ez*gain
        vel=math.hypot(p['vx'],p['vz'])
        if length and vel>speed and speed>0:
            cap=max(speed,vel-R['accel']*DT);p['vx']*=cap/vel;p['vz']*=cap/vel
    else:
        if p['tagLeft']>0 and vel>maximum*tag_factor(p) and vel<=maximum*R['airSpeedCap']:
            cap=max(maximum*tag_factor(p),vel-R['tagAirBrake']*DT);p['vx']*=cap/vel;p['vz']*=cap/vel;vel=cap
        if length:
            dot=p['vx']*dx+p['vz']*dz;add=min(max(0,maximum*R['airWishCap']-dot),(abs(s)*R['airAccel']+abs(f)*R['airForwardAccel'])*DT);cap=max(vel,maximum*R['airSpeedCap']*tag_factor(p));p['vx']+=dx*add;p['vz']+=dz*add;n=math.hypot(p['vx'],p['vz'])
            if n>cap:p['vx']*=cap/n;p['vz']*=cap/n
    p['coyote']=R['coyote'] if p['grounded'] else max(0,p['coyote']-DT)
    if a.get('jump') and p['coyote']>0:
        p.update(vy=R['jump']*(R['jumpMin']+(1-R['jumpMin'])*p['jumpStamina']),grounded=False,coyote=0);p['jumpStamina']=max(0,p['jumpStamina']-R['jumpStaminaCost'])
    for axis in ('x','z'):
        x=p['x']+(p['vx']*DT if axis=='x' else 0);z=p['z']+(p['vz']*DT if axis=='z' else 0);y=p['y']
        if p['grounded']:
            fl=floor(m,x,z,y+R['step'])
            if fl>=y-R['step']:y=fl
        if not blocked(m,x,z,y,p['height']):p.update(x=x,z=z,y=y)
        else:p['v'+axis]=0
    old=p['y'];was_grounded=p['grounded'];p['vy']-=R['gravity']*DT;nxt=old+p['vy']*DT;p['grounded']=False
    if p['vy']<=0:
        fl=floor(m,p['x'],p['z'],old+R['groundProbe'])
        if nxt<=fl+EPS:
            nxt=fl
            if not was_grounded and -p['vy']>R['landingSoundMin']:
                p['landStrength']=clamp(-p['vy']/R['jump'],.15,1);p['landLeft']=R['landingTime'];gain=1-(1-R['landingMin'])*p['landStrength'];p['vx']*=gain;p['vz']*=gain
            p.update(vy=0,grounded=True,airTuck=0)
    else:
        for b in nearby(m,'blocks',p['x'],p['z']):
            if overlap(p['x'],p['z'],b) and old+p['height']<=b['y']+EPS and nxt+p['height']>=b['y']:nxt=min(nxt,b['y']-p['height']);p['vy']=0
    p['y']=max(0,nxt);recover(p,m)
ROCKET_RADIUS=.0495
def clip(o,d,planes,limit,radius=0,span=False):
    lo,hi,norm,exitnorm=0,limit,None,None
    for n,c in planes:
        q=c+(radius*math.hypot(*n) if radius else 0)-(n[0]*o[0]+n[1]*o[1]+n[2]*o[2]);v=n[0]*d[0]+n[1]*d[1]+n[2]*d[2]
        if abs(v)<1e-10:
            if q< -1e-8:return None
            continue
        t=q/v
        if v>0:
            if t<hi:hi=t;exitnorm=n
        elif t>=lo-1e-8:lo=max(lo,t);norm=n
        if lo>hi+1e-8:return None
    if lo>limit+1e-8 or hi<0:return None
    n=norm or [-v for v in d];l=math.hypot(*n) or 1
    return (min(lo,limit),[v/l for v in n],hi,[v/(math.hypot(*exitnorm) or 1) for v in exitnorm] if exitnorm else list(d)) if span else (min(lo,limit),[v/l for v in n])
def boxplanes(x,y,z,w,h,d):return [([1,0,0],x+w/2),([-1,0,0],-x+w/2),([0,1,0],y+h/2),([0,-1,0],-y+h/2),([0,0,1],z+d/2),([0,0,-1],-z+d/2)]
@lru_cache(maxsize=16)
def world(id):
    m=json.loads((DATA.parent.parent/'public/js/world'/ ((MAPS.get(id) or LEGACY_MAPS[id])+'.json')).read_text(encoding='utf-8'));m['solids']=[boxplanes(b['x'],b['y']+b['h']/2,b['z'],b['w'],b['h'],b['d']) for b in m['blocks']]
    for r in m['ramps']:
        sl=(r['h1']-r['h0'])/(r['z1']-r['z0']);m['solids'].append([([1,0,0],r['x']+r['w']/2),([-1,0,0],-r['x']+r['w']/2),([0,0,1],r['z1']),([0,0,-1],-r['z0']),([0,-1,0],0),([0,1,-sl],r['h0']-sl*r['z0'])])
    m['solidBounds']=[(b['x']-b['w']/2,b['x']+b['w']/2,b['y'],b['y']+b['h'],b['z']-b['d']/2,b['z']+b['d']/2) for b in m['blocks']]+[(r['x']-r['w']/2,r['x']+r['w']/2,0,max(r['h0'],r['h1']),r['z0'],r['z1']) for r in m['ramps']]
    return index_static_map(m)
@lru_cache(maxsize=16)
def navigation(id):return json.loads((DATA/(id+'.json')).read_text(encoding='utf-8'))
def nav_surface(m,x,z,reference):
    radius=R['radius']+.07
    if abs(x)>m['width']/2-.5-radius or abs(z)>m['depth']/2-.5-radius:return None
    heights=[0]
    blocks=nearby(m,'blocks',x,z)
    for b in blocks:
        if not b.get('overhead') and (b.get('walkable') or b['y']+b['h']<=2.5) and abs(x-b['x'])<=b['w']/2 and abs(z-b['z'])<=b['d']/2:heights.append(b['y']+b['h'])
    for r in nearby(m,'ramps',x,z):
        if abs(x-r['x'])<=r['w']/2-radius and (h:=ramp_support(r,x,z)) is not None:heights.append(h)
    best=None;delta=math.inf
    for y in sorted(set(heights)):
        if blocked(m,x,z,y,R['height']) or any(abs(x-b['x'])<b['w']/2+radius and abs(z-b['z'])<b['d']/2+radius and y<b['y']+b['h']-.015 and y+R['height']>b['y']+.015 for b in blocks):continue
        if abs(y-reference)<delta:best=y;delta=abs(y-reference)
    return best
def nav_traversable(m,a,b):
    n=max(1,math.ceil(dist(a,b)/.18));prev=a['y']
    for i in range(1,n+1):
        t=i/n;y=nav_surface(m,a['x']+(b['x']-a['x'])*t,a['z']+(b['z']-a['z'])*t,prev)
        if y is None or abs(y-prev)>R['step']+.001:return False
        prev=y
    return abs(prev-b['y'])<.08
def physical_connector(m,a,b):
    if a.get('grounded') is False or dist(a,b)>3 or blocked(m,a['x'],a['z'],a['y'],R['height']):return False
    n=max(1,math.ceil(dist(a,b)/.12));y=a['y']
    for i in range(1,n+1):
        t=i/n;x=a['x']+(b['x']-a['x'])*t;z=a['z']+(b['z']-a['z'])*t;fl=floor(m,x,z,y+R['step'])
        if abs(fl-y)>R['step']+EPS or blocked(m,x,z,fl,R['height']):return False
        y=fl
    return abs(y-b['y'])<.08
@lru_cache(maxsize=16)
def tactical_navigation(id):
    m=world(id);return TacticalNavigation(navigation(id),lambda a,b:nav_traversable(m,a,b),lambda a,b:physical_connector(m,a,b))
def part_pose(p,height):
    c=clamp((R['height']-height)/(R['height']-R['crouchHeight']),0,1);scale=1-(R['height']-R['crouchHeight'])/R['height']*c
    if p['zone']=='head':return p['y']-(R['height']-R['crouchHeight'])*c,p['h']
    if p['zone'] in ('torso','arm'):return p['y']-(R['height']-R['crouchHeight'])*(.56/.60)*c,p['h']
    return p['y']*scale,p['h']*scale

def floor_kind(m,x,z):
    for b in m.get('floorZones',[]):
        if abs(x-b['x'])<=b['w']/2 and abs(z-b['z'])<=b['d']/2:return b['material']
    return m.get('floorMaterial',{'desert':'sand','arctic':'snow','neon':'asphalt','modern':'stone'}.get(m.get('theme'),'floor'))
def cast(m,actors,o,d,limit,radius=0):
    hit={'distance':limit,'world':False,'target':None,'normal':None,'part':None}
    # Conservative ray-segment AABB rejection avoids testing roof volumes for ground combat.
    bounds=m.get('solidBounds');end=[o[i]+d[i]*limit for i in range(3)];x,X=sorted((o[0],end[0]));y,Y=sorted((o[1],end[1]));z,Z=sorted((o[2],end[2]));eps=1e-7+radius
    for j,planes in enumerate(m['solids']):
        if bounds:
            l,h,b,t,f,k=bounds[j]
            if Y<b-eps or y>t+eps or X<l-eps or x>h+eps or Z<f-eps or z>k+eps:continue
        v=clip(o,d,planes,hit['distance'],radius)
        if v:hit.update(distance=v[0],normal=v[1],world=True,material=m['blocks'][j].get('material','concrete') if j<len(m.get('blocks',[])) else m['ramps'][j-len(m.get('blocks',[]))].get('material','deck') if m.get('ramps') else 'concrete')
    if d[1]<-1e-10 and max(0,(radius-o[1])/d[1])<=hit['distance']:hit.update(distance=max(0,(radius-o[1])/d[1]),normal=[0,1,0],world=True,material=floor_kind(m,o[0]+d[0]*max(0,(radius-o[1])/d[1]),o[2]+d[2]*max(0,(radius-o[1])/d[1])))
    for a in actors:
        if a['hp']<=0:continue
        c,s=math.cos(a['yaw']),math.sin(a['yaw']);x,z=o[0]-a['x'],o[2]-a['z'];lo=[c*x-s*z,o[1]-a['y'],s*x+c*z];ld=[c*d[0]-s*d[2],d[1],s*d[0]+c*d[2]];scale=a['height']/R['height']
        for p in PARTS:
            py,ph=part_pose(p,a['height']);v=clip(lo,ld,boxplanes(p['x'],py,p['z'],p['w'],ph,p['d']),hit['distance'],radius)
            if v and (v[0]<hit['distance'] or (radius and not hit['world'] and not hit['target'] and v[0]==hit['distance'])):hit.update(distance=v[0],target=a,part=p,world=False,normal=None,material=None)
    hit['point']=[o[i]+d[i]*hit['distance']-(hit['normal'][i]*radius if hit['world'] and hit['normal'] else 0) for i in range(3)];return hit
def cast_shot(m,actors,o,d,w):
    """Fictional gameplay penetration using the same convex intervals as the client."""
    power=PEN['classes'].get(w.get('penetration'),0);first=cast(m,actors,o,d,w['range'])
    if not power or not first['world']:return first
    end=cast({**m,'solids':[],'solidBounds':[]},actors,o,d,w['range']);spans=[]
    blocks=m.get('blocks',[]);ramps=m.get('ramps',[])
    for j,planes in enumerate(m['solids']):
        h=clip(o,d,planes,math.inf,span=True)
        if not h or h[0]>end['distance']+1e-8:continue
        b=blocks[j] if j<len(blocks) else ramps[j-len(blocks)] if j-len(blocks)<len(ramps) else None
        mat=b.get('material','deck' if j>=len(blocks) else 'concrete') if b else 'concrete'
        hard=b is None or b.get('penetrationBlocked') is True or b.get('id') in ('north','south','west','east')
        if hard or h[2]-h[0]>1e-8:spans.append((h,mat,hard))
    spans.sort(key=lambda s:(s[0][0],-int(s[2]),-s[0][2]))
    penetrations=[];remaining=power;cursor=0
    def point(t):return [o[i]+d[i]*t for i in range(3)]
    for (lo,n,hi,exitn),mat,hard in spans:
        if hi<=cursor+1e-8 and not hard:continue
        entry=max(cursor,lo);cost=PEN['entry']+(hi-entry)*PEN['materials'].get(mat,PEN['defaultResistance'])
        if hard or hi>=end['distance']-1e-8 or len(penetrations)>=PEN['maxSurfaces'] or (remaining-cost)/power<PEN['minFactor']:
            return dict(distance=entry,target=None,part=None,world=True,normal=n,material=mat,point=point(entry),penetrations=penetrations,penetrationFactor=remaining/power)
        remaining-=cost;cursor=hi;penetrations.append(dict(entry=point(entry),exit=point(cursor),normal=n,exitNormal=exitn,material=mat))
    return {**end,'penetrations':penetrations,'penetrationFactor':remaining/power}
def shot_damage(w,h):
    start=w.get('falloffStart',w['range']*.35);t=clamp((h['distance']-start)/(w['range']-start),0,1);fall=1-(1-w['falloff'])*t
    if w['kind']=='knife':return w['damage']
    if w['kind']=='shotgun':amount=w['damage']*min(1.65,h['part']['mult'])*(w['falloff']+(1-w['falloff'])*(1-t)**2.8)
    else:amount=w['damage']*h['part']['mult']*fall
    return math.floor(amount*h.get('penetrationFactor',1)+.5)
def visible(m,o,p):
    d=[p[i]-o[i] for i in range(3)];l=math.hypot(*d)
    return l<.001 or not cast(m,[],o,[v/l for v in d],max(0,l-.002))['world']
def ai_visible(m,o,p):
    """AI-only boolean query; same convex tests, no impact/material construction."""
    dx,dy,dz=p[0]-o[0],p[1]-o[1],p[2]-o[2];length=math.hypot(dx,dy,dz)
    if length<.001:return True
    d=(dx/length,dy/length,dz/length);limit=max(0,length-.002)
    if d[1]<-1e-10 and max(0,-o[1]/d[1])<=limit:return False
    ex,ey,ez=o[0]+d[0]*limit,o[1]+d[1]*limit,o[2]+d[2]*limit
    x,X=min(o[0],ex),max(o[0],ex);y,Y=min(o[1],ey),max(o[1],ey);z,Z=min(o[2],ez),max(o[2],ez)
    bounds=m.get('solidBounds');eps=1e-7
    for j,planes in enumerate(m['solids']):
        if bounds:
            l,h,b,t,f,k=bounds[j]
            if Y<b-eps or y>t+eps or X<l-eps or x>h+eps or Z<f-eps or z>k+eps:continue
        if clip(o,d,planes,limit):return False
    return True
def splash(m,hit,a,w):
    if hit['target'] is a:return w['damage']
    n=hit['normal'] or [0,0,0];o=[hit['point'][i]+n[i]*.025 for i in range(3)];best=0;scale=a['height']/R['height'];c,s=math.cos(a['yaw']),math.sin(a['yaw']);dx,dz=o[0]-a['x'],o[2]-a['z'];local=[c*dx-s*dz,o[1]-a['y'],s*dx+c*dz]
    for p in PARTS:
        py,ph=part_pose(p,a['height']);mid=[p['x'],py,p['z']];half=[p['w']/2,ph/2,p['d']/2];closest=[clamp(local[i],mid[i]-half[i]+.015,mid[i]+half[i]-.015) for i in range(3)]
        for x,y,z in (mid,closest):
            pt=[a['x']+c*x+s*z,a['y']+y,a['z']-s*x+c*z];d=math.dist(pt,o)
            if d<w['blast'] and visible(m,o,pt):best=max(best,round(w['damage']*w.get('splashScale',.86)*(1-d/w['blast'])))
    return best
def direction(y,p,spread=0):
    a=random.random()*math.tau;r=math.sqrt(random.random())*spread;y+=math.cos(a)*r;p+=math.sin(a)*r
    return [-math.sin(y)*math.cos(p),math.sin(p),-math.cos(y)*math.cos(p)]
def draw(i):return {'knife':.20,'pistol':.19,'smg':.22,'shotgun':.27,'sniper':.30,'lmg':.34,'launcher':.34,'rifle':.24}[W[i]['kind']]
class Match:
    def __init__(self,settings,members,prepare=0):
        self.prepare=prepare;self.settings=settings;self.map=world(settings['map']);self.nav=navigation(settings['map']);self.tactical=tactical_navigation(settings['map']);self.actors={};self.events=[];self.rockets=[];self.tick=0;self.left=settings['seconds'];self.ended=False;self.winner=None;self.scores={'blue':0,'red':0};self.restart=12;self.eventid=0;self.deathSpots=[];self.aiScans=AI['maxServerScans'];self.aiPlans=2
        for m in members:self.add(m)
        counts={t:sum(a['team']==t for a in self.actors.values()) for t in ('blue','red')}
        for i in range(settings['bots']):
            if len(self.actors)>=settings['maxPlayers']:break
            team=min(counts,key=counts.get) if settings['mode']=='tdm' else None
            if team:counts[team]+=1
            self.add({'id':f'bot-{i}','nick':f'BOT {i+1:02}','team':team,'kit':KITS[i%len(KITS)],'bot':True})
    def add(self,m):
        a=dict(id=m['id'],nick=m['nick'],team=m.get('team'),kit=list(m.get('kit',[0,1])),vest=m.get('vest',0),bot=m.get('bot',False),ping=0,color=next(i for i in range(9) if i not in [v['color'] for v in self.actors.values()]),kills=0,deaths=0,assists=0,damageDone=0,streak=0,bestStreak=0,multi=0,lastKill=-999,shots=0,hits=0,ack=0,queue=deque(maxlen=8),connected=True,gen=0,auto=True)
        self.spawn(a);self.actors[a['id']]=a
    def spawn(self,a):
        if a.get('nextKit'):a['kit']=a.pop('nextKit');a['vest']=a.pop('nextVest',a['vest'])
        if a['bot'] and a['gen']>0:a['kit']=list(KITS[(a['color']+a['gen']*3)%len(KITS)])
        if a['bot']:a['vest']=min(2,8-sum(W[i]['cost'] for i in a['kit']))
        equip_armor(a,a['vest']);used=[p for p in self.actors.values() if p is not a and p['hp']>0];enemies=[p for p in used if not a['team'] or a['team']!=p['team']];sp=[s for s in (self.map.get('tdmSpawns',self.map['spawns']) if a['team'] else self.map['spawns']) if not a['team'] or s['team']==a['team']]
        history=a.get('spawnHistory',[])
        def clearance(s):return min((dist(s,p) for p in used),default=100)
        def enemy_distance(s):return min((dist(s,p) for p in enemies),default=100)
        safe=[s for s in sp if clearance(s)>=8 and enemy_distance(s)>=12];free=[s for s in sp if clearance(s)>=3];pool=safe or free or [s for s in sp if clearance(s)>=max(map(clearance,sp))-.01]
        def score(s):return min(32,enemy_distance(s))+min(18,clearance(s))-24*any(dist(s,p)<32 and visible(self.map,eye(p),[s['x'],s['y']+1.5,s['z']]) for p in enemies)-10*sum(dist(s,p)<7 for p in self.deathSpots if self.tick-p['tick']<300)
        ranked=sorted(pool,key=score,reverse=True);top=score(ranked[0]);good=[s for s in ranked if score(s)>=top-5];fresh=[s for s in good if not any(dist(s,p)<.1 for p in history)];s=random.choice((fresh or good)[:4]);
        if not a['team'] and clearance(s)<3:
            alternatives=[self.nav['nodes'][i] for i in self.nav['walkable'] if self.nav['nodes'][i]['y']==0 and (not a['team'] or (self.nav['nodes'][i]['z']<0 if a['team']=='blue' else self.nav['nodes'][i]['z']>0)) and clearance(self.nav['nodes'][i])>=3]
            if alternatives:
                n=max(alternatives,key=clearance);s={**s,'x':n['x'],'y':n['y'],'z':n['z']}
        a['spawnHistory']=[s,*history][:3]
        a.update(x=s['x'],y=s['y'],z=s['z'],yaw=s.get('yaw',0),pitch=0,vx=0,vy=0,vz=0,height=R['height'],grounded=True,coyote=R['coyote'],hp=100,protect=2,respawn=0,weapon=a['kit'][0],slots=[dict(ammo=w['mag'],reserve=w['reserve'],cooldown=0) for w in W],drawLeft=draw(a['kit'][0]),reloadLeft=0,reloadTotal=0,recoil=0,attackAge=10,attackVariant=0,bloom=0,buffer=0,held=0,chain=0,contrib={},gen=a['gen']+1,think=0,path=[],reaction=0,target=None,brain='PATROL',lastKnown=None,memory=0,coverLeft=0,coverCooldown=0,step=0,audioFall=0,audioLandCooldown=0,stepCooldown=0,stepMode=None)
        a.update(movement_state());a['queue'].clear()
        if a['bot']:a.update(role=role_for(a['color']),adaptation=new_adaptation(),adaptWait=0,adaptDistance=1,adaptCover=0,combatState=new_combat(),radioWait=0,radioGoal=None,radioReceived=0,aimHead=False,weaponThink=0,scan=a['color']%3*TICK,think=a['color']*.023,observed=None,observedGen=None,pendingTarget=None,pendingGen=None,memoryTotal=0,stimulus=None,arrived=False,heldState=0,planWait=0,threats=0,aiGoal=None,seen=False,navProgress=dict(id=-1,elapsed=0,best=math.inf),navAvoid=None,navAvoidLeft=0,navRecoveries=0,navExpansions=0,navCover=None,navRecent=[],navShortcut=0,navDestination=None,navMoveWait=0,navMoveOK=True)
    def emit(self,kind,**data):
        self.eventid+=1;self.events.append(dict(type=kind,eventId=self.eventid,**data))
        if kind in ('shot','launch','step','land','reload','impact'):
            source=self.actors.get(data.get('actor'))
            if source is None:return
            if kind=='impact':
                if not any(w['id']==data.get('weapon') and w.get('blast') for w in W):return
                kind='explosion'
            if kind=='step' and data.get('mode')=='crouch':kind='crouch'
            if kind=='shot' and data.get('weapon')==W[KNIFE]['id']:kind='melee'
            self.hear(kind,data.get('origin',eye(source)),source,data.get('strength',1))
    def hear(self,kind,origin,source,strength=1):
        profile=AI['difficulty'][self.settings['difficulty']];reach=hearing_range(kind,profile,False,strength)
        if reach<=0:return
        blocked_reach=reach*AI['occludedHearing']
        for b in self.actors.values():
            if not b['bot'] or b is source or b['team'] and b['team']==source['team'] or b['hp']<=0 or b['seen']:continue
            d=math.dist([b['x'],b['y']+1.2,b['z']],origin)
            if d>=reach:continue
            if d>=blocked_reach and not ai_visible(self.map,eye(b),origin):continue
            duration=profile['memory']*.72
            if b['memory']>duration and b['stimulus']=='vision':continue
            b.update(lastKnown=sound_position([origin[0],origin[1] if kind=='explosion' else source['y'],origin[2]]),memory=duration,memoryTotal=duration,stimulus=kind,arrived=False)

    def hurt(self,a,b,n,w,selfhit=False,wallbang=False):
        if b['hp']<=0 or b['protect']>0 or n<=0 or (not selfhit and a['team'] and a['team']==b['team']):return 0
        old=b['hp']+b['armor'];damage=max(1,math.floor(n+.5));shield=min(b['armor'],damage);b['armor']-=shield;
        if shield>0 and b['armor']==0:self.emit('armor.break',actor=a['id'],target=b['id'],weapon=w['id'])
        b['hp']=max(0,b['hp']-(damage-shield));b['quiet']=0;a['quiet']=0
        if b['hp']>0 and a is not b:apply_tag(b,w)
        self.emit('hurt',actor=a['id'],target=b['id'],origin=[b['x'],b['y']+b['height']*.65,b['z']],health=max(0,old-b['hp']-b['armor']-shield),shield=shield,armorBreak=shield>0 and b['armor']==0,killed=b['hp']==0)
        if a is not b:self.emit('damage.direction',actor=a['id'],target=b['id'],origin=[a['x'],a['y'],a['z']])
        if a is not b:
            dealt=old-b['hp']-b['armor'];a['damageDone']+=dealt;prior,at=b['contrib'].get(a['id'],(0,-1000));b['contrib'][a['id']]=(dealt+(prior if self.tick-at<=240 else 0),self.tick)
        if a is not b and b['bot']:b['scan']=min(b['scan'],0) # damage triggers re-evaluation, not omniscience
        if not b['hp']:
            self.deathSpots.append(dict(x=b['x'],z=b['z'],tick=self.tick));self.deathSpots=self.deathSpots[-24:];b['deaths']+=1;b['streak']=0;b['multi']=0;b['lastKill']=-999;b['respawn']=2.0;b['queue'].clear()
            if a is not b:
                a['kills']+=1;a['multi']=a['multi']+1 if self.tick-a['lastKill']<=90 else 1;a['lastKill']=self.tick;a['streak']+=1;a['bestStreak']=max(a['bestStreak'],a['streak'])
                if a['team']:
                    for id,(damage,at) in b['contrib'].items():
                        helper=self.actors.get(id)
                        if helper is not None and helper is not a and helper['team']==a['team'] and damage>=20 and self.tick-at<=240:helper['assists']+=1
                if a['hp']>0:
                    for i,s in enumerate(a['slots']):s.update(ammo=W[i]['mag'],reserve=W[i]['reserve'])
                    a.update(reloadLeft=0)
                if a['team']:self.scores[a['team']]+=1
            self.emit('kill',actor=a['id'],target=b['id'],weapon=w['id'],origin=[b['x'],b['y'],b['z']],selfhit=selfhit,wallbang=wallbang,multi=a['multi'],streak=a['streak'])
        return old-b['hp']-b['armor']
    def select(self,a,i):
        if i in a['kit']+[KNIFE] and i!=a['weapon']:a.update(weapon=i,drawLeft=draw(i),reloadLeft=0,bloom=0,buffer=0,held=0,chain=0,attackAge=10);self.emit('equip',actor=a['id'],weapon=W[i]['id'])
    def combat(self,a,cmd,dt=DT):
        for j,s in enumerate(a['slots']):s['cooldown']=max(-dt if j==a['weapon'] and W[j]['kind']=='lmg' and cmd.get('fire') else 0,s['cooldown']-dt)
        a['drawLeft']=max(0,a['drawLeft']-dt);a['attackAge']+=dt;a['recoil']*=math.exp(-15*dt);a['bloom']=max(0,a['bloom']-.05*dt);a['buffer']=max(0,a['buffer']-dt)
        if cmd.get('select') in (0,1,2,3):
            i=cmd['select'];self.select(a,KNIFE if i>=2 else a['kit'][i] if i<len(a['kit']) else -1)
        if cmd.get('cycle') in (-1,1):
            eq=a['kit']+[KNIFE];self.select(a,eq[(eq.index(a['weapon'])+cmd['cycle'])%len(eq)])
        i=a['weapon'];w=W[i];s=a['slots'][i];a['chain']=a['chain'] if cmd.get('fire') else 0;a['held']=a['held']+dt if cmd.get('fire') and not a['reloadLeft'] and not a['drawLeft'] else max(0,a['held']-dt*3)
        if a['reloadLeft']>0 and w.get('reloadPerShell'):
            before=a['reloadLeft'];end=w['reloadEnd'];per=w['reloadPerShell']
            if before>end+1e-8 and s['ammo']>0 and (cmd.get('press') or cmd.get('fire')) and not cmd.get('reload'):
                a['reloadLeft']=end;a['buffer']=end+.11;self.emit('reload-stage',actor=a['id'],weapon=w['id'],stage=3)
            else:
                a['reloadLeft']=max(0,before-dt)
                if before>a['reloadTotal']-w['reloadStart']+1e-8 and a['reloadLeft']<=a['reloadTotal']-w['reloadStart']+1e-8:self.emit('reload-stage',actor=a['id'],weapon=w['id'],stage=1)
                missing=min(w['mag']-s['ammo'],s['reserve']);threshold=end+(missing-1)*per
                if missing>0 and before>threshold+1e-8 and a['reloadLeft']<=threshold+1e-8 and before>end+1e-8:
                    s['ammo']+=1;s['reserve']-=1;self.emit('reload-stage',actor=a['id'],weapon=w['id'],stage=2)
                    if min(w['mag']-s['ammo'],s['reserve'])==0:self.emit('reload-stage',actor=a['id'],weapon=w['id'],stage=3)
                if not a['reloadLeft']:self.emit('loaded',actor=a['id'],weapon=w['id'])
        elif a['reloadLeft']>0:
            before=a['reloadLeft'];a['reloadLeft']=max(0,before-dt)
            for stage,at in enumerate((.28,.68,.88),1):
                if before>w['reload']*(1-at)>=a['reloadLeft']:self.emit('reload-stage',actor=a['id'],weapon=w['id'],stage=stage)
            if not a['reloadLeft']:
                n=min(w['mag']-s['ammo'],s['reserve']);s['ammo']+=n;s['reserve']-=n;self.emit('loaded',actor=a['id'],weapon=w['id'])
        if (cmd.get('reload') or a['auto'] and not s['ammo'] and s['cooldown']<=0) and not a['reloadLeft'] and not a['drawLeft'] and s['reserve'] and s['ammo']<w['mag']:
            a['reloadLeft']=a['reloadTotal']=w['reloadStart']+min(w['mag']-s['ammo'],s['reserve'])*w['reloadPerShell']+w['reloadEnd'] if w.get('reloadPerShell') else w['reload'];a['buffer']=0;self.emit('reload',actor=a['id'],weapon=w['id'])
        if not w['auto'] and cmd.get('press') and 0<s['cooldown']<=.10 and not a['reloadLeft'] and not a['drawLeft']:a['buffer']=.11
        if a['reloadLeft'] or a['drawLeft'] or s['cooldown']>1e-8 or not (cmd.get('fire') or cmd.get('press') if w['auto'] else cmd.get('press') or a['buffer']>0):return
        a['buffer']=0
        if i!=KNIFE and not s['ammo']:s['cooldown']=.24;self.emit('empty',actor=a['id'],weapon=w['id']);return
        shot_yaw=a['yaw'];shot_pitch_angle=a['pitch']
        if a['bot'] and 'aiYaw' in cmd:
            shot_yaw+=cmd['aiYaw'];shot_pitch_angle=clamp(shot_pitch_angle+cmd['aiPitch'],-1.48,1.48)
            if a['team']:
                friends=[p for p in self.actors.values() if p is not a and p['team']==a['team'] and p['hp']>0 and p['connected']]
                if cast(self.map,friends,eye(a),direction(shot_yaw,shot_pitch_angle),min(w['range'],cmd['aiDistance']+1))['target']:return
                if w.get('blast') and a['observed'] and any(dist(p,a['observed'])<w['blast'] for p in friends):return
            record_shot(a['combatState'],w,a['role'],cmd['aiPause'])
        if i!=KNIFE:s['ammo']-=1
        a['shots']+=1;a['chain']+=1;s['cooldown']=(min(0,s['cooldown']) if w['kind']=='lmg' else 0)+interval(w,a['held'],cmd.get('ads',False));a.update(protect=0,attackAge=0,attackVariant=1-a['attackVariant'],recoil=min(1,a['recoil']+.6));ads=cmd.get('ads',False);spread=dispersion(w,a,ads,a['bloom'])*steady(w,a['held']);a['bloom']=0 if w['kind']=='lmg' else min(.065,a['bloom']+w['kick']*.26);o=eye(a);d=direction(shot_yaw,shot_pitch_angle,0 if w['kind']=='shotgun' else movement_penalty(w,a,ads) if w.get('blast') else spread);targets=[p for p in self.actors.values() if p is not a]
        if w.get('blast'):
            rid=f'{a["id"]}-{self.eventid+1}';self.rockets.append(dict(id=rid,actor=a,pos=o,d=d,remaining=w['range'],weapon=w));self.emit('launch',actor=a['id'],inputSeq=a['ack'],actorGen=a['gen'],weapon=w['id'],origin=o,direction=d,projectileId=rid);return
        total=0;h=cast_shot(self.map,targets,o,d,w);rep=h
        if i==KNIFE and not h['target']:
            for offset in (-.14,.14,-.26,.26):
                candidate=cast(self.map,targets,o,direction(shot_yaw+offset,shot_pitch_angle),w['range'])
                if candidate['target'] and (not h['target'] or candidate['distance']<h['distance']):h=candidate
            rep=h
        rays=[(d,h)]
        if w['kind']=='shotgun':
            for k in range(8):
                ang=k*math.pi/4;r=spread*(.78 if k%2 else 1);v=direction(shot_yaw+math.cos(ang)*r,shot_pitch_angle+math.sin(ang)*r);rays.append((v,cast_shot(self.map,targets,o,v,w)))
        groups={}
        for _,h in rays:
            if h['target']:
                amount=shot_damage(w,h);key=h['target']['id'];g=groups.setdefault(key,[0,h,False]);g[0]+=amount;g[2]=g[2] or bool(h.get('penetrations')) and amount>0
                if h['part']['zone']=='head':g[1]=h
        eliminated=[];confirmed=[];head=False;head_kill=False;wallbang_kill=False
        for amount,h,wallbang in groups.values():
            victim=h['target'];got=self.hurt(a,victim,amount,w,wallbang=wallbang);total+=got
            if got:
                rep=h;confirmed.append([v+(o[i]-v)*.035/max(.035,h['distance']) for i,v in enumerate(h['point'])]);head=head or (i!=KNIFE and h['part']['zone']=='head')
                if victim['hp']==0:
                    wallbang_kill=wallbang_kill or wallbang;eliminated.append(victim['nick']);head_kill=head_kill or (i!=KNIFE and h['part']['zone']=='head')
        if total:a['hits']+=1
        extra={'pelletHits':[dict(direction=v,hit=self.wirehit(h)) for v,h in rays]} if w['kind']=='shotgun' else {}
        self.emit('shot',actor=a['id'],inputSeq=a['ack'],actorGen=a['gen'],weapon=w['id'],origin=o,direction=d,hit=self.wirehit(rep),damage=total,confirmedKind='kill' if eliminated else ('head' if head else 'body') if total else None,eliminated=eliminated,headKill=head_kill,wallbangKill=wallbang_kill,multi=a['multi'],streak=a['streak'],confirmedImpacts=confirmed,**extra)
    @staticmethod
    def wirehit(h):return {**h,'target':h['target']['id'] if h['target'] else None}
    def projectiles(self):
        for q in self.rockets[:]:
            a=q['actor'];w=q['weapon'];step=min(q['remaining'],w['projectileSpeed']*TICK);h=cast(self.map,[p for p in self.actors.values() if p is not a],q['pos'],q['d'],step,ROCKET_RADIUS);q['remaining']-=step
            if h['world'] or h['target'] or q['remaining']<=1e-6:
                total=0;eliminated=[];confirmed=[]
                for p in [a,*[b for b in self.actors.values() if b is not a]]:
                    if p['hp']>0:
                        amount=splash(self.map,h,p,w)*(.65 if p is a else 1);got=self.hurt(a,p,amount,w,p is a)
                        if got and p is not a:
                            total+=got;confirmed.append([p['x'],p['y']+p['height']*.60,p['z']])
                            if p['hp']==0:eliminated.append(p['nick'])
                        if got:knock(p,h['point'],amount,w)
                if total:a['hits']+=1
                self.emit('impact',actor=a['id'],weapon=w['id'],origin=q['pos'],direction=q['d'],projectileId=q['id'],hit=self.wirehit(h),damage=total,confirmedKind='kill' if eliminated else 'body' if total else None,eliminated=eliminated,multi=a['multi'],streak=a['streak'],confirmedImpacts=confirmed);self.rockets.remove(q)
            else:q['pos']=h['point']
    def traffic(self,a):
        return [o for o in self.actors.values() if o is not a and o['hp']>0 and (a['team'] and o['team']==a['team'] or dist(a,o)<1.25 and abs(o['y']-a['y'])<1)]
    def path(self,a,b,threat=None):
        return self.tactical.route(a,b,self.traffic(a),threat,a.get('navAvoid') if a.get('navAvoidLeft',0)>0 else None)
    def plan(self,a,b,threat=None):
        if b is None:return False
        a['aiGoal']={k:b[k] for k in ('x','y','z')};a['path']=self.path(a,b,threat);a['navDestination']=a['path'][-1] if a['path'] else None;a['navExpansions']=self.tactical.expansions;a['planWait']=AI['pathRetrySeconds'];return bool(a['path'])
    def cover(self,a,t):
        result=self.tactical.cover(a,t,self.traffic(a),lambda n,t:not ai_visible(self.map,[n['x'],n['y']+1.45,n['z']],eye(t)),a['brain']=='RETREAT',a['navAvoid'] if a['navAvoidLeft']>0 else None)
        a['navCover']=result[1] if result else None
        if result:self.plan(a,result[0],t)
        else:a.update(path=[],aiGoal=None,navDestination=None,planWait=AI['pathRetrySeconds'])
    def follow(self,a,shortcut=False):
        while a['path'] and reached(a,a['path'][0]):a['path'].pop(0)
        a['navShortcut']-=TICK
        if shortcut and a['navShortcut']<=0 and len(a['path'])>2:
            a['navShortcut']=AI['navigation']['shortcutSeconds'];first,second,n=a['path'][:3]
            if abs(a['y']-n['y'])<.05 and abs(first['y']-n['y'])<.05 and abs(second['y']-n['y'])<.05 and dist(a,n)<AI['navigation']['shortcutMax'] and nav_traversable(self.map,a,n):del a['path'][:2]
        return a['path'][0] if a['path'] else None
    def recover_route(self,a,n):
        a.update(navAvoid=n,navAvoidLeft=4,navRecoveries=a['navRecoveries']+1,path=[],aiGoal=None,navDestination=None,planWait=0,think=0)
    def ai(self,a):
        reaction,error,speed,_=DIFF[self.settings['difficulty']];profile=AI['difficulty'][self.settings['difficulty']]
        a['adaptWait']=max(0,a['adaptWait']-TICK);a['radioWait']=max(0,a['radioWait']-TICK);a['weaponThink']=max(0,a['weaponThink']-TICK);a['think']-=TICK;a['scan']-=TICK;a['reaction']-=TICK;a['memory']=max(0,a['memory']-TICK);a['coverCooldown']-=TICK;a['heldState']+=TICK;a['planWait']=max(0,a['planWait']-TICK);a['navAvoidLeft']=max(0,a['navAvoidLeft']-TICK);a['navMoveWait']=max(0,a['navMoveWait']-TICK)
        live=self.actors.get(a['target'])
        if a['target'] is not None and (live is None or live['hp']<=0 or live['protect']>0 or not live['connected'] or live['gen']!=a['observedGen']):
            a.update(target=None,observed=None,observedGen=None,pendingTarget=None,pendingGen=None,seen=False,scan=0,think=0);reset_combat(a['combatState'])
        if a['memory']<=0:a.update(lastKnown=None,stimulus=None,arrived=False)
        o=eye(a)
        def see(b):return b is not None and b is not a and b['hp']>0 and b['protect']<=0 and b['connected'] and (not a['team'] or a['team']!=b['team']) and dist(a,b)<profile['vision'] and in_view(a['yaw'],b['x']-a['x'],b['z']-a['z'],profile['fov']) and ai_visible(self.map,o,[b['x'],b['y']+b['height']*.66,b['z']])
        if a['scan']<=0 and self.aiScans>0:
            self.aiScans-=1;a['scan']=AI['scanSeconds'];ranked=[];t=None;a['threats']=0
            fx,fz=-math.sin(a['yaw']),-math.cos(a['yaw']);cone=math.cos(profile['fov']/2)
            for b in self.actors.values():
                if b is a or b['hp']<=0 or b['protect']>0 or not b['connected'] or a['team'] and a['team']==b['team']:continue
                dx,dz=b['x']-a['x'],b['z']-a['z'];d=math.hypot(dx,dz)
                if d>=profile['vision'] or fx*dx+fz*dz<d*cone:continue
                allies=sum(ally is not a and ally['bot'] and ally['team']==a['team'] and ally['hp']>0 and ally['target']==b['id'] for ally in self.actors.values()) if a['team'] else 0
                ranked.append((d-(4 if b['id']==a['target'] else 0)+2.2*allies,b))
            ranked.sort(key=lambda item:item[0])
            for _,b in ranked:
                if ai_visible(self.map,o,[b['x'],b['y']+b['height']*.66,b['z']]):
                    a['threats']+=1
                    if t is None:t=b
                    if a['threats']>=AI['maxKnownThreats']:break
            if t and t['id']!=a['target']:
                if a['pendingTarget']!=t['id'] or a['pendingGen']!=t['gen']:a.update(pendingTarget=t['id'],pendingGen=t['gen']);t=None
                else:a.update(pendingTarget=None,pendingGen=None)
            else:a.update(pendingTarget=None,pendingGen=None)
            if (t['id'] if t else None)!=a['target']:
                a['reaction']=reaction*random.uniform(.85,1.15);a['target']=t['id'] if t else None;a['think']=0;reset_combat(a['combatState']);a['aimHead']=random.random()<profile['head']
            if t:
                if a['adaptWait']<=0:
                    observe_encounter(a['adaptation'],dist(a,t),a['threats']);a['adaptWait']=AI['adaptation']['interval']
                a['observed']={k:t[k] for k in ('x','y','z','height')};a['observedGen']=t['gen'];a['lastKnown']=a['observed'];a['memory']=a['memoryTotal']=profile['memory'];a['stimulus']='vision';a['arrived']=False
                if a['team'] and a['radioWait']<=0:
                    a['radioWait']=AI['combat']['radioSeconds']
                    for ally in self.actors.values():
                        if ally['bot'] and accept_radio(ally,a['observed'],a):ally['radioReceived']+=1;ally['think']=0
            else:a.update(observed=None,observedGen=None)
        live=self.actors.get(a['target']);t=a['observed'];sight=t is not None and live is not None and live['hp']>0 and live['gen']==a['observedGen'] and live['protect']<=0 and live['connected'];a['seen']=sight
        if not sight:a['adaptation']['confidence']=max(0,a['adaptation']['confidence']-TICK/AI['adaptation']['decaySeconds'])
        if a['think']<=0 and self.aiPlans>0:
            self.aiPlans-=1;a['think']=AI['decisionSeconds']+a['color']*.006;old=a['brain']
            if sight and a['weaponThink']<=0 and not a['reloadLeft'] and not a['drawLeft']:
                d=dist(a,t);a['weaponThink']=random.uniform(.65,1)
                def weapon_score(i):
                    w=W[i];slot=a['slots'][i]
                    if i==KNIFE:return 5 if d<1.8 else -12
                    if not slot['ammo'] and not slot['reserve']:return -100
                    if d>w['range'] or w.get('blast') and d<5:return -90
                    return 8-abs(d-ideal_distance(w,a['role']))/(2 if w['kind']=='shotgun' else 5)+(1 if slot['ammo'] else -3)+(1.2 if i==a['weapon'] else 0)
                self.select(a,max(a['kit']+[KNIFE],key=weapon_score))
            w=W[a['weapon']];slot=a['slots'][a['weapon']];knife=w['kind']=='knife'
            a['adaptDistance'],a['adaptCover']=adaptation_bias(a['adaptation'],profile)
            state=dict(role=a['role'],riskAwareness=profile['riskAwareness'],adaptCover=a['adaptCover'],hp=a['hp'],armor=a['armor'],ammo=1 if knife else slot['ammo']/max(1,w['mag']),reserve=slot['reserve'],usable=knife or slot['ammo']>0,reloading=a['reloadLeft']>0,visible=sight,threats=a['threats'],memory=confidence(a['memory'],a['memoryTotal']),arrived=a['arrived'],retreatReady=a['coverCooldown']<=0)
            a['brain']=choose_action(state,old,a['heldState']);brain=a['brain']
            if brain!=old:
                a.update(heldState=0,path=[],aiGoal=None,navDestination=None,navCover=None,planWait=0);a['navProgress']['id']=-1
            if brain in ('COVER','RETREAT') and sight:
                if not a['path'] and a['planWait']<=0:
                    if not a['navDestination'] or not reached(a,a['navDestination']) or a['navCover'] is not True:self.cover(a,t)
                    if brain=='RETREAT':a['coverCooldown']=3
            elif brain=='INVESTIGATE' and a['lastKnown']:
                goal=a['radioGoal'] if a['stimulus']=='radio' else a['lastKnown']
                if not a['path'] and a['navDestination'] and reached(a,a['navDestination']) and a['aiGoal'] and dist(a['aiGoal'],goal)<=1.5:a['arrived']=True
                elif a['planWait']<=0 and (not a['path'] or not a['aiGoal'] or dist(a['aiGoal'],goal)>1.5):self.plan(a,goal)
            elif brain=='SEARCH' and a['lastKnown']:
                if not a['path'] and a['planWait']<=0:
                    p=a['lastKnown'];self.plan(a,dict(x=p['x']+random.uniform(-3,3),y=p['y'],z=p['z']+random.uniform(-3,3)))
            elif brain=='PATROL':
                if not a['path'] and a['planWait']<=0:
                    n=self.tactical.patrol(a,self.traffic(a),a['navRecent'],random.random)
                    if n and self.plan(a,n):a['navRecent']=(a['navRecent']+[n])[-AI['navigation']['recentGoals']:]
                    else:a['planWait']=AI['pathRetrySeconds']
            elif brain=='RELOAD':a['path']=[]
        cmd={};w=W[a['weapon']];path_node=None;cs=a['combatState'];cp=combat_profile(w);pause=profile['pause']
        if w['kind']!='knife' and not a['slots'][a['weapon']]['ammo'] and not a['slots'][a['weapon']]['reserve']:
            self.select(a,next((i for i in a['kit']+[KNIFE] if i!=a['weapon'] and (i==KNIFE or a['slots'][i]['ammo'] or a['slots'][i]['reserve'])),KNIFE));w=W[a['weapon']];cp=combat_profile(w)
        elif sight and w['kind']=='launcher' and dist(a,t)<5:
            alternative=next((i for i in a['kit'] if i!=a['weapon'] and (a['slots'][i]['ammo'] or a['slots'][i]['reserve'])),None)
            if alternative is not None:self.select(a,alternative);w=W[a['weapon']];cp=combat_profile(w)
        if sight and a['brain']=='ENGAGE':
            d=dist(a,t);yaw=math.atan2(a['x']-t['x'],a['z']-t['z']);pitch=math.atan2(t['y']+t['height']*(.92 if a['aimHead'] else .65)-o[1],max(.05,d));a['yaw']=aim_step(a['yaw'],yaw,profile['yawRate'],TICK);a['pitch']=aim_step(a['pitch'],pitch,profile['pitchRate'],TICK);ideal=ideal_distance(w,a['role'])*(1 if w['kind']=='knife' else a['adaptDistance']);cmd.update(forward=d>ideal+2,back=d<ideal-1.5 and a['weapon']!=KNIFE,left=math.sin(self.tick*.045+a['color'])>0 and a['weapon']!=KNIFE,right=math.sin(self.tick*.045+a['color'])<=0 and a['weapon']!=KNIFE,shift=True,crouch=w['kind'] in ('sniper','lmg') and d>12,ads=True)
            # Check proposed movement at 8 Hz; a blocked strafe/advance uses the graph, not a teleport.
            if a['navMoveWait']<=0:
                a['navMoveWait']=.125;f=int(cmd['forward'])-int(cmd['back']);side=int(cmd['right'])-int(cmd['left']);length=math.hypot(f,side) or 1
                dx=(side*math.cos(a['yaw'])-f*math.sin(a['yaw']))/length;dz=(-f*math.cos(a['yaw'])-side*math.sin(a['yaw']))/length
                n=dict(x=a['x']+dx*.75,y=a['y'],z=a['z']+dz*.75);y=nav_surface(self.map,n['x'],n['z'],a['y']);n['y']=y if y is not None else a['y'];a['navMoveOK']=y is not None and nav_traversable(self.map,a,n)
            if not a['navMoveOK']:
                if self.aiPlans>0 and a['planWait']<=0 and (not a['path'] or not a['aiGoal'] or dist(a['aiGoal'],t)>2):self.aiPlans-=1;self.plan(a,t)
                path_node=self.follow(a)
                cmd.update(forward=False,back=False,left=False,right=False)
                if path_node:
                    dx=path_node['x']-a['x'];dz=path_node['z']-a['z'];f=-dx*math.sin(a['yaw'])-dz*math.cos(a['yaw']);side=dx*math.cos(a['yaw'])-dz*math.sin(a['yaw']);n=math.hypot(f,side) or 1
                    cmd.update(forward=f/n>.38,back=f/n<-.38,right=side/n>.38,left=side/n<-.38)
            hold=cp[5] and a['reaction']<=0 and cs['rest']<=0 and d<=w['range'];stable=math.hypot(a['vx'],a['vz'])<=R['accuracyThreshold']*R['sprint']*mobility(w,True,a['vest'])
            if hold:
                cmd.update(forward=False,back=False,left=False,right=False)
                if not stable and a['grounded']:
                    f=a['vx']*math.sin(a['yaw'])+a['vz']*math.cos(a['yaw']);side=-a['vx']*math.cos(a['yaw'])+a['vz']*math.sin(a['yaw']);n=math.hypot(f,side) or 1
                    cmd.update(forward=f/n>.38,back=f/n<-.38,right=side/n>.38,left=side/n<-.38)
            ready=a['reaction']<=0 and d<=w['range'] and not(w.get('blast') and d<5) and not a['reloadLeft'] and not a['drawLeft']
            aligned=abs(math.atan2(math.sin(yaw-a['yaw']),math.cos(yaw-a['yaw'])))<cp[4] and abs(pitch-a['pitch'])<cp[4]
            trigger=update_combat(cs,w,a['role'],error,TICK,ready,aligned,random.random,profile)
            if trigger and (not cp[5] or stable) and a['slots'][a['weapon']]['cooldown']<=TICK and (a['weapon']==KNIFE or a['slots'][a['weapon']]['ammo']>0) and see(live):
                cmd.update(fire=True,press=True,aiYaw=cs['biasYaw'],aiPitch=shot_pitch(cs),aiDistance=d,aiPause=pause)

        else:
            update_combat(cs,w,a['role'],error,TICK,False,False,random.random,profile)
            path_node=self.follow(a,a['brain'] in ('PATROL','INVESTIGATE','SEARCH'))
            if path_node:
                # Nearby traffic avoidance only, with a verified physical connector.
                n=path_node;dx,dz=n['x']-a['x'],n['z']-a['z'];length=math.hypot(dx,dz) or 1;sx=sz=0
                for o in self.actors.values():
                    if o is a or o['hp']<=0 or abs(o['y']-a['y'])>1:continue
                    dd=dist(a,o)
                    if .01<dd<1.25:sx+=(a['x']-o['x'])/dd*(1.25-dd);sz+=(a['z']-o['z'])/dd*(1.25-dd)
                if sx or sz:
                    q=dict(x=a['x']+dx/length+sx*.65,y=a['y'],z=a['z']+dz/length+sz*.65);y=nav_surface(self.map,q['x'],q['z'],a['y']);q['y']=y if y is not None else a['y']
                    if y is not None and abs(y-a['y'])<=R['step'] and nav_traversable(self.map,a,q):n=q
                a['yaw']=math.atan2(a['x']-n['x'],a['z']-n['z']);cmd['forward']=True
            elif a['lastKnown']:
                yaw=math.atan2(a['x']-a['lastKnown']['x'],a['z']-a['lastKnown']['z']);a['yaw']+=clamp(math.atan2(math.sin(yaw-a['yaw']),math.cos(yaw-a['yaw'])),-5*TICK,5*TICK)
            cmd['reload']=a['brain']=='RELOAD' or a['slots'][a['weapon']]['ammo']<w['mag']*.3
        if track_progress(a['navProgress'],a,path_node,TICK,a['grounded'] and any(cmd.get(k) for k in ('forward','back','left','right'))):
            self.recover_route(a,path_node);cmd.update(forward=False,back=False,left=False,right=False)
        return cmd,speed
    def step(self):
        self.tick+=1
        if self.ended:self.restart-=TICK;return
        if self.prepare>0:
            self.prepare=max(0,self.prepare-TICK)
            if self.prepare<1e-8:self.prepare=0
            for a in self.actors.values():
                while a['queue']:a['ack']=a['queue'].popleft()['seq']
            return
        self.left=max(0,self.left-TICK)
        self.aiScans=AI['maxServerScans'];self.aiPlans=2
        for a in self.actors.values():
            if not a['connected']:continue
            if a['hp']<=0:
                a['respawn']-=TICK
                if a['respawn']<=0:self.spawn(a)
                continue
            a['protect']=max(0,a['protect']-TICK);regenerate(a,TICK)
            if a['bot']:cmd,scale=self.ai(a)
            else:
                cmd=a['queue'].popleft() if a['queue'] else {};scale=1
                if cmd:a['ack']=cmd['seq'];a['yaw']=cmd['yaw'];a['pitch']=cmd['pitch'];a['auto']=cmd.get('auto',True)
            for k in range(R['fixedHz']//R['netHz']):
                if a['hp']<=0:break
                was_grounded=a['grounded'];vy=a['vy'];x,z=a['x'],a['z']
                move(a,cmd if k==0 else {**cmd,'jump':False},self.map,mobility(W[a['weapon']],cmd.get('ads',False),a['vest'])*scale)
                a['stepCooldown']=max(0,a.get('stepCooldown',0)-DT);a['audioLandCooldown']=max(0,a.get('audioLandCooldown',0)-DT)
                speed=math.hypot(a['vx'],a['vz']);distance=math.hypot(a['x']-x,a['z']-z);mode='crouch' if a['moveMode']=='crouch' or cmd.get('crouch') else 'run';stride=R['crouchStride'] if mode=='crouch' else R['runStride']
                if not a['grounded']:
                    a['audioFall']=max(a.get('audioFall',0),-a['vy']);a['step']=0
                elif not was_grounded:
                    strength=max(a.get('audioFall',0),-vy);a['audioFall']=0;a['step']=0;a['stepCooldown']=max(a['stepCooldown'],.18)
                    if strength>=max(2.6,R['landingSoundMin']) and a['audioLandCooldown']<=0:
                        a['audioLandCooldown']=.30;self.emit('land',actor=a['id'],origin=[a['x'],a['y'],a['z']],strength=clamp(strength/R['landingSoundFull'],.15,1))
                elif is_walking(cmd) or speed<R['stepMinSpeed'] or not distance or distance>max(.25,speed*DT*2+.04):
                    a['step']=0;a['stepMode']=mode
                else:
                    if a.get('stepMode')!=mode:a['step']=0;a['stepMode']=mode
                    a['step']=min(stride,a['step']+distance)
                    if a['step']>=stride and a['stepCooldown']<=0:
                        a['step']=0;a['stepCooldown']=.42 if mode=='crouch' else .22;self.emit('step',actor=a['id'],origin=[a['x'],a['y'],a['z']],mode=mode)
                self.combat(a,cmd if k==0 else {**cmd,'press':False,'reload':False,'select':None,'cycle':0})
        self.projectiles();top=max(self.scores.values()) if self.settings['mode']=='tdm' else max((a['kills'] for a in self.actors.values()),default=0)
        if top>=self.settings['limit'] or self.left<=0:
            self.ended=True;self.reason='META ATINGIDA' if top>=self.settings['limit'] else 'TEMPO ESGOTADO';self.winner=([t for t in self.scores if self.scores[t]==top] if self.settings['mode']=='tdm' else [a['id'] for a in self.actors.values() if (a['kills'],-a['deaths'])==max((p['kills'],-p['deaths']) for p in self.actors.values())]);self.emit('match.end',winner=self.winner)
    def snapshot_shared(self):
        fields='id nick team color bot x y z vx vy vz yaw pitch height grounded coyote crouchFatigue crouchHeld airTuck jumpStamina landLeft landStrength tagLeft tagStrength moveMode moveMax hp armor armorMax vest quiet protect respawn kills deaths assists damageDone streak bestStreak shots hits weapon kit drawLeft reloadLeft reloadTotal recoil attackAge attackVariant bloom buffer held chain gen connected ping'.split();players=[{k:a[k] for k in fields} for a in self.actors.values()]
        return dict(t='snapshot',tick=self.tick,left=self.left,prepare=self.prepare,prepareSecond=max(0,math.ceil(self.prepare-1e-8)),players=players,scores=self.scores,ended=self.ended,winner=self.winner,reason=getattr(self,'reason',''),restart=self.restart,events=self.events,rockets=[dict(id=q['id'],pos=q['pos'],direction=q['d']) for q in self.rockets])

    def snapshot(self,id,shared=None):
        a=self.actors.get(id)
        return {**(self.snapshot_shared() if shared is None else shared),'ack':a['ack'] if a else 0,'slots':a['slots'] if a else []}
