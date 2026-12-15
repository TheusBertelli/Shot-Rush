import { normalizeSettings } from '../ui/settings.js';
import { surfaceProfiles } from './surface-library.js';
export { surfaceProfiles };
export function graphicsOptions(raw) {
    const s = normalizeSettings(raw);
    return { scale: s.renderScale / 100, shadow: { off: 0, low: 512, medium: 1024, high: 2048 }[s.shadows], ...surfaceProfiles[s.surfaceDetail], antialias: s.antialias, adaptive: s.adaptiveResolution };
}
