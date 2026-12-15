"""Rebuild metal footsteps from the project's official dry stone contact.
Preserves original bank names and durations; no external samples or synthesis of UI.
"""
from pathlib import Path
import json, wave
import numpy as np
from scipy import signal
from audio_dsp import rng_for
from audio_metrics import summarize
ROOT=Path(__file__).resolve().parents[2]
BANK=ROOT/'public/audio'; SR=48000

def read(path):
    with wave.open(str(path)) as w:
        assert (w.getframerate(),w.getsampwidth(),w.getnchannels())==(SR,2,1)
        return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768

def rms(x):return float(np.sqrt(np.mean(x*x)))
def db(x):return float(20*np.log10(max(x,1e-12)))
def bands(x):
    f,p=signal.welch(x,SR,nperseg=1024);return float(p[(f>=2000)&(f<=7000)].sum()/max(1e-15,p.sum()))
def stats(x):return {'rmsDbfs':db(rms(x)), 'peakDbfs':db(np.max(abs(x))), 'band2to7kFraction':bands(x)}
def generate():
    report={};changes={}
    for kind,count in [('step',4),('land',2)]:
        reference=[read(BANK/f'ag-{kind}-stone-{i}.wav') for i in range(1,count+1)]
        # Use the quieter median reference (stone or wood), then -1.8 dB.
        wood=[read(BANK/f'ag-{kind}-wood-{i}.wav') for i in range(1,count+1)]
        target=min(np.median([rms(x) for x in reference]),np.median([rms(x) for x in wood]))*10**(-1.8/20)
        for i,src in enumerate(reference,1):
            name=f'ag-{kind}-metal-{i}.wav';p=BANK/name;old=read(p);n=len(old);t=np.arange(n)/SR;r=rng_for(name+'-1312')
            x=np.zeros(n);q=signal.sosfilt(signal.butter(3,[45,1800],btype='bandpass',fs=SR,output='sos'),src);x[:min(n,len(q))]=q[:n]
            # Short damped plate modes; weight the boot, not ringing sheet metal.
            plate=sum(np.sin(2*np.pi*f*t+r.uniform(-.2,.2))*np.exp(-t/d)*a for f,d,a in [(148+i*6,.022,.80),(238+i*8,.014,.37),(512+i*11,.009,.15)])*(1-np.exp(-t/.002))
            x+=plate*np.max(abs(x))*.22
            x-=np.mean(x);x[:48]*=np.linspace(0,1,48);x[-int(.035*SR):]*=np.linspace(1,0,int(.035*SR));x*=min(target/max(rms(x),1e-10),(.37 if kind=='step' else .65)/max(np.max(abs(x)),1e-10))
            pcm=np.rint(x*32768).astype('<i2');
            with wave.open(str(p),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm.tobytes())
            y=pcm.astype(float)/32768;report[name]=dict(seconds=n/SR,peak=float(np.max(abs(y))),peakDbfs=db(np.max(abs(y))),rms=rms(y),rmsDbfs=db(rms(y)),truePeakEstimateDbfs=db(np.max(abs(signal.resample_poly(y,4,1)))),clippedSamples=int(np.count_nonzero(abs(pcm.astype(int))>=32767)),dcOffset=float(np.mean(y)),stereoCorrelation=1.0,group='foley',sampleRate=SR,bits=16,channels=1,bytes=p.stat().st_size);changes[name]={'before':stats(old),'after':stats(y)}
    p=ROOT/'docs/audio-mastering-0518.json';bank=json.loads(p.read_text(encoding='utf-8'));bank.update(report);p.write_text(json.dumps(bank,indent=2)+'\n', encoding='utf-8');(ROOT/'docs/audio-summary-0518.json').write_text(json.dumps(summarize(bank),indent=2)+'\n', encoding='utf-8');(ROOT/'docs/audio-metal-1312.json').write_text(json.dumps(changes,indent=2)+'\n', encoding='utf-8')
if __name__=='__main__':generate()
