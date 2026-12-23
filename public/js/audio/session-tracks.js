import { decodeSample } from './mix.js';

// Music uses a media element so that a full song need not live in a decoded PCM buffer.
// The optional personal pack and the stock PCM fallback use the original loop path.
export function startMenuTrack(mixer) {
    const ctx = mixer.ctx;
    if (mixer.streamFailed || typeof Audio === 'undefined' || !ctx.createMediaElementSource ||
        mixer.samples.get('menu')?.[0]?.afterglowSource !== 'original') return false;
    const media = new Audio();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    let node;
    try {
        node = ctx.createMediaElementSource(media);
        node.connect(gain);
        gain.connect(mixer.music);
    } catch {
        node?.disconnect();
        gain.disconnect();
        return false;
    }
    const src = {
        stop() {
            media.onerror = null;
            media.pause();
            media.removeAttribute('src');
            media.load();
            node.disconnect();
            gain.disconnect();
        }
    };
    const fallback = () => {
        if (mixer.loops.get('menu')?.src !== src) return;
        mixer.streamFailed = true;
        mixer.stopLoop('menu');
        mixer.syncMusic();
    };
    mixer.loops.set('menu', { src, gain, media, spatial: false });
    media.loop = true;
    media.onerror = fallback;
    media.src = './music/silent-extraction.mp3';
    media.play().catch(fallback);
    return true;
}

export async function loadRoundVoices(mixer) {
    await Promise.all(['win', 'loss'].map(async outcome => {
        try {
            const res = await fetch('./music/round-' + outcome + '.wav');
            if (!res.ok) return;
            const buffer = await decodeSample(mixer.ctx, await res.arrayBuffer());
            if (buffer) mixer.samples.set('result-round-' + outcome, [buffer]);
        } catch {
            // A missing voice must never block a round or the rest of the bank.
        }
    }));
}
