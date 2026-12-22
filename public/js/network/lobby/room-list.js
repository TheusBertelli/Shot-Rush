import { text } from '../../ui/dom-elements.js';

const $ = id => document.getElementById(id);

export function renderList(list, send, identity) {
    const root = $('room-list'), sig = JSON.stringify(list);
    if (root.dataset.rooms === sig)
        return;
    root.dataset.rooms = sig;
    root.replaceChildren();
    if (!list.length)
        root.append(text('p', 'Nenhuma sala aberta. Crie a primeira.'));
    for (const r of list) {
        const row = text('div', '', 'lan-room'), info = text('div', r.name);
        info.append(text('small', `${r.duelSize ? 'Duelo ' + r.duelSize + 'v' + r.duelSize : r.mode === 'tdm' ? '3v3' : 'FFA'} · ${r.map} · ${r.players}/${r.maxPlayers} humanos · ${r.botsEffective ?? 0} bots · ${r.phase === 'lobby' ? 'Aguardando' : 'Em jogo'}`));
        const btn = text('button', 'ENTRAR', 'secondary');
        btn.disabled = r.phase !== 'lobby' || r.players >= r.maxPlayers;
        btn.onclick = () => send('room.join', { ...identity(), roomId: r.id });
        row.append(info, btn);
        root.append(row);
    }
}
