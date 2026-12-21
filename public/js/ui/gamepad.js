import { Controller, buttonMask, labelSet, order, padActions, padSettings, swapButton } from '../entities/gamepad.js';

const key = 'shot-rush.gamepad.v1';
function stored() {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
const sliders = [
    ['sensitivity', 'Giro', 60, 480, '°/s'],
    ['vertical', 'Vertical', 30, 120, '%'],
    ['adsSpeed', 'Ao mirar', 10, 100, '%'],
    ['zone', 'Zona morta', 5, 40, '%']
];
const byId = id => document.getElementById(id);
function editor(pad) {
    const panel = document.createElement('div');
    panel.id = 'pad-editor';
    panel.hidden = true;
    const category = byId('binding-toggle').closest('.mouse-settings');
    const toggle = byId('pad-toggle');
    category.append(panel);
    panel.innerHTML = `
        <div class="pad-bar">
          <label><input type="checkbox" id="pad-enabled"> Ativar controle</label>
          <label><input type="checkbox" id="pad-invert"> Inverter Y</label>
          <button type="button" id="pad-labels"></button>
        </div>
        <p id="pad-state" role="status"></p>
        <div id="pad-tuning"></div>
        <div id="pad-buttons"></div>
        <div class="binding-footer"><span id="pad-hint" role="status"></span>
          <button type="button" id="pad-reset">Restaurar controle</button></div>`;
    const hint = byId('pad-hint');
    const slots = {};
    let active = null, device = '';
    function refresh() {
        const c = pad.config;
        const labels = labelSet(c.labels, device);
        byId('pad-enabled').checked = c.enabled;
        byId('pad-invert').checked = c.invert;
        byId('pad-labels').textContent = 'Ícones · ' + ({ auto: 'Auto', xbox: 'Xbox', sony: 'PS4 / PS5' })[c.labels];
        for (const [name, , , , unit] of sliders) {
            byId('pad-' + name).value = c[name];
            byId('pad-' + name + '-value').textContent = c[name] + unit;
        }
        for (let i = 0; i < order.length; i++) {
            const name = order[i], button = slots[name];
            button.textContent = name === active ? 'Pressione…' : labels[c.buttons[name]];
            button.classList.toggle('listening', active === name);
            button.classList.toggle('custom', c.buttons[name] !== i);
            button.setAttribute('aria-label', padActions[name] + ' · ' + button.textContent);
        }
    }
    function save() {
        pad.clear();
        refresh();
        try { localStorage.setItem(key, JSON.stringify(pad.config)); }
        catch { hint.textContent = 'Preferências válidas somente nesta sessão.'; }
    }
    function cancel() {
        active = null;
        hint.textContent = 'Escolha uma ação e pressione um botão. Esc cancela. O botão ocupado troca de função.';
        refresh();
    }
    for (const [name, text, min, max] of sliders) {
        const label = document.createElement('label');
        label.innerHTML = `${text}<output id="pad-${name}-value"></output>
          <input aria-label="${text}" type="range" min="${min}" max="${max}" id="pad-${name}">`;
        label.querySelector('input').oninput = event => {
            pad.config[name] = Number(event.target.value);
            save();
        };
        byId('pad-tuning').append(label);
    }
    for (const name of order) {
        const row = document.createElement('div');
        row.className = 'binding-row';
        const button = slots[name] = document.createElement('button');
        button.type = 'button';
        button.dataset.pad = name;
        button.onclick = () => {
            if (active === name) return cancel();
            active = name;
            hint.textContent = padActions[name] + ' · Pressione um botão no controle ou Esc para cancelar.';
            refresh();
        };
        button.onblur = () => { if (active === name) cancel(); };
        row.append(document.createTextNode(padActions[name]), button);
        byId('pad-buttons').append(row);
    }
    for (const name of ['enabled', 'invert']) {
        byId('pad-' + name).onchange = e => {
            pad.config[name] = e.target.checked;
            save();
        };
    }
    byId('pad-labels').onclick = () => {
        pad.config.labels = ({ auto: 'xbox', xbox: 'sony', sony: 'auto' })[pad.config.labels];
        save();
    };
    function restore() {
        pad.config = padSettings(null);
        cancel();
        save();
    }
    byId('pad-reset').onclick = restore;
    byId('settings-defaults')?.addEventListener('click', restore);
    const keyboard = byId('binding-toggle');
    function show(open) {
        panel.hidden = !open;
        toggle.setAttribute('aria-pressed', String(open));
        toggle.textContent = open ? 'Voltar ao mouse' : 'Gamepad';
        category.classList.toggle('editing-pad', open);
        category.scrollTop = 0;
        cancel();
    }
    toggle.onclick = () => {
        if (category.classList.contains('editing-keys')) keyboard.click();
        show(panel.hidden);
    };
    keyboard.addEventListener('click', () => show(false));
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', event => {
        if (active && event.code === 'Escape') {
            event.stopImmediatePropagation();
            event.preventDefault();
            cancel();
        }
    }, true);
    cancel();
    return {
        status(id, message) {
            if (id !== device) { device = id; refresh(); }
            if (byId('pad-state').textContent !== message) byId('pad-state').textContent = message;
        },
        capture(edge) {
            if (!active) return false;
            const visible = !panel.hidden && panel.getClientRects().length > 0 && document.activeElement === slots[active];
            if (!visible) { cancel(); return false; }
            if (edge && !(edge & (edge - 1))) {
                const name = active;
                swapButton(pad.config, name, 31 - Math.clz32(edge));
                cancel();
                save();
                hint.textContent = padActions[name] + ' · ' + slots[name].textContent + ' salvo.';
            }
            return true;
        }
    };
}

// Menu commands never generate artificial keyboard or mouse events in gameplay.
function navigate(edge, input) {
    const overlay = [...document.querySelectorAll('.overlay:not([hidden]), #match-end:not([hidden])')]
        .filter(node => node.getClientRects().length).at(-1);
    const panel = overlay || document;
    const focus = document.activeElement;
    if (focus?.matches('input:not([type=range],[type=checkbox]),textarea') && !(edge & 2)) return;
    input.usePad = true;
    if (edge & 2) {
        const back = panel.querySelector('[data-close],#shop-cancel,#training-cancel,#training-close,#resume');
        if (overlay && back) back.click();
        else focus?.blur();
        return;
    }
    const visible = node => node && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden';
    const start = [byId('phase-enter'), byId('resume')].find(visible);
    if ((edge & 512) && start) return start.click();
    const buttons = [...panel.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]')]
        .filter(node => visible(node) && !node.closest('[inert]'));
    const index = buttons.indexOf(focus);
    if (edge & 1) {
        if (index >= 0) focus.click();
        else if (start) start.click();
        else buttons[0]?.focus();
        return;
    }
    if (edge & 0xf000) {
        const delta = edge & 0x5000 ? -1 : 1;
        if (index >= 0 && focus.matches('input[type=range]') && (edge & 0xc000)) {
            if (delta > 0) focus.stepUp(); else focus.stepDown();
            focus.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
            const next = buttons[index < 0 ? 0 : (index + delta + buttons.length) % buttons.length];
            next?.focus();
            next?.scrollIntoView({ block: 'nearest' });
        }
    }
}

export function setupGamepad(input, action) {
    const pad = input.pad = new Controller(stored());
    const ui = editor(pad);
    let previous = 0, current = -1, ready = false, message = '', changed = true;
    window.addEventListener('pointerdown', () => { input.usePad = false; }, true);
    window.addEventListener('keydown', () => { input.usePad = false; }, true);
    function lost() {
        ready = false;
        previous = 0;
        pad.clear();
        if (input.padLock) input.release();
    }
    window.addEventListener('blur', lost);
    window.addEventListener('gamepaddisconnected', e => {
        if (current === e.gamepad.index) { current = -1; lost(); changed = true; }
    });
    return { poll() {
        if (document.hidden || !document.hasFocus() || window.frameElement?.inert) {
            if (ready) lost();
            return;
        }
        let list, device, unsupported = false;
        try { list = navigator.getGamepads?.(); } catch { list = null; }
        if (list) for (let i = 0; i < list.length; i++) {
            const candidate = list[i];
            if (!candidate?.connected) continue;
            if (candidate.mapping !== 'standard' || candidate.axes.length < 4 || candidate.buttons.length < 16) {
                unsupported = true;
                continue;
            }
            if (candidate.index === current) { device = candidate; break; }
            if (!device) device = candidate;
        }
        const index = device?.index ?? -1;
        if (changed || current !== index || (!device && message !== unsupported)) {
            changed = false;
            message = unsupported;
            lost();
            current = index;
            input.padConnected = !!device;
            ui.status(device?.id ?? '', device ? device.id + ' · Esquerdo move, direito mira. Direcional navega.' :
                !list ? 'Gamepad indisponível. Use o aplicativo, localhost ou uma conexão HTTPS.' :
                unsupported ? 'Controle sem mapeamento padrão. Confira o driver e a conexão USB ou Bluetooth.' :
                'Pressione um botão no controle Xbox, DualShock 4 ou DualSense para conectar.');
        }
        if (!device) return;
        const mask = buttonMask(device), edge = mask & ~previous;
        previous = mask;
        if (!ready) { ready = !mask; return; }
        if (!pad.config.enabled || ui.capture(edge) || input.suspended) return pad.clear();
        if (!input.locked) {
            if (edge) navigate(edge, input);
            return pad.clear();
        }
        pad.update(device, mask);
        if (pad.edge('pause')) return input.release();
        if (pad.edge('shop')) return action('shop');
        if (pad.edge('training')) return action('training');
        if (pad.edge('inspect')) action('inspect');
        if (pad.edge('jump')) input.jump = true;
        if (pad.edge('fire')) input.press = true;
        if (pad.edge('reload')) input.reload = true;
        if (pad.edge('next')) input.cycle = 1;
        if (pad.edge('previous')) input.cycle = -1;
        if (pad.edge('primary')) input.selection = 0;
        if (pad.edge('secondary')) input.selection = 1;
        if (pad.edge('knife')) input.selection = 2;
    } };
}
