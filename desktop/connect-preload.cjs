const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('afterglowConnect', {
    discover: () => ipcRenderer.invoke('desktop:discover'),
    choose: (mode, address = '') => ipcRenderer.invoke('desktop:choose', mode, address),
    cancel: () => ipcRenderer.send('desktop:cancel')
});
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
