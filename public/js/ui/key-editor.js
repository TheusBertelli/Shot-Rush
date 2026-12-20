import { actions, actionMap, assignKey, defaultBindings, keyName, validCode } from '../entities/bindings.js';
import { setSlotBindings } from './score-hud.js';

const sections = [
    ['Movimento', ['forward', 'back', 'left', 'right', 'jump', 'shift', 'crouch']],
    ['Combate', ['fire', 'ads', 'reload', 'inspect', 'primary', 'secondary', 'knife']],
    ['Partida', ['previous', 'next', 'board', 'shop', 'chat', 'training']]
];

export function setupKeys(settings, commit) {
    const root = document.getElementById('bindings');
    if (!root) return () => {};
    const status = document.getElementById('binding-status');
    const buttons = new Map();
    let active = null, consumed = null;
    for (const hint of document.querySelectorAll('#controls [data-hints]')) {
        const group = document.createElement('span');
        group.className = 'key-group';
        for (const name of hint.dataset.hints.split(' ')) {
            const cap = document.createElement('kbd');
            cap.className = 'keycap';
            cap.dataset.bindHint = name;
            group.append(cap);
        }
        hint.replaceChildren(group);
    }
    const shortcuts = document.querySelectorAll('[data-bind-hint]');
    function refresh() {
        const keys = settings.bindings;
        const mapped = actionMap(keys, settings.crouchKey);
        const ctrl = keys.crouch === 'KeyC' && mapped.get('ControlLeft') === 'crouch' && mapped.get('ControlRight') === 'crouch';
        for (const [action, button] of buttons) {
            const name = keyName(keys[action]);
            button.textContent = action === active ? 'Pressione…' : name;
            button.classList.toggle('listening', action === active);
            button.classList.toggle('custom', keys[action] !== defaultBindings[action]);
            button.setAttribute('aria-label', actions[action][1] + ' · ' + button.textContent);
        }
        for (const hint of shortcuts) {
            const action = hint.dataset.bindHint;
            hint.textContent = keyName(keys[action]) + (action === 'crouch' && ctrl ? ' / Ctrl' : '');
        }
        const extra = document.querySelector('.mouse-crouch');
        if (extra) extra.hidden = keys.crouch !== 'KeyC' || Object.values(keys).some(k => k.startsWith('Control'));
        setSlotBindings(keys);
    }
    function cancel(message = '') {
        active = null;
        status.textContent = message;
        refresh();
    }
    function accept(code) {
        if (code === 'Escape') return cancel('Alteração cancelada.');
        if (!validCode(code)) {
            status.textContent = 'Tecla reservada. Tente outra ou pressione Esc.';
            return;
        }
        const layout = settings.bindings;
        const conflict = Object.keys(layout).find(name => layout[name] === code && name !== active);
        settings.bindings = assignKey(layout, active, code);
        const label = actions[active][1] + ' · ' + keyName(code);
        cancel(conflict ? label + '   /   ' + actions[conflict][1] + ' · ' + keyName(settings.bindings[conflict]) : label);
        commit();
    }
    function capture(e) {
        if (!active) return;
        if (!root.getClientRects().length) return cancel();
        if (e.type === 'mousedown' && !buttons.get(active).contains(e.target)) return cancel();
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.type === 'mousedown' && e.button === 0) consumed = buttons.get(active);
        if (!e.repeat) accept(e.type === 'mousedown' ? 'Mouse' + e.button : e.code);
    }
    window.addEventListener('click', e => {
        if (consumed?.contains(e.target)) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
        consumed = null;
    }, true);
    window.addEventListener('mousedown', () => { consumed = null; }, true);
    window.addEventListener('keydown', capture, true);
    window.addEventListener('mousedown', capture, true);
    window.addEventListener('blur', () => { if (active) cancel(); });
    root.addEventListener('contextmenu', e => e.preventDefault());
    for (const [title, ids] of sections) {
        const group = document.createElement('div');
        const heading = document.createElement('h4');
        heading.textContent = title;
        group.append(heading);
        for (const name of ids) {
            const row = document.createElement('div');
            const button = document.createElement('button');
            row.className = 'binding-row';
            button.type = 'button';
            button.dataset.bind = name;
            // A captured primary press may still dispatch its native click.
            button.addEventListener('click', e => {
                if (e.detail && document.activeElement !== button && e.isTrusted) button.focus();
                active = name;
                status.textContent = 'Pressione uma tecla ou clique de novo no botão com o mouse. Esc cancela.';
                refresh();
            });
            button.addEventListener('blur', () => { if (active === name) cancel(); });
            buttons.set(name, button);
            row.append(document.createTextNode(actions[name][1]), button);
            group.append(row);
        }
        root.append(group);
    }
    const toggle = document.getElementById('binding-toggle');
    const category = root.closest('.mouse-settings');
    toggle.onclick = () => {
        const keys = category.classList.toggle('editing-keys');
        toggle.setAttribute('aria-pressed', String(keys));
        toggle.textContent = keys ? 'Ajustar mouse' : 'Configurar teclas';
        document.getElementById('binding-editor').hidden = !keys;
        category.scrollTop = 0;
        cancel();
    };
    document.getElementById('binding-defaults').onclick = () => {
        settings.bindings = defaultBindings;
        settings.crouchKey = 'both';
        cancel('Teclas padrão restauradas.');
        commit();
    };
    refresh();
    return refresh;
}
