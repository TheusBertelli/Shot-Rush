"""Afterglow offline sound production: deterministic stereo synthesis, no external samples."""
from pathlib import Path
import json
import numpy as np
from audio_dsp import *
from audio_cues import cues
from audio_metrics import summarize
ROOT=Path(__file__).resolve().parents[1]/'public/audio';ROOT.mkdir(parents=True,exist_ok=True);assets=[];stats={}
def save(name,x,peak=.70,drive=1.0,wet=.15,tail=.55,loop=False):
    group=('music' if name=='ag-menu' else 'loop' if loop else 'ui' if name.startswith('ag-ui-') else 'cue' if name.startswith(('ag-confirm-','ag-count-','ag-result-')) else 'combat' if name.startswith(('ag-shot-','ag-explosion-')) else 'foley')
    cap=10**((-6 if loop else -3)/20)
    target=min(peak,cap-.002,{'music':.48,'loop':.47,'ui':.46,'cue':.67,'combat':.70,'foley':.60}[group])
    rms_limit={'music':.095,'loop':.12,'ui':.09,'cue':.14,'combat':.16,'foley':.12}[group]
    if wet:x=room(x,rng_for(name+'-room'),wet*.60,tail,loop)
    x=master(x,target,min(drive,1.15),loop,rms_limit, -4.5 if group in ('combat','cue') else -3.0)
    p=ROOT/(name+'.wav');x=write_pcm(p,x,cap)
    if p.name not in assets:assets.append(p.name)
    pk=float(np.max(np.abs(x)));rms=float(np.sqrt(np.mean(x*x)))
    stats[p.name]={'seconds':round(len(x)/EXPORT_SR,5),'peak':pk,'peakDbfs':20*np.log10(max(pk,1e-12)),'rms':rms,'rmsDbfs':20*np.log10(max(rms,1e-12)),'clippedSamples':int(np.count_nonzero(np.abs(x)>=32767/32768)),'stereoCorrelation':round(float(np.corrcoef(x.T)[0,1]),4),'group':group,'sampleRate':EXPORT_SR,'bits':16,'channels':2}
# Rebuild only footsteps without touching the existing music/combat bank.
def generate_steps():
    for mat in ('stone','metal','wood','sand','snow'):
        for v in range(1,5):save(f'ag-step-{mat}-{v}',dry_footstep(mat,v),.38,1,0,0)

if __name__=='__main__' and '--steps-only' in __import__('sys').argv:
    report=ROOT.parents[1]/'docs'/'audio-mastering-0518.json'
    previous=json.loads(report.read_text(encoding='utf-8'));generate_steps();previous.update(stats)
    report.write_text(json.dumps(previous,indent=2)+'\n', encoding='utf-8')
    (report.parent/'audio-summary-0518.json').write_text(json.dumps(summarize(previous),indent=2)+'\n', encoding='utf-8')
    print(f'{len(assets)} dry footsteps regenerated');raise SystemExit(0)
def mechanical(dst,r,at,kind,force=1,pan=0):
    f,d,hi,contacts={'pistol':([950,1770,3650,6100],.026,8500,3),'smg':([680,1450,2860,5400],.033,7200,4),'rifle':([460,1120,2450,4210],.054,6500,4),'shotgun':([270,710,1530,3090],.082,4800,5),'sniper':([350,970,2140,4920],.071,7300,4),'lmg':([230,580,1370,2920],.095,5200,7),'launcher':([165,430,910,2080],.11,3300,4),'knife':([1320,2480,4910,8100],.043,9800,3)}[kind]
    t=time(d*5);y=modes(t,np.array(f)*r.uniform(.94,1.06),[d,d*.6,d*.35,d*.18],r)*.35+sweep(r,t,250,hi,1100,.018)*env(t,.0003,d*.6)*.55
    add(dst,y*force,at,pan)
    for j in range(contacts):
        tt=time(.022+r.uniform(0,.016));q=noise(r,len(tt),800,hi)*env(tt,.00025,.004+r.uniform(0,.005));add(dst,q*force*r.uniform(.10,.25),at+.012+j*d*.28+r.uniform(0,.008),pan+r.uniform(-.17,.17))
# Attack, pressure pulse, moving mechanical parts and independent stereo acoustic tail.
profiles={'smg':(.48,.038,145,10500,.62,.14,.047),'pistol':(.57,.049,125,11500,.78,.17,.052),'rifle':(.88,.082,91,9200,1.15,.25,.075),'shotgun':(1.21,.132,67,7400,1.65,.29,.215),'sniper':(1.85,.16,49,13800,1.75,.35,.40),'lmg':(.77,.10,78,7900,1.30,.22,.055),'launcher':(1.02,.19,46,4400,1.25,.22,.12)}
for k,(dur,decay,base,top,mass,wet,action) in profiles.items():
 for v in range(1,4):
    name=f'ag-shot-{k}-{v}';r=rng_for(name);t=time(dur+r.uniform(-.035,.065));x=stereo(len(t));j=r.uniform(.92,1.08)
    crack=sweep(r,t,900,top*j,2200,.0035)*env(t,.00012,.009)*2.1+((t/.00065)*np.exp(1-t/.00065)-.36*(t/.002)*np.exp(1-t/.002))*1.4
    add(x,crack,pan=r.uniform(-.04,.04))
    pressure=(chirp(t,base*2*j,base*.55,.025)*.64+chirp(t,base*.9,base*.45,.075)*.36)*env(t,.001,decay)*mass
    turbulence=sweep(r,t,38,top*.65,460,.047)*env(t,.0008,decay)*mass*2.2
    add(x,(pressure+turbulence)*.85)
    for p in [-.65,.65]:add(x,sweep(r,t,150,top*.8,900,.035)*env(t,.0015,decay*.83)*.38*mass,pan=p)
    if k=='launcher':add(x,sweep(r,t,65,2400,540,.14)*env(t,.006,.20)*(1+.18*np.sin(TAU*37*t))*.95,.012)
    mechanical(x,r,action,k,.26 if k in ('smg','lmg') else .48,.32)
    if k in ('shotgun','sniper'):
        tt=time(.14);add(x,sweep(r,tt,310,4200,700,.065)*np.sin(np.pi*tt/.14)**2*.62,action+.025,-.22);mechanical(x,r,action+.17,k,.52,-.25)
    save(name,x,.88 if k in ('smg','pistol') else .94,1.55,wet,dur*.72)
# Timing and contact shapes specific to the virtual weapon's manipulation.
# tuples: event offsets in seconds, slide length, relative contact intensity.
mechanics={
 'pistol':{'equip':([.02,.09],.08,.43),'reload':([.01,.075],.055,.44),'stage1':([.012,.10],.06,.48),'stage2':([.04,.125],.09,.62),'stage3':([.006,.08],.085,.72),'loaded':([.008],.035,.52),'empty':([.001],.012,.24)},
 'smg':{'equip':([.025,.16],.12,.44),'reload':([.02,.115],.08,.48),'stage1':([.015,.18],.105,.56),'stage2':([.07,.20],.13,.66),'stage3':([.02,.12,.18],.11,.62),'loaded':([.012],.04,.48),'empty':([.002,.018],.014,.25)},
 'rifle':{'equip':([.015,.12,.22],.15,.47),'reload':([.02,.10],.12,.49),'stage1':([.012,.12,.21],.15,.63),'stage2':([.035,.17,.24],.17,.74),'stage3':([.008,.17],.16,.75),'loaded':([.015,.07],.045,.56),'empty':([.002],.02,.33)},
 'shotgun':{'equip':([.025,.19],.18,.51),'reload':([.025,.15],.08,.43),'stage1':([.055,.16,.27],.18,.54),'stage2':([.035,.19,.31],.19,.60),'stage3':([.025,.24],.21,.78),'loaded':([.018,.095],.07,.55),'empty':([.004,.035],.025,.32)},
 'sniper':{'equip':([.03,.21],.16,.48),'reload':([.025,.135],.11,.46),'stage1':([.015,.13,.27],.19,.65),'stage2':([.09,.245],.15,.64),'stage3':([.015,.15,.29],.24,.78),'loaded':([.025,.11],.08,.54),'empty':([.003],.027,.31)},
 'lmg':{'equip':([.025,.12,.26],.22,.56),'reload':([.018,.19,.28],.17,.55),'stage1':([.025,.18,.32],.22,.66),'stage2':([.05,.12,.19,.27,.36],.26,.58),'stage3':([.025,.18,.28],.22,.8),'loaded':([.025,.135],.09,.63),'empty':([.006,.034],.035,.38)},
 'launcher':{'equip':([.04,.25],.23,.6),'reload':([.03,.19],.19,.58),'stage1':([.03,.21,.35],.25,.70),'stage2':([.055,.22,.37],.29,.76),'stage3':([.02,.25,.35],.25,.82),'loaded':([.04,.16],.09,.64),'empty':([.005],.04,.4)},
 'knife':{'equip':([.015,.125],.14,.37)}}
for k in [*profiles,'knife']:
 for a,(beats,slide,force) in mechanics[k].items():
    name=f'ag-{a}-{k}';r=rng_for(name);d=max(beats[-1]+(.13 if a=='empty' else .22),slide+.12)+r.uniform(.012,.035);x=stereo(len(time(d)))
    for j,b in enumerate(beats):mechanical(x,r,b,k,force*(1-.1*j),(-1)**j*.25)
    if a not in ('empty','loaded'):
        tt=time(slide);high=8000 if k=='knife' else 5100 if k in ('pistol','sniper') else 3100;friction=sweep(r,tt,180,high,800,.07)*np.sin(np.pi*tt/(len(tt)/SR))**2;add(x,friction*.43,.012,-.22)
        if k in ('shotgun','lmg','launcher'):add(x,modes(tt,[180,430,930],[.06,.035,.025],r)*env(tt,.005,.07)*.16,.025,.18)
    save(name,x,.54 if a!='empty' else .38,1.15,.09,.27)

surfaces={'metal':(620,9400,[410,920,1780,3440],.13),'stone':(170,5800,[105,290,840,1560],.055),'sand':(90,2500,[80,130,290,620],.038),'snow':(210,6600,[98,240,680,1320],.040),'wood':(100,3900,[145,355,710,1260],.095)}
for mat,(lo,hi,freqs,dec) in surfaces.items():
 for action,count in [('impact',4),('land',2)]:
  for v in range(1,count+1):
    name=f'ag-{action}-{mat}-{v}';r=rng_for(name);dur={'step':.34,'impact':.51,'land':.56}[action]+dec*1.3+r.uniform(0,.12);t=time(dur);x=stereo(len(t));scale=1.6 if action=='land' else 1
    hit=(chirp(t,freqs[0]*1.4,45,.023)*.65+modes(t,np.array(freqs)*r.uniform(.9,1.1),[dec,dec*.65,dec*.4,dec*.23],r)*(.67 if mat in ('metal','wood') else .22))*env(t,.0005 if action=='impact' else .004,.05*scale);add(x,hit*scale,pan=.05)
    for j in range(12 if mat in ('sand','snow') else 7):
        start=r.uniform(.001,.15 if action=='impact' else .19)*scale;tt=time(r.uniform(.018,.065));q=noise(r,len(tt),lo,hi*r.uniform(.7,1.15))*env(tt,.0006 if action=='impact' else .002,r.uniform(.006,.019));add(x,q*r.uniform(.22,.55)*np.exp(-start/.11),start,r.uniform(-.58,.58))
    if mat=='metal' and action=='impact':add(x,chirp(t,4400,1300,.05)*env(t,.001,.07)*.37,.012,.4)
    if action!='impact':add(x,sweep(r,t,lo,hi,lo+400,.055)*env(t,.007,.064)*.46,.073,-.15)
    save(name,x,{'step':.53,'impact':.72,'land':.77}[action],1.3,.20 if mat in ('metal','wood') else .09,.35)
generate_steps()
# Vocal tract: jittered glottal source, aspiration, changing vowel formant resonances.
for action,count in [('hurt',5),('death',4)]:
 for v in range(1,count+1):
    name=f'ag-{action}-{v}';r=rng_for(name);d=r.uniform(.29,.48) if action=='hurt' else r.uniform(.72,1.13);t=time(d);x=stereo(len(t));f0=r.uniform(86,145);rate=f0*(1-.37*t/d+.07*np.sin(TAU*5.3*t)+.028*np.sin(TAU*23*t));phase=np.cumsum(rate/SR)%1
    source=np.maximum(0,np.sin(np.pi*np.minimum(phase/.56,1)))**1.8;source=np.diff(source,prepend=0)*6+noise(r,len(t),150,6500)*.13
    vowels=[(590,1120,2490),(440,920,2350),(720,1300,2700)];a=vowels[v%3];b=vowels[(v+1)%3];voice=np.zeros(len(t));m=np.clip(t/d*1.6,0,1)
    for i,(fa,fb,bw) in enumerate(zip(a,b,[110,170,280])):
        ya=signal.lfilter(*signal.iirpeak(fa,fa/bw,fs=SR),source);yb=signal.lfilter(*signal.iirpeak(fb,fb/bw,fs=SR),source);voice+=(ya*(1-m)+yb*m)*[1.7,.85,.36][i]
    add(x,(voice+noise(r,len(t),200,2700)*.19)*env(t,.018,d*.34)*(1+.14*np.sin(TAU*8*t)),pan=.03);add(x,noise(r,len(t),80,1200)*env(t,.003,.025)*.24)
    if action=='death':
        add(x,chirp(t,110,39,.055)*env(t,.001,.095)*.45)
        q=time(.27);add(x,sweep(r,q,130,3900,660,.11)*env(q,.015,.085)*.28,d*.48,-.18)
    save(name,x,.73 if action=='death' else .65,1.2,.09,.33)
for action,count in [('body',4),('armor',4),('knife-flesh',3),('knife-wall',3),('whiz',3),('shot-knife',3),('armor-break',1)]:
 for v in range(1,count+1):
    name='ag-'+action+(f'-{v}' if count>1 else '');r=rng_for(name);d={'body':.65,'armor':.31,'knife-flesh':.35,'knife-wall':.49,'whiz':.39,'shot-knife':.33,'armor-break':.69}[action]+r.uniform(-.025,.09);t=time(d);x=stereo(len(t))
    if action in ('whiz','shot-knife'):
        e=np.sin(np.pi*np.clip(t/(d*.67),0,1))**2;add(x,sweep(r,t,500,9500,1700,.09)*e*.9+chirp(t,3500 if action=='whiz' else 850,460,.042)*e*.2,pan=-.28);add(x,noise(r,len(t),600,7200)*e*.35,.006,.48)
    elif action in ('knife-wall','armor-break'):
        mechanical(x,r,0,'knife' if action=='knife-wall' else 'rifle',.9);add(x,noise(r,len(t),600,9000)*env(t,.0005,.06)*1.2)
        for j in range(10):
            tt=time(.045);add(x,noise(r,len(tt),1200,8500)*env(tt,.0003,.009)*r.uniform(.12,.4),r.uniform(.035,.30),r.uniform(-.7,.7))
    else:
        add(x,chirp(t,150 if action=='armor' else 94,38,.035)*env(t,.002,.065)*.85+sweep(r,t,70,2800,550,.035)*env(t,.001,.07)*.8)
        for j in range(3):
            tt=time(.07);add(x,noise(r,len(tt),180,3200)*env(tt,.005,.018)*.24,.045+j*.053,r.uniform(-.4,.4))
    save(name,x,.66,1.4,.14,.45)
for v in range(1,4):
 name=f'ag-explosion-{v}';r=rng_for(name);t=time(2.65+r.uniform(0,.65));x=stereo(len(t));add(x,sweep(r,t,250,11000,650,.029)*env(t,.00015,.045)*2.4);add(x,(chirp(t,86,27,.14)*.8+chirp(t,49,26,.20)*.6)*env(t,.002,.32)*1.8)
 for p in [-.65,.65]:add(x,sweep(r,t,35,4200,250,.26)*env(t,.002,.38)*1.8,.012,p)
 for j in range(34):
    tt=time(r.uniform(.055,.22));y=noise(r,len(tt),500,9000)*env(tt,.0004,.024)+modes(tt,[r.uniform(500,3200),r.uniform(3500,7100)],[.025,.016],r)*.15;add(x,y*r.uniform(.10,.37)*np.exp(-j/45),r.uniform(.045,1.25),r.uniform(-.85,.85))
 save(name,x,.96,1.55,.42,1.4)
# Crossfade a cyclic turbulence segment, removing the overlapped tail.
name='ag-rocket-loop';r=rng_for(name);t=time(3);n=len(t);x=stereo(n)
for c in range(2):x[:,c]=noise(r,n+SR,50,2300)[SR:]*.62*(.8+.17*np.sin(TAU*23*t))+.27*np.sin(TAU*72*t)+.09*np.sin(TAU*144*t)
f=round(.15*SR);w=np.linspace(0,1,f)[:,None];x[:f]=x[-f:]*(1-w)+x[:f]*w;x=x[:-f];save(name,x,.61,1.2,0,loop=True)
for k,f in [('body',720),('head',1350),('kill',540)]:
 name='ag-confirm-'+k;r=rng_for(name);t=time({'body':.15,'head':.21,'kill':.38}[k]);x=stereo(len(t));add(x,(modes(t,[f,f*1.51,f*2.06],[.037,.019,.008],r)*.65+noise(r,len(t),1800,8700)*env(t,.0003,.006)*.45)*env(t,.0004,.09))
 if k=='kill':add(x,modes(t,[810,1215,1620],[.085,.045,.022],r)*env(t,.001,.12)*.7,.075)
 save(name,x,.60,1.1,.05,.2)
# Original 16-bar sequence, 80 BPM = 48 seconds. Circular tails and pad overlaps.
name='ag-menu';r=rng_for(name);beat=.75;n=48*SR;x=stereo(n)
def wrap(y,start,pan=0):
 i=round(start*SR)%n;z=stereo(len(y));add(z,y,pan=pan);a=min(len(z),n-i);x[i:i+a]+=z[:a];x[:len(z)-a]+=z[a:]
chords=[[38,45,50,53,57],[34,41,46,50,53],[41,48,53,57,60],[36,43,48,52,55]]
for bar in range(16):
 chord=chords[(bar//2)%4];start=bar*4*beat
 for j,note in enumerate(chord):
    tt=time(5.2);f=440*2**((note-69)/12);e=np.sin(np.pi*tt/5.2)**1.7;voice=np.zeros(len(tt))
    for det in [-.003,0,.003]:
        phase=TAU*f*(1+det)*tt+.12*np.sin(TAU*.23*tt+j);voice+=(np.sin(phase)+.19*np.sin(2*phase)+.07*np.sin(3*phase))/3
    wrap(voice*e*(.095 if j else .14),start-.7,(-1)**j*(.18+j*.11))
 for b in range(4):
    tt=time(.44);f=440*2**((chord[0]-69)/12);wrap((np.sin(TAU*f*tt)+.16*np.sin(TAU*2*f*tt))*env(tt,.01,.21)*.20,start+b*beat)
    if b in (0,2) or (bar%4==3 and b==3):wrap(chirp(tt,95,34,.035)*env(tt,.001,.10)*.30,start+b*beat)
    if b in (1,3):wrap(noise(r,len(tt),250,3800)*env(tt,.002,.075)*.16,start+b*beat,.12)
    for sub in (0,.5):
        q=time(.13);wrap(noise(r,len(q),4200,12500)*env(q,.0005,.021)*(.045 if sub else .07),start+(b+sub)*beat,(-1)**b*.55)
 # Quiet syncopated industrial contact, alternating across the stereo field.
 if bar>=4:
    q=time(.28);contact=noise(r,len(q),400,6200)*env(q,.001,.042)*.075+modes(q,[290,810,1620],[.10,.045,.019],r)*env(q,.001,.07)*.045
    wrap(contact,start+2.75*beat,(-1)**bar*.48)
 if bar%2==1:
    for j in range(4):
        q=time(.72);f=440*2**((chord[2+j%3]+12-69)/12);wrap(modes(q,[f,f*2.01,f*3.02],[.24,.12,.06],r)*env(q,.004,.3)*.045,start+(j+.5)*beat,(-1)**j*.6)
save(name,x,.48,1.05,.20,.8,loop=True)
cues(save)
(ROOT/'manifest.json').write_text(json.dumps(sorted(assets),indent=2)+'\n',encoding='utf-8');(ROOT.parents[1]/'docs'/'audio-mastering-0518.json').write_text(json.dumps(stats,indent=2)+'\n', encoding='utf-8')
(ROOT.parents[1]/'docs'/'audio-summary-0518.json').write_text(json.dumps(summarize(stats),indent=2)+'\n', encoding='utf-8')
print(f'{len(assets)} WAVs; {sum((ROOT/n).stat().st_size for n in assets)/1024/1024:.2f} MiB PCM16 stereo 44.1 kHz')
