"""Shot Rush • Ten marks. Render the original stereo streak cues offline."""
import json
from pathlib import Path

import numpy as np
from scipy import signal

from audio_metrics import summarize
from compose_afterglow import RATE, TAU, clock, master, report

ROOT = Path(__file__).resolve().parents[2]
BANK = ROOT / 'public/audio'
DOC = ROOT / 'docs'

# Beat positions (seconds), semitones above D3, accents. The first strike is
# immediate even when the player earns several marks from the same impact.
SCORES = [
    (1.04, [(0, 0, 1), (.046, 7, .53)]),
    (1.24, [(0, 0, .86), (.131, 7, 1)]),
    (1.45, [(0, 0, .8), (.10, 3, .66), (.22, 10, 1)]),
    (1.62, [(0, 7, 1), (.17, 5, .64), (.265, 12, 1)]),
    (2.05, [(0, 0, 1), (.09, 7, .64), (.24, 12, .88), (.405, 15, 1)]),
    (2.10, [(0, 10, .93), (.087, 7, .62), (.25, 3, .82), (.373, 14, 1)]),
    (2.19, [(0, 5, .96), (.17, 12, .88), (.26, 15, .68), (.435, 17, 1)]),
    (2.26, [(0, 0, .96), (.085, 3, .62), (.24, 10, .86), (.32, 14, .64), (.48, 19, 1)]),
    (2.38, [(0, 7, 1), (.11, 12, .85), (.225, 17, .7), (.45, 15, .82), (.56, 22, 1)]),
    (2.65, [(0, 0, 1), (.096, 7, .74), (.20, 12, .88), (.39, 19, .94), (.483, 15, .66), (.68, 24, 1)])
]


def envelope(t, attack, decay):
    return -np.expm1(-t / attack) * np.exp(-t / decay)


def noise(rng, t, low, high):
    filt = signal.butter(2, [low, high], fs=RATE, btype='bandpass', output='sos')
    x = signal.sosfilt(filt, rng.standard_normal(len(t)))
    return x / x.std()


def string(t, hz, sustain):
    # Stiff string with a short pitch scoop, pick scrape and harmonic damping.
    phase = TAU * hz * (t + .00032 * (1 - np.exp(-72 * t)))
    x = np.zeros_like(t)
    for k, level in enumerate([1, .7, .46, .23, .11, .14, .055, .065, .041], 1):
        x += level * np.sin(phase * k * (1 + .00008 * k**2)) * np.exp(-t * k * 1.95)
    return np.tanh(x * 1.4) * envelope(t, .002, sustain)


def drum(t, rng):
    body = np.sin(TAU * (61 * t + 2.4 * (1 - np.exp(-45 * t))))
    shell = np.sin(TAU * (114 * t + .33 * (1 - np.exp(-18 * t))))
    click = noise(rng, t, 1300, 6400) * envelope(t, .0006, .014)
    return (body + .52 * shell) * envelope(t, .001, .121) + .42 * click


def render(stage, length, score):
    rng = np.random.default_rng(21200 + stage)
    t = clock(length)
    sound = np.zeros((len(t), 2))
    finish = score[-1][0]
    sound += (.88 * drum(t, rng))[:, None]
    # Steel latch with a second, lower return. Accent differs from the headshot cue.
    for offset, pan in [(0, -.19), (.036, .21)]:
        n = round(offset * RATE)
        u = t[:len(t)-n]
        snap = noise(rng, u, 640, 2750) * envelope(u, .001, .022)
        ring = sum(np.sin(TAU * f * u) for f in (883, 1348, 2029)) * envelope(u, .001, .042)
        sound[n:] += (.24 * snap + .086 * ring)[:, None] * [1-pan, 1+pan]
    for i, (at, note, accent) in enumerate(score):
        last = i == len(score) - 1
        n = round(at * RATE)
        u = t[:len(t)-n]
        pitch = 146.8324 * 2 ** (note / 12)
        position = .14 * (-1 if i % 2 else 1)
        lead = string(u, pitch, .46 if last else .16)
        sound[n:] += (.57 * accent * lead)[:, None] * [1-position, 1+position]
        if stage >= 4 and not last:
            sound[n:] += (.15 * accent * noise(rng, u, 450, 3200) * envelope(u, .001, .019))[:, None]
        if last and stage >= 5:
            sound[n:] += (.65 * drum(u, rng))[:, None]
    # Ghost notes and muted low answers leave space for footsteps between accents.
    responses = {
        5: [(.56, 0, .31)],
        6: [(.55, -2, .47), (.644, -5, .26)],
        7: [(.60, -2, .35), (.77, 5, .22)],
        8: [(.64, -4, .34), (.72, -4, .26), (.88, 3, .26)],
        9: [(.77, -5, .54), (.99, 2, .26)],
        10: [(.82, 0, .5), (.92, -5, .29), (1.13, 0, .46)]
    }
    for at, note, level in responses.get(stage, []):
        n = round(at * RATE)
        u = t[:len(t)-n]
        bass = string(u, 73.4162 * 2 ** (note / 12), .19)
        rim = noise(rng, u, 160, 1900) * envelope(u, .001, .048)
        sound[n:] += (level * (bass + .58 * drum(u, rng) + .28 * rim))[:, None]
    # Root pedal, restrained brass section and stereo room. Low end stays central.
    sound += (.36 * np.sin(TAU * 73.4162 * t) * envelope(t, .008, .25 + stage * .027))[:, None]
    chord = [[0, 7], [-2, 5, 10], [-4, 3, 12], [-5, 2, 7], [0, 7, 15]][(stage - 1) % 5]
    n = round(finish * RATE)
    u = t[:len(t)-n]
    for ch, detune in enumerate([.997, 1.003]):
        for tone in chord:
            phase = TAU * 146.8324 * detune * 2 ** (tone / 12) * u
            brass = np.tanh(1.27 * np.sin(phase) + .46 * np.sin(phase * 2) + .2 * np.sin(phase * 3))
            sound[n:, ch] += (.14 + stage * .009) * brass * envelope(u, .028, .19 + stage * .024)
        if stage >= 6:
            sweep = noise(rng, t, 360, 3600) * np.exp(-np.abs(t - finish) * 12)
            sound[:, ch] += .098 * sweep
            air = noise(rng, u, 3900, 8900) * envelope(u, .003, .09 + .007 * stage)
            sound[n:, ch] += (.06 if stage < 9 else .105) * air
            if stage == 10:
                # Wide, low D/A resolution underneath the last high note.
                for hz in (73.4162, 110, 146.8324):
                    phase = TAU * hz * detune * u
                    growl = np.tanh(2.1 * np.sin(phase) + .72 * np.sin(phase * 3))
                    sound[n:, ch] += .22 * growl * envelope(u, .09, .61)
        room = clock(.78)
        impulse = noise(rng, room, 220, 4200) * envelope(room, .012, .13 + stage * .008)
        impulse /= np.linalg.norm(impulse)
        wet = signal.fftconvolve(sound[:, ch], impulse)[:len(t)]
        sound[:, ch] += (.155 + .012 * stage) * wet
    master(BANK / f'ag-confirm-kill-{stage}.wav', sound, 'cue', .55, drive=1.12)


if __name__ == '__main__':
    for number, (duration, pattern) in enumerate(SCORES, 1):
        render(number, duration, pattern)
    bank = json.loads((DOC / 'audio-mastering-1313.json').read_text(encoding='utf-8'))
    for name, row in report.items():
        row['source'] = 'Shot Rush DSP 2.1.2'
        print(name, round(row['truePeakEstimateDbfs'], 1), round(row['rmsDbfs'], 1))
    bank.update(report)
    manifest = BANK / 'manifest.json'
    names = [n for n in json.loads(manifest.read_text(encoding='utf-8')) if n not in report]
    index = names.index('ag-confirm-kill-head.wav')
    names[index:index] = report.keys()
    assert len(names) == 198 and set(names) == bank.keys() and len(report) == 10
    manifest.write_text(json.dumps(names, indent=2) + '\n', encoding='utf-8')
    for key, data in [('mastering-0518', bank), ('mastering-1313', bank), ('summary-0518', summarize(bank)),
                      ('mastering-212', report)]:
        (DOC / f'audio-{key}.json').write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')
