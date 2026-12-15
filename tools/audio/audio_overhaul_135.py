"""Original layered DSP, with no external samples."""
from audio_dsp import *

def master135(p,x,group,wet,tail,loop):
    r=rng_for(p.name+'-135-master');x=np.asarray(x,dtype=float)
    if wet:x=room(x,r,wet,tail,loop)
    if group not in ('cue','ui','music'):x=x.mean(axis=1,keepdims=True)
    x=signal.sosfilt(signal.butter(2,24,fs=SR,btype='highpass',output='sos'),x,axis=0)
    x-=x.mean(axis=0);x/=max(np.max(abs(x)),1e-12);x=np.tanh(1.22*x)
    if loop:
        n=min(480,len(x)//4);x[-n:]+=np.linspace(0,1,n)[:,None]*(x[0]-x[-1])
    else:
        n=min(len(x)//5,round(.035*SR));x[-n:]*=np.linspace(1,0,n)[:,None];x[:24]*=np.linspace(0,1,24)[:,None]
    tp=np.max(abs(signal.resample_poly(x,4,1,axis=0)));cap=.48 if loop else .68
    if p.name.startswith('ag-step-'):cap=.39
    x*=min(cap/max(tp,1e-12),10**(-1/20)/max(tp,1e-12))
    q=np.rint(x*32768).astype('<i2');data=q.astype(float)/32768
    with wave.open(str(p),'wb') as w:w.setnchannels(q.shape[1]);w.setsampwidth(2);w.setframerate(SR);w.writeframes(q.tobytes())
    pk=float(np.max(abs(data)));rms=float(np.sqrt(np.mean(data**2)));true=float(np.max(abs(signal.resample_poly(data,4,1,axis=0))))
    return dict(seconds=len(q)/SR,peak=pk,peakDbfs=20*np.log10(pk),rms=rms,rmsDbfs=20*np.log10(rms),truePeakEstimateDbfs=20*np.log10(true),clippedSamples=int(np.count_nonzero(abs(data)>=32767/32768)),dcOffset=float(data.mean()),stereoCorrelation=float(np.corrcoef(data.T)[0,1]) if q.shape[1]==2 else 1.,group=group,sampleRate=SR,bits=16,channels=q.shape[1],bytes=p.stat().st_size)

def steps135(save):
    for mat,(base,lo,hi,decay) in {'stone':(145,280,4400,.037),'metal':(170,480,6900,.048),'wood':(115,140,2500,.061),'sand':(98,180,3100,.039),'snow':(125,650,6700,.045)}.items():
        for v in range(1,5):
            name=f'ag-step-{mat}-{v}';r=rng_for(name+'-135');t=time(r.uniform(.205,.273));x=stereo(len(t));f=base*r.uniform(.88,1.12)
            add(x,chirp(t,f*1.65,f*.62,.017)*env(t,.0018,decay)*.85+noise(r,len(t),65,850)*env(t,.002,.045)*.8)
            for at,amp in [(0,.75),(.038+r.uniform(-.006,.006),.62),(.082+r.uniform(-.008,.008),.28)]:
                u=time(.12);add(x,noise(r,len(u),lo,hi)*env(u,.002,.023)*amp,at)
            if mat in ('metal','wood'):add(x,modes(t,[f*2.2,f*4.7,f*9.2],[decay,.025,.012],r)*env(t,.001,.075)*.24)
            for j in range(20 if mat in ('sand','snow') else 8):
                u=time(.025);add(x,noise(r,len(u),lo,hi)*env(u,.0008,.006)*r.uniform(.05,.24),r.uniform(.008,.13))
            add(x,noise(r,len(t),200,1700)*env(t,.009,.046)*.13,.042);save(name,x,.39,1,.04,.13)

def feedback135(save):
    def base(name,d):
        r=rng_for(name+'-135');t=time(d);return r,t,stereo(len(t))
    def hit(x,r,t,head=False,mass=1):
        add(x,chirp(t,165,48,.028)*env(t,.0006,.072)*.9*mass+noise(r,len(t),100,1200)*env(t,.0004,.038)*.65)
        add(x,noise(r,len(t),1500 if head else 450,11500 if head else 4200)*env(t,.0002,.014)*.85)
        if head:add(x,modes(t,[1940,2837,4171,6214,8329],[.105,.077,.052,.035,.018],r)*env(t,.0004,.12)*.72,pan=.14)
        else:add(x,modes(t,[215,402,718],[.054,.03,.014],r)*env(t,.0005,.06)*.42)
    def chord(x,r,f,at,d,level,pan):
        u=time(d);y=np.zeros(len(u))
        for k in range(1,7):y+=np.sin(TAU*f*k*u+.11*np.sin(TAU*(f*.5)*u)+r.uniform(-.15,.15))*env(u,.003+k*.001,d/(4+k*.35))*level/k**1.65
        add(x,y,at,pan)
    for k,d in [('body',.185),('head',.312)]:
        name='ag-confirm-'+k;r,t,x=base(name,d);hit(x,r,t,k=='head');save(name,x,.68,1,.12,.20)
    for stage,d in enumerate([1.04,1.15,1.28,1.44,2.88],1):
        name=f'ag-confirm-kill-{stage}';r,t,x=base(name,d);hit(x,r,t,True,1.45);add(x,chirp(t,94,32,.055)*env(t,.001,.19)*1.2)
        f=174.61*2**([0,3,7,10,12][stage-1]/12);chord(x,r,f,.018,d*.8,.86,-.12);chord(x,r,f*2,.045,d*.69,.47,.38)
        for j,ratio in enumerate(([1.5,2.5,3] if stage==5 else [1.5] if stage>=2 else [])):chord(x,r,f*ratio,.07+j*.095,d*.72,.38,(-1)**j*.58)
        if stage==5:add(x,chirp(t,66,28,.18)*env(t,.001,.36)*.8,.12);chord(x,r,f*.5,.12,2.3,.6,-.35)
        save(name,x,.68,1,.32 if stage<5 else .46,d*.70)
        if stage==1:
            save('ag-confirm-kill',x.copy(),.68,1,.32,.7);z=x.copy();hit(z,r,t,True,.45);save('ag-confirm-kill-head',z,.68,1,.32,.7)
    for k,notes,d in [('win',[48,55,63,67,72],4.2),('loss',[48,45,39,36],3.9),('tie',[45,52,57,60,57],3.75)]:
        name='ag-result-'+k;r,t,x=base(name,d);hit(x,r,t,False,1.5);add(x,chirp(t,82,29,.10)*env(t,.001,.28)*1.1)
        for j,n in enumerate(notes):
            f=440*2**((n-69)/12);chord(x,r,f,.12+j*.21,2.6,.75,(-1)**j*.46);chord(x,r,f*2,.16+j*.21,1.7,.26,(-1)**(j+1)*.55)
        save(name,x,.68,1,.40,2.1)
