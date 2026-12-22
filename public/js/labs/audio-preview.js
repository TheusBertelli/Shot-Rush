import { clearHitFeedback, presentConfirmation, presentAssist, presentAwards, killPresentation } from '../ui/hit-feedback.js';
import { killCue } from '../audio/cues.js';
import { audioProfile, PROFILE_KEY } from '../audio/custom-bank.js';
import { RESULT_SECONDS } from '../ui/match-result.js';
import { AudioManager } from '../audio/audio.js';
import { sampleKey } from '../audio/motion.js';
import { WEAPONS } from '../weapons/config.js';
import { indexStaticMap } from '../world/spatial-index.js';
const $ = id => document.getElementById(id), a = new AudioManager();
let timers = [], streak = 0, ready = false, activating = null;
$('profile').value = audioProfile();
$('applyProfile').onclick = () => {
    try {
        localStorage.setItem(PROFILE_KEY, $('profile').value);
        location.reload();
    }
    catch {
        $('status').textContent = 'Não foi possível salvar a preferência.';
    }
};
const clear = () => {
    for (const id of timers) {
        clearInterval(id);
        clearTimeout(id);
    }
    timers = [];
    clearHitFeedback();
    for (const button of $('kills').children)
        button.setAttribute('aria-pressed', 'false');
    a.stopAll();
    a.stopLoop('preview-menu');
};
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const map = indexStaticMap({ id: 'foundry', blocks: [{ x: 2, y: 0, z: -2, w: .4, h: 4, d: 3 }], ramps: [] });
const position = () => ({ local: null, near: [2, 1.6, 0], far: [28, 1.6, 0], wall: [4, 1.6, -4] })[$('space').value];
const sync = () => {
    a.map = map;
    a.listener({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, 1.6);
};
function metrics(b) {
    if (!b)
        return;
    let peak = 0, sum = 0;
    for (let c = 0; c < b.numberOfChannels; c++)
        for (const v of b.getChannelData(c)) {
            peak = Math.max(peak, Math.abs(v));
            sum += v * v;
        }
    const db = v => (20 * Math.log10(Math.max(v, 1e-12))).toFixed(2);
    $('metrics').textContent = `${b.afterglowName ?? 'Amostra'} · ${b.afterglowSource ?? 'original'}\n${b.duration.toFixed(3)} s · ${b.sampleRate} Hz · ${b.numberOfChannels} canal(is)\nPico: ${db(peak)} dBFS · RMS: ${db(Math.sqrt(sum / (b.length * b.numberOfChannels)))} dBFS (buffer decodificado)`;
}
const sample = a.sample.bind(a);
a.sample = (key, ...args) => {
    const ok = sample(key, ...args);
    if (ok) {
        const bank = a.samples.get(key);
        if (bank)
            metrics(bank[a.lastVariant.get(key) ?? 0]);
    }
    return ok;
};
// Load the production HUD without running the game or copying the SVG into a third page.
async function mountHud() {
    if ($('kill-confirm'))
        return;
    const response = await fetch('/index.html?frame=1');
    if (!response.ok)
        throw Error('HUD indisponível');
    const html = new DOMParser().parseFromString(await response.text(), 'text/html');
    const hud = html.querySelector('.combat-notices');
    // This lab uses <base href="/"> for audio. Keep fragment references local.
    for (const use of hud.querySelectorAll('use'))
        use.setAttribute('href', location.pathname + location.search + use.getAttribute('href'));
    $('hud').append(hud);
}
async function activate() {
    if (ready)
        return;
    if (!activating)
        activating = (async () => {
            a.setMode(false, map);
            a.setVolume(+$('volume').value);
            $('status').textContent = 'Decodificando banco local…';
            await Promise.all([a.unlock(), mountHud()]);
            if (a.ctx?.state !== 'running')
                throw Error('AudioContext indisponível');
            sync();
            ready = true;
            let count = 0, custom = 0;
            for (const bank of a.samples.values())
                for (const b of bank) {
                    count++;
                    if (b.afterglowSource === 'custom')
                        custom++;
                    $('asset').add(new Option(b.afterglowName, b.afterglowName));
                }
            $('status').textContent = `${count} amostras carregadas (${custom} personalizadas).`;
        })();
    try {
        await activating;
    }
    catch (e) {
        $('status').textContent = e.message;
        activating = null;
        throw e;
    }
}
const bind = (id, fn) => $(id).addEventListener('click', async () => {
    try {
        await activate();
        fn();
    }
    catch (e) {
        $('status').textContent = e.message;
    }
});
const play = (key, pos = null, v = .65) => a.sample(key, pos, v);
const kill = n => {
    streak = n;
    if ($('extra').checked)
        presentAwards([[3, 5, 7, 10, 15].includes(n) ? 'streak-' + n : 'domination'], a);
    presentConfirmation({
        type: 'shot', damage: 100, confirmedKind: 'kill', eliminated: ['BOT 04'],
        headKill: $('head').checked, streak: n
    }, a);
    if ($('extra').checked)
        presentAssist(1, a);
    for (const button of $('kills').children)
        button.setAttribute('aria-pressed', String(+button.textContent === Math.min(n, 10)));
    metrics(a.samples.get(killCue(n))?.[0]);
    $('next').textContent = `Próxima eliminação (${n + 1})`;
};
for (let n = 1; n <= 10; n++) {
    const b = document.createElement('button');
    b.textContent = String(n);
    b.onclick = async () => {
        await activate();
        clear();
        kill(n);
    };
    $('kills').append(b);
}
for (const w of WEAPONS)
    $('weapon').add(new Option(w.name, w.id));
const weapon = () => WEAPONS.find(w => w.id === $('weapon').value);
bind('unlock', () => {
});
$('stop').onclick = clear;
$('volume').oninput = () => a.setVolume(+$('volume').value);
bind('next', () => { clear(); kill(streak + 1); });
bind('reset', () => {
    clear();
    streak = 0;
    $('next').textContent = 'Próxima eliminação';
});
bind('sequence', () => {
    clear();
    let delay = 0;
    for (let i = 1; i <= 10; i++) {
        later(() => kill(i), delay);
        delay += Math.max(1950, killPresentation(i).duration + 70);
    }
});
bind('hits', () => {
    clear();
    for (let i = 0; i < 8; i++)
        later(() => a.confirm($('head').checked ? 'head' : 'body'), i * 75);
});
bind('step', () => a.footstep(position(), 'run', $('surface').value));
bind('land', () => a.land(position(), $('surface').value, .8));
bind('walk', () => {
    clear();
    $('status').textContent = 'Caminhada silenciosa (regra de gameplay preservada).';
});
bind('run', () => {
    clear();
    timers.push(setInterval(() => a.footstep(position(), 'run', $('surface').value), 330));
});
bind('shot', () => a.shot(weapon(), position()));
bind('burst', () => {
    clear();
    const w = weapon();
    for (let i = 0; i < 8; i++)
        later(() => a.shot(w, position()), i * w.interval * 1000);
});
bind('reload', () => {
    clear();
    const w = weapon();
    if (!w.reload)
        return;
    if (w.reloadPerShell) {
        const cue = (key, t) => later(() => play(`${key}-${w.kind}`, position(), .45), t * 1000);
        cue('reload', 0);
        cue('stage1', w.reloadStart);
        for (let i = 1; i <= w.mag; i++)
            cue('stage2', w.reloadStart + i * w.reloadPerShell);
        cue('stage3', w.reload - w.reloadEnd);
        cue('loaded', w.reload);
        return;
    }
    for (const [key, t] of [['reload', 0], ['stage1', .28], ['stage2', .68], ['stage3', .88], ['loaded', 1]])
        later(() => play(`${key}-${w.id === 'laser' ? 'laser' : w.kind}`, position(), .45), t * w.reload * 1000);
});
bind('equip', () => play('equip-' + (weapon().id === 'laser' ? 'laser' : weapon().kind), position()));
bind('empty', () => play('empty-' + (weapon().id === 'laser' ? 'laser' : weapon().kind), position()));
bind('impact', () => a.impact(position(), $('surface').value));
for (const b of document.querySelectorAll('[data-key]'))
    b.onclick = async () => {
        await activate();
        const k = b.dataset.key;
        if (k.startsWith('result-')) {
            clear();
            const outcome = { 'result-win': 'VITÓRIA', 'result-loss': 'DERROTA', 'result-tie': 'EMPATE' }[k];
            a.phaseCues.reset();
            a.phase('end', outcome);
            $('status').textContent = outcome + ' · fim de partida';
            later(() => {
                a.showBoard();
                $('status').textContent = outcome + ' · música do placar';
                metrics(a.samples.get(a.boardKey)?.[0]);
            }, RESULT_SECONDS * 1000 - 320);
        }
        else if (k === 'menu') {
            clear();
            a.startLoop('preview-menu', 'menu', null, .6);
            metrics(a.samples.get('menu')?.[0]);
        }
        else
            play(k, k === 'explosion' ? position() : null);
    };
bind('assetPlay', () => {
    const name = $('asset').value, key = sampleKey(name), bank = a.samples.get(key);
    if (bank)
        a.sample(key, null, .65, 1, 0, bank.findIndex(b => b.afterglowName === name));
});
window.addEventListener('pagehide', () => {
    clear();
    a.shutdown();
});
