import { fullscreenHost, enterGameFullscreen } from '../audio/session.js';
import { MouseMotion, requestMouseLock } from './mouse-look.js';
// Keyboard Lock is a top-level capability. Keep it working with the persistent audio host.
function gameKeyboard() {
    try {
        if (window.parent !== window && window.parent.afterglowAudio)
            return window.parent.navigator.keyboard;
    }
    catch {
    }
    return navigator.keyboard;
}
const CROUCH_KEYS = ['KeyC', 'ControlLeft', 'ControlRight'];
const CTRL_MOVEMENT = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space', ...CROUCH_KEYS]);
const GAME_KEYS = new Set([...CTRL_MOVEMENT, 'KeyR', 'KeyB', 'KeyF', 'F3', 'Tab', 'Digit1', 'Digit2', 'Digit3', 'Digit4']);
export function keyPolicy(e, crouchKey = 'both') {
    if (e.code === 'Escape' || e.code === 'F11')
        return 'pass';
    if (crouchKey === 'c' && (e.ctrlKey || CROUCH_KEYS.slice(1).includes(e.code)))
        return 'block';
    if (e.metaKey || e.altKey || /^(Alt|Meta)/.test(e.code))
        return 'block';
    // Ctrl is a held gameplay modifier. Accept movement before filtering browser shortcuts.
    if (e.ctrlKey && !CTRL_MOVEMENT.has(e.code))
        return 'block';
    if (GAME_KEYS.has(e.code))
        return 'game';
    if (/^F(?:[1-9]|1[0-2])$/.test(e.code) || ['Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', 'Slash', 'Quote'].includes(e.code))
        return 'block';
    return 'pass';
}
export class Input {
    constructor(canvas, onLock) {
        this.canvas = canvas;
        this.crouchKey = 'both';
        this.keys = new Set();
        this.mouse = new MouseMotion();
        this.rawMouse = true;
        this.mouseSmoothing = 0;
        this.jump = false;
        this.ads = false;
        this.onLock = onLock;
        document.addEventListener('keydown', e => {
            if (!this.locked || this.suspended)
                return;
            const policy = keyPolicy(e, this.crouchKey);
            if (policy === 'pass')
                return;
            if (e.cancelable)
                e.preventDefault();
            if (policy === 'block') {
                if (e.metaKey || e.altKey || /^(Alt|Meta)/.test(e.code))
                    this.clear();
                e.stopImmediatePropagation();
                return;
            }
            if (e.code === 'Space' && !e.repeat)
                this.jump = true;
            if (!e.repeat) {
                if (/^Digit[1-4]$/.test(e.code))
                    this.selection = Number(e.code.at(-1)) - 1;
                if (e.code === 'KeyR')
                    this.reload = true;
            }
            this.keys.add(e.code);
        }, true);
        document.addEventListener('keyup', e => {
            this.keys.delete(e.code);
            if (this.locked && !this.suspended && keyPolicy(e, this.crouchKey) !== 'pass' && e.cancelable)
                e.preventDefault();
        }, true);
        const host = fullscreenHost();
        const fsChange = () => {
            if (!host.document.fullscreenElement && host.document.documentElement.dataset.desktopFullscreen !== 'true') {
                gameKeyboard()?.unlock?.();
                this.clear();
            }
        };
        host.document.addEventListener('fullscreenchange', fsChange);
        host.document.addEventListener('afterglow:fullscreenchange', fsChange);
        window.addEventListener('pagehide', () => {
            host.document.removeEventListener('fullscreenchange', fsChange);
            host.document.removeEventListener('afterglow:fullscreenchange', fsChange);
        }, { once: true });
        document.addEventListener('mousemove', e => {
            if (this.locked && !this.suspended) {
                this.mouse.push(e.movementX, e.movementY, performance.now());
            }
        });
        document.addEventListener('mousedown', e => {
            if (!this.locked || this.suspended)
                return;
            if (e.button === 2)
                this.ads = true;
            if (e.button === 0) {
                this.fire = true;
                this.press = true;
            }
        });
        document.addEventListener('mouseup', e => {
            if (e.button === 2)
                this.ads = false;
            if (e.button === 0)
                this.fire = false;
        });
        document.addEventListener('wheel', e => {
            if (this.locked) {
                e.preventDefault();
                if (!this.suspended && !e.ctrlKey && !e.metaKey && !e.altKey)
                    this.cycle = Math.sign(e.deltaY);
            }
        }, { passive: false, capture: true });
        canvas.addEventListener('contextmenu', e => e.preventDefault());
        document.addEventListener('pointerlockchange', () => {
            this.clear();
            if (this.locked)
                this.mouse.reset(performance.now());
            this.onLock(this.locked);
        });
        window.addEventListener('blur', () => {
            this.clear();
            if (this.locked)
                document.exitPointerLock();
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.clear();
                if (this.locked)
                    document.exitPointerLock();
            }
        });
    }
    get locked() {
        return document.pointerLockElement === this.canvas;
    }
    async fullScreen() {
        await enterGameFullscreen();
        return this.lockGameKeyboard();
    }
    async lockGameKeyboard() {
        const keyboard = gameKeyboard();
        if (keyboard?.lock) {
            try {
                await keyboard.lock([...Array.from({ length: 26 }, (_, i) => 'Key' + String.fromCharCode(65 + i)), ...Array.from({ length: 10 }, (_, i) => 'Digit' + i), ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)), 'Tab', 'ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'Space', 'Backspace', 'Slash', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);
                return true;
            }
            catch {
            }
        }
        return false;
    }
    lock() {
        if (this.lockRequest)
            return this.lockRequest;
        this.lockRequest = requestMouseLock(this.canvas, this.rawMouse).finally(() => {
            this.lockRequest = null;
        });
        return this.lockRequest;
    }
    configureMouse(s) {
        this.rawMouse = s.rawMouse;
        this.mouseSmoothing = s.mouseSmoothing;
    }
    clear() {
        this.keys.clear();
        this.mouse.reset();
        this.jump = this.ads = this.fire = this.press = this.reload = false;
        this.selection = null;
        this.cycle = 0;
    }
    consumeCombat() {
        const a = { fire: !!this.fire, press: !!this.press, reload: !!this.reload, select: this.selection, cycle: this.cycle || 0, ads: this.ads };
        this.press = this.reload = false;
        this.selection = null;
        this.cycle = 0;
        return a;
    }
    consumeMouse(dt) {
        return this.mouse.consume(dt, this.mouseSmoothing);
    }
    movement(sprint) {
        const has = (...a) => a.some(x => this.keys.has(x));
        return { forward: has('KeyW'), back: has('KeyS'), left: has('KeyA'), right: has('KeyD'), shift: has('ShiftLeft', 'ShiftRight'), crouch: has(...(this.crouchKey === 'c' ? ['KeyC'] : CROUCH_KEYS)), sprint };
    }
    sample(sprint) {
        const s = { ...this.movement(sprint), jump: this.jump };
        this.jump = false;
        return s;
    }
}
