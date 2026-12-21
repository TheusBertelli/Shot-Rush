import { actionMap, defaultBindings } from './bindings.js';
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
const movementActions = new Set(['forward', 'back', 'left', 'right', 'shift', 'crouch', 'jump']);
const mouseButtons = ['Mouse0', 'Mouse1', 'Mouse2', 'Mouse3', 'Mouse4'];
function eventCode(e) {
    return e.code || mouseButtons[e.button] || '';
}
export function bindAction(handler, capture = false) {
    document.addEventListener('keydown', handler, capture);
    document.addEventListener('mousedown', handler, capture);
}
export class Input {
    constructor(canvas, onLock) {
        this.canvas = canvas;
        this.crouchKey = 'both';
        this.keys = new Set();
        this.bindings = defaultBindings;
        this.mapping = actionMap(this.bindings, this.crouchKey);
        this.mouse = new MouseMotion();
        this.rawMouse = true;
        this.mouseSmoothing = 0;
        this.jump = false;
        this.ads = false;
        this.onLock = onLock;
        const down = e => {
            if (!this.locked || this.suspended) return;
            const code = eventCode(e);
            const action = this.mapping.get(code);
            const modifier = code === 'ControlLeft' || code === 'ControlRight';
            const blocked = e.metaKey || e.altKey || (e.ctrlKey && !code.startsWith('Mouse') &&
                !modifier && ((this.crouchKey === 'c' && !this.held('crouch')) || !movementActions.has(action)));
            if (blocked || (!action && keyPolicy(e, this.crouchKey) !== 'pass')) {
                if (e.cancelable) e.preventDefault();
                if (e.metaKey || e.altKey) this.clear();
                e.stopImmediatePropagation();
                return;
            }
            if (!action) return;
            if (e.cancelable) e.preventDefault();
            if (e.repeat) return;
            this.keys.add(code);
            if (action === 'jump') this.jump = true;
            if (action === 'fire') this.fire = this.press = true;
            if (action === 'ads') this.ads = true;
            if (action === 'reload') this.reload = true;
            if (action === 'primary') this.selection = 0;
            if (action === 'secondary') this.selection = 1;
            if (action === 'knife') this.selection = 2;
            if (action === 'next') this.cycle = 1;
            if (action === 'previous') this.cycle = -1;
        };
        const up = e => {
            const code = eventCode(e);
            this.keys.delete(code);
            if (this.mapping.get(code) === 'ads') this.ads = false;
            if (this.mapping.get(code) === 'fire') this.fire = false;
            if (this.locked && !this.suspended && e.cancelable &&
                (this.mapping.has(code) || keyPolicy(e, this.crouchKey) !== 'pass')) e.preventDefault();
        };
        document.addEventListener('keydown', down, true);
        document.addEventListener('keyup', up, true);
        document.addEventListener('mousedown', down, true);
        document.addEventListener('mouseup', up, true);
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
            if (this.locked && !this.padLock && !this.suspended) {
                this.mouse.push(e.movementX, e.movementY, performance.now());
            }
        });
        document.addEventListener('wheel', e => {
            if (this.locked) {
                e.preventDefault();
                if (!this.suspended && !e.ctrlKey && !e.metaKey && !e.altKey)
                    this.cycle = Math.sign(e.deltaY);
            }
        }, { passive: false, capture: true });
        canvas.addEventListener('contextmenu', e => e.preventDefault());
        document.addEventListener('keydown', e => {
            if (this.padLock && e.code === 'Escape' && !this.suspended) this.release();
        });
        document.addEventListener('pointerlockchange', () => {
            this.padLock = false;
            this.clear();
            if (this.locked)
                this.mouse.reset(performance.now());
            this.onLock(this.locked);
        });
        window.addEventListener('blur', () => {
            this.clear();
            if (this.locked)
                this.release();
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.clear();
                if (this.locked)
                    this.release();
            }
        });
    }
    get fire() { return !!this.mouseFire || !!this.pad?.held('fire'); }
    set fire(value) { this.mouseFire = value; }
    get ads() { return !!this.mouseAds || !!this.pad?.held('ads'); }
    set ads(value) { this.mouseAds = value; }
    release() {
        if (this.padLock) {
            this.padLock = false;
            this.clear();
            this.onLock(false);
        }
        if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    }
    get locked() {
        return !!this.padLock || document.pointerLockElement === this.canvas;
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
        if (this.usePad && this.pad?.config.enabled && this.padConnected) {
            this.padLock = true;
            this.clear();
            this.onLock(true);
            return Promise.resolve();
        }
        if (this.lockRequest)
            return this.lockRequest;
        this.lockRequest = requestMouseLock(this.canvas, this.rawMouse).finally(() => {
            this.lockRequest = null;
        });
        return this.lockRequest;
    }
    action(e) {
        return this.mapping.get(eventCode(e));
    }
    held(action) {
        return this.keys.has((this.bindings || defaultBindings)[action]) || !!this.pad?.held(action);
    }
    configureMouse(s) {
        this.crouchKey = s.crouchKey ?? 'both';
        this.bindings = s.bindings || defaultBindings;
        this.mapping = actionMap(this.bindings, s.crouchKey);
        this.clear();
        this.rawMouse = s.rawMouse;
        this.mouseSmoothing = s.mouseSmoothing;
    }
    clear() {
        this.keys.clear();
        this.pad?.clear();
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
        const ctrl = (this.keys.has('ControlLeft') && this.mapping?.get('ControlLeft') === 'crouch') ||
            (this.keys.has('ControlRight') && this.mapping?.get('ControlRight') === 'crouch');
        const pad = this.pad;
        let shift = this.held('shift') || (this.keys.has('ShiftRight') && this.mapping?.get('ShiftRight') === 'shift');
        if (pad?.slow && !shift) shift = !sprint;
        return { forward: this.held('forward') || !!pad?.forward, back: this.held('back') || !!pad?.back,
            left: this.held('left') || !!pad?.leftward, right: this.held('right') || !!pad?.rightward, shift, crouch: this.held('crouch') ||
                (this.crouchKey !== 'c' && ctrl), sprint };
    }
    sample(sprint) {
        const s = { ...this.movement(sprint), jump: this.jump };
        this.jump = false;
        return s;
    }
}
