// The same angular offsets used by the game, before dispersion and camera kick.
import { WEAPONS, recoilStance } from '../weapons/config.js';
import { applySpray, handling, patternIndex, resumeChain } from '../weapons/handling.js';
import { RULES } from '../engine/movement-rules.js';

const byId = id => document.getElementById(id);
const choice = byId('pattern-gun'), round = byId('pattern-round');
const gap = byId('pattern-gap');
const ads = byId('pattern-ads'), low = byId('pattern-low');
const plot = byId('pattern-plot'), ctx = plot.getContext('2d');
const weapons = WEAPONS.filter(w => w.auto && handling(w).spray);
for (const w of weapons) choice.add(new Option(w.name, w.id));

function draw() {
    const w = weapons.find(w => w.id === choice.value);
    const stance = recoilStance({ height: low.checked ? RULES.crouchHeight : RULES.height });
    const current = Number(round.value);
    const profile = handling(w);
    ctx.fillStyle = '#10161a';
    ctx.fillRect(0, 0, 720, 456);
    ctx.strokeStyle = '#29343b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= 720; x += 36) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 456);
    }
    for (let y = 16; y <= 456; y += 36) {
        ctx.moveTo(0, y);
        ctx.lineTo(720, y);
    }
    ctx.stroke();
    ctx.font = 'bold 16px system-ui';
    ctx.fillStyle = '#a4b6be';
    ctx.fillText('INÍCIO', 305, 434);
    ctx.fillText('10 mrad por divisão', 24, 35);
    ctx.fillStyle = '#f4eee0';
    ctx.fillText(w.short + '   /   ' + w.cost + ' CR', 558, 35);
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    let x = 360, y = 412;
    for (let n = 0; n < w.mag; n++) {
        const point = applySpray({ yaw: 0, pitch: 0 }, w, n, stance, ads.checked);
        ctx.beginPath();
        ctx.moveTo(x, y);
        x = 360 - point.yaw * 3600;
        y = 412 - point.pitch * 3600;
        ctx.lineTo(x, y);
        ctx.strokeStyle = n < current ? '#edac64' : '#47616e65';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, n < current ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fillStyle = n < current ? '#f6cb8b' : '#6e96ab88';
        ctx.fill();
    }
    const last = applySpray({ yaw: 0, pitch: 0 }, w, current - 1, stance, ads.checked);
    ctx.strokeStyle = '#e3faff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(360 - last.yaw * 3600, 412 - last.pitch * 3600, 10, 0, Math.PI * 2);
    ctx.stroke();
    const delay = Number(gap.value) || 0;
    const next = resumeChain(w, current, delay / 1000);
    if (current < w.mag) {
        const point = applySpray({ yaw: 0, pitch: 0 }, w, next, stance, ads.checked);
        ctx.beginPath();
        ctx.arc(360 - point.yaw * 3600, 412 - point.pitch * 3600, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#7bf2ac';
        ctx.fill();
    }
    const pause = delay <= profile.sprayHold * 1000 ? 'Rajada contínua' : delay + ' ms entre tiros';
    const detail = current === w.mag ? 'Fim do carregador' : pause + ' · Próximo ponto ' + (patternIndex(profile, next) + 1);
    byId('pattern-readout').textContent = 'Disparo ' + current + ' de ' + w.mag + ' · ' + detail +
        ' · Reinício após ' + Math.round(profile.reset * 1000) + ' ms';
}
function select() {
    const w = weapons.find(w => w.id === choice.value);
    round.max = w.mag;
    round.value = Math.min(12, w.mag);
    draw();
}
choice.addEventListener('change', select);
for (const control of [round, ads, low, gap]) control.addEventListener('input', draw);
select();
