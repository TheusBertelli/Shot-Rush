// Only changes to the remote identities or their baked colors require new meshes.
// A reconnect with the same slot simply restores visibility in the existing batch.
export function matchesVisualRoster(roster, players, localId) {
    let index = 0;
    for (let i = 0; i < players.length; i++) {
        const next = players[i];
        if (next.id === localId) continue;
        const old = roster[index++];
        if (!old || old.id !== next.id || old.team !== next.team || old.color !== next.color)
            return false;
    }
    return index === roster.length;
}
