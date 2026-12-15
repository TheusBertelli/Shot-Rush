// Shared match policy; keep in sync with server/match_rules.py.
export const OVERTIME_SECONDS = 60;
export function matchOptions(o = {}) {
    return { respawnSeconds: (typeof o.respawnSeconds === 'number' || typeof o.respawnSeconds === 'string') && [1, 2, 3, 5].includes(Number(o.respawnSeconds)) ? Number(o.respawnSeconds) : 2, spawnProtection: o.spawnProtection === false || o.spawnProtection === 'false' ? 0 : o.spawnProtection === true || o.spawnProtection === 'true' ? 1.5 : 2, overtime: o.overtime === true || o.overtime === 'true' };
}
export function matchDecision({ scores, left, limit, overtime, extra }) {
    const top = Math.max(0, ...scores), leaders = scores.filter(v => v === top).length;
    if (extra)
        return leaders === 1 ? { end: true, reason: 'MORTE SÚBITA' } : left <= 0 ? { end: true, reason: 'PRORROGAÇÃO ESGOTADA' } : { end: false };
    if (top < limit && left > 0)
        return { end: false };
    if (overtime && leaders > 1)
        return { end: false, extra: true };
    return { end: true, reason: top >= limit ? 'META ATINGIDA' : 'TEMPO ESGOTADO' };
}
