// Match-local FFA presentation and statistics. Never used to decide a winner.
export const STREAKS = [3, 5, 7, 10, 15];
export function newFFA() {
    return { points: 0, streak: 0, bestStreak: 0, lastKiller: null, duels: new Map(), leader: false, wasBottom: false };
}
export function ffaStats(a) {
    return a?.ffa ? { points: a.ffa.points, streak: a.ffa.streak, bestStreak: a.ffa.bestStreak } : null;
}
export function ffaDeath(killer, victim, contributors, now) {
    const v = victim.ffa;
    if (!v)
        return [];
    const ended = v.streak;
    v.streak = 0;
    v.lastKiller = killer === victim ? null : killer?.id ?? null;
    const k = killer?.ffa;
    if (!k || killer === victim)
        return [];
    const notices = [];
    k.points += 100;
    if (k.lastKiller === victim.id) {
        notices.push('revenge');
        k.lastKiller = null;
    }
    const count = (k.duels.get(victim.id) ?? 0) + 1;
    k.duels.set(victim.id, count);
    v.duels.delete(killer.id);
    if (count === 3)
        notices.push('domination');
    if (ended >= 3)
        notices.push('interruption');
    if (ended >= 5)
        k.points += 25;
    if (killer.hp > 0) {
        k.streak++;
        k.bestStreak = Math.max(k.bestStreak, k.streak);
        if (STREAKS.includes(k.streak))
            notices.push(`streak-${k.streak}`);
    }
    for (const [helper, c] of contributors ?? []) {
        if (helper !== killer && helper !== victim && helper.ffa && c.damage >= 20 && now - c.at <= 8) {
            helper.assists = (helper.assists ?? 0) + 1;
            helper.ffa.points += 50;
        }
    }
    return notices;
}
// A sole leader is required; recovery means moving from the bottom half into the top half.
export function ffaStanding(actors, killer) {
    const notices = [];
    for (const a of actors) {
        if (!a.ffa)
            continue;
        const rank = 1 + actors.filter(p => p.kills > a.kills).length;
        const lead = rank === 1 && a.kills > 0 && actors.filter(p => p.kills === a.kills).length === 1;
        const bottom = rank > Math.ceil(actors.length / 2);
        if (a === killer) {
            if (lead && !a.ffa.leader)
                notices.push('leader');
            if (a.ffa.wasBottom && !bottom)
                notices.push('comeback');
        }
        a.ffa.leader = lead;
        a.ffa.wasBottom = bottom;
    }
    return notices;
}
export const FFA_LABELS = { revenge: 'VINGANÇA', domination: 'DOMINANDO RIVAL', interruption: 'INTERRUPÇÃO', leader: 'LÍDER DA PARTIDA', comeback: 'RECUPERAÇÃO', 'streak-3': 'EM ASCENSÃO · 3', 'streak-5': 'DOMINANDO · 5', 'streak-7': 'IMPLACÁVEL · 7', 'streak-10': 'IMPARÁVEL · 10', 'streak-15': 'LENDÁRIO · 15' };
export function ffaNotice(events = []) {
    return events.map(e => FFA_LABELS[e]).filter(Boolean).join(' · ');
}
// Reuse the five existing local confirmation samples, with distinct playback profiles.
export function ffaMilestone(events = []) {
    const n = STREAKS.filter(n => events.includes(`streak-${n}`)).at(-1);
    if (!n)
        return null;
    const i = STREAKS.indexOf(n);
    return { n, key: `confirm-kill-${i + 1}`, pitch: [.96, 1, 1.04, 1.08, 1.12][i] };
}
