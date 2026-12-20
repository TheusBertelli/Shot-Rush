// Physical key codes, independent of text input, locale and modifier state.
export const actions = Object.freeze({
    forward: ['KeyW', 'Avançar'], back: ['KeyS', 'Recuar'], left: ['KeyA', 'Esquerda'], right: ['KeyD', 'Direita'],
    jump: ['Space', 'Pular'], shift: ['ShiftLeft', 'Andar / correr'], crouch: ['KeyC', 'Agachar'],
    fire: ['Mouse0', 'Disparar'], ads: ['Mouse2', 'Mirar'], reload: ['KeyR', 'Recarregar'],
    inspect: ['KeyF', 'Inspecionar'], primary: ['Digit1', 'Arma 1'], secondary: ['Digit2', 'Arma 2'],
    knife: ['Digit3', 'Faca'], previous: ['KeyQ', 'Arma anterior'], next: ['KeyE', 'Próxima arma'],
    board: ['Tab', 'Placar'], shop: ['KeyB', 'Loja'], chat: ['Enter', 'Chat LAN'], training: ['F3', 'Treino']
});
export const defaultBindings = Object.freeze(Object.fromEntries(
    Object.entries(actions).map(([action, [key]]) => [action, key])));
const supported = /^(?:Key[A-Z]|Digit\d|Numpad(?:\d|Add|Subtract|Multiply|Divide|Decimal|Enter)|Mouse[0-4]|Shift(?:Left|Right)|Control(?:Left|Right)|Arrow(?:Up|Down|Left|Right)|F[1-9]|Space|Enter|Tab|Backspace|PageUp|PageDown|Home|End|Insert|Delete|BracketLeft|BracketRight|Backslash|Semicolon|Comma|Period|Quote|Slash|Minus|Equal|Backquote|IntlBackslash|IntlRo)$/;
export function validCode(code) {
    return typeof code === 'string' && code.length < 24 && supported.test(code);
}
export function normalizeBindings(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaultBindings;
    const map = { ...defaultBindings };
    for (const key of Object.keys(map)) {
        if (Object.hasOwn(raw, key) && validCode(raw[key])) map[key] = raw[key];
    }
    // Treat a corrupt or ambiguous save as a single invalid layout.
    if (new Set(Object.values(map)).size !== Object.keys(map).length) return defaultBindings;
    return Object.freeze(map);
}
export function assignKey(layout, action, code) {
    if (!Object.hasOwn(actions, action) || !validCode(code)) return layout;
    const other = Object.keys(layout).find(key => layout[key] === code);
    const next = { ...layout };
    if (other) next[other] = layout[action];
    next[action] = code;
    return normalizeBindings(next);
}
export function actionMap(keys, crouchKey) {
    const map = new Map(Object.entries(keys).map(([action, code]) => [code, action]));
    const alias = (code, action) => {
        if (!map.has(code)) map.set(code, action);
    };
    if (keys.shift === 'ShiftLeft') alias('ShiftRight', 'shift');
    if (keys.knife === 'Digit3') alias('Digit4', 'knife');
    if (keys.crouch === 'KeyC' && crouchKey !== 'c') {
        alias('ControlLeft', 'crouch');
        alias('ControlRight', 'crouch');
    }
    return map;
}
const names = {
    Space: 'Espaço', ShiftLeft: 'Shift E', ShiftRight: 'Shift D', ControlLeft: 'Ctrl E', ControlRight: 'Ctrl D',
    Mouse0: 'Mouse 1', Mouse1: 'Meio', Mouse2: 'Mouse 2', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5',
    ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Semicolon: ';', Comma: ',', Period: '.',
    BracketLeft: '[', BracketRight: ']', Slash: '/', Minus: '−', Equal: '=', Backquote: '`', Quote: "'", Backslash: '\\'
};
export function keyName(code) {
    return names[code] ?? code.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
}
