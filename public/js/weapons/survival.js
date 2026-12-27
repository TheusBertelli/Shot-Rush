import { RULES } from '../engine/movement-rules.js';
// Shared game-only rules. Server mirrors these for LAN.
export const SURVIVAL = RULES.survival;
export const armorCap = v => [0, 25, 50][v] ?? 0;
const HEAVY_ARMOR_MAX = armorCap(2);
export function equipArmor(a, v) {
    a.vest = v;
    a.armorMax = armorCap(v);
    a.armor = a.armorMax;
    a.quiet = 0;
    a.contributors = new Map();
    a.combatTime = 0;
}
export function recoverHealth(a, dt) {
    if (!a || a.hp <= 0)
        return;
    a.combatTime = (a.combatTime ?? 0) + dt;
    a.quiet = (a.quiet ?? 0) + dt;
    const t = Math.min(dt, Math.max(0, a.quiet - SURVIVAL.regenDelay));
    a.hp = Math.min(100, a.hp + SURVIVAL.healthPerSecond * t);
    a.armor = Math.min(a.armorMax ?? 0, (a.armor ?? 0) + (a.armorMax ?? 0) * SURVIVAL.armorFractionPerSecond * t);
}
// Replenish only the equipped kit, and never transfer a reward to health or armor.
// A magazine refill replaces an unfinished reload (including shell-by-shell reload).
export function eliminationAmmo(slots, weapons, kit, active) {
    let magazineChanged = false;
    for (const i of kit) {
        const w = weapons[i], s = slots[i];
        if (!w?.mag || !s)
            continue;
        const before = s.ammo;
        s.reserve = Math.min(w.reserve, s.reserve + Math.ceil(w.mag * SURVIVAL.killReserveMagazines));
        if (i === active) {
            s.ammo = Math.min(w.mag, s.ammo + Math.ceil(w.mag * SURVIVAL.killMagazineFraction));
            magazineChanged = s.ammo !== before;
        }
    }
    return magazineChanged;
}
export function absorb(a, n) {
    const old = a.armor ?? 0, shield = Math.min(old, n);
    a.armor = old - shield;
    a.hp = Math.max(0, a.hp - (n - shield));
    a.quiet = 0;
    return shield;
}
export function mobility(w, ads, vest = 0) {
    return (w.kind === 'lmg' && ads ? RULES.lmgAdsSpeed : w.speed) * (vest === 2 ? RULES.heavyArmorSpeed : 1);
}
export function cadence(w, held, ads) {
    return w.kind === 'lmg' ? 1 / (ads ? 11 : 8.5 + 2.5 * Math.min(1, held / 1.8)) : w.interval;
}
export function steady(w, held) {
    return w.kind === 'lmg' ? 1 - .25 * Math.min(1, held / 2.5) : 1;
}
export function impulse(a, point, amount, w) {
    if (!a || a.hp <= 0 || !w.blast || amount <= 0)
        return;
    const dx = a.x - point[0], dz = a.z - point[2], d = Math.hypot(dx, dz), f = Math.min(1, amount / (w.damage * w.splashScale));
    a.vx = (a.vx ?? 0) + (d ? dx / d : 0) * (w.knockback ?? 12) * f;
    a.vz = (a.vz ?? 0) + (d ? dz / d : 0) * (w.knockback ?? 12) * f;
    a.vy = Math.max(a.vy ?? 0, (w.knockup ?? 6) * f);
    a.grounded = false;
    a.coyote = 0;
    a.impulsePending = true;
}
export function isRegenerating(a) {
    return !!a && a.hp > 0 && a.quiet > SURVIVAL.regenDelay && (a.hp < 100 - 1e-6 || (a.armor ?? 0) < (a.armorMax ?? 0) - 1e-6);
}
export function regenGlow(active) {
    document.getElementById('regen-glow')?.classList.toggle('active', !!active);
}
export function armorHUD(a, allow = true) {
    const el = document.getElementById('armor-hud'), label = document.getElementById('armor-label'), fill = document.getElementById('armor-fill');
    regenGlow(allow && isRegenerating(a));
    if (!el || !label || !fill)
        return;
    const cap = a?.armorMax ?? 0, armor = Math.max(0, Math.min(cap, a?.armor ?? 0));
    const line = `COLETE ${Math.ceil(armor)}/${cap}`;
    if (label.textContent !== line)
        label.textContent = line;
    fill.style.width = `${cap ? armor / cap * 100 : 0}%`;
    el.classList.toggle('no-armor', !cap);
    el.classList.toggle('heavy-armor', cap === HEAVY_ARMOR_MAX);
}
export function aimFov(w, fov) {
    return w.kind === 'lmg' ? 2 * Math.atan(Math.tan(fov * Math.PI / 360) / 1.15) * 180 / Math.PI : fov * w.zoom;
}
