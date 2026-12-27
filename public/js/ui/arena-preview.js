import { loadMap, MAPS } from '../world/map.js';
const keys = Object.keys(MAPS), cache = new Map();
const palettes = { yard: ["#666762", "#8f938c", "#d0cec0"], maze: ["#7e5546", "#a56b58", "#c7957f"], compound: ["#777d7b", "#996359", "#c5bcb3"], forge: ["#45454a", "#bc682f", "#f0a247"], industrial: ['#414a4d', '#687d86', '#9cafb5'], desert: ['#b29a70', '#c7ad7e', '#e2c896'], neon: ['#242d3e', '#41566c', '#69889c'], arctic: ['#d0dce0', '#5f7c8d', '#b7cbd4'], modern: ['#a9a69a', '#8e9a89', '#dad6c4'] };
const info = { foundry: ['Industrial', 'Rotas e elevação', 'Combate misto'], oasis: ['Deserto', 'Pátio e arcos', 'Média distância'], metro: ['Urbano noturno', 'Becos', 'Curta distância'], outpost: ['Ártico', 'Centro aberto', 'Longa distância'], courtyard: ['Moderno', 'Praça e jardins', 'Combate misto'] };
const get = (id, mode) => {
    const key = id + ':' + mode;
    if (!cache.has(key))
        cache.set(key, loadMap(id, mode).catch(e => {
            cache.delete(key);
            throw e;
        }));
    return cache.get(key);
};
function shouldAnimateArena(canvas) {
    if (!canvas?.animate || !canvas.parentElement || typeof document === 'undefined')
        return false;
    if (canvas.closest?.('[hidden]'))
        return false;
    if (document.documentElement?.classList.contains('reduced-motion') || document.body?.classList.contains('reduced-motion'))
        return false;
    return !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
function snapshotGhost(canvas, w, h) {
    const parent = canvas.parentElement;
    let ghost = parent.querySelector('canvas.arena-ghost');
    if (!ghost) {
        ghost = document.createElement('canvas');
        ghost.className = 'arena-ghost';
        ghost.setAttribute('aria-hidden', 'true');
        parent.insertBefore(ghost, canvas.nextSibling);
    }
    if (ghost.width !== w) ghost.width = w;
    if (ghost.height !== h) ghost.height = h;
    const gc = ghost.getContext('2d');
    gc.clearRect(0, 0, w, h);
    gc.drawImage(canvas, 0, 0);
    return ghost;
}
export function drawArena(canvas, map, mode = "ffa", duelSize = 0) {
    const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, scale = Math.min(w / (map.width + map.depth) * .79, h / (.43 * (map.width + map.depth) + 8) * .87), origin = [w * .5, h * .53];
    const nextKey = `${map.id || map.name}:${mode}:${duelSize}`;
    const prevKey = canvas.dataset?.arenaKey || '';
    if (canvas.dataset)
        canvas.dataset.arenaKey = nextKey;
    const host = canvas.closest?.('.map-preview, .arena-card');
    const dir = Number(host?.dataset?.stepDir || 0) || 1;
    if (host?.dataset)
        delete host.dataset.stepDir;
    const ghost = prevKey && prevKey !== nextKey && shouldAnimateArena(canvas) ? snapshotGhost(canvas, w, h) : null;
    const p = (x, y, z) => [origin[0] + (x - z) * scale, origin[1] + (x + z) * scale * .43 - y * scale];
    function face(points, color, stroke = '#b29d8738') {
        c.beginPath();
        for (const [i, a] of points.entries())
            i ? c.lineTo(...p(...a)) : c.moveTo(...p(...a));
        c.closePath();
        c.fillStyle = color;
        c.fill();
        c.strokeStyle = stroke;
        c.stroke();
    }
    c.clearRect(0, 0, w, h);
    const x = map.width / 2, z = map.depth / 2;
    face([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], (palettes[map.theme] ?? palettes.industrial)[0], '#8b7965');
    for (const b of map.floorZones || []) {
        const c0 = b.material === 'blue' ? '#456fa5' : b.material === 'red' ? '#a6594e' : '#707878';
        face([[b.x - b.w / 2, .01, b.z - b.d / 2], [b.x + b.w / 2, .01, b.z - b.d / 2], [b.x + b.w / 2, .01, b.z + b.d / 2], [b.x - b.w / 2, .01, b.z + b.d / 2]], c0);
    }
    c.strokeStyle = '#a7907625';
    for (let i = -x; i < x; i += 4) {
        c.beginPath();
        c.moveTo(...p(i, .01, -z));
        c.lineTo(...p(i, .01, z));
        c.stroke();
    }
    for (let i = -z; i < z; i += 4) {
        c.beginPath();
        c.moveTo(...p(-x, .01, i));
        c.lineTo(...p(x, .01, i));
        c.stroke();
    }
    const objects = [...map.blocks.filter(b => !b.overhead && !['north', 'south', 'east', 'west'].includes(b.id)).map(b => ({ x: b.x, z: b.z, a: b.x - b.w / 2, b: b.x + b.w / 2, c: b.z - b.d / 2, d: b.z + b.d / 2, y: b.y || 0, h0: (b.y || 0) + b.h, h1: (b.y || 0) + b.h, mat: b.material })), ...map.ramps.map(r => ({ x: r.x, z: (r.z0 + r.z1) / 2, a: r.x - r.w / 2, b: r.x + r.w / 2, c: r.z0, d: r.z1, y: 0, h0: r.h0, h1: r.h1, mat: r.material || 'ramp' }))].sort((a, b) => (a.x + a.z) - (b.x + b.z));
    for (const o of objects) {
        const { a, b, c: d0, d: d1, y, h0, h1 } = o;
        const colors = o.mat === 'red' ? ['#76322e', '#ad5147', '#dc8877'] : o.mat === 'blue' ? ['#2b4c7b', '#4779b5', '#86adde'] : o.mat === 'redbrick' ? ['#593b35', '#986155', '#bf8a70'] : o.mat === 'plaster' ? ['#8c8779', '#c5c4b8', '#e5e0ce'] : o.mat === 'crate' ? ['#745034', '#96714d', '#c29a67'] : o.mat === 'orange' ? ['#8d492c', '#be693c', '#ef9c58'] : o.mat === 'green' ? ['#384b36', '#617958', '#91ab74'] : o.mat === 'wood' ? ['#60432b', '#957450', '#bc9a70'] : palettes[map.theme] ?? palettes.industrial;
        face([[a, y, d1], [b, y, d1], [b, h1, d1], [a, h1, d1]], colors[0]);
        face([[b, y, d0], [b, y, d1], [b, h1, d1], [b, h0, d0]], colors[1]);
        face([[a, h0, d0], [b, h0, d0], [b, h1, d1], [a, h1, d1]], colors[2]); // Isometric artistic accents, not a screenshot or collision change.
        if (h0 === h1 && h1 - y > .55 && !['red', 'blue', 'lampWarm', 'lampCyan'].includes(o.mat)) {
            const dx = b - a, dz = d1 - d0, H = h1 - y, ink = ({ neon: '#619BAA', desert: '#EDD3A8', modern: '#A68A65', arctic: '#C97D48' }[map.theme] ?? '#DB9358');
            if (dx > 1)
                face([[a + dx * .12, y + H * .75, d1], [b - dx * .12, y + H * .75, d1], [b - dx * .12, y + H * .85, d1], [a + dx * .12, y + H * .85, d1]], ink, '#00000000');
            if (dz > 1)
                face([[b, y + H * .15, d0 + dz * .15], [b, y + H * .15, d1 - dz * .15], [b, y + H * .22, d1 - dz * .15], [b, y + H * .22, d0 + dz * .15]], colors[2], '#00000000');
        }
    }
    for (const roof of map.blocks.filter(b => b.roofShade)) {
        const { x, z, w, d } = roof;
        c.save();
        c.setLineDash([5, 4]);
        face([[x - w / 2, .03, z - d / 2], [x + w / 2, .03, z - d / 2], [x + w / 2, .03, z + d / 2], [x - w / 2, .03, z + d / 2]], '#ffffff09', '#e6d1b890');
        c.restore();
    }
    for (const s of (mode === 'tdm' ? (map.tdmSpawns ?? map.spawns) : map.spawns)) {
        if (map.duel && duelSize === 1 && ((s.team === 'blue') !== (s.x < 0))) continue;
        const [a, b] = p(s.x, .15, s.z);
        c.beginPath();
        c.arc(a, b, mode === 'tdm' ? 7.5 : 5.5, 0, Math.PI * 2);
        c.strokeStyle = '#12191f';
        c.lineWidth = 4;
        c.stroke();
        c.fillStyle = mode === 'tdm' ? (s.team === 'blue' ? '#65caff' : '#ff726c') : '#ffbc54';
        c.fill();
    }
    if (ghost) {
        const timing = { duration: 210, easing: 'cubic-bezier(.22, 1, .36, 1)' };
        ghost.getAnimations().forEach(a => a.cancel());
        canvas.getAnimations().forEach(a => a.cancel());
        ghost.style.opacity = '0';
        ghost.animate([{ opacity: .92, translate: '0 0' }, { opacity: 0, translate: `${-dir * 14}px 0` }], timing);
        canvas.animate([{ opacity: .18, translate: `${dir * 14}px 0` }, { opacity: 1, translate: '0 0' }], timing);
    }
}
export function arenaSize(map) {
    const area = map.width * map.depth;
    return area < 1200 ? 'Compacto' : area < 2300 ? 'Pequeno' : area < 3500 ? 'Médio' : 'Grande';
}
const arenasFor = id => ['relay', 'kiln'].includes(id) ? ['relay', 'kiln'] : keys;
export function mapPosition(id) {
    const keys = arenasFor(id);
    return [keys.indexOf(id) + 1, keys.length].map(n => String(n).padStart(2, '0')).join(' / ');
}

// Both room forms can be rebuilt by a lobby snapshot. Resolve the live field
// on each action so a change of host cannot leave stale editing permissions.
export function bindMapStepper(root, field) {
    const buttons = [...root.querySelectorAll('.map-step button')];
    function choose(index, direction = 1) {
        const input = field();
        if (!input || input.disabled)
            return;
        const keys = arenasFor(input.value);
        const id = keys[(index + keys.length) % keys.length];
        if (id !== input.value) {
            if (root?.dataset)
                root.dataset.stepDir = String(direction);
            input.value = id;
            input.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }
    function step(direction) {
        const current = field();
        if (current)
            choose(arenasFor(current.value).indexOf(current.value) + direction, direction);
    }
    for (const [i, button] of buttons.entries()) {
        button.onclick = () => step(i ? 1 : -1);
        button.addEventListener('keydown', event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented)
                return;
            switch (event.key) {
                case 'ArrowLeft': step(-1); break;
                case 'ArrowRight': step(1); break;
                case 'Home': choose(0, -1); break;
                case 'End': choose(arenasFor(field().value).length - 1, 1); break;
                default: return;
            }
            event.preventDefault();
        });
    }
    function sync() {
        const current = field();
        for (const button of buttons)
            button.disabled = !current || current.disabled;
    }
    sync();
    return sync;
}

export function bindArenaPreview(root, config) {
    let current = '', request = 0;
    root.innerHTML = [
        '<div class="map-heading">Seleção de mapas</div>',
        '<div class="arena-art">',
        '<canvas width="760" height="460" aria-label="Prévia isométrica da arena"></canvas>',
        '<div class="map-step" role="group" aria-label="Escolher arena">',
        '<button type="button" class="secondary" aria-label="Mapa anterior">‹</button>',
        '<button type="button" class="secondary" aria-label="Próximo mapa">›</button>',
        '</div></div>',
        '<div class="arena-meta">',
        '<h3 aria-live="polite" aria-atomic="true"></h3>',
        '<p class="arena-size"></p><div class="arena-summary"></div></div>'
    ].join('');
    const select = () => config.querySelector('[data-key=map]');
    const canvas = root.querySelector('canvas');
    const syncStepper = bindMapStepper(root, select);
    async function update() {
        const s = select();
        if (!s)
            return;
        const id = s.value, mode = config.querySelector('[data-key=mode]')?.value;
        syncStepper();
        root.querySelector('.arena-summary').textContent = mode === 'tdm' ? 'Bases de surgimento' : 'Pontos de surgimento';
        root.classList.toggle('team-map', mode === 'tdm');
        const size = Number(config.querySelector('[data-key=duelSize]')?.value || 0);
        const key = id + ":" + mode + ":" + size;
        if (key === current)
            return;
        current = key;
        const run = ++request;
        if (!canvas.dataset.arenaKey)
            root.querySelector('h3').textContent = 'Carregando arena…';
        try {
            const map = await get(id, mode);
            if (run !== request)
                return;
            root.querySelector('h3').textContent = map.name.split(' / ')[0];
            root.querySelector('.arena-size').textContent = arenaSize(map);
            drawArena(canvas, map, mode, size);
        }
        catch {
            if (run === request) {
                current = '';
                root.querySelector('h3').textContent = 'Prévia indisponível';
            }
        }
    }
    config.addEventListener('change', update);
    return update;
}
