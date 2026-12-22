"""Offline 2.1 cues. Optional development tools: npm install --prefix <dir> mespeak@2.0.2.
Run python tools/audio/arena_cues.py <dir> with NumPy, SciPy and Node installed.
No original recording, synthesis engine or external resource is distributed at runtime.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path
import numpy as np
from scipy import signal
from audio_metrics import summarize
from compose_afterglow import RATE, TAU, clock, master, report

ROOT = Path(__file__).resolve().parents[2]
BANK = ROOT / 'public/audio'
DOC = ROOT / 'docs'
rng = np.random.default_rng(210)
VOICE = """
const synth = require('mespeak'), fs = require('node:fs');
synth.loadConfig(require('mespeak/src/mespeak_config.json'));
synth.loadVoice(require('mespeak/voices/en/en-us.json'));
for (const word of ['three','two','one','go']) {
    const raw = synth.speak(word, {rawdata:'buffer', speed:word==='go'?118:138,
        pitch:35, amplitude:119, wordgap:0});
    fs.writeFileSync(word+'.wav', Buffer.from(raw));
}
"""


def noise(t, low, high):
    filt = signal.butter(3, [low, high], btype='band', fs=RATE, output='sos')
    x = signal.sosfilt(filt, rng.normal(size=t.size))
    return x / x.std()


def decay(t, at, attack, release):
    age = np.maximum(t-at, 0)
    return (1 - np.exp(-age/attack)) * np.exp(-age/release)


def knife(name, i):
    speed = [.95, 1.08, 1][i]
    t = clock(.39 if name != 'knife-wall' else .46) * speed
    air = noise(t, 135, 545)
    cloth = noise(t, 450, 1650)
    edge = noise(t, 1650, 5800)
    if name == 'shot-knife':
        # Air passes the hand, then the upper edge. Keep the cut dry.
        mix = .62*air*np.exp(-((t-.096)/.062)**2)
        mix += .48*cloth*np.exp(-((t-.071)/.037)**2)
        mix += .32*edge*np.exp(-((t-.055)/.026)**2)
        mix += .13*noise(t, 740, 2660)*decay(t,.126,.014,.042)
        mix += .18*signal.chirp(t,1160,.17,155,'logarithmic')*np.exp(-((t-.098)/.044)**2)
    elif name == 'knife-flesh':
        mix = .88*air*decay(t,.004,.002,.038) + .56*cloth*decay(t,.002,.001,.017)
        mix += .92*np.sin(TAU*(83*t+2.7*(1-np.exp(-44*t))))*decay(t,.004,.001,.055)
        mix += .27*edge*decay(t,.001,.001,.023) + .26*cloth*decay(t,.039,.008,.036)
    elif name == 'knife-wall':
        mix = .76*cloth*decay(t,.003,.0006,.018) + .44*air*decay(t,.003,.001,.051)
        mix += .69*edge*decay(t,.002,.001,.009) + .14*edge*decay(t,.023,.004,.047)
        for f, level in [(748,.31),(1860,.16),(3151,.12)]:
            mix += level*np.sin(TAU*f*t)*decay(t,.003,.001,.042)
        for _ in range(8):
            mix += edge*.097*decay(t,rng.uniform(.04,.14),.0003,.003)
    else:
        mix = .43*cloth*decay(t,.002,.018,.043) + .27*edge*decay(t,.024,.012,.032)
        mix += .65*air*decay(t,.105,.002,.025) + .38*edge*decay(t,.104,.001,.012)
        mix += .27*np.sin(TAU*1360*t)*decay(t,.107,.002,.042)
    key = 'equip-knife' if name == 'equip-knife' else f'{name}-{i+1}'
    swing = name == 'shot-knife'
    master(BANK/f'ag-{key}.wav', mix[:,None], 'combat' if swing else 'foley', .63 if swing else .53, 1.4)


def cue(word, raw):
    go = word == 'go'
    with wave.open(str(raw), 'rb') as source:
        x = np.frombuffer(source.readframes(source.getnframes()), '<i2').astype(float)
        rate = source.getframerate()
    start,end = np.flatnonzero(abs(x)>128)[[0,-1]]
    x = x[max(0,start-230):end+330]
    # A short, close radio voice with low double and asymmetric room returns.
    t = clock(1.08 if go else .925)
    x /= np.max(abs(x))
    def layer(ratio):
        return np.interp(t*rate*ratio, np.arange(len(x)), x, right=0)
    speech = np.tanh(2.4*(layer(.879) + .24*layer(.815)))
    speech = signal.sosfilt(signal.butter(2, [95,6300], 'band', fs=RATE, output='sos'),speech)
    room = np.stack([speech,speech], axis=1)
    for ms, gain in [(29,.12),(52,.078),(119,.127),(228,.054),(343,.029)]:
        for ch in (0,1):
            n = round((ms+ch*9)*RATE/1000)
            room[n:,ch] += gain*speech[:-n]
    hz = 73 if go else 56
    pulse = np.sin(TAU*(hz*t+2.1*(1-np.exp(-55*t)))) * decay(t,0,.002,.145 if go else .092)
    pulse += .24*noise(t,175,920)*decay(t,0,.001,.032)
    if go:
        pulse += .14*noise(t,690,4350)*decay(t,.02,.035,.156)
    master(BANK/f'ag-count-{word}.wav', room + .42*pulse[:,None], 'cue', .58 if go else .51, .94)


if __name__ == '__main__':
    folder = Path(sys.argv[1]).resolve()
    subprocess.run(['node','-e',VOICE],cwd=folder,check=True)
    for name in ['shot-knife','knife-flesh','knife-wall','equip-knife']:
        for i in range(1 if name == 'equip-knife' else 3):
            knife(name,i)
    for word in ['three','two','one','go']:
        cue(word,folder/f'{word}.wav')
    bank = json.loads((DOC/'audio-mastering-1313.json').read_text(encoding='utf-8'))
    for name, item in report.items():
        item['source'] = 'Shot Rush DSP 2.1.0' + (' / meSpeak 2.0.2' if 'count-' in name else '')
        print(name,round(item['rmsDbfs'],1))
    bank.update(report)
    assert len(bank) == 198 and len(report) == 14
    for key, data in [('mastering-0518',bank), ('mastering-1313',bank), ('summary-0518',summarize(bank)),
                      ('mastering-210',report)]:
        (DOC/f'audio-{key}.json').write_text(json.dumps(data,indent=2)+'\n', encoding='utf-8')
