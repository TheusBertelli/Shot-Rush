// Local presentation of confirmed damage. Never modifies health or armor.
export function createDamageFeedback() {
    return { level: 0, kind: 'health', lastOpacity: -1, lastKind: null };
}
export function registerDamage(state, health, shield) {
    const hp = Math.max(0, Number(health) || 0), armor = Math.max(0, Number(shield) || 0);
    if (hp + armor <= 0)
        return;
    const kind = hp > 0 ? 'health' : 'armor', level = Math.min(.68, .20 + .48 * (1 - Math.exp(-(hp + armor) / 32))) * (kind === 'armor' ? .72 : 1);
    // Do not replace an active health warning with a weaker armor-only warning.
    if (kind === 'health' || state.level < .06 || state.kind !== 'health')
        state.kind = kind;
    state.level = Math.max(state.level, level);
}
export function advanceDamage(state, dt, reduced = false) {
    state.level *= Math.exp(-Math.max(0, dt) * 6.5);
    if (state.level < .005)
        state.level = 0;
    return Math.round(state.level * (reduced ? .45 : 1) * 1000) / 1000;
}
export function paintDamage(state, dt = 0, reduced = false, el = document.getElementById('damage-flash')) {
    const opacity = advanceDamage(state, dt, reduced);
    if (!el)
        return;
    if (state.lastKind !== state.kind) {
        el.dataset.kind = state.kind;
        state.lastKind = state.kind;
    }
    if (state.lastOpacity !== opacity) {
        el.style.opacity = String(opacity);
        state.lastOpacity = opacity;
    }
}
export function resetDamage(state, el = document.getElementById('damage-flash')) {
    state.level = 0;
    state.kind = 'health';
    state.lastOpacity = -1;
    state.lastKind = null;
    paintDamage(state, 0, false, el);
}
