import { bindFullscreen } from '../ui/fullscreen.js';
// One persistent host owns audio, history and the visible game surface. A second
// frame exists only while loading a route; the current view is never blanked.
import { AudioManager } from './audio.js';
import { loadSettings } from '../ui/settings.js';
import { gameFrameURL, publicGameURL } from './session.js';
const audio = new AudioManager();
window.afterglowAudio = audio;
audio.bindGestures(document);
const prefs = loadSettings();
audio.setVolume(prefs.volume);
audio.setMusicVolume(prefs.musicVolume);
audio.setMix(prefs.effectsVolume, prefs.uiVolume);
void audio.unlock();
const loading = document.getElementById('loading');
const message = document.getElementById('loading-message');
const retry = document.getElementById('loading-retry');
let active = null, pending = null, failed = null;
const sync = value => {
    const next = publicGameURL(value, location.href);
    if (next && next.href !== location.href)
        history.replaceState(history.state, '', next.href);
};
function status(text, error = false) {
    loading.hidden = !text;
    loading.classList.toggle('route-status', !!active);
    message.textContent = text;
    retry.hidden = !error;
}
function dispose(frame) {
    if (!frame) return;
    try { frame.contentWindow.dispatchEvent(new frame.contentWindow.Event('afterglow:deactivate')); } catch {}
    frame.remove();
}
function cancelPending() {
    if (!pending) return;
    const job = pending;
    pending = null;
    clearTimeout(job.timer);
    dispose(job.frame);
}
function fail(job) {
    if (pending !== job) return;
    failed = job.url;
    cancelPending();
    status('NÃO FOI POSSÍVEL CARREGAR O MENU.', true);
}
function commit(job) {
    if (pending !== job) return;
    // A match may have started while a route was loading. Do not interrupt it.
    if (job.fromMenu && active?.contentDocument?.querySelector('.ev-shell')?.hidden) {
        cancelPending();
        status('');
        return;
    }
    const old = active;
    active = job.frame;
    pending = null;
    clearTimeout(job.timer);
    active.classList.remove('route-pending');
    active.removeAttribute('aria-hidden');
    active.inert = false;
    active.removeAttribute('tabindex');
    sync(active.contentWindow.location.href);
    status('');
    dispose(old);
    active.contentWindow.focus?.();
    if (old) active.contentDocument.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
}
function openRoute(value) {
    const url = gameFrameURL(value, location.href).href;
    if (pending?.url === url) return;
    cancelPending();
    failed = null;
    if (active?.contentWindow.location.href === url) {
        status('');
        return;
    }
    const frame = document.createElement('iframe');
    frame.title = 'Shot Rush';
    frame.allow = 'autoplay; fullscreen; gamepad';
    frame.allowFullscreen = true;
    frame.className = 'route-pending';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.inert = true;
    const job = { frame, url, timer: null, fromMenu: active?.contentDocument?.querySelector('.ev-shell')?.hidden === false };
    pending = job;
    status(active ? 'ABRINDO MENU…' : 'SHOT RUSH / CARREGANDO');
    job.timer = setTimeout(() => fail(job), 15000);
    frame.addEventListener('load', () => {
        if (pending !== job) return;
        // Ignore the initial about:blank and any stale load from a canceled job.
        try {
            if (frame.contentWindow.location.href === 'about:blank') return;
            if (frame.contentDocument.documentElement.dataset.menuReady !== 'true') {
                fail(job);
                return;
            }
        } catch { fail(job); return; }
        // Wait for layout/paint and desktop preload's load handlers before swapping.
        requestAnimationFrame(() => requestAnimationFrame(() => commit(job)));
    });
    frame.src = url;
    document.body.append(frame);
}
window.afterglowSyncRoute = (value, source) => {
    if (source && source !== active?.contentWindow) return;
    if (!active) return;
    cancelPending();
    failed = null;
    status('');
    sync(value);
};
window.afterglowNavigate = (value, source) => {
    if (source && source !== active?.contentWindow) return;
    if (publicGameURL(value, location.href)) openRoute(value);
};
retry.onclick = () => { if (failed) openRoute(failed); };
openRoute(location.href);
bindFullscreen(window);
