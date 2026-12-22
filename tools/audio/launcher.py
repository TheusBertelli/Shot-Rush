"""Render Shot Rush's spatial launcher bank. Run offline with NumPy and SciPy."""
import json
from pathlib import Path

import numpy as np
from scipy import signal

from audio_metrics import summarize
from compose_afterglow import RATE, TAU, clock, master, report

ROOT = Path(__file__).resolve().parents[2]
BANK = ROOT / 'public/audio'
DOC = ROOT / 'docs'
rng = np.random.default_rng(211)


def band(t, low, high):
    sos = signal.butter(2, (low, high), fs=RATE, btype='bandpass', output='sos')
    data = signal.sosfilt(sos, rng.standard_normal(len(t)))
    return data / data.std()


def pulse(t, start, attack, tail):
    u = np.maximum(0., t - start)
    return -np.expm1(-u / attack) * np.exp(-u / tail)


def body(t, start, hz, drop, decay):
    u = np.maximum(0., t - start)
    phase = TAU * (hz * u + drop * .034 * -np.expm1(-u / .034))
    return (np.sin(phase) + .31 * np.sin(phase * 2.04)) * pulse(t, start, .002, decay)


def space(dry, length):
    # Small early reflections, then progressively darker diffuse energy.
    t = clock(length)
    impulse = band(t, 90, 2100) * pulse(t, .044, .022, length / 7)
    impulse += band(t, 47, 480) * pulse(t, .074, .05, length / 6)
    impulse *= .24 / np.linalg.norm(impulse)
    for delay, gain in [(.024, .12), (.056, -.095), (.113, .068), (.183, -.044)]:
        impulse[int(RATE * (delay + rng.uniform(-.003, .003)))] += gain
    return dry + signal.fftconvolve(dry, impulse)[:len(dry)]


def write(key, x, group='combat', peak=.53):
    master(BANK / f'ag-{key}.wav', x[:, None], group, peak, .88, loop=group == 'loop')


def fire(i):
    t = clock(1.3 + .056 * i)
    # The short high-frequency release precedes a low pressure pulse and exhaust.
    dry = .42 * band(t, 1100, 5800) * pulse(t, 0, .0004, .011)
    dry += .94 * body(t, .004, 74 + 3 * i, 166, .074)
    dry += .44 * band(t, 135, 620) * pulse(t, .004, .002, .086)
    dry += .29 * band(t, 320, 2100) * pulse(t, .022, .017, .108)
    dry += .13 * band(t, 68, 165) * pulse(t, .052, .03, .161)
    write(f'shot-launcher-{i}', space(dry, 1.1))


def blast(i):
    t = clock(2.04 + i * .083)
    dry = .67 * band(t, 250, 4100) * pulse(t, 0, .00065, .019)
    dry += .92 * body(t, .004, 46 + 2 * i, 101, .138)
    dry += .62 * band(t, 52, 290) * pulse(t, .006, .003, .169)
    dry += .24 * band(t, 170, 1420) * pulse(t, .016, .004, .126)
    dry += .24 * band(t, 42, 134) * pulse(t, .085, .047, .31)
    debris = band(t, 580, 4200)
    for delay in rng.uniform(.096, .61, 13):
        dry += debris * pulse(t, delay, .00058, .014) * .16 * np.exp(-3 * delay)
    write(f'explosion-{i}', space(dry, 1.78), peak=.49)


def motor():
    # A circular crossfade keeps the moving source continuous over the loop seam.
    t = clock(2.94)
    jets = .69 * band(t, 124, 510) + .26 * band(t, 680, 2200) + .14 * band(t, 42, 160)
    x = jets * (1 + .16 * np.sin(TAU * 14 * t) + .09 * np.sin(TAU * 32 * t))
    n = round(.24 * RATE)
    a = np.linspace(0., np.pi / 2, n)
    x[:n] = x[-n:] * np.cos(a) + x[:n] * np.sin(a)
    write('rocket-loop', x[:-n], 'loop', .40)


def hardware():
    # Different envelopes for lifting, latch travel, insertion and lock.
    patterns = {
        'equip': (.49, [.014, .15, .209]),
        'empty': (.19, [.003, .045]),
        'reload': (.43, [.004, .08, .221]),
        'stage1': (.59, [.015, .074, .258]),
        'stage2': (.61, [.026, .228, .327]),
        'stage3': (.60, [.052, .119, .196]),
        'loaded': (.41, [.005, .061, .073])
    }
    for index, (kind, (length, times)) in enumerate(patterns.items()):
        t = clock(length)
        dry = band(t, 238, 1300) * pulse(t, .007, .033, length * .28) * .18
        for j, delay in enumerate(times):
            tone = 190 + (index * 73 + j * 49) % 260
            dry += .38 * band(t, 565, 3300) * pulse(t, delay, .0007, .013)
            dry += .35 * body(t, delay, tone, tone * .6, .019)
            dry += .23 * band(t, 85, 440) * pulse(t, delay + .002, .001, .028)
        write(kind + '-launcher', dry, 'foley', .45 if kind == 'empty' else .52)


if __name__ == '__main__':
    for i in range(1, 4):
        fire(i)
        blast(i)
    motor()
    hardware()
    bank = json.loads((DOC / 'audio-mastering-1313.json').read_text(encoding='utf-8'))
    for name, row in report.items():
        row['source'] = 'Shot Rush DSP 2.1.1'
        print(name, round(row['truePeakEstimateDbfs'], 1), round(row['rmsDbfs'], 1))
    assert len(bank) == 198 and len(report) == 14 and report.keys() <= bank.keys()
    bank.update(report)
    for key, data in [('mastering-0518', bank), ('mastering-1313', bank), ('summary-0518', summarize(bank)),
                      ('mastering-211', report)]:
        (DOC / f'audio-{key}.json').write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')
