"""Original fictional energy weapon audio, no imported assets."""
from pathlib import Path
import json
from audio_overhaul_135 import *
ROOT=Path(__file__).resolve().parents[1]
report={}
for action,duration in [('shot-1',1.08),('shot-2',1.13),('shot-3',1.18),('reload',.35),('stage1',.32),('stage2',.43),('stage3',.37),('loaded',.21),('equip',.35),('empty',.14)]:
    name='ag-shot-laser-'+action[-1]+'.wav' if action.startswith('shot') else 'ag-'+action+'-laser.wav'
    r=rng_for(name);t=time(duration);x=stereo(len(t))
    if action.startswith('shot'):
        f=r.uniform(.94,1.06);add(x,noise(r,len(t),190,8300)*env(t,.001,.035)*.65+chirp(t,155*f,48,.055)*env(t,.002,.10)*.85+chirp(t,2550*f,420,.055)*env(t,.001,.085)*.4);add(x,modes(t,[370*f,740*f,1120*f],[.12,.07,.045],r)*env(t,.003,.13)*.22,.022);add(x,noise(r,len(t),90,1300)*env(t,.032,.24)*.17,.06)
    else:
        for i in range(1 if action=='empty' else 2):
            q=time(duration*.7);add(x,(modes(q,[320,890,1780],[.035,.022,.012],r)*.42+noise(r,len(q),350,5700)*.35)*env(q,.002,.035),i*duration*.34)
        if action!='empty':add(x,chirp(t,430 if action=='stage1' else 220,240 if action=='stage1' else 550,.06)*env(t,.015,.075)*.13,.035)
    report[name]=master135(ROOT/'public/audio'/name,x,'combat',.14,.36,False)
manifest=ROOT/'public/audio/manifest.json';manifest.write_text(json.dumps(sorted(set(json.loads(manifest.read_text(encoding='utf-8')))|set(report)),indent=2)+'\n', encoding='utf-8')
for name in ['audio-mastering-139.json','audio-mastering-0518.json']:
    p=ROOT/'docs'/name;data=json.loads(p.read_text(encoding='utf-8'));data.update(report);p.write_text(json.dumps(data,indent=2)+'\n', encoding='utf-8')
(ROOT/'docs/audio-laser-1311.json').write_text(json.dumps(report,indent=2)+'\n', encoding='utf-8')
