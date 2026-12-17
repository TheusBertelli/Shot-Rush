import { MAPS, loadMap } from '../world/map.js';
const $ = id => document.getElementById(id), canvas = $('plan'), ctx = canvas.getContext('2d');
let serial = 0, current = null, audit = null;
for (const id of Object.keys(MAPS)) {
    $('arena').add(new Option(id.toUpperCase().replaceAll('-', ' '), id));
}
function card(label, value) {
    const d = document.createElement('div'), v = document.createElement('strong');
    v.textContent = value;
    d.append(v, document.createTextNode(label));
    return d;
}
function draw() {
    if (!current)
        return;
    const m = current, l = m.arenaDesign, W = m.width / 2, D = m.depth / 2, s = Math.min((canvas.width - 96) / m.width, (canvas.height - 100) / m.depth), x = v => canvas.width / 2 + v * s, z = v => canvas.height / 2 + v * s;
    const rect = (X, Z, w, d, fill, stroke) => {
        ctx.fillStyle = fill;
        ctx.fillRect(x(X - w / 2), z(Z - d / 2), w * s, d * s);
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.strokeRect(x(X - w / 2), z(Z - d / 2), w * s, d * s);
        }
    };
    const text = (v, X, Z, fill = '#f4e8d7', font = 'bold 12px system-ui') => {
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = fill;
        ctx.fillText(v, x(X), z(Z));
    };
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    rect(0, 0, m.width, m.depth, '#272f36', '#616a6d');
    for (const b of m.blocks) {
        if (b.overhead || b.y > 0) {
            if (b.walkable) {
                rect(b.x, b.z, b.w, b.d, '#619baa55', '#96b6bd');
            }
            if ($('roof').checked && b.roofShade) {
                ctx.save();
                ctx.setLineDash([5, 3]);
                rect(b.x, b.z, b.w, b.d, '#b0c9d022', '#c0d2d6');
                ctx.restore();
            }
            continue;
        }
        const c = b.walkable ? '#619baa' : b.h < 1.6 ? '#927b57' : b.id.startsWith('base_blue') ? '#48759f' : b.id.startsWith('base_red') ? '#b3624b' : '#8a8f92';
        rect(b.x, b.z, b.w, b.d, c, '#181c21');
    }
    for (const r of m.ramps) {
        rect(r.x, (r.z0 + r.z1) / 2, r.w, r.z1 - r.z0, '#426f7c', '#96b6bd');
    }
    const mode = m.layoutMode, sp = !$('spawns').checked ? [] : mode === 'tdm' ? m.tdmSpawns : m.spawns;
    for (const a of sp) {
        ctx.beginPath();
        ctx.arc(x(a.x), z(a.z), 4, 0, Math.PI * 2);
        ctx.fillStyle = mode === 'ffa' ? '#db9358' : a.team === 'blue' ? '#72bbfc' : '#ff8768';
        ctx.fill();
        ctx.strokeStyle = '#0a0b0c';
        ctx.stroke();
    }
    if ($('nav').checked) {
        for (const p of l.landmarks) {
            ctx.beginPath();
            ctx.arc(x(p.x), z(p.z), 3, 0, Math.PI * 2);
            ctx.fillStyle = '#f1c38a';
            ctx.fill();
            ctx.strokeStyle = '#151a20';
            ctx.stroke();
            text(p.name, p.x, p.z - 1.1, '#ffe0b5', 'bold 11px system-ui');
        }
    }
    if (mode === 'tdm') {
        text('NORTE / AZUL', 0, -D - 3, '#82baf0');
        text('SUL / VERMELHO', 0, D + 3, '#f69a82');
    }
    else {
        text('CIRCULAÇÃO LIVRE', 0, -D - 3);
    }
    $('note').textContent = `${m.name} · ${m.width} × ${m.depth} m · ${l.concept} · ${m.blocks.length} blocos físicos · ${m.layoutMode === 'ffa' ? 'FFA' : 'TDM'}`;
    const r = audit?.results?.find(v => v.map === m.id);
    const stats = $('stats');
    stats.replaceChildren();
    if (!r) return;
    stats.append(card('Visada mediana no chão', r.groundSightlineMedianMetres + ' m'),
        card('Visada p90 no chão', r.groundSightlineP90Metres + ' m'),
        card('Nós elevados acessíveis', String(r.raisedNodes)));
    if (mode === 'ffa') {
        stats.append(card('Pares FFA visíveis até 24 m', r.ffaVisiblePairsWithin24m + '/' + r.ffaPairsWithin24m),
            card('Pontos de respawn', String(m.spawns.length)));
    } else {
        stats.append(card('Pares rivais com visão direta na base', String(r.opposingTdmSpawnVisiblePairs)));
        const decimal = v => v.toFixed(2).replace('.', ',');
        for (const p of r.landmarks.slice(0, 3))
            stats.append(card(p.name, decimal(p.blueSeconds) + ' / ' + decimal(p.redSeconds) + ' s'));
    }
}
async function select() {
    const id = ++serial;
    try {
        const map = await loadMap($('arena').value, $('mode').value === 'ffa' ? 'ffa' : 'tdm');
        if (id !== serial)
            return;
        current = map;
        draw();
    }
    catch (e) {
        if (id === serial)
            $('note').textContent = 'Falha ao carregar mapa: ' + e.message;
    }
}
$('arena').addEventListener('change', select);
$('mode').addEventListener('change', select);
for (const id of ['roof', 'nav', 'spawns'])
    $(id).addEventListener('change', draw);
fetch('/data/maps/tactical-audit.json').then(r => {
    if (!r.ok)
        throw Error('auditoria indisponível');
    return r.json();
}).then(v => {
    audit = v;
    draw();
}).catch(() => {
});
select();
