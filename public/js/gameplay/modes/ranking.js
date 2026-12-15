// Display ranking: tie-break ordering is mode-specific, rank equivalence is shared.
// Never use FFA performance points to determine the winner.
export function rankRows(players, killsOnly, tieBreak) {
    const rows = [...players].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || tieBreak(a, b));
    return rows.map(p => ({
        ...p,
        rank: 1 + rows.filter(q => q.kills > p.kills || !killsOnly && q.kills === p.kills && q.deaths < p.deaths).length
    }));
}
