import { WEAPONS, KNIFE } from '../weapons/config.js';

// Local training only. No changes to competitive rules, maps or network state.
export const EXERCISES = Object.freeze({ free: 'Livre', tracking: 'Tracking', flick: 'Flick', recoil: 'Controle de recuo', reaction: 'Reflexo' });
export const SPEEDS = Object.freeze([.5, 1, 1.5, 2]);
const int = (v, lo, hi, fallback) => Number.isInteger(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
export function exerciseConfig(v = {}, capacity = 8) {
    const exercise = Object.hasOwn(EXERCISES, v.exercise) ? v.exercise : 'free';
    const movement = ['static', 'lateral', 'evasive'].includes(v.movement) ? v.movement : v.moving === true ? 'lateral' : 'static';
    return { exercise, movement: exercise === 'tracking' && movement === 'static' ? 'lateral' : exercise === 'recoil' || exercise === 'flick' || exercise === 'reaction' ? 'static' : movement,
        count: exercise === 'flick' || exercise === 'reaction' || exercise === 'recoil' ? 1 : int(v.count, 1, capacity, capacity), speed: SPEEDS.includes(v.speed) ? v.speed : 1, vest: [0, 1, 2].includes(v.vest) ? v.vest : 0,
        infinite: v.infinite === true, refill: v.refill !== false, hostile: v.hostile === true && exercise === 'free', weapon: Number.isInteger(v.weapon) && v.weapon >= 0 && v.weapon < WEAPONS.length && v.weapon !== KNIFE ? v.weapon : -1 };
}
export function motionOffset(time, phase, speed = 1, evasive = false) {
    const angle = time * 1.7 * speed + phase;
    return 1.4 * (evasive ? .72 * Math.sin(angle) + .28 * Math.sin(angle * 2.7 + phase) : Math.sin(angle));
}
export function nextTargetIndex(index, count, random = Math.random) {
    if (count < 2)
        return 0;
    return (index + 1 + Math.min(count - 2, Math.max(0, Math.floor(random() * (count - 1))))) % count;
}
export function trainingStats(arsenal, elapsed) {
    return { kills: arsenal.kills, shots: arsenal.shots, hits: arsenal.hits, accuracy: arsenal.shots ? Math.min(100, Math.round(100 * arsenal.hits / arsenal.shots)) : 0, seconds: Math.floor(elapsed), damage: Math.round(arsenal.damageDone), rate: elapsed > 0 ? Math.round(60 * arsenal.kills / elapsed) : 0 };
}
