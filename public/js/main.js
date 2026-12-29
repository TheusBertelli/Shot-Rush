import { fallingEye } from './models/vanguard-motion.js';
import { ffaStanding } from './entities/ffa-performance.js';
import { trainingStats } from './entities/training-session.js';
import { armCounter, tickCounter } from './entities/training-counterfire.js';
import { createDamageFeedback, registerDamage, paintDamage, resetDamage } from './ui/damage-feedback.js';
import { bindFullscreen } from './ui/fullscreen.js';
import { paintRound } from './ui/round-presentation.js';
import { cancelFinish, finishShot } from './ui/finish-shot.js';
import { presentResult, resultModel } from './ui/match-result.js';
import { FramePacer, effectiveFrameLimit, unlockedPresentation, synchronizedGateLimit, queueFrame, VisualPose } from './engine/frame-pacing.js';
import { aimAngles, moveAim, resetAim } from './weapons/camera-recoil.js';
import { mouseAngles, canAim } from './entities/mouse-look.js';
import { presentActorConfirmation, clearHitFeedback, presentAssist, assistDelta } from './ui/hit-feedback.js';
import { appendKillFeedWeapon, equipmentSlots, topScore } from './ui/score-hud.js';
import { bindPhaseAudio, paintBarrier, phaseView, resultStyle, resultMetrics, PREP_SECONDS } from './ui/match-phase.js';
import { frameProfile, profileText, bindProfileExport, prepareProfile } from './engine/profile.js';
import { equipArmor, recoverHealth, mobility, aimFov } from './weapons/survival.js';
import { movementCrosshair, radar, damageDirection, presentFFAMedal, followAlly, resetCombatHUD, clearLifeFeedback, spectatorNotice } from './ui/combat-hud.js';
import { ShopUI } from './ui/shop.js';
import { Arsenal } from './weapons/arsenal.js';
import { stanceMuzzle } from './weapons/tracer-origin.js';
import { shotSpread, WEAPONS, DEFAULT_LOADOUT, validLoadout, isScoped, restoreLoadout, serializeLoadout } from './weapons/config.js';
import { footMaterial } from './world/surfaces.js';
import { sessionAudio } from './audio/session.js';
import { loadMap, chooseSpawn, mapKey } from './world/map.js';
import { buildBarrier, contain } from './gameplay/barrier.js';
import { matchPicker, botSwitch, numberField } from './ui/match-picker.js';
import { bindMapStepper, drawArena, mapPosition, arenaSize } from './ui/arena-preview.js';
import { createPlayer, stepPlayer, FIXED_DT, landingDip, RULES } from './engine/physics.js';
import { BotSquad } from './entities/bot-ai.js';
import { SoloMatch, standings, actorColor, teamScores } from './entities/solo.js';
import { setupGamepad } from './ui/gamepad.js';
import { Input, bindAction } from './entities/input.js';
import { loadSettings, bindSettings, applyHUDSettings, particleLimit } from './ui/settings.js';
import { renderRows } from './ui/hud/solo-scoreboard.js';
import { paintIronSights } from './ui/hud/weapon-status-common.js';
import { paintSoloHealth, paintSoloWeapon } from './ui/hud/solo-status.js';
import { trainingFields, trainingHudText, readTraining, describeTraining } from './ui/menus/training-controls.js';
const $ = id => document.getElementById(id);
const show = (id, value) => {
    const el = $(id);
    if (el.hidden !== !value)
        el.hidden = !value;
};
let map, renderer, player, active = false, starting = false, accumulator = 0, eye = 1.6, fov = 90, settings = loadSettings(), returnToPause = false;
let squad = null, solo = null, damageFlash = createDamageFeedback(), feed = [], boardClock = 0, hudClock = 0, boardSignature = '', feedSignature = '';
let disposeCombatGroup, arsenal, targets, viewmodel, effects, combatAccumulator = 0, pendingAction = {}, wasGrounded = true;
const audio = sessionAudio();
audio.setMode(true);
bindPhaseAudio(audio);
let savedRegular = null, barrier = null;
let vest = 0, trainingBody = null, loadout = [...DEFAULT_LOADOUT], combatGroup = null, renderedMap = null, mapRequest = 0;
try {
    const parse = k => {
        try {
            return JSON.parse(localStorage.getItem(k));
        }
        catch {
            return null;
        }
    };
    loadout = restoreLoadout(parse('afterglow.loadout.v2'), parse('afterglow.loadout'));
    vest = Number(localStorage.getItem('afterglow.vest')) || 0;
    if (!validLoadout(loadout, vest))
        vest = 0;
    localStorage.setItem('afterglow.loadout.v2', JSON.stringify(serializeLoadout(loadout)));
}
catch {
}
let shopping = false, preparing = 0, entryPending = false, resultTimer = 0, goUntil = 0;
bindAction(e => {
    if (input.action(e) === 'board' && active && solo && input.locked) {
        e.preventDefault();
        boardClock = 0;
    }
});
const shop = new ShopUI((ids, v) => {
    if (active && solo && ['locked', 'base'].includes(solo.shopStatus(player.z))) return;
    if (solo?.duel && !savedRegular) savedRegular = { loadout, vest };
    loadout = ids;
    vest = v;
    try {
        if (!solo?.duel) localStorage.setItem('afterglow.vest', String(v));
    }
    catch {
    }
    if (active && solo) {
        solo.changeVest(v);
        if (solo.hp > 0) {
            const selected = ids.find(i => !arsenal.loadout.includes(i));
            arsenal.setLoadout(ids);
            if (selected != null) arsenal.select(selected);
            syncSlots();
            updateSoloHud();
            updateCombatHud(false);
            renderCombat();
        }
    }
    try {
        if (!solo?.duel) localStorage.setItem('afterglow.loadout.v2', JSON.stringify(serializeLoadout(loadout)));
    }
    catch {
    }
    if (active && !solo) {
        targets.config.weapon = -1;
        arsenal.setLoadout(ids);
        if (trainingBody) {
            const old = trainingBody.armor;
            equipArmor(trainingBody, v);
            trainingBody.armor = Math.min(old, trainingBody.armorMax);
        }
        syncSlots();
        updateCombatHud(false);
        renderCombat();
    }
    closeShop();
}, () => closeShop());
function syncShopRoster() {
    const tdm = active ? solo?.mode === 'tdm' : (document.documentElement.dataset.menuView === 'solo' && $('mode-choice').value === 'tdm');
    if (!tdm) {
        shop.setRoster([], false);
        return;
    }
    if (active && solo) {
        const myTeam = solo.proxy?.team || 'blue';
        const allies = (squad?.items || []).filter(b => b.team === myTeam).map(b => ({
            nick: b.id,
            team: b.team,
            kit: b.arsenal?.loadout || [...DEFAULT_LOADOUT],
            vest: b.vest ?? (b.armorMax >= 50 ? 2 : b.armorMax >= 25 ? 1 : 0),
            bot: true
        }));
        shop.setRoster([{ nick: 'VOCÊ', team: myTeam, self: true }, ...allies], true);
        return;
    }
    const duel = Number($('duel-size').value) || 0;
    const allyCount = duel ? duel - 1 : (soloBots ? Math.floor((Number(botQuantity?.value) || 5) / 2) : 0);
    const allies = Array.from({ length: Math.max(0, Math.min(2, allyCount)) }, (_, idx) => ({
        nick: `ALIADO ${idx + 1}`,
        team: 'blue',
        kit: idx === 0 ? [6, 1] : [0, 1],
        vest: idx === 0 ? 1 : 0,
        bot: true
    }));
    shop.setRoster([{ nick: 'VOCÊ', team: 'blue', self: true }, ...allies], true);
}
function canOpenDuelShop() {
    return !active || !solo?.duel || solo.duel.phase === 'equip';
}
function openShop() {
    if (trainingMenuOpen || shopping || starting || !$('fatal').hidden || solo?.ended || !canOpenDuelShop())
        return;
    shopping = true;
    input.clear();
    pendingAction = {};
    show('pause', false);
    syncShopRoster();
    shop.open(loadout, active, vest, false);
    if (active && solo) {
        const status = solo.shopStatus(player.z);
        shop.setLocked(status === 'locked' || status === 'base');
        $('shop-note').textContent = status === 'locked' ? 'Você já atacou. Troca disponível ao morrer.' :
            status === 'base' ? 'Volte à base para trocar de equipamento.' :
            status === 'respawn' ? 'Equipamento para o próximo renascimento.' :
            solo.mode === 'tdm' ? 'Na base até o primeiro ataque.' : 'Troca imediata até o primeiro ataque.';
    }
    if (solo?.duel) $('shop-note').textContent = solo.duel.phase === 'equip' ? 'Fase de compra · escolha até duas armas e escudo com 8 créditos.' : 'Compra encerrada nesta rodada.';
    show('shop', true);
    if (input.locked)
        input.release();
}
function closeShop() {
    if (!shopping)
        return;
    shopping = false;
    show('shop', false);
    show('pause', false);
    if (active && !solo?.ended && !entryPending)
        lock(true);
}
$('shop-open').onclick = openShop;
$('pause-shop').onclick = openShop;
bindAction(e => {
    if (e.repeat || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName))
        return;
    if (shopping && ((e.code && input.action(e) === 'shop') || e.code === 'Escape')) {
        e.preventDefault();
        closeShop();
    }
    else if (active && !shopping && !trainingMenuOpen && $('pause').hidden && $('settings').hidden && $('controls').hidden && input.action(e) === 'shop') {
        e.preventDefault();
        openShop();
    }
    else if (e.code === 'Escape' && active && !input.locked && !shopping && !trainingMenuOpen && $('pause').hidden && $('settings').hidden && $('controls').hidden && !entryPending && !(preparing > 0) && !solo?.ended) {
        e.preventDefault();
        $('pause-shop').hidden = !canOpenDuelShop();
        show('pause', true);
    }
});
function syncSlots() {
    equipmentSlots(arsenal.equipped, arsenal.index);
}
let seenAssists = 0;
function recordDamage(attacker, e) {
    if (!solo)
        return;
    const pos = e.target === solo.proxy ? null : [e.target.x, e.target.y + e.target.height * .65, e.target.z];
    audio.damage(e.target.id, pos, e);
    if (e.target === solo.proxy) {
        if (e.damage > 0) {
            solo.armorSpent += e.shield ?? 0;
            registerDamage(damageFlash, e.health, e.shield);
            if (attacker !== solo.proxy)
                damageDirection(player, attacker);
        }
        receiveDamage(e.target.hp);
    }
    if (e.killed) {
        const assists = solo.proxy.assists ?? 0, delta = assistDelta(seenAssists, assists);
        seenAssists = assists;
        if (solo.mode === 'ffa' && solo.hp > 0 && delta)
            presentAssist(delta, audio);
        if (solo.mode === 'ffa' && !e.self) {
            const notices = [...e.ffaEvents ?? [], ...ffaStanding([solo.proxy, ...squad.items], attacker)];
            if (attacker === solo.proxy && solo.hp > 0 && notices.length)
                presentFFAMedal(notices, audio, e.target.id);
        }
        audio.death(pos, e.target.id);
        feed.unshift({ text: e.self ? `${attacker.id} · AUTOELIMINAÇÃO` : `${attacker.id}  › ${e.weapon.short} ›  ${e.target.id}`, attacker: attacker.id, victim: e.target.id, weapon: e.weapon.id, wallbang: e.wallbang === true, self: e.self, player: attacker.id === 'VOCÊ' || e.target.id === 'VOCÊ', expires: solo.elapsed + 5 });
        feed = feed.slice(0, 5);
        boardClock = 0;
    }
}
function combatEvent(e) {
    if (squad && (e.type === 'shot' || e.type === 'launch')) {
        solo.unprotect();
    }
    if (squad)
        squad.stimulus(e, solo.proxy);
    audio.event(e);
    if (e.type === 'launch') {
        viewmodel.shot(e.weapon);
        effects.shot({ ...e, localShot: true });
        return;
    }
    if (e.type === 'flight') {
        effects.shot(e);
        return;
    }
    if (e.type !== 'shot' && e.type !== 'impact')
        return;
    if (e.type === 'shot')
        viewmodel.shot(e.weapon);
    effects.shot({ ...e, localShot: true });
    presentActorConfirmation(e, audio, (solo?.hp ?? trainingBody?.hp ?? 100) > 0);
}
function receiveDamage(hp) {
    if (!solo?.damage(hp))
        return;
    if (!solo.hp) {
        arsenal.streak = 0;
        arsenal.multi = 0;
        player.vx = player.vy = player.vz = 0;
        input.clear();
        pendingAction = {};
        clearLifeFeedback();
        audio.resetConfirmations();
    }
}
function botEvent(bot, e) {
    if (!solo)
        return;
    if (e.type === 'damage') {
        recordDamage(bot, e);
        return;
    }
    if (e.type === 'step') {
        audio.footstep(e.origin, e.mode, footMaterial(map, bot), bot.id);
        return;
    }
    if (e.type === 'land') {
        audio.land(e.origin, footMaterial(map, bot), e.strength);
        return;
    }
    const id = `bot-${bot.number}-${bot.generation}-${e.projectileId}`;
    audio.event({ ...e, projectileId: id }, e.origin || [bot.x, bot.y + bot.height * .65, bot.z], bot.id, false);
    if (e.type === 'shot' || e.type === 'launch')
        targets.fire(bot, e.weapon);
    if (['shot', 'launch', 'flight', 'impact'].includes(e.type)) {
        effects.shot({ ...e, visualActor: e.type === 'shot' ? bot : null, visualOrigin: e.type === 'shot' ? stanceMuzzle(bot, e.direction) : undefined, projectileId: `bot-${bot.number}-${bot.generation}-${e.projectileId}` });
    }
}
function updateSoloHud() {
    paintSoloHealth(solo, trainingBody, show);
    if (solo?.duel && !entryPending && !preparing) paintRound(solo.duel, 'blue', audio, input);
}
function respawnPlayer() {
    clearLifeFeedback();
    audio.resetConfirmations();
    if (solo.duel) squad.swap = solo.duel.number % 2 === 0;
    player = createPlayer(squad.spawnPoint(solo.duel ? [] : squad.items.filter(b => b.hp > 0), solo.proxy.team, solo.proxy));
    player.team = solo.proxy.team;
    eye = player.height - RULES.eyeOffset;
    fov = settings.fov;
    audio.motion = {};
    const stats = [arsenal.kills, arsenal.shots, arsenal.hits, arsenal.damageDone, arsenal.bestStreak];
    arsenal.setLoadout(loadout);
    arsenal.reset();
    [arsenal.kills, arsenal.shots, arsenal.hits, arsenal.damageDone, arsenal.bestStreak] = stats;
    viewmodel.reset();
    effects.clearRockets('player');
    input.clear();
    pendingAction = {};
    resetDamage(damageFlash);
    wasGrounded = true;
    solo.sync(player);
    if (solo.duel) {
        const placed = [];
        for (const b of squad.items) {
            squad.spawn(b, solo.proxy, placed);
            placed.push(b);
        }
    }
}
function endSolo() {
    const ads = !!input.ads;
    clearLifeFeedback();
    audio.resetConfirmations();
    resetDamage(damageFlash);
    spectatorNotice(null);
    goUntil = 0;
    input.clear();
    pendingAction = {};
    show('pause', false);
    show('scoreboard', false);
    clearTimeout(resultTimer);
    resultStyle('match-end', solo.outcome);
    const session = solo;
    if (solo.duel) paintRound(solo.duel, 'blue', audio, input);
    audio.rockets([]);
    finishShot({ duel: solo.duel, renderer, visuals: targets, settings, player, map, effects,
        viewmodel, arsenal, alive: solo.hp > 0, ads }, () => {
        if (!active || solo !== session || !solo.ended) return;
        presentResult(resultModel({ mode: solo.mode, duelSize: solo.duelSize, map: map.name, rows: solo.results, scores: solo.scores, team: 'blue', outcome: solo.outcome }), { audio, finish: () => {
            if (active && solo?.ended) {
                phaseView(null);
                show('match-end', true);
            }
        } });
    });
    $('match-reason').textContent = solo.outcome;
    $('match-summary').textContent = solo.mode === 'tdm' ? `${solo.reason} · AZUL ${solo.scores.blue} × ${solo.scores.red} VERMELHO` : `${solo.reason} · ${solo.results[0].rank === 1 && solo.results.filter(p => p.rank === 1).length > 1 ? 'LIDERANÇA COMPARTILHADA' : `VENCEDOR: ${solo.results[0].id}`} · SUA POSIÇÃO: ${solo.results.find(p => p.player).rank}º`;
    renderRows('final-rows', solo.results);
    updateBoard(true);
    $('match-result').textContent = 'Seu desempenho';
    resultMetrics('result-metrics', [['Eliminações', arsenal.kills], ['Mortes', solo.deaths], ['Dano', Math.round(arsenal.damageDone)], ['Assistências', solo.proxy.assists ?? 0], ['Melhor sequência', solo.proxy.ffa?.bestStreak ?? arsenal.bestStreak], ['Precisão', `${arsenal.shots ? Math.round(100 * arsenal.hits / arsenal.shots) : 0}%`]]);
    if (input.locked)
        input.release();
}
function updateBoard(force = false) {
    if (!solo)
        return;
    const open = input.locked && input.held('board') && !solo.ended;
    if ($('scoreboard').hidden === open)
        show('scoreboard', open);
    if (!force && boardClock > 0)
        return;
    boardClock = .12;
    const rows = solo.ended ? solo.results : standings(arsenal.kills, solo.deaths, squad.items, solo.mode === 'ffa' && solo.options.overtime, solo.proxy), you = rows.find(p => p.player), tdm = solo.mode === 'tdm';
    const fmtClock = sec => `${Math.floor(Math.ceil(sec) / 60)}:${String(Math.ceil(sec) % 60).padStart(2, '0')}`;
    const scores = solo.duel ? solo.scores : teamScores(arsenal.kills, squad.items), clock = solo.duel ? (solo.duel.phase === 'fight' ? `R${solo.duel.number} · ${fmtClock(solo.duel.timer)}` : "R" + solo.duel.number) : fmtClock(solo.left);
    const sig = JSON.stringify([clock, scores, solo.extra, solo.limit, rows.map(p => [p.id, p.kills, p.deaths, p.rank, p.assists, p.ffa]), tdm]);
    if (force || sig !== boardSignature) {
        boardSignature = sig;
        topScore({ rows, isSelf: p => p.player, color: actorColor, clock: solo.extra ? `PRORR. ${clock}` : clock, limit: solo.limit, tdm, scores });
    }
    if (open || force)
        renderRows('score-rows', rows);
    feed = feed.filter(f => f.expires > solo.elapsed);
    const box = $('kill-feed'), fs = JSON.stringify(feed);
    if (force || feedSignature !== fs) {
        feedSignature = fs;
        box.replaceChildren();
        for (const f of feed) {
            const line = document.createElement('div');
            if (f.self)
                line.textContent = f.text;
            else
                appendKillFeedWeapon(line, f.attacker, WEAPONS.find(w => w.id === f.weapon), f.victim, f.wallbang);
            if (f.player)
                line.className = 'involved';
            box.append(line);
        }
    }
}
function updateCombatHud(aim) {
    paintSoloWeapon(arsenal, solo, settings, aim, trainingHUD);
}
function renderCombat() {
    renderer.prepareCamera({ ...player, ...aimAngles(player, arsenal) }, eye, 0, fov);
    if (squad && targets)
        targets.tick(0, player, settings.bloom, renderer.camera, renderer.renderer.domElement.height);
    renderer.renderPrepared();
    if (viewmodel) {
        viewmodel.setBloomMode(settings.bloom);
        viewmodel.update(.075, arsenal, player, false, 0, 0, 0);
        viewmodel.render(renderer.renderer, renderer.camera.aspect);
    }
    renderer.present();
}
const canvas = $('game');
function fatal(message) {
    audio.setMode(true);
    phaseView(null);
    entryPending = false;
    preparing = 0;
    shopping = false;
    show('shop', false);
    active = false;
    show('fatal', true);
    $('fatal-message').textContent = message;
    if (input.locked)
        input.release();
}
function syncSettings() {
    applyHUDSettings(settings);
    input.crouchKey = settings.crouchKey;
    input.configureMouse(settings);
    $('telemetry-display').hidden = !settings.telemetry;
    renderer?.apply(settings);
    audio.setVolume(settings.volume ?? .55);
    audio.setMusicVolume(settings.musicVolume);
    audio.setMix(settings.effectsVolume, settings.uiVolume);
    if (arsenal)
        arsenal.autoReload = settings.autoReload;
    if (effects) {
        effects.limit = settings.reducedMotion ? 2 : particleLimit(settings);
        effects.setBloomMode(settings.bloom);
        effects.updateLocalGlow();
    }
    if (active && player && !input.locked) {
        fov = settings.fov;
        renderCombat();
    }
}
let trainingMenuOpen = false;
const input = new Input(canvas, locked => {
    if (!active || solo?.ended)
        return;
    if (!locked) {
        show('scoreboard', false);
        audio.rockets([]);
        audio.motion = {};
    }
    if (shopping || trainingMenuOpen) {
        if (locked)
            input.release();
        return;
    }
    if (locked) {
        show('pause', false);
        $('lock-error').textContent = '';
        if (entryPending) {
            entryPending = false;
            if (!preparing)
                preparing = PREP_SECONDS;
            phaseView('prepare', preparing);
        }
    }
    else if (entryPending || preparing > 0) {
        entryPending = true;
        phaseView('ready', 0, false);
    }
    else if ($('settings').hidden && $('fatal').hidden) {
        $('pause-shop').hidden = !canOpenDuelShop();
        show('pause', true);
    }
    accumulator = 0;
    combatAccumulator = 0;
    pendingAction = {};
    if (!locked && arsenal) {
        resetAim(arsenal);
        fov = settings.fov;
        updateCombatHud(false);
        renderCombat();
    }
});
canvas.addEventListener('pointerdown', () => {
    if (active && !input.locked && !shopping && !trainingMenuOpen && $('pause').hidden && $('settings').hidden && $('controls').hidden && $('fatal').hidden && !entryPending && !(preparing > 0) && !solo?.ended)
        lock(true);
});
bindSettings(settings, syncSettings);
const controller = setupGamepad(input, action => {
    if (action === 'inspect') viewmodel?.inspect();
    if (action === 'shop') openShop();
    if (action === 'training') openTrainingMenu();
});
syncSettings();
bindProfileExport(settings, 'solo');
async function lock(silent = false) {
    if (solo?.ended)
        return;
    audio.unlock();
    try {
        await input.lock();
    }
    catch {
        if (silent === true)
            return;
        $('lock-error').textContent = 'Não foi possível capturar o mouse. Clique em Continuar ou use um navegador desktop compatível.';
        if (entryPending)
            phaseView('ready', 0, false);
        else {
            $('pause-shop').hidden = !canOpenDuelShop();
            show('pause', true);
        }
    }
}
$('phase-enter').onclick = () => lock();
function drawMap() {
    document.querySelector('.map-head small').textContent = mapPosition($('map-choice').value);
    $('map-title').textContent = map.name.split(' / ')[0];
    $('preview-layout').textContent = map.layoutMode === 'tdm' ? 'MATA-MATA EM EQUIPE' : 'TODOS CONTRA TODOS';
    $('map-size').textContent = arenaSize(map);
    $('spawn-key').textContent = map.layoutMode === 'tdm' ? 'Bases de surgimento' : 'Pontos de surgimento';
    $('spawn-key').classList.toggle('team-map', map.layoutMode === 'tdm');
    if (map.duel) $('preview-layout').textContent = 'Duelo';
    const notes = document.getElementById('map-description');
    if (notes)
        notes.textContent = (map.tags || []).join(' · ');
    const preview = $('map-preview');
    drawArena(preview, map, $('mode-choice').value, Number($('duel-size').value));
    preview.dataset.ready = 'true';
}
function reset() {
    seenAssists = 0;
    phaseView(null);
    audio.setMode(false, map);
    cancelFinish();
    resetCombatHUD();
    frameProfile.reset();
    boardSignature = feedSignature = '';
    $('hud-map').textContent = map.name;
    if (arsenal)
        arsenal.setLoadout(!solo && targets?.config?.weapon >= 0 ? [targets.config.weapon] : loadout);
    solo?.reset();
    if (squad) squad.swap = false;
    player = createPlayer(solo ? squad.spawnPoint([], solo.proxy.team) : chooseSpawn(map));
    if (solo) {
        player.team = solo.proxy.team;
        solo.proxy.spawnHistory = [{ x: player.x, z: player.z }];
        solo.sync(player);
    }
    squad?.reset(solo?.proxy || player);
    if (solo) {
        solo.sync(player);
        arsenal.owner = solo.proxy;
        arsenal.selfSplash = .65;
        arsenal.onDamage = e => {
            if (e.killed)
                squad.noteDeath(e.target);
            recordDamage(solo.proxy, e);
        };
    }
    else {
        trainingBody = { ...player, hp: 100, id: 'VOCÊ' };
        equipArmor(trainingBody, vest);
        arsenal.owner = trainingBody;
        arsenal.selfSplash = .65;
        arsenal.trainingRefill = targets.config.refill;
        arsenal.onDamage = e => {
            if (e.target === trainingBody) {
                trainingDamage(e);
            }
            else if (e.damage > 0) {
                targets.recordHit(e.target);
                if (targets.config.hostile && !e.killed)
                    armCounter(map, e.target, trainingBody, trainingCounterEvent, trainingDamage);
            }
        };
    }
    feed = [];
    boardClock = 0;
    show('scoreboard', false);
    show('ffa-leader', false);
    show('match-header', !!solo);
    show('train-score', !solo);
    show('pause-training', !solo);
    show('training-hint', !solo);
    hudClock = 0;
    show('kill-feed', !!solo);
    $('kill-feed').replaceChildren();
    resetDamage(damageFlash);
    show('match-end', false);
    show('respawn-notice', false);
    updateSoloHud();
    eye = player.height - RULES.eyeOffset;
    fov = settings.fov;
    accumulator = 0;
    combatAccumulator = 0;
    pendingAction = {};
    input.clear();
    arsenal?.reset();
    targets?.reset();
    viewmodel?.reset();
    effects?.reset();
    wasGrounded = true;
    clearHitFeedback();
    if (arsenal) {
        syncSlots();
        updateCombatHud(false);
        if (solo)
            updateBoard(true);
    }
}
async function start() {
    if (starting || active)
        return;
    starting = true;
    audio.unlock();
    $('play').disabled = true;
    try {
        phaseView('loading');
        const modules = Promise.all([import('./engine/renderer.js'), import('./entities/targets.js'),
            import('./entities/bot-visuals.js'), import('./weapons/viewmodel.js'), import('./weapons/effects.js'),
            import('/vendor/three.module.js')]);
        const selectedMode = $('mode-choice').value;
        const [engine, { Targets }, { BotVisuals }, { ViewModel }, { Effects }, THREE] = await modules;
        const { ArenaRenderer, disposeGroup } = engine;
        await paintBarrier();
        if (!map || map.id !== mapKey($('map-choice').value, selectedMode))
            map = await loadMap($('map-choice').value, selectedMode);
        if (!renderer) {
            const status = await fetch('/api/status').then(r => r.json());
            if (!status.threeReady)
                throw new Error('Three.js não instalado. Consulte INSTALACAO.md.');
            show('game', true);
            renderer = new ArenaRenderer(canvas, map, settings);
            renderedMap = map.id;
        }
        await paintBarrier();
        if (renderedMap !== map.id) {
            renderer.setMap(map);
            renderedMap = map.id;
        }
        disposeCombatGroup = disposeGroup;
        if (combatGroup) {
            renderer.scene.remove(combatGroup);
            disposeGroup(combatGroup);
        }
        combatGroup = new THREE.Group();
        renderer.scene.add(combatGroup);
        const mode = $('mode-choice').value, botsMode = !['training', 'moving'].includes(mode), tdm = mode === 'tdm';
        const duelSize = tdm ? Number($('duel-size').value) : 0;
        solo = botsMode ? new SoloMatch({ vest, duelSize, duelRounds: Number($('duel-rounds').value) || 10, roundSeconds: 60 * (Number($('duel-round-time').value) || 2), mode: tdm ? 'tdm' : 'ffa', seconds: 60 * Number($('match-time').value), limit: Number($('match-limit').value), overtime: $('match-overtime').value === 'true' }) : null;
        squad = botsMode ? new BotSquad(map, Number($('bot-count').value), $('bot-difficulty').value, botEvent, Math.random, tdm ? 'tdm' : 'ffa', { duelSize, disabled: !soloBots, teamBots: Number(botQuantity.value) }) : null;
        barrier = duelSize ? buildBarrier(THREE, combatGroup, map) : null;
        targets = squad ? new BotVisuals(combatGroup, squad.items, { respawnSeconds: 1.5 }) : new Targets(combatGroup, map, false);
        $('hud-mode').textContent = duelSize ? 'DUELO ' + duelSize + 'v' + duelSize : tdm ? 'MATA-MATA EM EQUIPE / 3V3' : botsMode ? 'MATA-MATA LIVRE / FFA' : 'CAMPO DE TREINO';
        if (!viewmodel)
            viewmodel = new ViewModel();
        viewmodel.setOperator(solo?.proxy ?? null);
        viewmodel.setBloomMode(settings.bloom);
        viewmodel.setEnvironment(renderer.environment.texture);
        effects = new Effects(combatGroup);
        effects.limit = settings.reducedMotion ? 2 : particleLimit(settings);
        effects.setBloomMode(settings.bloom);
        arsenal = new Arsenal(map, targets.items, combatEvent, Math.random, loadout);
        arsenal.free = false;
        arsenal.noKillRefill = !!duelSize;
        arsenal.autoReload = settings.autoReload;
        arsenal.trainingRefill = !botsMode;
        syncSlots();
        reset();
        active = true;
        show('menu', false);
        show('game', true);
        show('hud', true);
        show('pause', false);
        entryPending = true;
        preparing = 0;
        renderer.resize();
        await renderer.warmLevel();
        renderCombat();
        await paintBarrier();
        last = performance.now();
        phaseView('ready', 0, false);
        await lock();
    }
    catch (e) {
        phaseView(null);
        audio.setMode(true);
        show('game', false);
        fatal(e.message || 'WebGL não disponível.');
    }
    finally {
        starting = false;
        $('play').disabled = false;
    }
}
$('play').onclick = start;
$('resume').onclick = () => lock();
$('reset').onclick = () => {
    reset();
    renderCombat();
};
$('leave').onclick = () => {
    audio.setMode(true);
    document.documentElement.classList.remove('actor-dead');
    active = false;
    trainingMenuOpen = false;
    show('training-options', false);
    entryPending = false;
    preparing = 0;
    goUntil = 0;
    clearTimeout(resultTimer);
    phaseView(null);
    show('match-end', false);
    show('scoreboard', false);
    show('respawn-notice', false);
    if (savedRegular) {
        ({ loadout, vest } = savedRegular);
        savedRegular = null;
    }
    solo = null;
    squad = null;
    cancelFinish();
    resetCombatHUD();
    if (combatGroup) {
        renderer.scene.remove(combatGroup);
        disposeCombatGroup?.(combatGroup);
        combatGroup = null;
    }
    targets = effects = arsenal = null;
    if (input.locked)
        input.release();
    input.clear();
    shopping = false;
    returnToPause = false;
    show('shop', false);
    show('settings', false);
    show('controls', false);
    show('pause', false);
    show('hud', false);
    show('game', false);
    show('menu', true);
};
$('match-retry').onclick = () => {
    reset();
    renderCombat();
    show('pause', false);
    entryPending = true;
    preparing = 0;
    phaseView('ready', 0, false);
    lock();
};
$('match-leave').onclick = () => $('leave').click();
let lastMatchMode = 'bots';
const botQuantity = numberField($('bot-count'), 1, 8);
numberField($('match-limit'), 5, 200);
numberField($('match-time'), 1, 30, 60);
const duelRoundsInput = numberField($('duel-rounds'), 1, 30);
const duelTimeInput = numberField($('duel-round-time'), 1, 10, 60, 'Tempo da rodada (min)');
let soloBots = true, ffaCount = 7, teamBots = 5, lastGroup = 'ffa';
const soloSize = $('duel-size'), botGroup = $('bot-options');
matchPicker($('combat-mode-label'), $('mode-choice'), soloSize, $('map-choice'), true);
const soloToggle = botSwitch(botGroup, true, false, on => {
    soloBots = on;
    refreshSoloOptions();
});
for (const key of ['bot-count', 'bot-difficulty']) botGroup.append($(key).closest('label'));
function refreshSoloOptions() {
    const tdm = $('mode-choice').value === 'tdm', duel = tdm && Number(soloSize.value) > 0;
    for (const id of ['match-time', 'match-limit', 'match-overtime']) $(id).closest('label').hidden = duel;
    for (const id of ['duel-rounds', 'duel-round-time']) $(id).closest('label').hidden = !duel;
    const group = duel ? 'duel' : tdm ? 'tdm' : 'ffa';
    if (lastGroup === 'ffa') ffaCount = Number(botQuantity.value);
    if (lastGroup === 'tdm') teamBots = Number(botQuantity.value);
    lastGroup = group;
    botQuantity.max = tdm ? '5' : '8';
    botQuantity.value = duel ? 2 * Number(soloSize.value) - 1 : tdm ? teamBots : ffaCount;
    botQuantity.disabled = !soloBots || duel;
    botQuantity.closest('label').hidden = duel;
    $('bot-difficulty').disabled = !soloBots && !duel;
    soloToggle.disabled = duel;
    soloToggle.setAttribute('aria-checked', String(duel || soloBots));
    show('team-note', tdm);
    const r = Math.max(1, Number(duelRoundsInput.value) || 10), m = Math.max(1, Number(duelTimeInput.value) || 2);
    $('team-note').textContent = duel ? `Primeiro a ${r} ${r === 1 ? 'rodada' : 'rodadas'} (melhor de ${r * 2 - 1}) · ${m} min/rodada · 8 créditos` :
        soloBots ? 'Equipes equilibradas automaticamente' : 'Exploração livre';
}
duelRoundsInput.addEventListener('change', refreshSoloOptions);
duelTimeInput.addEventListener('change', refreshSoloOptions);
$('mode-choice').onchange = () => {
    const mode = $('mode-choice').value;
    if (mode === 'tdm' && lastMatchMode === 'bots' && $('match-limit').value === '50')
        $('match-limit').value = '75';
    else if (mode === 'bots' && lastMatchMode === 'tdm' && $('match-limit').value === '75')
        $('match-limit').value = '50';
    if (mode === 'tdm' || mode === 'bots')
        lastMatchMode = mode;
    show('bot-options', !['training', 'moving'].includes(mode));
    refreshSoloOptions();
};
$('settings-open').onclick = () => {
    returnToPause = false;
    show('settings', true);
};
$('pause-settings').onclick = () => {
    returnToPause = true;
    show('pause', false);
    show('settings', true);
};
$('controls-open').onclick = () => show('controls', true);
for (const b of document.querySelectorAll('[data-close]'))
    b.onclick = () => {
        const id = b.dataset.close;
        show(id, false);
        if (id === 'settings' && returnToPause)
            show('pause', true);
    };
document.addEventListener('arena-render-error', e => fatal(e.detail));
async function selectMap() {
    const seq = ++mapRequest;
    $('play').disabled = true;
    try {
        const m = await loadMap($('map-choice').value, $('mode-choice').value);
        if (seq === mapRequest) {
            map = m;
            drawMap();
        }
    }
    catch (e) {
        if (seq === mapRequest)
            fatal(e.message);
    }
    finally {
        if (seq === mapRequest)
            $('play').disabled = false;
    }
}
$('map-choice').onchange = selectMap;
bindMapStepper(document.querySelector('.map-preview'), () => $('map-choice'));
$('mode-choice').addEventListener('change', selectMap);
selectMap();
const emptyRockets = [];
let last = performance.now(), fpsTime = 0, frames = 0;
const pacer = new FramePacer();
const visualPose = new VisualPose();
const captureScratch = { viewport: {}, drawingBuffer: {} };
const cameraScratch = {};
let profileContinuous = false;
document.addEventListener('visibilitychange', () => {
    profileContinuous = false;
    pacer.reset();
    visualPose.reset();
    last = performance.now();
});
function frame(now) {
    controller.poll();
    const pausedOverlay = trainingMenuOpen || !$('pause').hidden || !$('settings').hidden || !$('controls').hidden;
    if (pausedOverlay || solo?.ended || !active || !renderer || !player || (entryPending && !(preparing > 0)) || !$('fatal').hidden) {
        last = now;
        pacer.reset();
        visualPose.reset();
        profileContinuous = false;
        if (input.padConnected && input.pad.config.enabled && !document.hidden && document.hasFocus())
            requestAnimationFrame(frame);
        else
            setTimeout(() => requestAnimationFrame(frame), 50);
        return;
    }
    const unlocked = unlockedPresentation(document.documentElement), frameLimit = effectiveFrameLimit(settings.fpsLimit, unlocked);
    if (unlocked)
        now = performance.now();
    const gateLimit = synchronizedGateLimit(frameLimit, document.documentElement, unlocked);
    if (!pacer.allow(now, gateLimit, unlocked)) {
        queueFrame(frame, pacer, unlocked);
        return;
    }
    try {
        const cpuStart = settings.telemetry ? performance.now() : null, elapsed = Math.max(0, (now - last) / 1000), dt = Math.min(.075, elapsed);
        last = now;
        if (preparing > 0) {
            profileContinuous = false;
            input.clear();
            preparing = Math.max(0, preparing - dt);
            if (preparing > 0)
                phaseView('prepare', preparing);
            else {
                goUntil = now + 650;
                phaseView('go');
            }
            return;
        }
        if (goUntil && now >= goUntil) {
            goUntil = 0;
            phaseView(null);
        }
        if (shopping && solo?.duel && solo.duel.phase !== 'equip')
            closeShop();
        let alive = solo ? solo.hp > 0 : (trainingBody?.hp ?? 100) > 0;
        const control = alive && input.locked && !shopping;
        const [rawDx, rawDy] = input.consumeMouse(elapsed), dx = control ? rawDx : 0, dy = control ? rawDy : 0, [yawDelta, pitchDelta] = mouseAngles(dx, dy, settings, arsenal.weapon, control && canAim(arsenal.weapon, input, arsenal), fov);
        if (control) {
            const padDt = input.pad.aim(dt, canAim(arsenal.weapon, input, arsenal), arsenal.weapon.kind === 'sniper');
            moveAim(player, arsenal, -yawDelta - input.pad.yaw * padDt,
                -pitchDelta - input.pad.pitch * padDt);
        }
        else
            input.mouse.reset();
        const consumed = input.consumeCombat(), action = control ? consumed : {};
        if (arsenal.reloadLeft || arsenal.drawLeft)
            action.ads = false;
        pendingAction = control ? { ...action, press: pendingAction.press || action.press, reload: pendingAction.reload || action.reload, select: action.select ?? pendingAction.select, cycle: action.cycle || pendingAction.cycle || 0 } : {};
        combatAccumulator = Math.min(.075, combatAccumulator + dt);
        while (combatAccumulator >= FIXED_DT) {
            visualPose.beforeStep(player);
            const stepAlive = solo ? solo.hp > 0 : (trainingBody?.hp ?? 100) > 0;
            const stepControl = stepAlive && input.locked && !shopping;
            if (solo?.duel && solo.duel.phase !== 'fight') {
                if (solo.duel.phase === 'equip') {
                    const command = stepControl ? input.sample(settings.sprint) : {};
                    command.speedScale = mobility(arsenal.weapon, false, solo.proxy.vest);
                    stepPlayer(player, command, map, FIXED_DT);
                    contain(player, Math.sign(solo.baseZ) * map.barrier);
                    solo.sync(player);
                }
                solo.tick(FIXED_DT, arsenal.kills, respawnPlayer, squad.items, arsenal);
                if (shopping && solo.duel.phase !== 'equip')
                    closeShop();
                pendingAction = {};
                combatAccumulator -= FIXED_DT;
                continue;
            }
            if (stepAlive) {
                const body = solo?.proxy || trainingBody;
                if (body?.tagPending) {
                    player.tagLeft = body.tagLeft;
                    player.tagStrength = body.tagStrength;
                    body.tagPending = false;
                }
                if (body?.impulsePending) {
                    player.vx = body.vx;
                    player.vy = body.vy;
                    player.vz = body.vz;
                    player.grounded = false;
                    player.coyote = 0;
                    body.impulsePending = false;
                }
                player.vest = body?.vest ?? vest;
                const before = [player.x, player.z], baseYaw = player.yaw;
                player.yaw = aimAngles(player, arsenal).yaw;
                const moveSample = stepControl ? input.sample(settings.sprint) : {};
                stepPlayer(player, { ...moveSample, speedScale: mobility(arsenal.weapon, stepControl && pendingAction.ads, solo?.proxy.vest ?? vest) }, map, FIXED_DT);
                player.yaw = baseYaw;
                const motionEvents = audio.movement(FIXED_DT, player, map, true, stepControl ? input.movement(settings.sprint) : {}, before);
                if (squad)
                    for (const e of motionEvents) {
                        e.origin = [player.x, player.y, player.z];
                        squad.stimulus(e, solo.proxy);
                    }
            }
            eye = player.height - RULES.eyeOffset;
            if (solo) {
                solo.sync(player);
                squad.tick(FIXED_DT, player, solo.proxy, solo.vulnerable);
                if (solo.hp > 0)
                    arsenal.tick(FIXED_DT, stepControl ? pendingAction : {}, player, [player.x, player.y + eye, player.z]);
                else
                    arsenal.advanceProjectiles(FIXED_DT);
                solo.tick(FIXED_DT, arsenal.kills, respawnPlayer, squad.items, arsenal);
                if (solo.ended) {
                    if (shopping) {
                        shopping = false;
                        show('shop', false);
                    }
                    updateSoloHud();
                    updateCombatHud(false);
                    endSolo();
                    return;
                }
            }
            else {
                Object.assign(trainingBody, { x: player.x, y: player.y, z: player.z, yaw: player.yaw, height: player.height, scaleY: player.height / 1.72, ...(!trainingBody.tagPending ? { tagLeft: player.tagLeft, tagStrength: player.tagStrength } : {}), ...(!trainingBody.impulsePending ? { vx: player.vx, vy: player.vy, vz: player.vz, grounded: player.grounded } : {}) });
                targets.tick(FIXED_DT);
                if (trainingBody.hp > 0) {
                    recoverHealth(trainingBody, FIXED_DT);
                    if (targets.config.infinite) {
                        for (const i of arsenal.loadout)
                            arsenal.slots[i].reserve = WEAPONS[i].reserve;
                    }
                    arsenal.tick(FIXED_DT, stepControl ? pendingAction : {}, player, [player.x, player.y + eye, player.z]);
                    if (targets.config.hostile)
                        for (const t of targets.items)
                            tickCounter(map, t, trainingBody, FIXED_DT);
                    if (trainingBody.hp <= 0) {
                        arsenal.streak = 0;
                        arsenal.multi = 0;
                        input.clear();
                        pendingAction = {};
                        player.vx = player.vy = player.vz = 0;
                        clearLifeFeedback();
                        audio.death(null, trainingBody.id);
                    }
                }
                else {
                    arsenal.advanceProjectiles(FIXED_DT);
                    trainingBody.respawn -= FIXED_DT;
                    if (trainingBody.respawn <= 0) {
                        arsenal.streak = 0;
                        arsenal.multi = 0;
                        trainingBody.hp = 100;
                        for (const t of targets.items) {
                            t.counter = null;
                            t.counterWait = 0;
                        }
                        clearLifeFeedback();
                        audio.resetConfirmations();
                        resetDamage(damageFlash);
                        trainingBody.tagPending = false;
                        trainingBody.impulsePending = false;
                        equipArmor(trainingBody, vest);
                        player = createPlayer(chooseSpawn(map));
                        arsenal.refill();
                        resetAim(arsenal);
                        viewmodel.reset();
                        input.clear();
                        pendingAction = {};
                    }
                }
            }
            pendingAction = stepControl ? { fire: !!input.fire, ads: !!input.ads && !arsenal.reloadLeft && !arsenal.drawLeft } : {};
            combatAccumulator -= FIXED_DT;
        }
        alive = solo ? solo.hp > 0 : (trainingBody?.hp ?? 100) > 0;
        const liveControl = alive && input.locked && !shopping;
        const velocity = Math.hypot(player.vx, player.vz);
        audio.listener({ ...player, ...aimAngles(player, arsenal) }, eye);
        wasGrounded = player.grounded;
        audio.rockets(arsenal.projectiles.length || squad?.items.some(b => b.arsenal.projectiles.length) ? [...arsenal.projectiles.map(q => ({ id: q.id, pos: q.pos })), ...(squad?.items ?? []).flatMap(b => b.arsenal.projectiles.map(q => ({ id: `bot-${b.number}-${b.generation}-${q.id}`, pos: q.pos })))] : emptyRockets);
        if (squad) {
            boardClock -= dt;
            updateBoard();
        }
        paintDamage(damageFlash, dt, settings.reducedMotion);
        radar(map, player, solo?.mode === 'tdm' ? squad.items : undefined, undefined, 'blue');
        updateSoloHud();
        const aim = liveControl && input.ads && arsenal.weapon.kind !== 'knife' && !arsenal.reloadLeft && !arsenal.drawLeft;
        const scopedNow = isScoped(arsenal.weapon) && aim;
        show('scope', scopedNow);
        show('crosshair', !scopedNow && alive);
        const targetFov = aim ? aimFov(arsenal.weapon, settings.fov) : settings.fov;
        fov += (targetFov - fov) * (1 - Math.exp(-dt * 14));
        effects.setBloomMode(settings.bloom);
        effects.tick(dt);
        effects.updateLocalGlow();
        effects.flush();
        const watching = solo?.mode === 'tdm' && solo.hp <= 0 && solo.respawn < 1.4 ? squad.items.find(b => b.team === 'blue' && b.hp > 0) : null;
        spectatorNotice(watching);
        if (barrier) barrier.visible = solo?.duel?.phase === 'equip';
        const cameraPlayer = watching ? followAlly(map, watching) : unlocked && alive ? visualPose.sample(player, combatAccumulator / FIXED_DT) : player, cameraEye = watching ? 0 : !alive ? fallingEye(eye, solo?.respawn ?? trainingBody?.respawn ?? 2, solo?.options.respawnSeconds) : cameraPlayer.height - RULES.eyeOffset - (settings.reducedMotion ? 0 : landingDip(player));
        const shake = effects.cameraShake(cameraPlayer, dt, settings.reducedMotion || !alive);
        const visualCamera = Object.assign(cameraScratch, cameraPlayer);
        if (!watching)
            Object.assign(visualCamera, aimAngles(cameraPlayer, arsenal));
        visualCamera.roll = shake.x + shake.y * .45;
        renderer.prepareCamera(visualCamera, cameraEye, 0, fov);
        if (squad) {
            targets.tick(dt, player, settings.bloom, renderer.camera, renderer.renderer.domElement.height);
            effects.flushRemoteTraces(targets);
        }
        viewmodel.setBloomMode(settings.bloom);
        viewmodel.update(Math.min(.25, elapsed), arsenal, player, aim, settings.reducedMotion ? 0 : dx, settings.reducedMotion ? 0 : dy, 0, settings.reducedMotion);
        paintIronSights(alive && viewmodel.ironSightsReady);
        if (effects.localPellets.length || effects.localTraces.length)
            effects.flushLocalPellets(alive && arsenal.weapon.kind !== 'knife' ? viewmodel.muzzleWorld(renderer.camera, arsenal.index) : null, arsenal.weapon.id);
        effects.alignLocalRocket(alive && arsenal.weapon.kind === 'launcher' ? viewmodel.muzzleWorld(renderer.camera, arsenal.index) : null);
        captureScratch.map = map.id;
        captureScratch.gameMode = solo?.mode ?? $('mode-choice').value;
        captureScratch.bots = squad?.items.length ?? 0;
        captureScratch.participants = captureScratch.bots + 1;
        captureScratch.viewport.width = innerWidth;
        captureScratch.viewport.height = innerHeight;
        captureScratch.drawingBuffer.width = renderer.renderer.domElement.width;
        captureScratch.drawingBuffer.height = renderer.renderer.domElement.height;
        captureScratch.gpu = renderer.graphicsIdentity;
        if (prepareProfile(settings, captureScratch))
            profileContinuous = false;
        renderer.beginTiming(settings.telemetry, frameProfile.generation, (ms, stage) => frameProfile.recordGPU(ms, stage));
        try {
            renderer.renderPrepared();
            if (alive)
                viewmodel.render(renderer.renderer, renderer.camera.aspect);
            renderer.present();
        }
        finally {
            renderer.gpuTimer.end();
        }
        hudClock -= dt;
        if (hudClock <= 0) {
            hudClock = .075;
            updateCombatHud(aim);
        }
        const stance = player.height < 1.4 ? 'AGACHADO' : !player.grounded ? 'NO AR' : velocity > .45 ? (player.moveMode === 'walk' ? 'CAMINHANDO' : 'CORRENDO') : 'EM PÉ';
        if ($('stance').textContent !== stance)
            $('stance').textContent = stance;
        movementCrosshair(shotSpread(arsenal.weapon, player, aim, arsenal.bloom, arsenal.held), dt, settings.reducedMotion);
        if (profileContinuous) {
            frameProfile.sample(elapsed, renderer.renderer.info.render.calls, renderer.renderer.getPixelRatio(), settings.telemetry ? renderer.renderer.info : null, cpuStart === null ? null : performance.now() - cpuStart);
            renderer.sampleFrame(elapsed, Number(frameLimit) || 60);
        }
        profileContinuous = true;
        frames++;
        fpsTime += elapsed;
        if (fpsTime >= .5) {
            $('telemetry-display').textContent = profileText();
            frames = 0;
            fpsTime = 0;
        }
    }
    finally {
        queueFrame(frame, pacer, unlocked);
    }
}
requestAnimationFrame(frame);
bindAction(e => {
    if (!e.repeat && input.action(e) === 'inspect' && input.locked && viewmodel)
        viewmodel.inspect();
});
bindFullscreen(window, () => input.lockGameKeyboard());
// Escape returns from pause settings, without attempting to recapture the pointer.
document.addEventListener('keydown', e => {
    if (e.code === 'Escape' && !e.repeat && active && !input.locked && !$('settings').hidden && returnToPause) {
        e.preventDefault();
        $('settings').querySelector('[data-close]').click();
    }
});
function trainingDamage(e) {
    audio.damage(e.target.id, null, e);
    registerDamage(damageFlash, e.health, e.shield);
}
function trainingCounterEvent(t, e) {
    audio.event(e, e.origin ?? [t.x, t.y + 1.12, t.z], t.id, false);
    if (e.type === 'shot')
        effects.shot(e);
}
function trainingHUD() {
    return trainingHudText(arsenal, targets);
}
$('training-exercise').onchange = describeTraining;
$('training-movement').onchange = describeTraining;
function openTrainingMenu() {
    if (!active || solo || shopping || trainingMenuOpen || !targets || !$('settings').hidden || !$('fatal').hidden)
        return;
    trainingMenuOpen = true;
    input.clear();
    pendingAction = {};
    for (const [k, id] of Object.entries(trainingFields)) {
        const el = $(id);
        if (el.type === 'checkbox')
            el.checked = targets.config[k];
        else
            el.value = String(targets.config[k]);
    }
    describeTraining();
    const m = trainingStats(arsenal, targets.time);
    $('training-summary').textContent = `Sessão: ${m.shots} disparos · ${m.hits} acertos · ${m.accuracy}% · ${m.damage} dano · ${m.kills} eliminações · ${m.seconds}s` + (targets.reactionCount ? ` · Média até 1º acerto: ${(targets.reactionTotal / targets.reactionCount).toFixed(2)}s` : '');
    show('pause', false);
    show('training-options', true);
    if (input.locked)
        input.release();
    $('training-apply').focus();
}
function closeTrainingMenu(apply, restart = false) {
    if (!trainingMenuOpen)
        return;
    if (apply || restart) {
        if (apply)
            targets.configure(readTraining(targets));
        audio.resetConfirmations();
        reset();
        renderCombat();
    }
    trainingMenuOpen = false;
    show('training-options', false);
    show('pause', true);
    lock();
}
$('pause-training').onclick = openTrainingMenu;
$('training-apply').onclick = () => closeTrainingMenu(true);
$('training-restart').onclick = () => closeTrainingMenu(false, true);
$('training-cancel').onclick = () => closeTrainingMenu(false);
bindAction(e => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !active || solo)
        return;
    if (input.action(e) === 'training' && (input.locked || (e.code && (trainingMenuOpen || !$('pause').hidden)))) {
        e.preventDefault();
        if (trainingMenuOpen)
            closeTrainingMenu(false);
        else
            openTrainingMenu();
    }
    else if (e.code === 'Escape' && trainingMenuOpen) {
        e.preventDefault();
        closeTrainingMenu(false);
    }
});
