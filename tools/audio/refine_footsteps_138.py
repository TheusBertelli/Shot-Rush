"""Process the four author-provided 1.3.7 stone samples once; use unmodified input bank."""
import argparse, hashlib, json, wave
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly

def refine(source, target):
    with wave.open(str(source),'rb') as w:
        assert (w.getnchannels(),w.getsampwidth(),w.getframerate())==(1,2,48000)
        x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
    t=np.arange(len(x))/48000
    # Preserve the actual heel attack; turn the second hard strike into a soft sole roll.
    envelope=1-.86*np.clip((t-.045)/.045,0,1)**2*(3-2*np.clip((t-.045)/.045,0,1))
    y=x*envelope
    y-=y.mean(); y*=np.minimum(1,t/.004)*np.minimum(1,(t[-1]-t)/.025)
    y*=min(1,.32/max(abs(y)))
    pcm=np.rint(y*32768).astype('<i2');pcm[0]=pcm[-1]=0
    with wave.open(str(target),'wb') as w:
        w.setparams((1,2,48000,0,'NONE','not compressed'));w.writeframes(pcm.tobytes())
    z=pcm.astype(float)/32768; peak=float(max(abs(z))); rms=float(np.sqrt(np.mean(z*z)))
    db=lambda a:float(20*np.log10(max(a,1e-12)))
    ratio=lambda a:float(np.sqrt(np.mean(a[3840:7680]**2))/np.sqrt(np.mean(a[:3840]**2)))
    return dict(seconds=len(z)/48000,peak=peak,peakDbfs=db(peak),rms=rms,rmsDbfs=db(rms),truePeakEstimateDbfs=db(max(abs(resample_poly(z,4,1)))),clippedSamples=int(np.sum(abs(pcm.astype(int))>=32767)),dcOffset=float(z.mean()),stereoCorrelation=1.0,group='foley',sampleRate=48000,bits=16,channels=1,bytes=target.stat().st_size,sha256=hashlib.sha256(target.read_bytes()).hexdigest(),source='Author-provided 1.3.7 footstep; single-contact envelope refinement',lateEarlyRmsBefore=ratio(x),lateEarlyRmsAfter=ratio(z))

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[2]);a=ap.parse_args()
    report=json.loads((a.root/'docs/audio-mastering-137.json').read_text(encoding='utf-8'))
    for i in range(1,5):
        name=f'ag-step-stone-{i}.wav'; report[name]=refine(a.source/name,a.root/'public/audio'/name)
        print(name,report[name]['lateEarlyRmsBefore'],report[name]['lateEarlyRmsAfter'])
    for name in ['audio-mastering-138.json','audio-mastering-0518.json']:
        (a.root/'docs'/name).write_text(json.dumps(report,indent=2)+'\n', encoding='utf-8')
