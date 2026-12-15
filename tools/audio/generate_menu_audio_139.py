"""Original Ember Vector menu music and tactile UI, deterministic PCM16 / 48 kHz.
Requires numpy/scipy only for offline production; the game has no new dependency.
"""
import json, wave, hashlib
from pathlib import Path
import numpy as np
from scipy import signal
SR=48000
ROOT=Path(__file__).resolve().parents[2]
AUDIO=ROOT/'public/audio'
RNG=np.random.default_rng(139)
TAU=2*np.pi

def time(d):return np.arange(round(d*SR))/SR
def hz(m):return 440*2**((m-69)/12)
def envelope(t,attack,decay,release=.025):
    return (1-np.exp(-t/max(attack,1e-5)))*np.exp(-t/decay)*np.clip((t[-1]-t)/release,0,1)
def noise(t,lo,hi):
    return signal.sosfilt(signal.butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),RNG.standard_normal(len(t)))
def add(x,y,at,pan=0):
    start=round(at*SR)%len(x); gains=np.sqrt([(1-pan)/2,(1+pan)/2]); n=min(len(y),len(x)-start)
    x[start:start+n]+=y[:n,None]*gains
    if n<len(y):x[:len(y)-n]+=y[n:,None]*gains

def synth(note,d,attack,decay,brightness=1):
    t=time(d);f=hz(note);y=sum(np.sin(TAU*f*k*t+.11*np.sin(TAU*3*t))/k**(1.25+(.6/brightness)) for k in range(1,7));return y*envelope(t,attack,decay,.055)

def music():
    # 120 BPM, 16 bars of 4/4, original F# minor progression; A/B variation.
    x=np.zeros((32*SR,2)); chords=[(42,[54,57,61,64]),(38,[54,57,62,66]),(45,[52,57,61,64]),(40,[52,56,59,64])]
    for bar in range(16):
        at=bar*2; root,notes=chords[(bar//2)%4];bright=.85 if bar<8 else 1.35
        for j in range(4):
            t=time(.29);kick=np.sin(TAU*(48*t+95*.018*(1-np.exp(-t/.018))))*envelope(t,.0015,.065)+noise(t,1000,3800)*envelope(t,.001,.009)*.07
            add(x,kick*.44,at+j*.5)
            if j%2:
                t=time(.19);sn= noise(t,750,4900)*envelope(t,.002,.055)+.35*np.sin(TAU*175*t)*envelope(t,.001,.035)
                add(x,sn*.19,at+j*.5,-.07)
        for j in range(8):
            t=time(.095 if j%2==0 else .13);add(x,noise(t,4300,9900)*envelope(t,.0015,.028)*(.045 if j%2==0 else .073),at+j*.25,(-1)**j*.48)
            note=root+(12 if j in (3,7) else 0);add(x,synth(note,.235,.009,.16,.75)*(.21 if j%2==0 else .15),at+j*.25+.045)
        for j,n in enumerate(notes):
            add(x,synth(n,2.35,.17,1.55,.65)*.048,at-.06,[-.56,.36,-.25,.57][j]);add(x,synth(n+12,2.3,.21,1.8,.5)*.023,at-.06,(-1)**j*.65)
        for j in range(8):
            if bar<8 and j in (3,6):continue
            note=notes[[0,2,1,3,2,0,3,1][j]]+12+(12 if bar>=8 and j in (3,7) else 0)
            a=synth(note,.29,.007,.11,bright)*(.074 if j%2 else .09);add(x,a,at+j*.25,(-1)**j*.36);add(x,a*.23,at+j*.25+.375,(-1)**(j+1)*.64)
        if bar in (7,15):
            t=time(.65);add(x,noise(t,900,6800)*np.sin(np.pi*t/.65)**2*.055,at+1.35,.12)
    # Circular reflections and filtering: no cut at bar 16 -> bar 1.
    x+=.065*np.roll(x[:,::-1],round(.125*SR),axis=0)+.035*np.roll(x,round(.25*SR),axis=0)
    x=np.tanh(x*1.5);return x

DUR={'hover':.048,'click':.082,'select':.137,'tab':.154,'open':.189,'cancel':.142,'equip':.203,'remove':.158,'deny':.211,'chat':.127,'test':.196}
def ui(name):
    t=time(DUR[name]);x=np.zeros((len(t),2)); f={'hover':460,'click':360,'select':520,'tab':390,'open':415,'cancel':480,'equip':290,'remove':410,'deny':175,'chat':660,'test':440}[name]
    # Rounded tactile strike plus filtered air; no bright square waves or hard edges.
    y=(np.sin(TAU*f*t)+.17*np.sin(TAU*f*2.13*t))*envelope(t,.003,.027 if name=='hover' else .049,.012)
    y+=noise(t,550,3600)*envelope(t,.003,.021,.01)*(.42 if name in ('tab','open','hover') else .22)
    add(x,y*.6,0,-.14)
    if name in ('select','open','equip','deny','chat','test','cancel','remove'):
        at=.045 if name!='deny' else .083;u=time(DUR[name]-at);ratio=.74 if name in ('cancel','remove') else .94 if name=='deny' else 1.33
        z=(np.sin(TAU*f*ratio*u)+.13*np.sin(TAU*f*ratio*2*u))*envelope(u,.005,.045,.017);add(x,z*.42,at,.22)
    return x

def write(name,x,cap,group,loop=False):
    x-=x.mean(axis=0)
    if loop:
        # Bridge a small residual sample mismatch, keeping the rhythmic grid exact.
        n=240;x[-n:]+=np.linspace(0,1,n)[:,None]*(x[0]-x[-1])
    else:
        n=min(480,len(x)//5);x[:48]*=np.linspace(0,1,48)[:,None];x[-n:]*=np.linspace(1,0,n)[:,None]
    x*=cap/max(np.max(np.abs(signal.resample_poly(x,4,1,axis=0))),1e-9)
    q=np.rint(x*32768).astype('<i2');p=AUDIO/name
    with wave.open(str(p),'wb') as w:w.setparams((2,2,SR,0,'NONE','not compressed'));w.writeframes(q.tobytes())
    v=q.astype(float)/32768;peak=float(np.max(abs(v)));rms=float(np.sqrt(np.mean(v*v)));db=lambda z:float(20*np.log10(max(z,1e-12)))
    return dict(seconds=len(v)/SR,peak=peak,peakDbfs=db(peak),rms=rms,rmsDbfs=db(rms),truePeakEstimateDbfs=db(np.max(abs(signal.resample_poly(v,4,1,axis=0)))),clippedSamples=int(np.count_nonzero(abs(q.astype(int))>=32767)),dcOffset=float(v.mean()),stereoCorrelation=float(np.corrcoef(v.T)[0,1]),group=group,sampleRate=SR,bits=16,channels=2,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),source='Original procedural composition/DSP 1.3.9')

if __name__=='__main__':
    report=json.loads((ROOT/'docs/audio-mastering-138.json').read_text(encoding='utf-8'))
    report['ag-menu.wav']=write('ag-menu.wav',music(),.47,'music',True)
    for name in DUR:report['ag-ui-'+name+'.wav']=write('ag-ui-'+name+'.wav',ui(name),.20 if name=='hover' else .32,'ui')
    for name in ['audio-mastering-139.json','audio-mastering-0518.json']:(ROOT/'docs'/name).write_text(json.dumps(report,indent=2)+'\n', encoding='utf-8')
    for name,v in report.items():
        if name=='ag-menu.wav' or name.startswith('ag-ui-'):print(name,v['seconds'],round(v['peakDbfs'],2),round(v['rmsDbfs'],2))
