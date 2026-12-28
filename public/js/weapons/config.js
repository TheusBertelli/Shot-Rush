import { RULES } from '../engine/movement-rules.js';
import { mobility, steady } from './survival.js';
// Fictional arena-game parameters. No real-world weapon specifications.
export const PENETRATION_CLASSES = Object.freeze({ none: 0, low: 1.9, medium: 4.2, high: 6.5 });
export const PENETRATION_LABELS = Object.freeze({ none: 'NENHUMA', low: 'BAIXA', medium: 'MÉDIA', high: 'ALTA' });
export const WEAPONS = Object.freeze([{ "id": "smg", "penetration": "low", "name": "MP5", "short": "MP5", "kind": "smg", "role": "Submetralhadora", "description": "Leve e ágil. Spray curto, com pouca subida.", "cost": 3, "auto": true, "mag": 30, "reserve": 120, "interval": 0.095, "reload": 1.75, "damage": 24, "range": 40, "falloffStart": 7, "falloff": 0.4, "spread": 0.0058, "move": 0.016, "air": 0.04, "kick": 0.012, "side": 0.004, "zoom": 0.83, "speed": 1.06, "color": 7718103 }, { "id": "pistol", "penetration": "low", "name": "USP-45", "short": "USP", "kind": "pistol", "role": "Pistola", "description": "Secundária econômica, leve e rápida de sacar.", "cost": 1, "auto": false, "mag": 12, "reserve": 48, "interval": 0.23, "reload": 1.1, "damage": 30, "range": 44, "falloffStart": 15, "falloff": 0.62, "spread": 0.0039, "move": 0.014, "air": 0.047, "kick": 0.02, "side": 0.004, "zoom": 0.86, "speed": 1.1, "color": 12831181 }, { "id": "sniper", "penetration": "high", "name": "AWP", "short": "AWP", "kind": "sniper", "role": "Sniper", "description": "Especialista em distância. Exige precisão e tem ciclo lento.", "cost": 5, "auto": false, "mag": 5, "reserve": 20, "interval": 1.25, "reload": 2.55, "damage": 125, "range": 100, "falloffStart": 65, "falloff": 1, "spread": 0.032, "move": 0.055, "air": 0.095, "kick": 0.045, "side": 0.002, "zoom": 0.3, "speed": 0.86, "color": 15119981 }, { "id": "atlas", "penetration": "high", "name": "M249", "short": "M249", "kind": "lmg", "role": "Metralhadora", "description": "Fogo contínuo. A mira estabiliza o spray prolongado.", "cost": 4, "auto": true, "mag": 100, "reserve": 200, "interval": 0.1, "reload": 4.4, "damage": 25, "range": 76, "falloffStart": 27, "falloff": 0.7, "spread": 0.009, "move": 0.045, "air": 0.065, "kick": 0.018, "side": 0.007, "zoom": 0.8695652173913044, "speed": 0.8, "color": 12106633 }, { "id": "comet", "penetration": "none", "name": "RPG-7", "short": "RPG", "kind": "launcher", "role": "Bazuca", "description": "Impactos explosivos em área. Pouca munição e baixa mobilidade.", "cost": 5, "auto": false, "mag": 1, "reserve": 3, "interval": 1.2, "reload": 2.65, "damage": 150, "range": 55, "falloff": 1, "spread": 0.008, "move": 0.022, "air": 0.06, "kick": 0.05, "side": 0.004, "zoom": 0.9, "speed": 0.76, "blast": 6.588, "splashScale": 0.846, "color": 15839839, "projectileSpeed": 28.32, "knockback": 12, "knockup": 6 }, { "id": "breach", "penetration": "low", "name": "M870", "short": "M870", "kind": "shotgun", "role": "Escopeta", "description": "Nove projéteis por disparo em padrão fixo; letal de perto, queda rápida à distância.", "cost": 3, "auto": false, "mag": 6, "reserve": 24, "interval": 0.84, "reload": 3.52, "damage": 17, "pellets": 9, "range": 24, "falloffStart": 3.5, "falloff": 0.08, "spread": 0.052, "move": 0.008, "air": 0.026, "kick": 0.052, "side": 0.004, "zoom": 0.87, "speed": 1.01, "color": 13211752, "reloadStart": 0.36, "reloadPerShell": 0.46, "reloadEnd": 0.4 }, { "id": "ak", "penetration": "medium", "name": "AK-47", "short": "AK", "kind": "rifle", "role": "Rifle", "description": "Rajadas precisas. Puxe para baixo e compense o arco lateral.", "cost": 5, "auto": true, "mag": 30, "reserve": 90, "interval": 0.1, "reload": 2.2, "damage": 40, "range": 65, "falloffStart": 16, "falloff": 0.6, "spread": 0.004, "move": 0.023, "air": 0.055, "kick": 0.024, "side": 0.006, "zoom": 0.83, "speed": 0.94, "color": 12094038 }, { "id": "knife", "penetration": "none", "name": "FACA TÁTICA", "short": "FK", "kind": "knife", "role": "Corpo a corpo", "description": "Sempre disponível. A maior mobilidade do jogo.", "cost": 0, "auto": false, "mag": 0, "reserve": 0, "interval": 0.48, "damage": 55, "range": 1.85, "falloff": 1, "spread": 0, "move": 0, "air": 0, "kick": 0, "side": 0, "zoom": 1, "speed": 1.18, "reload": 0, "color": 13160661 }, { "id": "laser", "penetration": "none", "name": "HELIOS L-1", "short": "L-1", "kind": "rifle", "role": "Rifle energético", "description": "Célula de energia, precisão e cadência controlada.", "cost": 4, "auto": false, "mag": 14, "reserve": 56, "interval": 0.25, "reload": 2.15, "damage": 38, "range": 80, "falloffStart": 42, "falloff": 0.85, "spread": 0.0018, "move": 0.023, "air": 0.055, "kick": 0.012, "side": 0.002, "zoom": 0.78, "speed": 0.95, "color": 4578543 },
    {"id": "m4a1", "penetration": "medium", "name": "M4A1", "short": "M4A1", "kind": "rifle", "role": "Carabina", "description": "Rajadas estáveis a média distância. Menos dano por acerto que a AK-47.", "cost": 5, "auto": true, "mag": 30, "reserve": 90, "interval": 0.09, "reload": 2.05, "damage": 34, "range": 68, "falloffStart": 19, "falloff": 0.58, "spread": 0.0035, "move": 0.065, "air": 0.14, "kick": 0.018, "side": 0.004, "zoom": 0.82, "speed": 0.96, "color": 8688799},
    {"id": "revolver", "penetration": "medium", "name": "R-357", "short": "R-357", "kind": "pistol", "role": "Revólver", "description": "Seis tiros de alto impacto. O intervalo entre disparos exige precisão.", "cost": 2, "auto": false, "mag": 6, "reserve": 30, "interval": 0.48, "reload": 2.1, "damage": 56, "range": 54, "falloffStart": 17, "falloff": 0.57, "spread": 0.003, "move": 0.025, "air": 0.085, "kick": 0.041, "side": 0.005, "zoom": 0.83, "speed": 1.04, "color": 12897234}
].map(w => Object.freeze({ ...w, move: RULES.movePenalty[w.kind], air: RULES.airPenalty[w.kind] })));
export const KNIFE = WEAPONS.findIndex(w => w.kind === 'knife'), BUDGET = 8, MAX_SLOTS = 2, KNIFE_KEY = 3;
export const DEFAULT_LOADOUT = Object.freeze([0, 1]);
export function validLoadout(ids, vest = 0, free = false) {
    return Array.isArray(ids) && ids.length >= 1 && ids.length <= MAX_SLOTS && new Set(ids).size === ids.length && ids.every(i => Number.isInteger(i) && i >= 0 && i < WEAPONS.length && i !== KNIFE) && [0, 1, 2].includes(vest) && (free || ids.reduce((s, i) => s + WEAPONS[i].cost, 0) + vest <= BUDGET);
}
export function isScoped(w) {
    return w.kind === 'sniper';
}
export const crouchRatio = p => Math.max(0, Math.min(1, (RULES.height - (p.height ?? RULES.height)) / (RULES.height - RULES.crouchHeight)));
export function movementPenalty(w, p, ads = false) {
    const max = RULES.sprint * mobility(w, ads, p.vest ?? 0), ratio = Math.hypot(p.vx ?? 0, p.vz ?? 0) / max;
    const threshold = p.moveMode === 'walk' ? RULES.slow / RULES.sprint : p.moveMode === 'crouch' ? RULES.crouch / RULES.sprint : RULES.accuracyThreshold;
    return w.move * Math.max(0, Math.min(1, (ratio - threshold) / (1 - threshold))) + (p.grounded ? 0 : w.air);
}
export function dispersion(w, p, ads, bloom = 0) {
    return (w.spread * (ads ? (RULES.adsAccuracy[w.kind] ?? RULES.adsAccuracy.default) : 1) + movementPenalty(w, p, ads) + bloom) * (1 - (1 - RULES.crouchAccuracy) * crouchRatio(p));
}
// Same angular dispersion used by the shot and the HUD; the launcher uses movement only.
export function shotSpread(w, p, ads, bloom = 0, held = 0) {
    return w.blast ? movementPenalty(w, p, ads) : dispersion(w, p, ads && w.kind !== 'knife', bloom) * steady(w, held);
}
export const recoilStance = p => 1 - (1 - RULES.crouchRecoil) * crouchRatio(p);
// Previous version stored indexes; migrate explicitly rather than reinterpret them.
const legacy = ['smg', 'smg', 'sniper', 'pistol', 'atlas', 'smg', 'sniper', 'smg', 'smg', 'atlas', 'atlas', 'smg', 'sniper', 'pistol', 'comet', 'comet'];
export function restoreLoadout(saved, old) {
    if (Array.isArray(saved)) {
        const indices = saved.map(id => WEAPONS.findIndex(w => w.id === id));
        if (validLoadout(indices))
            return indices;
    }
    const chosen = [];
    if (Array.isArray(old))
        for (const i of old) {
            if (!Number.isInteger(i) || i < 0 || i >= legacy.length)
                continue;
            const n = WEAPONS.findIndex(w => w.id === legacy[i]);
            if (validLoadout([...chosen, n]))
                chosen.push(n);
        }
    return chosen.length ? chosen : [...DEFAULT_LOADOUT];
}
export const serializeLoadout = ids => ids.map(i => WEAPONS[i].id);
