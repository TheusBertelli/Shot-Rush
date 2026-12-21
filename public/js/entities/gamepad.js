// W3C standard mapping. Physical labels differ between Xbox and PlayStation.
export const padActions = Object.freeze({
    jump: 'Pular', crouch: 'Agachar', reload: 'Recarregar', next: 'Próxima arma',
    previous: 'Arma anterior', knife: 'Faca', ads: 'Mirar', fire: 'Disparar',
    board: 'Placar', pause: 'Pausa', shift: 'Andar / correr', inspect: 'Inspecionar',
    primary: 'Arma 1', secondary: 'Arma 2', training: 'Treino', shop: 'Loja'
});
export const order = Object.freeze(Object.keys(padActions));
const xbox = ['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','↑','↓','←','→'];
const sony = ['×','○','□','△','L1','R1','L2','R2','Share / Create','Options','L3','R3','↑','↓','←','→'];
export const padDefaults = Object.freeze({
    buttons: Object.freeze(Object.fromEntries(order.map((name, index) => [name, index]))),
    enabled: true, sensitivity: 210, vertical: 80, adsSpeed: 55, zone: 16, invert: false, labels: 'auto'
});

export function padSettings(raw) {
    const value = { ...padDefaults };
    if (!raw || typeof raw !== 'object') return value;
    const buttons = {};
    const taken = new Set();
    for (const key of order) {
        const index = raw.buttons?.[key];
        if (!Number.isInteger(index) || index < 0 || index >= 16 || taken.has(index)) break;
        buttons[key] = index;
        taken.add(index);
    }
    if (taken.size === order.length) value.buttons = buttons;
    for (const [key, min, max] of [['zone', 5, 40], ['sensitivity', 60, 480], ['vertical', 30, 120], ['adsSpeed', 10, 100]]) {
        if (Number.isFinite(raw[key])) value[key] = Math.round(Math.max(min, Math.min(max, raw[key])));
    }
    if (['xbox','sony'].includes(raw.labels)) value.labels = raw.labels;
    if (typeof raw.invert === 'boolean') value.invert = raw.invert;
    value.enabled = raw.enabled !== false;
    return value;
}
export function labelSet(setting, id) {
    return setting === 'sony' || (setting === 'auto' && /054c|sony|playstation|dualshock|dualsense|wireless controller/i.test(id) && !/xbox|xinput/i.test(id)) ? sony : xbox;
}
export function swapButton(cfg, key, index) {
    if (!order.includes(key) || !Number.isInteger(index) || index < 0 || index > 15) return;
    const other = order.find(name => cfg.buttons[name] === index);
    cfg.buttons = { ...cfg.buttons, [other]: cfg.buttons[key], [key]: index };
}
export function buttonMask(pad) {
    let mask = 0;
    for (let i = 0; i < 16; ++i) {
        const b = pad.buttons[i];
        if (b && (i === 6 || i === 7 ? b.value > .35 : b.pressed)) mask |= 1 << i;
    }
    return mask;
}
function stick(dst, axes, offset, dead, curve) {
    const x = Number.isFinite(axes[offset]) ? axes[offset] : 0;
    const y = Number.isFinite(axes[offset + 1]) ? axes[offset + 1] : 0;
    const r = Math.hypot(x, y);
    const value = Math.max(0, (Math.min(1, r) - dead) / (1 - dead));
    const scale = r > dead ? value * (curve ? .22 + .78 * value : 1) / r : 0;
    dst.x = x * scale;
    dst.y = y * scale;
    dst.strength = value;
}
export class Controller {
    constructor(config) {
        this.config = padSettings(config);
        this.left = {};
        this.right = {};
        this.clear();
    }
    clear() {
        this.blocked = true;
        this.mask = this.pressed = 0;
        this.forward = this.back = this.leftward = this.rightward = this.slow = false;
        this.yaw = this.pitch = 0;
    }
    held(key) {
        return Object.hasOwn(this.config.buttons, key) && !!(this.mask & (1 << this.config.buttons[key]));
    }
    edge(key) {
        return Object.hasOwn(this.config.buttons, key) && !!(this.pressed & (1 << this.config.buttons[key]));
    }
    update(pad, mask) {
        const cfg = this.config;
        if (!pad || !cfg.enabled) return this.clear();
        const dead = cfg.zone / 100;
        stick(this.left, pad.axes, 0, dead, false);
        stick(this.right, pad.axes, 2, dead, true);
        // A button held while closing a dialog must not shoot or reopen the dialog.
        if (this.blocked) {
            if (mask) return;
            this.blocked = false;
        }
        this.pressed = mask & ~this.mask;
        this.mask = mask;
        // Keep the same eight movement directions and two speeds as the LAN server.
        const limit = .38268343 * this.left.strength;
        this.leftward = this.left.x < -limit;
        this.rightward = this.left.x > limit;
        this.forward = this.left.y < -limit;
        this.back = this.left.y > limit;
        this.slow = this.left.strength > 0 && this.left.strength < .55;
        const speed = cfg.sensitivity * Math.PI / 180;
        this.yaw = this.right.x * speed;
        this.pitch = this.right.y * speed * cfg.vertical / 100 * (cfg.invert ? -1 : 1);
    }
    aim(dt, zoom, scope) {
        const scale = Math.max(0, Math.min(.075, dt)) * (zoom ? this.config.adsSpeed / 100 : 1);
        return scope && zoom ? scale * .52 : scale;
    }
}
