// Shared match policy; keep in sync with server/match_rules.py.
export const OVERTIME_SECONDS = 60;
export function matchOptions(o = {}) {
    const team = o.mode === 'tdm', duel = team && !!o.duelSize;
    return { respawnSeconds: 1.5, spawnProtection: duel ? 0 : team ? 15 : 8,
        overtime: !duel && (o.overtime === true || o.overtime === 'true') };
}
export function tickBase(body, dt, hurt) {
    if (!body.inSpawn) return;
    if (Math.abs(body.z - body.baseZ) > 5) {
        body.inSpawn = false;
        body.protect = 0;
    } else if (body.protect <= 1e-8) {
        body.penalty += dt;
        if (body.penalty >= .5 - 1e-8) {
            body.penalty = 0;
            hurt.hurt(body, 10, hurt.weapon, true);
        }
    }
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
