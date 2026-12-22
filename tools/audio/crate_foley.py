"""Rebuild only the mono wooden foot contacts, using the existing offline mastering tools."""
from pathlib import Path
import json
import numpy as np
from scipy import signal
from compose_afterglow import RATE, clock, master, report
from audio_metrics import summarize

ROOT = Path(__file__).resolve().parents[2]


def contact(index, landing):
    # A heel strike, sole compression and a short scuff share one onset.
    rng = np.random.default_rng(162170 + index + 10 * landing)
    t = clock((.356, .391)[index] if landing else (.229, .246, .237, .258)[index])
    velocity = rng.uniform(.94, 1.06)
    duration = velocity * (1.48 if landing else 1.0)

    def band(lo, hi):
        sos = signal.butter(2, [lo, hi], btype='bandpass', fs=RATE, output='sos')
        noise = signal.sosfilt(sos, rng.standard_normal(len(t)))
        return noise / np.std(noise)

    def envelope(start, rise, decay):
        x = np.maximum(0, t - start - .012)
        return (1 - np.exp(-x / rise)) * np.exp(-x / (decay * duration))

    # Broad bands avoid the sustained sub-bass note of the previous crate.
    pressure = band(91 if landing else 136, 278) * envelope(.001, .0019, .026)
    grain = band(415, 1030) * envelope(.001, .0007, .014)
    tread = band(1470, 4490) * envelope(.0005, .0009, .009)
    heel = .85 * pressure + .57 * grain + .25 * tread
    # Short, damped, inharmonic modes of a braced wooden panel.
    plank = np.zeros_like(t)
    for freq, gain, decay in [(165, .35, .031), (301, .57, .023), (493, .43, .018), (828, .24, .012)]:
        f = freq * velocity * rng.uniform(.95, 1.05)
        phase = rng.uniform(-np.pi, np.pi)
        plank += gain * np.sin(2*np.pi*f*t + phase) * envelope(.002, .0007, decay)
    roll = rng.uniform(.014, .024)
    sole = .38 * band(210, 538) * envelope(roll, .004, .023)
    scuff = .14 * band(880, 3240) * envelope(roll, .012, .029)
    # The boot brushes across the lid just before it bears weight.
    slide = .12 * band(800, 3680) * envelope(-.0115, .0038, .019)
    grit = band(1040, 5720)
    for _ in range(12):
        grain_time = rng.uniform(.01, .073)
        slide += grit * rng.uniform(.03, .14) * envelope(grain_time, .0005, .002)
    x = .83 * heel + .66 * plank + 1.38 * sole + 1.87 * scuff + slide
    if landing:
        x += .65 * band(78, 181) * envelope(.006, .003, .047)
        x += .25 * band(310, 886) * envelope(.029, .002, .033)
    return signal.sosfilt(signal.butter(2, 68, btype='highpass', fs=RATE, output='sos'), x)


def main():
    # Keep the quieter metal reference at least 1.7 dB below the median landing.
    for action, count, ceiling, drive in [('step', 4, .306, .57), ('land', 2, .67, .95)]:
        for i in range(count):
            name = f'ag-{action}-wood-{i + 1}.wav'
            wave = contact(i, action == 'land')
            master(ROOT/'public/audio'/name, wave[:, None], 'foley', ceiling, drive)
            report[name]['source'] = 'Arena Afterglow DSP 1.6.2-hotfix.1q · wooden crate'
    docs = ROOT/'docs'
    bank = json.loads((docs/'audio-mastering-1313.json').read_text(encoding='utf-8'))
    assert len(bank) == 198 and len(report) == 6 and report.keys() <= bank.keys()
    bank.update(report)
    for path, data in [('audio-mastering-0518', bank), ('audio-mastering-1313', bank),
                       ('audio-summary-0518', summarize(bank))]:
        (docs/f'{path}.json').write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
