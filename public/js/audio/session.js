import { AudioManager } from './audio.js';
export function publicGameURL(value, base) {
    const u = new URL(value, base), b = new URL(base);
    if (u.origin !== b.origin || !['/', '/index.html', '/lan.html'].includes(u.pathname))
        return null;
    u.searchParams.delete('frame');
    return u;
}
export function gameFrameURL(value, base) {
    const u = publicGameURL(value, base);
    if (!u)
        throw new Error('Invalid game route');
    u.searchParams.set('frame', '1');
    return u;
}
let local = null;
export function sessionAudio(view = window) {
    let a;
    try {
        if (view.parent !== view)
            a = view.parent.afterglowAudio;
    }
    catch {
    }
    if (!a) {
        local ??= new AudioManager();
        a = local;
    }
    a.bindGestures(view.document);
    if (a === local && !a.ctx && (view.AudioContext || view.webkitAudioContext))
        void a.unlock();
    return a;
}
export function insideGameHost(view = window) {
    try {
        return view.parent !== view && !!view.parent.afterglowAudio;
    }
    catch {
        return false;
    }
}
export function gameRoute(value, view = window) {
    return insideGameHost(view) ? gameFrameURL(value, view.location.href).href : new URL(value, view.location.href).href;
}
export function navigateGame(value, view = window) {
    const url = gameRoute(value, view);
    if (insideGameHost(view) && typeof view.parent.afterglowNavigate === 'function') {
        view.parent.afterglowNavigate(url, view);
        return;
    }
    view.location.href = url;
}
export function fullscreenHost(view = window) {
    return insideGameHost(view) ? view.parent : view;
}
export async function enterGameFullscreen(view = window) {
    const host = fullscreenHost(view);
    if (host.afterglowDesktopFullscreen) {
        if (!await host.afterglowDesktopFullscreen.enter())
            throw new Error('Tela cheia indisponível');
        return;
    }
    if (!host.document.fullscreenElement)
        await host.document.documentElement.requestFullscreen();
}
export function syncGameRoute(view = window) {
    if (insideGameHost(view))
        view.parent.afterglowSyncRoute?.(view.location.href, view);
}
export async function exitGameFullscreen(view = window) {
    const host = fullscreenHost(view);
    if (host.afterglowDesktopFullscreen) {
        if (!await host.afterglowDesktopFullscreen.exit())
            throw new Error('Tela cheia indisponível');
        return;
    }
    if (host.document.fullscreenElement)
        await host.document.exitFullscreen();
}
export async function toggleGameFullscreen(view = window) {
    const host = fullscreenHost(view);
    if (host.afterglowDesktopFullscreen) {
        if (!await host.afterglowDesktopFullscreen.toggle())
            throw new Error('Tela cheia indisponível');
        return;
    }
    return host.document.fullscreenElement ? exitGameFullscreen(view) : enterGameFullscreen(view);
}
