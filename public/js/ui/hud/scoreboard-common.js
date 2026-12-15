// Shared table presentation; mode adapters own their signatures and columns.
export function beginScoreRows(id, signature) {
    const root = document.getElementById(id);
    if (root.dataset.rows === signature)
        return null;
    root.dataset.rows = signature;
    root.replaceChildren();
    return root;
}

export function showFFAColumns(root, rows) {
    const ffa = rows.some(p => p.ffa);
    for (const th of root.closest('table').querySelectorAll('[data-ffa]'))
        th.hidden = !ffa;
    return ffa;
}

export function ffaColumns(p, enabled) {
    return enabled ? [p.assists ?? 0, p.ffa?.points ?? 0, p.ffa?.bestStreak ?? 0] : [];
}

export function killDeathRatio(p) {
    return (p.kills / Math.max(1, p.deaths)).toFixed(2);
}

export function scoreName(td, color, self) {
    td.style.setProperty('--player-color', color);
    td.className = 'score-name';
    if (self)
        td.dataset.self = 'true';
}
