"""Derive UI cues from the author's supplied menu-click MP3; requires ffmpeg, numpy, scipy."""
from pathlib import Path
import sys, subprocess, json
import numpy as np
from scipy import signal
from generate_menu_audio_139 import write
from audio_metrics import summarize
ROOT=Path(__file__).resolve().parents[1]; SR=48000

def generate(path):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','f32le','-ac','2','-ar',str(SR),'-'])
    x=np.frombuffer(raw,dtype='<f4').reshape(-1,2).astype(float)
    x=signal.sosfilt(signal.butter(2,35,fs=SR,btype='highpass',output='sos'),x,axis=0)
    onset=np.flatnonzero(np.max(abs(x),axis=1)>np.max(abs(x))*.035)[0]; x=x[max(0,onset-48):]
    # Pitch shifts only via resampling; all content originates in this transient.
    specs={'click':(1, .205, 11000,.32,0),'hover':(1.08,.060,4200,.11,0),'tab':(.94,.168,6500,.26,0),'select':(1.09,.180,8500,.31,0),'open':(.94,.205,7300,.28,0),'cancel':(.84,.180,4200,.25,0),'equip':(.95,.210,8500,.32,0),'remove':(.88,.155,5400,.25,0),'deny':(.82,.215,3200,.25,.080),'chat':(1.12,.140,7800,.22,0),'test':(1,.205,11000,.32,0)}
    report=json.loads((ROOT/'docs/audio-mastering-0518.json').read_text(encoding='utf-8'))
    for cue,(speed,duration,cutoff,cap,echo) in specs.items():
        n=round(duration*SR); t=np.arange(n)*speed; y=np.stack([np.interp(t,np.arange(len(x)),x[:,i],right=0) for i in range(2)],axis=1)
        if cutoff<10000:y=signal.sosfilt(signal.butter(2,cutoff,fs=SR,output='sos'),y,axis=0)
        if echo:
            k=round(echo*SR); y[k:]+=y[:n-k].copy()*.55
        name=f'ag-ui-{cue}.wav'; stats=write(name,y,cap,'ui');stats['source']='Author-supplied selecionando_itens_do_menu.mp3; filtered/resampled, no synthesized layers';report[name]=stats
    for name,data in [('audio-mastering-0518.json',report),('audio-mastering-1313.json',report),('audio-summary-0518.json',summarize(report))]: (ROOT/'docs'/name).write_text(json.dumps(data,indent=2)+'\n', encoding='utf-8')
if __name__=='__main__':generate(sys.argv[1])
