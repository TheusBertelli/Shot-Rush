import { fullscreenHost, toggleGameFullscreen } from '../audio/session.js';
export function isGameFullscreen(view = window) {
    const host = fullscreenHost(view), doc = host.document;
    return host.afterglowDesktopFullscreen ? doc.documentElement.dataset.desktopFullscreen === 'true' : !!doc.fullscreenElement;
}
// Desktop F11 is handled only by Electron main; browser F11 only when delivered to JS.
export function bindFullscreen(view = window, lockKeyboard = null) {
    const host = fullscreenHost(view), doc = view.document, owner = host.document, checkbox = doc.getElementById('game-fullscreen'), button = doc.getElementById('fullscreen-play');
    const reflect = () => {
        const active = isGameFullscreen(view);
        if (checkbox)
            checkbox.checked = active;
        if (button) {
            button.textContent = active ? 'SAIR DA TELA CHEIA' : 'TELA CHEIA';
            const k = doc.createElement('kbd');
            k.className = 'keycap keycap-wide';
            k.textContent = 'F11';
            button.append(' ', k);
        }
    };
    let pending = false;
    const toggle = async () => {
        if (pending)
            return;
        pending = true;
        try {
            await toggleGameFullscreen(view);
            if (isGameFullscreen(view))
                await lockKeyboard?.();
        }
        catch {
            const error = doc.getElementById('lock-error');
            if (error)
                error.textContent = 'Não foi possível alterar a tela cheia.';
        }
        finally {
            pending = false;
            reflect();
        }
    };
    const key = e => {
        if (e.code !== 'F11' || host.afterglowDesktopFullscreen || e.altKey || e.ctrlKey || e.metaKey || e.repeat)
            return;
        if (e.cancelable)
            e.preventDefault();
        e.stopImmediatePropagation();
        void toggle();
    };
    view.addEventListener('keydown', key, true);
    owner.addEventListener('fullscreenchange', reflect);
    owner.addEventListener('afterglow:fullscreenchange', reflect);
    checkbox?.addEventListener('change', toggle);
    button?.addEventListener('click', toggle);
    reflect();
    const cleanup = () => {
        view.removeEventListener('keydown', key, true);
        owner.removeEventListener('fullscreenchange', reflect);
        owner.removeEventListener('afterglow:fullscreenchange', reflect);
    };
    view.addEventListener('pagehide', cleanup, { once: true });
    view.addEventListener('afterglow:deactivate', cleanup, { once: true });
}
