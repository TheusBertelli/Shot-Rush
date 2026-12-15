import { bindFullscreen } from '../ui/fullscreen.js';
// Persistent same-origin host. Only the game view is replaced; the AudioContext
// and the music source belong to this document for the lifetime of the tab.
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
// Start decoding before the first input; a blocked context is resumed by capture gestures.
void audio.unlock();
const frame = document.createElement('iframe');
frame.title = 'Arena Afterglow';
frame.allow = 'autoplay; fullscreen';
frame.allowFullscreen = true;
// Do not sandbox a trusted local game: Pointer Lock, full screen and storage must work.
const sync = url => {
    const next = publicGameURL(url, location.href);
    if (next && next.href !== location.href)
        history.replaceState(history.state, '', next.href);
};
window.afterglowSyncRoute = sync;
frame.addEventListener('load', () => {
    try {
        sync(frame.contentWindow.location.href);
    }
    catch {
    }
    document.getElementById('loading').hidden = true;
});
window.afterglowNavigate = value => {
    const next = gameFrameURL(value, location.href);
    if (frame.contentWindow.location.href !== next.href)
        frame.src = next.href;
};
frame.src = gameFrameURL(location.href, location.href).href;
document.body.append(frame);
// Cross-document navigation within the frame keeps the host alive. Same-document
// Solo/Home navigation is handled by menu.js, including its URL update.
bindFullscreen(window);
