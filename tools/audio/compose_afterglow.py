"""Original DSP scores and weapon masters. Run from a clean Developer 1o tree with --base PATH."""
from pathlib import Path
import argparse
import hashlib
import json
import wave
import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
RATE = 48000
TAU = 2 * np.pi
rng = np.random.default_rng(162016)
report = {}


def clock(duration):
    return np.arange(round(duration * RATE)) / RATE


def noise(t, low, high):
    sos = signal.butter(2, [low, high], btype="bandpass", fs=RATE, output="sos")
    x = signal.sosfilt(sos, rng.standard_normal(len(t)))
    return x / max(x.std(), 1e-6)


def db(amplitude):
    return float(20 * np.log10(max(amplitude, 1e-10)))


def master(path, source, category, ceiling, drive=1, loop=False):
    data = source - source.mean(axis=0)
    data = np.tanh(drive * data)
    if loop:
        # Circular delay and note tails already wrap. Remove only the single sample seam.
        data[-1] = data[0]
    else:
        for length, reverse in [(12, False), (2400, True)]:
            side = data[::-1] if reverse else data
            side[:length] *= np.linspace(0, 1, length).reshape(-1, 1)
    peak = np.max(np.abs(signal.resample_poly(data, 4, 1, axis=0)))
    pcm = np.rint(data * (32767 * ceiling / peak)).astype('<i2')
    path.parent.mkdir(exist_ok=True, parents=True)
    with wave.open(str(path), 'wb') as out:
        out.setparams((pcm.shape[1], 2, RATE, 0, 'NONE', 'NONE'))
        out.writeframes(pcm.tobytes())
    audio = pcm.astype(float) / 32768
    rms = np.sqrt(np.mean(audio ** 2))
    true_peak = np.max(np.abs(signal.resample_poly(audio, 4, 1, axis=0)))
    report[path.name] = dict(seconds=len(audio) / RATE, peak=float(np.abs(audio).max()),
        peakDbfs=db(np.abs(audio).max()), rms=float(rms), rmsDbfs=db(rms),
        truePeakEstimateDbfs=db(true_peak), clippedSamples=int(np.count_nonzero(abs(audio) >= .9999)),
        dcOffset=float(np.mean(audio)), stereoCorrelation=float(np.corrcoef(audio.T)[0, 1]) if pcm.shape[1] == 2 else 1.,
        group=category, sampleRate=RATE, bits=16, channels=pcm.shape[1], bytes=path.stat().st_size,
        sha256=hashlib.sha256(path.read_bytes()).hexdigest(), source="Arena Afterglow DSP 1.6.2-hotfix.1p")
    assert abs(audio.mean()) < .005 and rms > .001 and true_peak < .708


def note(midi, seconds, voice):
    t = clock(seconds)
    w = TAU * 440 * 2 ** ((midi - 69) / 12)
    phase = w * t + .038 * np.sin(TAU * 5.2 * t)
    if voice == 'brass':
        phase -= w * .0008 * (1 - np.exp(-t * 44))
        x = sum(np.sin(h * phase) * (1 + .4*np.exp(-12*t))**(h/2) / h**1.53 for h in range(1, 9))
        x += .46 * np.sin(phase * 1.004) + .32 * np.sin(phase * .996)
        attack, decay, release = .021, .47, .085
    elif voice == 'bass':
        x = np.sin(phase) + .31*np.sin(2*phase) + .13*np.sin(3*phase)
        attack, decay, release = .006, 1.5, .043
    elif voice == 'pad':
        x = sum(np.sin(phase*f + j) for j, f in enumerate([.997, 1.003, 1.5, 2.001])) * .36
        attack, decay, release = .22, .27, .47
    else:
        # Double-struck string, brighter upper partials decay first.
        x = sum(np.sin(phase * h * (1 + .00018*h*h)) * np.exp(-t*h*2.2) / h**.95 for h in range(1, 8))
        x += .26 * np.sin(phase * 2.012) * np.exp(-t * 5)
        x += noise(t, 1200, 5600) * .105 * np.exp(-t*90)
        attack, decay, release = .002, .68, .07
    return x * np.minimum(t/attack, 1) * np.minimum((seconds-t)/release, 1) * np.exp(-t*decay)


class Score:
    def __init__(self, seconds, bpm, loop=True):
        self.music = np.zeros((round(seconds * RATE), 2))
        self.beat = 60 / bpm
        self.loop = loop

    def add(self, beat, x, amplitude, pan=0):
        start = round(beat * self.beat * RATE)
        n = len(self.music)
        if self.loop:
            start %= n
        if start >= n:
            return
        y = x[:, None] * amplitude * np.sqrt([1 - pan, 1 + pan])
        length = min(n-start, len(y))
        self.music[start:start+length] += y[:length]
        if self.loop and length < len(y):
            self.music[:len(y)-length] += y[length:]

    def play(self, beat, midi, length, amp, voice='string', pan=0):
        self.add(beat, note(midi, self.beat * length, voice), amp, pan)

    def drums(self, beat, kind, amp=1, pan=0):
        t = clock(.55 if kind != 'crash' else 1.6)
        if kind == 'kick':
            x = np.sin(TAU * (50*t + 3.8*(1-np.exp(-t*41)))) * np.exp(-11*t)
            x += .16 * noise(t, 650, 3200) * np.exp(-160*t)
        elif kind == 'snare':
            x = np.sin(TAU*189*t) * np.exp(-25*t) + .75*noise(t, 850, 6900)*np.exp(-19*t)
        else:
            x = noise(t, 5200, 12100) * np.exp(-t * (4 if kind == 'crash' else 47))
        self.add(beat, x * np.minimum(1, t*2600) * np.minimum(1, (t[-1]-t)*65), amp, pan)

    def render(self):
        wet = self.music.copy()
        for ms, gain in [(31,.13), (56,.1), (97,.074), (149,.05), (215,.04), (301,.03), (466,.019)]:
            delay = int(ms * RATE / 1000)
            tap = np.roll(self.music[:, ::-1], delay, axis=0)
            if not self.loop:
                tap[:delay] = 0
            wet += gain * tap
        return wet


def stinger(outcome):
    s = Score(3.12, 120, False)
    if outcome == 'win':
        for i, (beat, key, length) in enumerate([(0,62,.46),(.5,69,.34),(.875,74,.4),(1.5,78,2.9)]):
            for j, offset in enumerate([0,-5,-12]):
                s.play(beat, key+offset, length, [.19,.09,.11][j], 'brass', (j-1)*.26)
            s.play(beat,key-24,length,.33,'bass')
            s.drums(beat, 'snare' if i in (1,2) else 'kick', .31)
        s.drums(1.5, 'crash', .087)
        for j, n in enumerate([74,78,81,86]):
            s.play(1.52+.21*j, n, 2.8, .13, pan=.36*(-1)**j)
    elif outcome == 'loss':
        for k, base in enumerate([47,45,43,42]):
            start = [0,.62,1.26,2.12][k]
            for j, n in enumerate([0,7,12,15 if k != 3 else 16]):
                s.play(start+.044*j, base+n, 3.9 if k == 3 else 1.2, .205, pan=(j-1.5)*.24)
            s.play(start,base-12,1.55,.25,'bass')
            s.play(start,base,1.28,.095,'brass',.2)
            s.drums(start, 'kick', .28)
        s.play(2.22,66,3,.15,'pad')
    else:
        for j, key in enumerate([62,69,64,69,62]):
            s.play(j*.5,key,3,.28,pan=.4*(-1)**j)
            s.play(j*.5,key-12,1.8,.1,'brass')
        s.drums(0,'kick',.3)
        s.drums(2,'crash',.06)
        for n in [38,50,57,64]:
            s.play(0,n,5,.18,'pad')
    master(ROOT / 'public/audio' / f'ag-result-{outcome}.wav',s.render(),'cue',.667,1.42)


# Eight-bar phrases. Harmony, bass rhythm and percussion change with the result.
SONGS = {
    'menu': (120, [38,34,41,36,38,34,43,45,38,36,34,41,43,34,36,45],
             [69,65,64,62,57,60,62,64,69,72,69,65,67,64,60,57]),
    'win': (120, [38,43,35,33,38,43,40,33], [69,74,78,76,74,71,67,69,71,74,78,81,76,73,69,64]),
    'loss': (96, [35,31,38,33,35,31,40,42], [66,62,59,57,55,59,62,64,66,69,66,62,61,57,54,57]),
    'tie': (100, [38,36,34,36,38,41,34,36], [65,69,67,64,62,60,57,60,62,64,65,69,67,65,64,60])
}


def soundtrack(kind):
    bpm, roots, line = SONGS[kind]
    s = Score(240*len(roots)/bpm, bpm)
    menu, win, loss = kind == 'menu', kind == 'win', kind == 'loss'
    for k, bass in enumerate(roots):
        at = k*4
        minor = bass in ([35,40] if win or loss else [38,43,45])
        chord = [bass+12, bass+(15 if minor else 16), bass+19, bass+26]
        for j, n in enumerate(chord):
            s.play(at,n,4.44,.092,'pad',(j-1.5)*.4)
        for j, b in enumerate(([0,1.5,2.5,3.5] if win or menu else [0,2,3.25])):
            s.play(at+b,bass+(7 if j==1 else 12 if j==3 else 0),.77 if j else 1.25,.245,'bass')
        for j in range(8):
            pick = [0,2,1,3,2,1,2,0][j]
            strength = .084 if menu else .059
            s.play(at+j*.5+.016*(j%2),chord[pick]+12,1.3,strength,pan=.51*(-1)**j)
            if k != 15:
                s.drums(at+j*.5,'hat',.022 if j%2 else .013,.31*(-1)**j)
        if not menu or 1 < k < 12 or k == 14:
            for beat in ([0,1.5,2,3.25] if win else [0,1.75,2.5] if menu else [0,2.5]):
                s.drums(at+beat,'kick',.41 if menu else .33)
            for b in ([1,3] if win or loss else [2]):
                s.drums(at+b+.019,'snare',.13 if loss else .17,-.08)
        if k % 4 == 0:
            s.drums(at,'crash',.039,.3)
        if menu and k < 4:
            continue
        beats = [0,.75,1.5,2.75] if win else [0,1.5,2.25,3.5] if menu else [.5,1,2.5,3.25]
        for j,b in enumerate(beats):
            n = line[(k%4)*4+j]
            if k % 8 >= 4 and j == 3:
                n = chord[2]+12
            if menu and k in [11,15] and j > 1:
                continue
            voice = 'brass' if win or (menu and 8 <= k < 12) else 'string'
            s.play(at+b,n,.58 if voice=='brass' else 1.66,.099 if voice=='brass' else .167,voice,.12)
            if j % 2 == 0:
                s.play(at+b+.02,n-12,1.28,.105,'string',-.26)
        if k % 4 == 3:
            for j in range(3):
                s.drums(at+3.25+j*.25,'snare',.048+j*.018,.25)
    target = 'audio/ag-menu.wav' if menu else f'music/board-{kind}.wav'
    master(ROOT/'public'/target,s.render(),'music',.47,1.33,True)


# Shape the existing dry shot with a separate muzzle attack, body, mechanical detail and room return.
WEAPONS = {
    'smg': (156, .057, 1350, .22), 'rifle': (107, .105, 860, .30),
    'sniper': (72, .19, 630, .37), 'lmg': (95, .09, 910, .26),
    'pistol': (186, .085, 1700, .29), 'shotgun': (82, .145, 520, .34),
    'launcher': (64, .18, 390, .26), 'laser': (235, .11, 2200, .22),
    'knife': (320, .08, 1650, .11)
}


def weapon(path, shape):
    with wave.open(str(path)) as inp:
        assert inp.getnchannels() == 1 and inp.getframerate() == RATE
        x = np.frombuffer(inp.readframes(inp.getnframes()),'<i2') / 32768
    t = np.arange(len(x))/RATE
    body, decay, crack, amount = shape
    body *= rng.uniform(.963,1.037)
    if 'knife' in path.name:
        layer = noise(t, 370, 2950) * (t/.061)**3 * np.exp(3-3*t/.061)
    elif 'laser' in path.name:
        layer = np.sin(TAU*(body*t + 58*(1-np.exp(-19*t)))) * np.exp(-17*t)
        layer += .43*noise(t,1050,4880)*np.exp(-24*t)
    else:
        layer = noise(t,body*.68,body*2.42) * .74 * np.exp(-2.3*t/decay)
        layer += .79*np.sin(TAU*body*(t + .015*(1-np.exp(-74*t)))) * np.exp(-2.8*t/decay)
        layer += noise(t,crack,6200)*.83*np.exp(-145*t)
        layer += noise(t,1440,4600)*.13*np.exp(-abs(t-decay*.76)*240)
        for ms, gain in [(23,.24),(41,.135),(78,.069)]:
            delay = int(ms*48)
            layer[delay:] += gain*x[:-delay]
    y = signal.sosfilt(signal.butter(2,34,fs=RATE,btype='highpass',output='sos'),.92*x+amount*layer)
    master(ROOT/'public/audio'/path.name,y[:,None],'combat',.675,1.45)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', type=Path, required=True, help='Original 1o Developer folder')
    base = parser.parse_args().base.resolve()
    assert base != ROOT and json.loads((base/'package.json').read_text(encoding='utf-8'))['version'] == '1.6.2-hotfix.1o'
    for result in ['win','loss','tie']:
        stinger(result)
    for kind in SONGS:
        soundtrack(kind)
    for path in sorted((base/'public/audio').glob('ag-shot-*.wav')):
        weapon(path, WEAPONS[path.stem.split('-')[2]])
    assert len(report) == 34
    data = json.loads((base/'docs/audio-mastering-1313.json').read_text(encoding='utf-8'))
    data.update({name: item for name, item in report.items() if name in data})
    for name, value in [('audio-mastering-0518', data), ('audio-mastering-1313', data), ('audio-mastering-162p', report)]:
        (ROOT/'docs'/f'{name}.json').write_text(json.dumps(value,indent=2)+'\n', encoding='utf-8')
