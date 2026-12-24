// The same four choices drive local play, creation and live host edits.
const playlists = [
    ['ffa', 'Todos contra todos', 'FFA', 'M20 2 35 11V29L20 38 5 29V11ZM20 9V15M20 25V31M9 20H15M25 20H31M18 20H22'],
    ['tdm', 'Equipes', '3v3', 'M20 3 35 8V21L31 29 20 37 9 29 5 21V8ZM10 15 20 10 30 15M10 21 20 16 30 21M14 26 20 23 26 26'],
    ['1', 'Duelo', '1v1', 'M5 4 13 7 30 25 25 30 7 13ZM35 4 27 7 22 13 27 18 33 13ZM18 27 10 35M23 34 34 23M28 28 35 35M6 23 17 34'],
    ['2', 'Duelo', '2v2', 'M3 8 14 20 3 32M11 8 22 20 11 32M37 8 26 20 37 32M29 8 18 20 29 32']
];
export function matchPicker(root, mode, size, map, solo = false, humans = 1) {
    const opener = document.createElement('button');
    opener.type = 'button';
    opener.className = 'playlist-open';
    opener.disabled = mode.disabled;
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.innerHTML = '<small>Modo de jogo</small><strong></strong><span></span><i aria-hidden="true">›</i>';
    const modal = document.createElement('dialog');
    modal.className = 'playlist-dialog';
    modal.setAttribute('aria-label', 'Selecionar modo');
    modal.innerHTML = '<header><h2>Selecionar modo</h2><button type="button" aria-label="Fechar">×</button></header>';
    modal.querySelector('button').onclick = () => modal.close();
    modal.onclick = event => { if (event.target === modal) modal.close(); };
    opener.onclick = () => {
        modal.showModal();
        modal.querySelector('[aria-pressed=true]')?.focus();
    };
    const deck = document.createElement('div');
    deck.className = 'match-picker';
    deck.setAttribute('role', 'group');
    deck.setAttribute('aria-label', 'Modo de jogo');
    const saved = { regular: 'foundry', duel: 'relay' };
    const buttons = playlists.map(([id, title, format, icon]) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.dataset.playlist = id;
        card.disabled = mode.disabled || humans > ({ 1: 2, 2: 4, tdm: 6 }[id] || 9);
        card.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + icon + '"/></svg><b></b><span></span>';
        card.querySelector('b').textContent = title;
        card.querySelector('span').textContent = format;
        const art = document.createElement('div');
        art.className = 'lineup';
        const count = ({ ffa: 1, tdm: 3, 1: 2, 2: 4 })[id];
        for (let j = 0; j < count; j++) {
            const actor = document.createElement('i');
            actor.innerHTML = operatorPrint;
            art.append(actor);
        }
        card.prepend(art);
        const note = document.createElement('small');
        note.textContent = id === 'ffa' ? 'Cada um por si' : id === 'tdm' ? 'Defenda sua equipe' : 'Rodadas e tempo configuráveis';
        card.append(note);
        card.onclick = () => {
            modal.close();
            size.value = Number(id) || 0;
            mode.value = id === 'ffa' ? (solo ? 'bots' : 'ffa') : 'tdm';
            mode.dispatchEvent(new Event('change', { bubbles: true }));
        };
        deck.append(card);
        return card;
    });
    modal.append(deck);
    root.prepend(opener, modal);
    const sync = () => {
        const training = ['training', 'moving'].includes(mode.value);
        const duel = mode.value === 'tdm' && Number(size.value) > 0;
        const key = duel ? String(size.value) : mode.value === 'tdm' ? 'tdm' : 'ffa';
        const group = ['relay', 'kiln'].includes(map.value) ? 'duel' : 'regular';
        saved[group] = map.value;
        map.value = saved[duel ? 'duel' : 'regular'];
        opener.hidden = training;
        const selected = playlists.find(p => p[0] === key) || playlists[0];
        opener.querySelector('strong').textContent = selected[1];
        opener.querySelector('span').textContent = selected[2];
        for (const card of buttons)
            card.setAttribute('aria-pressed', String(card.dataset.playlist === key));
    };
    mode.addEventListener('change', sync);
    sync();
}
export function botSwitch(root, enabled, locked, onChange) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bot-toggle';
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-checked', String(enabled));
    button.textContent = 'Ativar bots';
    button.disabled = locked;
    button.onclick = () => {
        const on = button.getAttribute('aria-checked') !== 'true';
        button.setAttribute('aria-checked', String(on));
        onChange(on);
    };
    root.append(button);
    return button;
}

// Original angular print based on the Shot Rush helmet and ear defenders.
export const operatorPrint = '<svg viewBox="0 0 130 153" aria-hidden="true"><path fill="#131b25" d="M0 153 9 122 42 99 39 77 28 75 28 40 34 39 40 16 57 4 85 4 107 21 114 46 109 48 106 79 92 102 122 126 130 153Z"/><path fill="#637588" d="M34 45 39 19 57 5 84 3 107 21 114 45 78 39Z"/><path fill="#384754" d="M33 45 43 20 70 10 69 37ZM41 98 68 115 42 132 9 123ZM77 126 96 109 119 124 103 137Z"/><path fill="#98a9b3" d="M43 20 57 5 84 3 101 16 72 10Z"/><path fill="currentColor" d="M74 4 86 5 97 23 98 39 79 36 79 22ZM34 44 77 37 114 44 112 47 78 41 34 48ZM10 122 43 129 48 137 9 126Z"/><path fill="#a87c60" d="M54 49 104 48 102 69 86 65 58 70Z"/><path fill="#201e22" d="M58 51 85 57 81 62 68 57ZM88 57 103 50 97 57 89 62Z"/><path fill="#f6dcc7" d="M66 58 80 61 76 63ZM92 61 100 57 97 62Z"/><path fill="#414f5e" d="M53 73 86 64 105 71 94 99 80 109 60 94Z"/><path fill="#273240" d="M53 73 86 80 80 109 60 94ZM86 64 105 71 86 80Z"/><path fill="#151e26" d="M59 80 74 84 76 88 61 84ZM62 87 76 91 77 95 64 91Z"/><path fill="#506779" d="M29 44 48 41 53 50 51 73 31 74ZM59 122 75 131 104 144 92 153 52 153Z"/><path fill="currentColor" d="M31 46 35 45 36 71 32 71ZM115 126 127 133 128 140 116 133Z"/></svg>';

export function numberField(select, min, max, factor = 1, customLabel = '') {
    const row = document.createElement('span'), input = document.createElement('input');
    row.className = 'step-number';
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = min;
    input.max = max;
    input.step = '1';
    input.id = select.id;
    if (select.dataset.key) input.dataset.key = select.dataset.key;
    input.dataset.factor = factor;
    input.disabled = select.disabled;
    input.value = Math.round(Number(select.value) / factor);
    const label = select.closest('label');
    const caption = label.firstChild;
    input.id ||= select.closest('[id]').id + '-' + input.dataset.key;
    label.htmlFor = input.id;
    if (customLabel) caption.textContent = customLabel;
    else if (factor === 60) caption.textContent = 'Duração (min)';
    input.setAttribute('aria-label', caption.textContent.trim());
    const clamp = n => Math.max(Number(input.min), Math.min(Number(input.max), Math.round(n || 0)));
    const normalize = () => { input.value = clamp(input.valueAsNumber); };
    input.addEventListener('change', normalize);
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
    });
    for (const direction of [-1, 1]) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = direction < 0 ? '‹' : '›';
        btn.setAttribute('aria-label', (direction < 0 ? 'Diminuir ' : 'Aumentar ') + caption.textContent.trim());
        btn.onclick = () => {
            if (input.disabled) return;
            input.value = clamp(Number(input.value) + direction);
            for (const name of ['input', 'change']) input.dispatchEvent(new Event(name, { bubbles: true }));
        };
        row.append(btn);
        if (direction === -1) row.append(input);
    }
    const sync = () => {
        row.firstChild.disabled = row.lastChild.disabled = input.disabled;
    };
    new MutationObserver(sync).observe(input, { attributes: true, attributeFilter: ['disabled'] });
    sync();
    if (select.nextElementSibling?.classList.contains('game-select')) select.nextElementSibling.remove();
    select.replaceWith(row);
    return input;
}
