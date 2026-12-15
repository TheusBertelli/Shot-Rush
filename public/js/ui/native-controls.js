import { uiCue } from '../audio/cues.js';
// DOM controls preserve the original select/input as the single source of truth.
const registryKey = Symbol.for('afterglow.nativeControls');
const registry = globalThis[registryKey] ??= { controls: new WeakMap(), installed: false, popup: null, modal: null, serial: 0 };
const controls = registry.controls;
const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text != null)
        e.textContent = text;
    return e;
};
const button = (cls, text) => {
    const e = make('button', cls, text);
    e.type = 'button';
    return e;
};
function notify(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
}
function watchProperty(el, name, refresh) {
    const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), name);
    if (d?.get && d?.set)
        Object.defineProperty(el, name, { configurable: true, get() {
                return d.get.call(this);
            }, set(v) {
                d.set.call(this, v);
                refresh();
            } });
}
function closePopup(focus = false, sound = true) {
    if (!registry.popup)
        return;
    const p = registry.popup;
    registry.popup = null;
    if (sound)
        uiCue('cancel');
    p.panel.remove();
    p.trigger.setAttribute('aria-expanded', 'false');
    p.trigger.removeAttribute('aria-activedescendant');
    if (focus && p.trigger.isConnected && !p.trigger.disabled)
        p.trigger.focus({ preventScroll: true });
}
function position() {
    if (!registry.popup)
        return;
    const { trigger, panel } = registry.popup;
    if (!trigger.isConnected || !trigger.getClientRects().length || trigger.disabled) {
        closePopup();
        return;
    }
    const r = trigger.getBoundingClientRect(), w = Math.min(Math.max(r.width, 180), innerWidth - 16);
    panel.style.width = w + 'px';
    panel.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    const below = innerHeight - r.bottom - 12, above = r.top - 12;
    const up = below < Math.min(panel.scrollHeight, 260) && above > below;
    panel.style.maxHeight = Math.max(40, Math.min(300, up ? above : below)) + 'px';
    panel.style.top = up ? 'auto' : (r.bottom + 4) + 'px';
    panel.style.bottom = up ? (innerHeight - r.top + 4) + 'px' : 'auto';
}
function openPopup(trigger, panel, kind, keys) {
    closePopup(false, false);
    uiCue('open');
    registry.popup = { trigger, panel, kind, keys };
    document.body.append(panel);
    trigger.setAttribute('aria-expanded', 'true');
    position();
}
function labelFor(el) {
    return el.closest('label')?.childNodes[0]?.textContent?.trim() || el.getAttribute('aria-label') || el.id || el.dataset.key || 'Selecionar';
}
function setupSelect(el) {
    const trigger = button('game-select', '');
    const id = 'game-options-' + (++registry.serial);
    const label = labelFor(el);
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-controls', id);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', label);
    const value = make('span', 'game-select-value');
    trigger.append(value, make('span', 'game-chevron'));
    trigger.dataset.agTrigger = 'true';
    el.after(trigger);
    el.dataset.agEnhanced = 'true';
    el.classList.add('game-native-source');
    el.style.setProperty('display', 'none', 'important');
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    let active = -1;
    const sync = () => {
        value.textContent = el.selectedOptions[0]?.textContent ?? 'Selecionar';
        trigger.disabled = el.disabled;
        trigger.hidden = el.hidden;
        trigger.setAttribute('aria-label', `${label}: ${value.textContent}`);
        if (registry.popup?.trigger === trigger && el.disabled)
            closePopup();
    };
    const choose = i => {
        if (el.disabled || el.options[i]?.disabled || el.options[i]?.hidden || !el.options[i])
            return;
        const changed = el.selectedIndex !== i;
        el.selectedIndex = i;
        closePopup(true, false);
        uiCue('select');
        if (changed)
            notify(el);
        sync();
    };
    function show() {
        if (el.disabled)
            return;
        const panel = make('div', 'game-popup game-options');
        panel.id = id;
        panel.setAttribute('role', 'listbox');
        panel.setAttribute('aria-label', label);
        const options = [...el.options];
        for (const [i, o] of options.entries()) {
            const row = make('div', 'game-option', o.textContent);
            row.id = id + '-' + i;
            row.hidden = o.hidden;
            row.setAttribute('role', 'option');
            row.setAttribute('aria-selected', String(o.selected));
            row.setAttribute('aria-disabled', String(o.disabled));
            row.addEventListener('pointerdown', e => e.preventDefault());
            row.addEventListener('click', () => choose(i));
            panel.append(row);
        }
        const mark = i => {
            active = i;
            for (const [j, r] of [...panel.children].entries())
                r.classList.toggle('focused', j === i);
            if (i >= 0) {
                trigger.setAttribute('aria-activedescendant', panel.children[i].id);
                panel.children[i].scrollIntoView({ block: 'nearest' });
            }
        };
        const move = (dir, edge = false) => {
            let i = edge ? (dir > 0 ? -1 : options.length) : active;
            for (let n = 0; n < options.length; n++) {
                i += dir;
                if (i < 0 || i >= options.length)
                    return;
                if (!options[i].disabled && !options[i].hidden) {
                    mark(i);
                    return;
                }
            }
        };
        const keys = e => {
            if (e.key === 'Tab') {
                closePopup();
                return false;
            }
            if (e.key === 'Escape') {
                closePopup(true);
                return true;
            }
            if (e.key === 'Enter' || e.key === ' ') {
                choose(active);
                return true;
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                move(e.key === 'ArrowDown' ? 1 : -1);
                return true;
            }
            if (e.key === 'Home' || e.key === 'End') {
                move(e.key === 'Home' ? 1 : -1, true);
                return true;
            }
            if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
                const q = e.key.toLocaleLowerCase();
                for (let j = 1; j <= options.length; j++) {
                    const i = (Math.max(active, -1) + j) % options.length;
                    if (!options[i].disabled && !options[i].hidden && options[i].textContent.toLocaleLowerCase().startsWith(q)) {
                        mark(i);
                        break;
                    }
                }
                return true;
            }
            return false;
        };
        openPopup(trigger, panel, 'select', keys);
        mark(el.selectedIndex >= 0 ? el.selectedIndex : options.findIndex(o => !o.disabled));
    }
    trigger.addEventListener('click', () => registry.popup?.trigger === trigger ? closePopup(true) : show());
    trigger.addEventListener('keydown', e => {
        if (registry.popup?.trigger === trigger)
            return;
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
            e.preventDefault();
            e.stopPropagation();
            show();
        }
    });
    el.addEventListener('input', sync);
    el.addEventListener('change', sync);
    watchProperty(el, 'value', sync);
    watchProperty(el, 'selectedIndex', sync);
    new MutationObserver(() => {
        if (registry.popup?.trigger === trigger)
            closePopup();
        sync();
    }).observe(el, { attributes: true, childList: true, subtree: true, characterData: true });
    sync();
    controls.set(el, trigger);
}
function setupColor(el) {
    const trigger = button('game-color', '');
    const swatch = make('span', 'game-swatch'), code = make('span', 'game-color-code');
    trigger.append(swatch, code, make('span', 'game-chevron'));
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.dataset.agTrigger = 'true';
    el.after(trigger);
    el.dataset.agEnhanced = 'true';
    el.classList.add('game-native-source');
    el.style.setProperty('display', 'none', 'important');
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    const sync = () => {
        swatch.style.background = el.value;
        code.textContent = el.value.toUpperCase();
        trigger.disabled = el.disabled;
        trigger.hidden = el.hidden;
        trigger.setAttribute('aria-label', `Cor da mira: ${el.value}`);
    };
    const choose = v => {
        if (!/^#[\da-f]{6}$/i.test(v))
            return;
        el.value = v;
        notify(el);
        closePopup(true, false);
        uiCue('select');
    };
    trigger.onclick = () => {
        if (registry.popup?.trigger === trigger) {
            closePopup(true);
            return;
        }
        const panel = make('div', 'game-popup game-color-panel');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'Escolher cor da mira');
        const palette = make('div', 'game-palette');
        for (const c of ['#e8f5e8', '#ffffff', '#83ed86', '#5bd7ef', '#ff6961', '#efb76b', '#e18bfa', '#f5e56b', '#ff7956', '#a5aaff', '#55e0b7', '#111111']) {
            const b = button('game-color-chip', '');
            b.style.background = c;
            b.setAttribute('aria-label', c);
            b.onclick = () => choose(c);
            palette.append(b);
        }
        const field = make('input', 'game-hex');
        field.type = 'text';
        field.value = el.value;
        field.maxLength = 7;
        field.setAttribute('aria-label', 'Cor hexadecimal');
        const apply = button('primary', 'APLICAR');
        apply.onclick = () => {
            if (/^#[\da-f]{6}$/i.test(field.value))
                choose(field.value);
            else {
                field.setAttribute('aria-invalid', 'true');
                field.focus();
            }
        };
        panel.append(palette, field, apply);
        openPopup(trigger, panel, 'color', e => {
            if (e.key === 'Escape') {
                closePopup(true);
                return true;
            }
            if (e.key === 'Enter' && e.target === field) {
                apply.click();
                return true;
            }
            return false;
        });
        field.focus();
    };
    el.addEventListener('input', sync);
    el.addEventListener('change', sync);
    watchProperty(el, 'value', sync);
    new MutationObserver(sync).observe(el, { attributes: true });
    sync();
    controls.set(el, trigger);
}
export function enhanceControls(root = document) {
    const selector = 'select,input[type="color"]';
    for (const el of [...(root.matches?.(selector) ? [root] : []), ...root.querySelectorAll(selector)]) {
        const existing = controls.get(el);
        // Remove stale/cloned triggers; a live source keeps its original listeners.
        let next = el.nextElementSibling;
        while (next?.matches('.game-select,.game-color')) {
            const following = next.nextElementSibling;
            if (next !== existing)
                next.remove();
            next = following;
        }
        if (existing) {
            if (el.nextElementSibling !== existing)
                el.after(existing);
            el.dataset.agEnhanced = 'true';
            el.style.setProperty('display', 'none', 'important');
            continue;
        }
        if (el.tagName === 'SELECT')
            setupSelect(el);
        else
            setupColor(el);
    }
}
export function gameDialog({ title = 'CONFIRMAR', message = '', kind = 'confirm', confirmText = 'CONFIRMAR', cancelText = 'CANCELAR', value = '' } = {}) {
    if (registry.modal)
        return Promise.resolve(kind === 'prompt' ? null : false);
    closePopup(false, false);
    uiCue('open');
    return new Promise(resolve => {
        const previous = document.activeElement;
        const overlay = make('div', 'game-dialog-backdrop'), panel = make('div', 'game-dialog'), heading = make('h2', '', title), body = make('p', '', message), actions = make('div', 'game-dialog-actions'), yes = button('primary', confirmText), no = button('secondary', cancelText), field = kind === 'prompt' ? make('input', 'game-dialog-input') : null;
        heading.id = 'game-dialog-title';
        body.id = 'game-dialog-message';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-labelledby', heading.id);
        panel.setAttribute('aria-describedby', body.id);
        panel.append(make('div', 'eyebrow', 'AFTERGLOW / SISTEMA'), heading, body);
        if (field) {
            field.type = 'text';
            field.value = value;
            field.setAttribute('aria-label', message || 'Resposta');
            panel.append(field);
        }
        if (kind !== 'alert')
            actions.append(no);
        actions.append(yes);
        panel.append(actions);
        overlay.append(panel);
        const inert = [...document.body.children].filter(e => !e.inert);
        for (const e of inert)
            e.inert = true;
        document.body.append(overlay);
        let settled = false;
        const finish = ok => {
            if (settled)
                return;
            settled = true;
            uiCue(ok ? 'select' : 'cancel');
            registry.modal.closing = true;
            overlay.classList.add('closing');
            const result = kind === 'prompt' ? (ok ? field.value : null) : ok;
            setTimeout(() => {
                overlay.remove();
                for (const e of inert)
                    e.inert = false;
                registry.modal = null;
                if (previous?.isConnected)
                    previous.focus({ preventScroll: true });
                resolve(result);
            }, document.documentElement.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 130);
        };
        registry.modal = { overlay, finish, field, yes, no, kind, closing: false };
        yes.onclick = () => finish(true);
        no.onclick = () => finish(false);
        overlay.onclick = e => {
            if (e.target === overlay)
                finish(kind === 'alert');
        };
        (field || yes).focus({ preventScroll: true });
    });
}
export const gameConfirm = (message, opts = {}) => gameDialog({ message, ...opts });
export const gameAlert = (message, opts = {}) => gameDialog({ message, ...opts, kind: 'alert', confirmText: 'OK' });
export const gamePrompt = (message, opts = {}) => gameDialog({ message, ...opts, kind: 'prompt' });
if (typeof document !== 'undefined' && !registry.installed) {
    registry.installed = true;
    document.addEventListener('keydown', e => {
        if (registry.modal) {
            const m = registry.modal;
            if (e.key === 'Enter' && e.isComposing)
                return;
            if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (m.closing)
                    return;
                if (e.key === 'Escape')
                    m.finish(m.kind === 'alert');
                else if (e.key === 'Enter' && !e.isComposing)
                    m.finish(document.activeElement !== m.no || m.kind === 'alert');
                else if (e.key === 'Tab') {
                    const list = [m.field, m.kind === 'alert' ? null : m.no, m.yes].filter(Boolean), i = list.indexOf(document.activeElement);
                    list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
                }
            }
            return;
        }
        if (registry.popup && registry.popup.keys(e)) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, true);
    document.addEventListener('pointerdown', e => {
        if (registry.popup && !registry.popup.panel.contains(e.target) && !registry.popup.trigger.contains(e.target))
            closePopup();
    }, true);
    document.addEventListener('focusin', e => {
        if (registry.popup && !registry.popup.panel.contains(e.target) && !registry.popup.trigger.contains(e.target))
            closePopup();
    });
    window.addEventListener('resize', position);
    document.addEventListener('scroll', e => {
        if (registry.popup && !registry.popup.panel.contains(e.target))
            position();
    }, true);
    window.addEventListener('blur', () => closePopup());
    enhanceControls();
    new MutationObserver(records => {
        for (const r of records)
            for (const n of r.addedNodes)
                if (n.nodeType === 1) {
                    if (!n.closest('.game-popup,.game-dialog-backdrop'))
                        enhanceControls(n);
                }
        for (const r of records)
            for (const n of r.removedNodes)
                if (n.nodeType === 1) {
                    for (const source of [n, ...n.querySelectorAll('[data-ag-enhanced]')]) {
                        const trigger = controls.get(source);
                        if (trigger && !source.isConnected && trigger.isConnected)
                            trigger.remove();
                    }
                }
        if (registry.popup && !registry.popup.trigger.getClientRects().length)
            closePopup();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
}
