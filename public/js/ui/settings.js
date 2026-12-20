import { defaultBindings, normalizeBindings } from '../entities/bindings.js';
import { setupKeys } from './key-editor.js';
import { bloomMode } from '../engine/bloom-mode.js';
import { recommendGraphics, detectHardware } from './hardware-graphics.js';
import { mouseDefaults, mouseRanges } from '../entities/mouse-look.js';
// Individual graphics settings; older saved presets migrate to explicit values.
export const graphicPresets = Object.freeze({ low: { renderScale: 70, shadows: 'off', surfaceDetail: 'low', decorationDistance: 'low', localLighting: 'low', particles: 'low', environmentEffects: 'off', antialias: true }, medium: { renderScale: 100, shadows: 'medium', surfaceDetail: 'medium', decorationDistance: 'medium', localLighting: 'medium', particles: 'medium', environmentEffects: 'low', antialias: true }, high: { renderScale: 125, shadows: 'high', surfaceDetail: 'high', decorationDistance: 'high', localLighting: 'high', particles: 'high', environmentEffects: 'medium', antialias: true }, ultra: { renderScale: 150, shadows: 'high', surfaceDetail: 'ultra', decorationDistance: 'ultra', localLighting: 'high', particles: 'ultra', environmentEffects: 'high', antialias: true } });
const legacyCompetitive = { renderScale: 100, shadows: 'low', surfaceDetail: 'medium', decorationDistance: 'medium', localLighting: 'medium', particles: 'low', environmentEffects: 'off', antialias: false };
export const defaults = Object.freeze({ ...mouseDefaults, bindings: defaultBindings, fov: 90, quality: 'medium', fpsLimit: '0', bloom: 'off', profileSeconds: '60', sprint: false, crossColor: '#e8f5e8', crossSize: 8, telemetry: true, volume: .55, musicVolume: .22, effectsVolume: 1, uiVolume: 1, autoReload: true, adaptiveResolution: true, crossStyle: 'dynamic', crossGap: 5, crossThickness: 2, radarVisible: true, radarSize: 'normal', reducedMotion: false, crouchKey: 'both', ...graphicPresets.medium });
export function normalizeSettings(raw) {
    const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const preset = v.quality === 'competitive' ? legacyCompetitive : Object.hasOwn(graphicPresets, v.quality) ? graphicPresets[v.quality] : graphicPresets.medium, out = { ...defaults, ...preset };
    for (const k of Object.keys(defaults)) {
        if (typeof defaults[k] === 'boolean' && typeof v[k] === 'boolean')
            out[k] = v[k];
    }
    const number = (k, min, max) => {
        const n = v[k];
        return typeof n === 'number' && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : out[k];
    };
    for (const [k, lo, hi] of [...Object.entries(mouseRanges).map(([k, [lo, hi]]) => [k, lo, hi]), ['fov', 70, 110], ['volume', 0, 1], ['musicVolume', 0, 1], ['effectsVolume', 0, 1], ['uiVolume', 0, 1], ['crossSize', 4, 18], ['crossGap', 0, 12], ['crossThickness', 1, 4], ['renderScale', 50, 150]])
        out[k] = number(k, lo, hi);
    for (const k of Object.keys(mouseRanges))
        out[k] = Math.round(out[k] * (k === 'mouseSmoothing' ? 1 : 100)) / (k === 'mouseSmoothing' ? 1 : 100);
    for (const [k, values] of [['quality', ['low', 'medium', 'high', 'ultra', 'custom']], ['fpsLimit', ['0', '30', '60', '75', '90', '120', '144', '165', '240']], ['profileSeconds', ['30', '60', '120']], ['crossStyle', ['dynamic', 'static', 'dot']], ['radarSize', ['normal', 'large']], ['crouchKey', ['both', 'c']], ['shadows', ['off', 'low', 'medium', 'high']], ['surfaceDetail', ['low', 'medium', 'high', 'ultra']], ['decorationDistance', ['low', 'medium', 'high', 'ultra']], ['localLighting', ['off', 'low', 'medium', 'high', 'fixed']], ['particles', ['low', 'medium', 'high', 'ultra']], ['environmentEffects', ['off', 'low', 'medium', 'high', 'ultra']]])
        if (values.includes(v[k]))
            out[k] = v[k];
    if (!['low', 'medium', 'high', 'ultra'].includes(v.decorationDistance))
        out.decorationDistance = out.surfaceDetail;
    if (!['off', 'low', 'medium', 'high', 'fixed'].includes(v.localLighting))
        out.localLighting = out.surfaceDetail === 'ultra' ? 'high' : out.surfaceDetail;
    out.bindings = normalizeBindings(v.bindings);
    out.bloom = bloomMode(v.bloom);
    if (typeof v.crossColor === 'string' && /^#[0-9a-f]{6}$/i.test(v.crossColor))
        out.crossColor = v.crossColor;
    if (v.quality === 'competitive')
        out.quality = 'custom';
    if (out.quality !== 'custom' && Object.keys(preset).some(k => out[k] !== preset[k]))
        out.quality = 'custom';
    return out;
}
export function loadSettings() {
    try {
        return normalizeSettings(JSON.parse(localStorage.getItem('afterglow.settings') || '{}'));
    }
    catch {
        return { ...defaults };
    }
}
export function saveSettings(s) {
    try {
        localStorage.setItem('afterglow.settings', JSON.stringify(normalizeSettings(s)));
    }
    catch {
    }
}
export function applyHUDSettings(s) {
    const root = document.documentElement;
    root.style.setProperty('--cross', s.crossColor);
    root.style.setProperty('--size', `${s.crossSize}px`);
    root.style.setProperty('--cross-thickness', `${s.crossThickness}px`);
    root.style.setProperty('--static-gap', `${s.crossGap}px`);
    root.dataset.crossStyle = s.crossStyle;
    root.dataset.radarSize = s.radarSize;
    root.classList.toggle('reduced-motion', s.reducedMotion);
    root.classList.toggle('radar-off', !s.radarVisible);
}
export function particleLimit(s) {
    return { low: 2, medium: 4, high: 7, ultra: 10 }[s.particles] ?? 4;
}
// Decimal inputs accept both decimal separators without rewriting partial edits.
export function parseMouseNumber(text) {
    const v = String(text).trim().replace(',', '.');
    return /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(v) ? Number(v) : null;
}
export function bindSettings(s, onChange) {
    const elements = [], numbers = [];
    let pending = 0, feedbackTimer = 0;
    const syncKeys = setupKeys(s, () => {
        refresh();
        commit();
    });
    function reflect(el, id) {
        if (el.type === 'checkbox')
            el.checked = s[id];
        else
            el.value = s[id];
        const output = document.querySelector(`output[for=${id}]`);
        if (output)
            output.value = id === 'renderScale' || id === 'mouseSmoothing' ? `${el.value}%` : ['volume', 'musicVolume', 'effectsVolume', 'uiVolume'].includes(id) ? `${Math.round(el.value * 100)}%` : el.value;
    }
    function refresh(editing = null) {
        for (const [el, id] of elements)
            reflect(el, id);
        for (const [el, id] of numbers)
            if (el !== editing)
                el.value = s[id].toFixed(2);
        syncKeys();
        const axis = document.querySelector('[data-mouse-axis]');
        if (axis)
            axis.hidden = !s.separateAxes;
    }
    function commit() {
        clearTimeout(pending);
        pending = 0;
        saveSettings(s);
        onChange(s);
    }
    function update(id, value, editing = null) {
        s[id] = value;
        if (id === 'quality' && Object.hasOwn(graphicPresets, s.quality))
            Object.assign(s, graphicPresets[s.quality]);
        else if (Object.hasOwn(graphicPresets.medium, id))
            s.quality = 'custom';
        Object.assign(s, normalizeSettings(s));
        refresh(editing);
        saveSettings(s);
        if (id === 'renderScale') {
            clearTimeout(pending);
            pending = setTimeout(commit, 150);
        }
        else
            commit();
    }
    for (const id of Object.keys(defaults)) {
        if (id === 'bindings') continue;
        const el = document.getElementById(id);
        if (!el)
            continue;
        elements.push([el, id]);
        el.addEventListener('input', () => update(id, el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value));
        if (id === 'renderScale')
            el.addEventListener('change', commit);
    }
    for (const el of document.querySelectorAll('[data-mouse-number]')) {
        const id = el.dataset.mouseNumber, [lo, hi] = mouseRanges[id];
        numbers.push([el, id]);
        const apply = final => {
            const value = parseMouseNumber(el.value);
            if (value !== null && (final || value >= lo && value <= hi))
                update(id, value, final ? null : el);
            else if (final)
                refresh();
        };
        el.addEventListener('input', () => apply(false));
        el.addEventListener('blur', () => apply(true));
        el.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                e.preventDefault();
                el.blur();
            }
            else if (e.key === 'Escape') {
                el.value = s[id].toFixed(2);
                e.stopPropagation();
                el.blur();
            }
            else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                update(id, s[id] + (e.key === 'ArrowUp' ? .01 : -.01));
            }
        });
    }
    refresh();
    document.getElementById('auto-graphics')?.addEventListener('click', () => {
        const hardware = detectHardware();
        const result = recommendGraphics(hardware);
        Object.assign(s, result.settings);
        refresh();
        commit();
        const status = document.getElementById('auto-graphics-status');
        if (status)
            status.textContent = `${result.label} · configurações aplicadas.`;
    });
    document.getElementById('settings-defaults')?.addEventListener('click', () => {
        Object.assign(s, defaults);
        refresh();
        commit();
    });
    document.getElementById('mouse-defaults')?.addEventListener('click', () => {
        Object.assign(s, mouseDefaults);
        refresh();
        commit();
        const status = document.getElementById('mouse-reset-status');
        if (status) {
            status.textContent = 'Padrões do mouse restaurados.';
            clearTimeout(feedbackTimer);
            feedbackTimer = setTimeout(() => {
                status.textContent = '';
            }, 2400);
        }
    });
    const tabs = [...document.querySelectorAll('[data-settings-tab]')];
    for (const b of tabs)
        b.addEventListener('click', () => {
            for (const t of tabs)
                t.setAttribute('aria-pressed', String(t === b));
            for (const p of document.querySelectorAll('[data-settings-category]')) {
                p.hidden = p.dataset.settingsCategory !== b.dataset.settingsTab;
                if (!p.hidden) p.scrollTop = 0;
            }
            const panel = b.closest('.panel');
            if (panel)
                panel.scrollTop = 0;
            const shell = b.closest('.ev-shell');
            if (shell)
                shell.scrollTop = 0;
        });
}
