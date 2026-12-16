// Optional local pack. Stock files are never overwritten; only exact manifest slots are accepted.
export const PROFILE_KEY = 'afterglow.audio.profile.v137';
export function audioProfile(storage) {
    try {
        return (storage ?? globalThis.localStorage)?.getItem(PROFILE_KEY) === 'custom' ? 'custom' : 'original';
    }
    catch {
        return 'original';
    }
}
export function validatePack(raw, names) {
    const slots = new Set(names), result = new Map();
    if (raw?.schema !== 1 || typeof raw.revision !== 'string' || !/^[-a-zA-Z0-9_]{1,80}$/.test(raw.revision) || !Array.isArray(raw.tracks))
        return result;
    for (const name of raw.tracks)
        if (typeof name === 'string' && /^ag-[a-z0-9-]+\.wav$/.test(name) && slots.has(name))
            result.set(name, `./audio/custom/${name}?pack=${raw.revision}`);
    return result;
}
export async function loadCustomPack(names, fetcher = globalThis.fetch, profile = audioProfile()) {
    if (profile === 'original')
        return new Map();
    try {
        const res = await fetcher('./audio/custom/pack.json', { cache: 'no-store' });
        return res.ok ? validatePack(await res.json(), names) : new Map();
    }
    catch {
        return new Map();
    }
}
export async function loadSlot(name, custom, decode, fetcher = globalThis.fetch) {
    const stock = `./audio/${name}?v=1.6.2-hotfix.1g`, alternate = custom.get(name);
    for (const url of alternate ? [alternate, stock] : [stock]) {
        try {
            const res = await fetcher(url);
            if (!res.ok)
                continue;
            const b = await decode(await res.arrayBuffer());
            if (!Number.isFinite(b.duration) || b.duration <= 0 || b.duration > (name === 'ag-menu.wav' ? 60 : 12))
                continue;
            b.afterglowName = name;
            b.afterglowSource = url === alternate ? 'custom' : 'original';
            return b;
        }
        catch {
        } // Missing, invalid or undecodable alternate must not suppress the stock slot.
    }
    return null;
}
