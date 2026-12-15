import { BotSquad } from '../entities/bot-ai.js';
import { ACTIONS, confidence } from '../entities/ai-foundation.js';
import { MAPS, loadMap } from '../world/map.js';
import { createPlayer, FIXED_DT } from '../engine/physics.js';
const $ = id => document.getElementById(id), canvas = $('mapview'), ctx = canvas.getContext('2d');
for (const id of Object.keys(MAPS))
    $('map').add(new Option(id, id));
let map, squad, player, running = true, elapsed = 0, work = 0, steps = 0, request = 0, previous = performance.now(), acc = 0, drawAt = 0;
async function reset() {
    const token = ++request;
    running = false;
    $('status').textContent = 'Preparando navegação…';
    try {
        const m = await loadMap($('map').value);
        if (token !== request)
            return;
        map = m;
        player = Object.assign(createPlayer(map.spawns[0]), { id: 'ALVO', hp: 100, protect: 0, team: $('mode').value === 'tdm' ? 'blue' : null });
        let seed = 42;
        const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        squad = new BotSquad(map, 4, $('difficulty').value, () => {
        }, rng, $('mode').value);
        squad.reset(player);
        $('bot').replaceChildren(...squad.items.map((b, i) => new Option(b.id, i)));
        elapsed = work = steps = acc = 0;
        running = true;
        $('play').textContent = 'Pausar';
        $('status').textContent = 'Simulação ativa';
        draw();
    }
    catch (e) {
        $('status').textContent = e.message;
    }
}
function step() {
    const start = performance.now();
    player.hp = 100;
    player.protect = 0;
    squad.tick(FIXED_DT, player, player, true);
    work += performance.now() - start;
    elapsed += FIXED_DT;
    steps++;
}
const sx = x => (x / map.width + .5) * canvas.width, sz = z => (z / map.depth + .5) * canvas.height;
function dot(x, z, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx(x), sz(z), r, 0, Math.PI * 2);
    ctx.fill();
}
function draw() {
    if (!squad)
        return;
    const b = squad.items[Number($('bot').value)] || squad.items[0];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#4e585d';
    for (const o of map.blocks)
        ctx.fillRect(sx(o.x - o.w / 2), sz(o.z - o.d / 2), o.w / map.width * canvas.width, o.d / map.depth * canvas.height);
    ctx.save();
    ctx.translate(sx(b.x), sz(b.z));
    ctx.scale(canvas.width / map.width, canvas.height / map.depth);
    ctx.fillStyle = '#ffb17a19';
    ctx.strokeStyle = '#ffb17a';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, squad.perception.vision, -b.yaw - Math.PI / 2 - squad.perception.fov / 2, -b.yaw - Math.PI / 2 + squad.perception.fov / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#ffb17a';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(sx(b.x), sz(b.z));
    for (const n of b.path)
        ctx.lineTo(sx(n.x), sz(n.z));
    ctx.stroke();
    ctx.setLineDash([]);
    if (b.navDestination)
        dot(b.navDestination.x, b.navDestination.z, 5, '#a2d8ae');
    if (b.navAvoidLeft > 0 && b.navAvoid)
        dot(b.navAvoid.x, b.navAvoid.z, 5, '#e97c6b');
    if (b.lastKnown)
        dot(b.lastKnown.x, b.lastKnown.z, 8, '#e2bd78');
    for (const q of squad.items)
        dot(q.x, q.z, 6, q === b ? '#ff9866' : q.team === 'blue' ? '#78c5ff' : '#f07878');
    dot(player.x, player.z, 7, '#78c5ff');
    $('state').replaceChildren(...Object.entries({ 'Estado': b.brain, 'Personalidade': b.role, 'Amostras de confronto': b.adaptation.samples, 'Confiança de adaptação': Math.round(b.adaptation.confidence * 100) + '%', 'Distância observada': b.adaptation.distance.toFixed(1) + ' m', 'Ajuste de distância': Math.round(b.adaptDistance * 100) + '%', 'Bônus de cobertura': b.adaptCover.toFixed(1), 'Fase de combate': b.combatState.phase, 'Arma': b.arsenal.weapon.name, 'Tiros restantes na rajada': b.combatState.remaining, 'Relatos de equipe': b.radioReceived, 'Alvo observado': b.seen ? b.target?.id : 'Não', 'Estímulo': b.stimulus ?? '—', 'Confiança': Math.round(confidence(b.memory, b.memoryTotal) * 100) + '%', 'Vida': Math.round(b.hp), 'Destino': b.navDestination ? `${b.navDestination.x.toFixed(1)}, ${b.navDestination.y.toFixed(1)}, ${b.navDestination.z.toFixed(1)}` : '—', 'Cobertura': b.navCover === true ? 'Verificada' : b.navCover === false ? 'Recuo sem cobertura' : '—', 'Nós A* (última rota)': b.navExpansions, 'Recuperações': b.navRecoveries, 'Tempo simulado': elapsed.toFixed(1) + ' s', 'CPU média / tick': steps ? (work / steps).toFixed(3) + ' ms' : '—' }).flatMap(([k, v]) => {
        const dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        return [dt, dd];
    }));
    $('scores').replaceChildren(...ACTIONS.map((a, i) => {
        const d = document.createElement('div'), n = document.createElement('span'), v = document.createElement('span');
        n.textContent = a;
        v.textContent = b.utility[i].toFixed(1);
        d.append(n, v);
        return d;
    }));
}
function frame(now) {
    const dt = Math.min(.075, (now - previous) / 1000);
    previous = now;
    if (running && squad) {
        acc += dt;
        while (acc >= FIXED_DT) {
            step();
            acc -= FIXED_DT;
        }
    }
    if (now - drawAt >= 100) {
        drawAt = now;
        draw();
    }
    requestAnimationFrame(frame);
}
$('reset').onclick = reset;
$('map').onchange = reset;
$('difficulty').onchange = reset;
$('mode').onchange = reset;
$('play').onclick = () => {
    running = !running;
    $('play').textContent = running ? 'Pausar' : 'Continuar';
};
$('step').onclick = () => {
    if (squad) {
        running = false;
        $('play').textContent = 'Continuar';
        for (let i = 0; i < 12; i++)
            step();
        draw();
    }
};
$('noise').onclick = () => squad?.hear([player.x, player.y + 1.5, player.z], player, 'shot');
$('foot').onclick = () => squad?.hear([player.x, player.y, player.z], player, 'step');
canvas.onclick = e => {
    if (!squad)
        return;
    const r = canvas.getBoundingClientRect(), n = squad.nav.nearest({ x: ((e.clientX - r.left) / r.width - .5) * map.width, y: 0, z: ((e.clientY - r.top) / r.height - .5) * map.depth });
    if (n)
        Object.assign(player, { x: n.x, y: n.y, z: n.z });
    draw();
};
reset();
requestAnimationFrame(frame);
