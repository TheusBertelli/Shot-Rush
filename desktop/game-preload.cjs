// Isolated world only: do not expose Electron, IPC or filesystem APIs to game pages.
const { ipcRenderer, contextBridge } = require('electron');
const seen = new WeakSet();
let diagnostics = null;
const vsyncBound = new WeakSet();
let changingVsync = false;
function bindVsync(doc) {
    const input = doc?.getElementById('desktop-vsync'), status = doc?.getElementById('vsync-status');
    if (!input || !status)
        return;
    const available = typeof diagnostics?.unlockedRequested === 'boolean';
    input.disabled = !available || changingVsync;
    input.checked = available ? !diagnostics.unlockedRequested : true;
    status.textContent = available ? (diagnostics.unlockedRequested ? 'VSync desligado (experimental). Se houver travadas, ligue novamente.' : 'VSync ligado (recomendado). Alterar reinicia o jogo.') : 'VSync controlado pelo navegador.';
    if (vsyncBound.has(input))
        return;
    vsyncBound.add(input);
    input.addEventListener('click', async (e) => {
        const enabled = input.checked;
        e.preventDefault();
        if (!e.isTrusted || changingVsync || typeof diagnostics?.unlockedRequested !== 'boolean')
            return;
        changingVsync = true;
        input.disabled = true;
        try {
            await ipcRenderer.invoke('desktop:set-vsync', enabled);
        }
        catch {
        }
        finally {
            changingVsync = false;
            bindVsync(doc);
        }
    });
}
function setDiagnostics(doc) {
    if (!doc)
        return;
    const root = doc.documentElement;
    if (!root)
        return;
    if (diagnostics) {
        root.dataset.agDesktopDiagnostics = JSON.stringify(diagnostics);
        root.dataset.agFrameUnlocked = String(diagnostics.unlockedRequested === true);
        root.dataset.agDisplayHz = String(diagnostics.displayHz ?? '');
    }
    else {
        delete root.dataset.agDesktopDiagnostics;
        delete root.dataset.agFrameUnlocked;
        delete root.dataset.agDisplayHz;
    }
    bindVsync(doc);
}
async function refreshDiagnostics() {
    try {
        diagnostics = location.hostname === '127.0.0.1' ? await ipcRenderer.invoke('desktop:diagnostics') : null;
        if (!diagnostics)
            diagnostics = await ipcRenderer.invoke('desktop:frame-status');
        setDiagnostics(document);
        for (const frame of document.querySelectorAll('iframe'))
            try {
                if (frame.contentWindow.location.origin === location.origin)
                    setDiagnostics(frame.contentDocument);
            }
            catch {
            }
    }
    catch {
    }
}
function addControl(doc) {
    const footer = doc?.querySelector('.ev-sidebar .version');
    if (!footer || footer.dataset.desktopControl === 'true')
        return;
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'version';
    button.dataset.desktopControl = 'true';
    button.textContent = 'CONEXÃO LAN · F10';
    button.title = 'Desktop 1.5.5 — escolher servidor';
    button.style.cssText = 'background:transparent;border:1px solid #76594b;border-radius:3px;color:#ffad84;padding:7px 5px;cursor:pointer;text-align:center;white-space:normal;';
    button.addEventListener('click', e => {
        if (e.isTrusted)
            ipcRenderer.send('desktop:open-panel');
    });
    footer.replaceWith(button);
}
function bindFrame(frame) {
    if (seen.has(frame))
        return;
    seen.add(frame);
    const update = () => {
        try {
            if (frame.contentWindow.location.origin === location.origin) {
                addControl(frame.contentDocument);
                setDiagnostics(frame.contentDocument);
            }
        }
        catch {
        }
    };
    frame.addEventListener('load', update);
    update();
}
window.addEventListener('DOMContentLoaded', () => {
    const scan = () => {
        addControl(document);
        bindVsync(document);
        for (const frame of document.querySelectorAll('iframe'))
            bindFrame(frame);
    };
    scan();
    refreshDiagnostics();
    const timer = setInterval(refreshDiagnostics, 5000);
    const observer = new MutationObserver(scan);
    observer.observe(document.body, { childList: true });
    window.addEventListener('pagehide', () => {
        observer.disconnect();
        clearInterval(timer);
    }, { once: true });
}, { once: true });
// Narrow capability, not a generic IPC bridge. Main validates sender and origin.
contextBridge?.exposeInMainWorld('afterglowDesktopFullscreen', { enter: () => ipcRenderer.invoke('desktop:fullscreen', true), exit: () => ipcRenderer.invoke('desktop:fullscreen', false), toggle: () => ipcRenderer.invoke('desktop:fullscreen', 'toggle') });
ipcRenderer.on?.('desktop:fullscreen-state', (_event, state) => {
    document.documentElement.dataset.desktopFullscreen = String(state === true);
    document.dispatchEvent(new Event('afterglow:fullscreenchange'));
});
ipcRenderer.on?.('desktop:modal-cue', (_event, cue) => document.dispatchEvent(new CustomEvent('afterglow:ui-sound', { detail: cue })));
// IPC dialogs are rendered in the active document, never by the OS.
let activeDesktopModal = null;
ipcRenderer.on?.('desktop:modal', (_event, opts) => {
    if (activeDesktopModal) {
        ipcRenderer.send('desktop:modal-answer', opts.id, false);
        return;
    }
    const make = (tag, cls, content) => {
        const el = document.createElement(tag);
        if (cls)
            el.className = cls;
        if (content)
            el.textContent = content;
        return el;
    };
    const previous = document.activeElement, overlay = make('div', 'ag-desktop-modal'), panel = make('section', 'ag-desktop-modal-panel game-dialog'), heading = make('h2', '', opts.title), body = make('p', '', opts.message), actions = make('div', 'ag-desktop-modal-actions'), yes = make('button', '', opts.confirmText || 'CONTINUAR'), no = make('button', '', 'CANCELAR');
    overlay.dataset.kind = opts.kind;
    try {
        if ([...document.querySelectorAll('iframe')].some(f => f.contentDocument?.documentElement.classList.contains('reduced-motion')))
            overlay.classList.add('reduced-motion');
    }
    catch {
    }
    heading.id = 'desktop-modal-title';
    body.id = 'desktop-modal-description';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', heading.id);
    panel.setAttribute('aria-describedby', body.id);
    panel.append(make('div', 'ag-desktop-modal-tag', '◇ SHOT RUSH / SISTEMA'), heading, body);
    if (opts.detail)
        panel.append(make('p', '', opts.detail));
    if (opts.kind === 'confirm')
        actions.append(no);
    actions.append(yes);
    panel.append(actions);
    overlay.append(panel);
    try {
        document.exitPointerLock?.();
        for (const frame of document.querySelectorAll('iframe'))
            frame.contentDocument?.exitPointerLock?.();
    }
    catch {
    }
    const old = [...document.body.children].filter(e => !e.inert);
    for (const e of old)
        e.inert = true;
    document.body.append(overlay);
    activeDesktopModal = overlay;
    const cue = name => ipcRenderer.send('desktop:modal-cue', name);
    cue('open');
    const finish = ok => {
        if (activeDesktopModal !== overlay)
            return;
        activeDesktopModal = null;
        document.removeEventListener('keydown', keys, true);
        overlay.remove();
        for (const e of old)
            e.inert = false;
        previous?.focus?.({ preventScroll: true });
        cue(ok ? 'click' : 'cancel');
        ipcRenderer.send('desktop:modal-answer', opts.id, ok);
    };
    const keys = e => {
        if (!e.isTrusted || !['Escape', 'Enter', 'Tab'].includes(e.key) || e.isComposing)
            return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.key === 'Escape')
            finish(opts.kind !== 'confirm');
        else if (e.key === 'Enter')
            finish(document.activeElement !== no);
        else
            (document.activeElement === yes && opts.kind === 'confirm' ? no : yes).focus();
    };
    document.addEventListener('keydown', keys, true);
    yes.addEventListener('click', e => {
        if (e.isTrusted)
            finish(true);
    });
    no.addEventListener('click', e => {
        if (e.isTrusted)
            finish(false);
    });
    for (const b of [yes, no])
        b.addEventListener('pointerenter', e => {
            if (e.isTrusted)
                cue('hover');
        });
    (opts.kind === 'confirm' ? no : yes).focus();
});
