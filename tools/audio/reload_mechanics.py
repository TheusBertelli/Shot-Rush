"""Render the 40 original close-mic reload events. Run offline from the repository root."""
from pathlib import Path
import wave
import numpy as np
from scipy import signal

RATE = 48000
# Housing resonance, contact brightness, damping, sliding travel, component mass.
PROFILES = {
    'smg':      (337, 3750, .019, .079, .78),
    'pistol':   (413, 4680, .014, .049, .63),
    'sniper':   (272, 3120, .027, .123, .98),
    'lmg':      (219, 2940, .034, .131, 1.10),
    'launcher': (166, 1970, .045, .155, 1.27),
    'shotgun':  (239, 2250, .024, .113, 1.08),
    'rifle':    (295, 3470, .022, .085, .91),
    'laser':    (367, 4010, .018, .075, .74),
}
# Latch, withdrawal, seating, action, return to battery. The simulation owns timing.
EVENTS = [
    ('reload', .258, .31, [(0, .8, 1.3), (.027, .51, 1.95)]),
    ('stage1', .335, .39, [(0, .68, 1), (.62, .84, .84), (.77, .21, 1.53)]),
    ('stage2', .363, .50, [(0, .25, 1.22), (.46, 1, .76), (.53, .65, 1.3), (.77, .2, 1.64)]),
    ('stage3', .36, .45, [(0, .89, 1.35), (.92, .8, .92), (1.04, .32, 1.6)]),
    ('loaded', .23, .32, [(0, 1, .85), (.022, .33, 1.85)])
]

def render(kind, step):
    freq, bright, decay, travel, mass = PROFILES[kind]
    event, duration, peak, hits = EVENTS[step]
    # Longer slides and heavier housings need more time for the tail to decay.
    duration += (decay - .022) * 2 + (travel - .085) * (.48 if step in (1, 2, 3) else .12)
    rng = np.random.default_rng(22000 + 10 * list(PROFILES).index(kind) + step)
    t = np.arange(round(duration * RATE)) / RATE
    def texture(low, high):
        sos = signal.butter(2, [low, high], btype='bandpass', fs=RATE, output='sos')
        x = signal.sosfilt(sos, rng.normal(size=len(t)))
        return x / np.std(x)
    length = travel * (1 if 0 < step < 4 else .38)
    # Cloth against a textured grip, then a slide with uneven resistance.
    x = .03 * texture(170, 1100) * np.exp(-t/.054)
    if 0 < step < 4:
        glide = np.sin(np.pi * np.minimum(t / length, 1)) ** 1.25
        x += texture(730, bright * 1.6) * glide * (.09 + .035 * texture(36, 95))
    def contact(at, gain, ratio):
        u = np.maximum(0, t-at)
        strike = np.minimum(1, u * 13000) * gain
        body = texture(100, freq*2.3) * mass * .63 * np.exp(-u/decay)
        clack = texture(bright*.48, bright*2.1) * np.exp(-u/.0047)
        for harmonic in (1, 1.73, 3.43, 5.21):
            ring = freq * harmonic * ratio * rng.uniform(.97, 1.03)
            body += .37 * np.sin(2*np.pi*ring*u) * np.exp(-u * harmonic**.4 / decay)
        return (body + clack) * strike
    for when, strength, ratio in hits:
        x += contact(.002 + when * (1 if step in (0,4) else length), strength, ratio)
    if kind == 'lmg' and step in (1, 2):
        for i in range(5):
            x += contact(.023*(i+1), .16, 2 + .09*i)
    if kind == 'shotgun' and step == 2:
        x += contact(.135, .48, 1.68)
    if kind == 'laser' and step == 3:
        x += texture(1300, 2300) * .095 * np.sin(np.pi*np.minimum(t/.14,1))**2
    # Short early reflections, no room wash on the spatial bus.
    for delay, level in [(373,.083),(604,-.049),(973,.033)]:
        x[delay:] += level * x[:-delay]
    x = signal.sosfilt(signal.butter(2, [78, 12700], btype='bandpass', fs=RATE,output='sos'),x)
    x = np.tanh(x * .84) * np.clip(t/.001,0,1) * np.clip((duration-t)/.027,0,1)
    x *= peak / np.max(np.abs(signal.resample_poly(x,4,1)))
    return np.rint(x * 32767).astype('<i2')

if __name__ == '__main__':
    for kind in PROFILES:
        for step, (event, *_) in enumerate(EVENTS):
            pcm = render(kind, step)
            file = Path('public/audio') / f'ag-{event}-{kind}.wav'
            with wave.open(str(file), 'wb') as target:
                target.setparams((1, 2, RATE, 0, 'NONE', 'NONE'))
                target.writeframes(pcm.tobytes())
            values = pcm.astype(float)/32768
            rms = np.mean(values**2)**.5
            peak = np.abs(signal.resample_poly(values,4,1)).max()
            print(file.name, round(20*np.log10(rms),2), round(20*np.log10(peak),2))
    import hashlib
    import json
    from audio_metrics import summarize
    doc = Path('docs')
    master = json.loads((doc / 'audio-mastering-1313.json').read_text(encoding='utf-8'))
    for kind in PROFILES:
        for event, *_ in EVENTS:
            file = Path('public/audio') / f'ag-{event}-{kind}.wav'
            with wave.open(str(file), 'rb') as src:
                assert src.getframerate() == RATE and src.getnchannels() == 1
                samples = np.frombuffer(src.readframes(src.getnframes()), dtype='<i2') / 32768.
            rms = float(np.sqrt(np.mean(samples**2)))
            peak = float(np.abs(samples).max())
            true = float(np.abs(signal.resample_poly(samples, 4, 1)).max())
            assert .001 < rms and true < .708 and abs(samples.mean()) < .005
            master[file.name].update(seconds=len(samples)/RATE, peak=peak, peakDbfs=float(20*np.log10(peak)),
                rms=rms, rmsDbfs=float(20*np.log10(rms)), truePeakEstimateDbfs=float(20*np.log10(true)),
                clippedSamples=int((abs(samples) >= .9999).sum()), dcOffset=float(samples.mean()),
                sampleRate=RATE, channels=1, bits=16, stereoCorrelation=1., bytes=file.stat().st_size,
                sha256=hashlib.sha256(file.read_bytes()).hexdigest(), source='Shot Rush DSP 2.2.0')
    for key, data in [('mastering-0518', master), ('mastering-1313', master), ('summary-0518', summarize(master))]:
        (doc / f'audio-{key}.json').write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')
