"""Deterministic original synthesis. No external samples, no reference audio input.
Requires NumPy and SciPy only for offline authoring; game uses bundled PCM files.
"""
from pathlib import Path
import json, math, wave, hashlib
import numpy as np
from scipy.signal import butter, sosfilt
from audio_metrics import summarize
ROOT=Path(__file__).resolve().parents[2]; AUDIO=ROOT/'public/audio'; SR=44100

def rng(key): return np.random.default_rng(int.from_bytes(hashlib.sha256(key.encode()).digest()[:8],'little'))
def time(d): return np.arange(round(d*SR))/SR
def env(t,a,d): return np.minimum(t/a,1)*np.exp(-t/d)
def noise(r,t,lo,hi):
    x=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'),r.normal(size=len(t)))
    return x/max(1e-8,np.sqrt(np.mean(x*x)))
def tone(t,f,decay,a=.001): return np.sin(2*np.pi*f*t)*env(t,a,decay)
def put(x,y,at):
    i=round(at*SR);n=min(len(x)-i,len(y));x[i:i+n]+=y[:n]

def step(mat,v):
    r=rng(f'step-{mat}-{v}');d={'stone':.128,'metal':.136,'wood':.145,'sand':.151,'snow':.154}[mat]+v*.0011;t=time(d)
    body,lo,hi,decay={'stone':(156,850,4100,.018),'metal':(188,1300,6200,.019),'wood':(123,400,2400,.022),'sand':(98,580,4200,.024),'snow':(115,1450,7300,.026)}[mat]
    f=body*r.uniform(.91,1.09);x=.40*np.sin(2*np.pi*(f*t-95*t*t))*env(t,.002,.023)+.35*noise(r,t,lo,hi)*env(t,.0015,decay)
    u=time(d-.029);put(x,.30*noise(r,u,lo*.85,hi)*env(u,.003,decay*.75),.029+r.uniform(0,.004))
    if mat=='metal': x+=.10*tone(t,1120+r.uniform(-90,90),.021)+.055*tone(t,2300,.014)
    if mat=='wood': x+=.17*tone(t,265+r.uniform(-20,20),.024)
    if mat in ('snow','sand'):
        for at in (.009,.019,.039,.053):
            u=time(.028);put(x,.14*noise(r,u,lo,hi)*env(u,.0015,.007),at+r.uniform(0,.004))
    return x

def hit(head):
    t=time(.143 if head else .083);r=rng('head' if head else 'body');x=.42*noise(r,t,2200 if head else 420,8200 if head else 2600)*env(t,.00065,.012 if head else .011)
    if head:
        for f,a,d in [(2350,.24,.033),(3480,.18,.024),(5270,.09,.016),(780,.12,.022)]:x+=a*tone(t,f,d,.0008)
    else:x+=.42*tone(t,235,.018,.001)+.15*tone(t,640,.014)
    return x

def kill(stage):
    r=rng('kill'+str(stage));t=time([.247,.282,.317,.361,.794][stage-1]);f=310*2**([0,4,7,10,12][stage-1]/12);x=.35*noise(r,t,950,6600)*env(t,.0009,.013)+.36*tone(t,105,.024)
    x+=.43*tone(t,f,.083 if stage<5 else .17)+.16*tone(t,f*2,.052)
    if stage>=2:x+=.10*tone(t,f*1.5,.071)
    if stage>=3:
        u=time(.17);put(x,.13*tone(u,f*2,.053),.038)
    if stage==5:
        u=time(.62)
        for ratio,a in [(1,.26),(1.25,.15),(1.5,.18),(2,.12)]:put(x,a*tone(u,f*ratio,.18,.005),.075)
        x+=.18*tone(t,68,.052)
    return x

def result(kind):
    r=rng('result-'+kind);t=time({'win':1.71,'loss':1.56,'tie':1.39}[kind]);x=.43*tone(t,76,.10)+.22*noise(r,t,450,4800)*env(t,.001,.032)
    notes={'win':[220,277.18,329.63,440],'loss':[246.94,196,164.81,123.47],'tie':[196,261.63,293.66,196]}[kind]
    for j,f in enumerate(notes):
        u=time(1.1);y=.21*tone(u,f,.24,.006)+.073*tone(u,2*f,.16,.006)+.035*tone(u,3*f,.10,.004);put(x,y,.015+j*.13)
    return x

def master(name,x,peak,group):
    x=sosfilt(butter(2,35,btype='highpass',fs=SR,output='sos'),x);x-=x.mean();x=np.tanh(x*1.1);x*=peak/max(np.max(np.abs(x)),1e-9)
    # smooth boundaries; centered dual mono for consistent spatial attenuation
    n=round(.001*SR);m=round(.012*SR);x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m);x[0]=x[-1]=0
    pcm=np.rint(np.clip(x,-.99,.99)*32767).astype('<i2');stereo=np.repeat(pcm[:,None],2,axis=1)
    with wave.open(str(AUDIO/name),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(stereo.tobytes())
    q=stereo.astype(float)/32768;pk=float(np.max(abs(q)));rms=float(np.sqrt(np.mean(q*q)))
    return dict(seconds=round(len(q)/SR,5),peak=pk,peakDbfs=20*math.log10(pk),rms=rms,rmsDbfs=20*math.log10(rms),clippedSamples=int(np.count_nonzero(abs(q)>=32767/32768)),stereoCorrelation=1.,group=group,sampleRate=SR,bits=16,channels=2,dcOffset=float(q.mean()))

def main():
    report=ROOT/'docs/audio-mastering-0518.json';stats=json.loads(report.read_text(encoding='utf-8'));manifest=json.loads((AUDIO/'manifest.json').read_text(encoding='utf-8'));new={}
    for mat in ('stone','metal','wood','sand','snow'):
        for v in range(1,5):new[f'ag-step-{mat}-{v}.wav']=master(f'ag-step-{mat}-{v}.wav',step(mat,v),.36,'foley')
    for k in ('body','head'):new[f'ag-confirm-{k}.wav']=master(f'ag-confirm-{k}.wav',hit(k=='head'),.46 if k=='head' else .39,'cue')
    for j in range(1,6):new[f'ag-confirm-kill-{j}.wav']=master(f'ag-confirm-kill-{j}.wav',kill(j),.56 if j<5 else .63,'cue')
    for k in ('win','loss','tie'):new[f'ag-result-{k}.wav']=master(f'ag-result-{k}.wav',result(k),.63,'cue')
    stats.update(new);report.write_text(json.dumps(stats,indent=2)+'\n', encoding='utf-8');(report.parent/'audio-summary-0518.json').write_text(json.dumps(summarize(stats),indent=2)+'\n', encoding='utf-8');(AUDIO/'manifest.json').write_text(json.dumps(sorted(set(manifest)|set(new)),indent=2)+'\n', encoding='utf-8');print(f'{len(new)} synthesized; {len(stats)} total')
if __name__=='__main__':main()
