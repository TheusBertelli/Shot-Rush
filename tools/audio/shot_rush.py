"""Rebuild the Shot Rush 2.0 stereo scores and ground contacts offline."""
from pathlib import Path
import json
import numpy as np
from scipy import signal
from audio_metrics import summarize
from compose_afterglow import RATE, TAU, clock, master, report

ROOT = Path(__file__).resolve().parents[2]
DOC = ROOT / 'docs'
PUBLIC = ROOT / 'public'
rng = np.random.default_rng(20001220)


def texture(t, low, high):
    band = signal.butter(3, (low, high), 'bandpass', fs=RATE, output='sos')
    x = signal.sosfilt(band, rng.normal(size=len(t)))
    return x / x.std()


def boot(kind, surface, i):
    # Broad, aperiodic impacts. No bell, tuned oscillator or resonator in the tail.
    metal = surface == 'metal'
    landing = kind == 'land'
    t = clock((.355 if landing else .226) + .009 * i)
    stretch = (1.33 if landing else 1) * rng.uniform(.92, 1.08)

    def hit(delay, attack, decay):
        a = np.maximum(0, t - delay) / stretch
        return (1 - np.exp(-a / attack)) * np.exp(-a / decay)

    energy = texture(t, 82 if landing else 105, 340) * hit(.009, .002, .024)
    energy += .56 * texture(t, 270, 895) * hit(.006, .0012, .013)
    slide = texture(t, 530, 1630 if metal else 3450)
    energy += .24 * slide * hit(.002, .002, .019)
    energy += .42 * texture(t, 160, 675) * hit(.032 + i*.003, .004, .019)
    energy += .18 * slide * hit(.047, .009, .023)
    if metal:
        energy += .42 * texture(t, 600, 1380) * hit(.011, .001, .012)
        energy = signal.sosfilt(signal.butter(5, 1490, fs=RATE, output='sos'), energy)
    else:
        grit = texture(t, 960, 4500)
        for _ in range(14):
            energy += rng.uniform(.025, .108) * grit * hit(rng.uniform(.015, .084), .0004, .0024)
    if landing:
        energy += .57 * texture(t, 63, 210) * hit(.016, .004, .045)
    energy = signal.sosfilt(signal.butter(2, 63, 'highpass', fs=RATE, output='sos'), energy)
    name = f'ag-{kind}-{surface}-{i+1}.wav'
    level = (.44 if landing else .154) if metal else (.63 if landing else .305)
    master(PUBLIC/'audio'/name, energy[:, None], 'foley', level, .76)


# Four-bar stems: open fifth resolving upwards, falling minor ninth, suspended fourth.
SCORES = {
    'win': (100, [(38,45,52,57,62), (34,41,50,53,60), (36,43,50,55,60), (38,45,50,57,64)]),
    'loss': (76, [(38,45,53,57,64), (36,43,52,55,62), (34,41,50,53,60), (33,40,48,52,58)]),
    'tie': (88, [(38,45,50,55,60), (38,45,52,57,60), (36,43,50,55,62), (36,43,50,57,62)])
}


def string(t, midi, duration, attack, drive):
    # Bowed ensemble, independent attacks and tuning drift across the stereo field.
    result = np.zeros((len(t), 2))
    hz = 440 * 2**((midi-69)/12)
    for cents, pan in [(-6, .18), (1.2, .51), (5, .84)]:
        phase = TAU * hz * 2**(cents/1200) * t + rng.uniform(0, TAU)
        phase += .071*np.sin(TAU*rng.uniform(4.1, 5.4)*t + rng.uniform(0, TAU))
        phase += .14*np.sin(TAU*.67*t + rng.uniform(0, TAU))
        x = sum(np.sin(k*phase) / k**1.35 for k in range(1, 11))
        x = np.tanh(x * drive) * .38
        env = (1 - np.exp(-t / attack)) * np.exp(-1.22*t/duration)
        env *= np.exp(-5*np.maximum(0, t-duration)/.68)
        result[:, 0] += x*env*(1-pan)
        result[:, 1] += x*env*pan
    return result


def drum(accent):
    t = clock(.82)
    strike = np.sin(TAU*(54*t + 1.7*(1-np.exp(-44*t)))) * np.exp(-7*t)
    strike += .47*np.sin(TAU*(96*t+.52*(1-np.exp(-40*t)))) * np.exp(-12*t)
    strike += texture(t, 165, 1550) * .24 * np.exp(-51*t)
    if accent:
        strike += texture(t, 790, 5100) * .19 * np.exp(-22*t)
    return strike[:, None] * (1 - np.exp(-930*t[:,None]))


def write_score(name, loop):
    bpm, chords = SCORES[name]
    beat = 60 / bpm
    length = round((16*beat if loop else 3.76) * RATE)
    mix = np.zeros((length, 2))

    def add(start, data, gain):
        at = round(start*RATE)
        end = min(length-at, len(data))
        mix[at:at+end] += gain * data[:end]
        if loop and end < len(data):
            mix[:len(data)-end] += gain * data[end:]

    if loop:
        events = [(4*i*beat, chord, 4*beat) for i, chord in enumerate(chords)]
    else:
        times = {'win': [0, .53, 1.03], 'loss': [0, .84, 1.66], 'tie': [0, .68, 1.31]}[name]
        events = [(times[0], chords[0], times[1]), (times[1], chords[1], times[2]-times[1]),
                  (times[2], chords[-1], 2.65-times[2])]
    for at, notes, sustain in events:
        t = clock(sustain + .75)
        for i, midi in enumerate(notes):
            bow = .055 + .042*i if loop else .015 + .019*i
            data = string(t, midi, sustain, bow, .87 if loop else 1.28)
            add(at, data, [.65, .46, .41, .32, .28][i])
        sub = np.sin(TAU*440*2**((notes[0]-81)/12)*t) * (1-np.exp(-42*t))*np.exp(-3*t/sustain)
        add(at, sub[:, None], .42)
        add(at, drum(not loop), .74 if loop else 1.25)
    if loop:
        groove = {'win': (0, 1.5, 2.75, 3.5), 'loss': (0, 2.5), 'tie': (0, 1.75, 3)}[name]
        for bar, chord in enumerate(chords):
            for i, b in enumerate(groove):
                at = (4*bar+b)*beat
                add(at, drum(i == 1), .32 if i else .24)
                t = clock(.46)
                pulse = string(t, chord[1 if i % 2 else 0], .13, .007, 1.12)
                add(at, pulse, .4)
            for i in range(8):
                t = clock(.21)
                brush = texture(t, 920, 6100)*np.exp(-45*t) * (1-np.exp(-500*t))
                add((4*bar+i*.5)*beat, brush[:, None], .025 if i % 2 else .046)
    else:
        t = clock(1.04)
        sweep = texture(t, 255, 3180) * np.sin(np.pi*t/1.04)**2
        add(.04, sweep[:,None], .065)
        add(1.08 if name=='win' else .12, drum(True), .42)
    # Four unequal early reflections, with the tail wrapped only for the score screen.
    dry = mix.copy()
    for ms, scale in [(39,.15), (87,.12), (182,.082), (281,.061), (459,.043)]:
        samples = ms * 48
        mix[samples:] += scale * dry[:-samples, ::-1]
        if loop:
            mix[:samples] += scale * dry[-samples:, ::-1]
    if not loop:
        mix[-RATE:] *= np.linspace(1,0,RATE)[:,None]**1.6
    filename = ('music/board-' if loop else 'audio/ag-result-') + name + '.wav'
    master(PUBLIC/filename, mix, 'music' if loop else 'cue', .48 if loop else .633, .94, loop)


if __name__ == '__main__':
    metal = json.loads((DOC/'audio-metal-1312.json').read_text(encoding='utf-8'))
    for material in ['stone','metal']:
        for kind, count in [('step',4),('land',2)]:
            for i in range(count):
                boot(kind, material, i)
    for outcome in SCORES:
        for loop in (False, True):
            write_score(outcome, loop)
    for name, item in report.items():
        item['source'] = 'Shot Rush DSP 2.0.0'
        if name in metal:
            samples = np.fromfile(PUBLIC/'audio'/name, dtype='<i2', offset=44) / 32768
            powers = abs(np.fft.rfft(samples))**2
            freq = np.fft.rfftfreq(len(samples), 1/RATE)
            fraction = powers[(freq>=2000) & (freq<7000)].sum() / powers.sum()
            metal[name]['after'] = dict(rmsDbfs=item['rmsDbfs'], peakDbfs=item['peakDbfs'], band2to7kFraction=fraction)
            assert fraction < .01
        print(name, round(item['rmsDbfs'],1), round(item['peakDbfs'],1))
    bank = json.loads((DOC/'audio-mastering-1313.json').read_text(encoding='utf-8'))
    bank.update({name: item for name,item in report.items() if name in bank})
    assert len(bank)==198 and len(report)==18
    for key, data in [('mastering-0518',bank), ('mastering-1313',bank), ('summary-0518',summarize(bank)),
                      ('metal-1312',metal), ('mastering-200',report)]:
        (DOC/f'audio-{key}.json').write_text(json.dumps(data,indent=2)+'\n', encoding='utf-8')
