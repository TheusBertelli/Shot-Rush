// Shared acoustic bus. No external impulse-response assets or per-source convolvers.
export function acousticProfile(distance, kind = 'world') {
    const d = Math.max(0, Number.isFinite(distance) ? distance : 0), t = 1 - Math.exp(-d / 24);
    const send = kind === 'weapons' ? .025 : kind === 'explosion' ? .045 : kind === 'impact' ? .030 : 0;
    return { cutoff: Math.round(19000 * Math.pow(1800 / 19000, t)), wet: send * (1 + 1.6 * t) };
}
export function category(key) {
    if (key === 'menu')
        return 'music';
    if (/^confirm-/.test(key) || key === 'armor-break')
        return 'feedback';
    if (/^(ui-|count-|result-)/.test(key))
        return 'ui';
    if (/^(step|land)-/.test(key))
        return 'movement';
    if (/^(shot|equip|reload|stage[123]|loaded|empty)-/.test(key) || key === 'rocket-loop')
        return 'weapons';
    if (/^(hurt|death)$/.test(key))
        return 'vocals';
    return 'world';
}
export function impulseResponse(c) {
    const n = Math.round(c.sampleRate * .68), b = c.createBuffer(2, n, c.sampleRate);
    let seed = 82311;
    const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296 * 2 - 1;
    };
    for (let ch = 0; ch < 2; ch++) {
        const x = b.getChannelData(ch);
        let low = 0;
        for (let i = 0; i < n; i++) {
            const t = i / c.sampleRate;
            low += .28 * (rand() - low);
            x[i] = low * Math.exp(-t / .145) * (1 - Math.exp(-t / .023)) * .035;
        }
        for (const [ms, a] of [[12, .24], [23, -.17], [36, .14], [57, .10], [83, -.075], [121, .045]])
            x[Math.round((ms + ch * 3) * c.sampleRate / 1000)] += a;
    }
    // Normalize total stereo impulse energy (unit energy per channel on average).
    let sum = 0;
    for (let ch = 0; ch < 2; ch++)
        for (const x of b.getChannelData(ch))
            sum += x * x;
    const scale = Math.sqrt(2 / Math.max(sum, 1e-12));
    for (let ch = 0; ch < 2; ch++) {
        const x = b.getChannelData(ch);
        for (let i = 0; i < x.length; i++)
            x[i] *= scale;
    }
    return b;
}
// Safety net for browsers that reject IEEE float through native decodeAudioData.
export function decodeFloatWave(c, buffer) {
    const v = new DataView(buffer), tag = o => String.fromCharCode(...new Uint8Array(buffer, o, 4));
    if (v.byteLength < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE' || v.getUint32(4, true) + 8 !== v.byteLength)
        throw Error('Invalid WAV');
    let fmt = null, data = null;
    for (let p = 12; p + 8 <= v.byteLength;) {
        const n = v.getUint32(p + 4, true), o = p + 8;
        if (o + n > v.byteLength)
            throw Error('Truncated WAV');
        if (tag(p) === 'fmt ' && n >= 16)
            fmt = o;
        if (tag(p) === 'data')
            data = [o, n];
        p = o + n + (n & 1);
    }
    if (fmt === null || !data || v.getUint16(fmt, true) !== 3 || v.getUint16(fmt + 2, true) !== 2 || v.getUint32(fmt + 4, true) !== 48000 || v.getUint16(fmt + 12, true) !== 8 || v.getUint16(fmt + 14, true) !== 32 || data[1] % 8 || !data[1] || data[1] > 60 * 48000 * 8)
        throw Error('Unsupported WAV');
    const b = c.createBuffer(2, data[1] / 8, 48000);
    for (let ch = 0; ch < 2; ch++) {
        const out = b.getChannelData(ch);
        for (let i = 0; i < out.length; i++) {
            const x = v.getFloat32(data[0] + i * 8 + ch * 4, true);
            out[i] = Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0;
        }
    }
    return b;
}
// The current bank uses PCM16; keep the old Float32 decoder for legacy files.
export function decodePcmWave(c, buffer) {
    const v = new DataView(buffer), tag = o => String.fromCharCode(...new Uint8Array(buffer, o, 4));
    if (v.byteLength < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE' || v.getUint32(4, true) + 8 !== v.byteLength)
        throw Error('Invalid WAV');
    let fmt = null, data = null;
    for (let p = 12; p + 8 <= v.byteLength;) {
        const n = v.getUint32(p + 4, true), o = p + 8;
        if (o + n > v.byteLength)
            throw Error('Truncated WAV');
        if (tag(p) === 'fmt ' && n >= 16)
            fmt = o;
        if (tag(p) === 'data')
            data = [o, n];
        p = o + n + (n & 1);
    }
    if (fmt === null || !data || v.getUint16(fmt, true) !== 1 || v.getUint16(fmt + 14, true) !== 16)
        throw Error('Unsupported PCM WAV');
    const channels = v.getUint16(fmt + 2, true), sr = v.getUint32(fmt + 4, true), align = channels * 2;
    if (![1, 2].includes(channels) || sr < 8000 || sr > 192000 || v.getUint16(fmt + 12, true) !== align || v.getUint32(fmt + 8, true) !== sr * align || !data[1] || data[1] % align || data[1] > 60 * sr * align)
        throw Error('Unsupported PCM WAV');
    const b = c.createBuffer(channels, data[1] / align, sr);
    for (let ch = 0; ch < channels; ch++) {
        const out = b.getChannelData(ch);
        for (let i = 0; i < out.length; i++)
            out[i] = v.getInt16(data[0] + i * align + ch * 2, true) / 32768;
    }
    return b;
}
export async function decodeSample(c, bytes) {
    try {
        return await c.decodeAudioData(bytes.slice(0));
    }
    catch {
        try {
            return decodePcmWave(c, bytes);
        }
        catch {
            return decodeFloatWave(c, bytes);
        }
    }
}
export const BUS_GAINS = Object.freeze({ weapons: .70, world: .62, vocals: .65, movement: .86, feedback: .84, ui: .78 });
export function polyphonyGain(voices) {
    return Math.min(1, Math.sqrt(2.5 / Math.max(2.5, voices)));
}
