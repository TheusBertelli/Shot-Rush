// Match-local, bounded adaptation from confirmed visual observations only.
import { AI } from './ai-config.js';
const C = AI.adaptation;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const newAdaptation = () => ({ samples: 0, distance: (C.close + C.far) / 2, pressure: 0, confidence: 0 });
export function observeEncounter(s, distance, threats) {
    if (!Number.isFinite(distance) || distance < 0 || !Number.isFinite(threats))
        return;
    s.distance += (clamp(distance, C.close, C.far) - s.distance) * C.alpha;
    s.pressure += (clamp((threats - 1) / 2, 0, 1) - s.pressure) * C.alpha;
    s.samples = Math.min(1000000, s.samples + 1);
    s.confidence = Math.min(1, s.confidence + 1 / C.minSamples);
}
export function adaptationBias(s, profile) {
    const weight = s.samples >= C.minSamples ? s.confidence * profile.adaptation : 0;
    const closeness = 1 - 2 * clamp((s.distance - C.close) / (C.far - C.close), 0, 1);
    return { distance: 1 + weight * C.maxDistanceShift * closeness, cover: weight * C.maxCoverBias * clamp((closeness + 1) / 2 * .6 + s.pressure * .4, 0, 1) };
}
