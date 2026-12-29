import { fallingEye } from '../models/vanguard-motion.js';
import { matchesVisualRoster } from './visual-roster.js';
import { currentActorEvent, currentTargetEvent, hasFreshHurt, consumeSnapshotEvents } from './combat-feedback.js';
import { createDamageFeedback, registerDamage, paintDamage, resetDamage } from '../ui/damage-feedback.js';
import { bindFullscreen } from '../ui/fullscreen.js';
import { paintRound } from '../ui/round-presentation.js';
import { cancelFinish, finishShot } from '../ui/finish-shot.js';
import { presentResult, resultModel } from '../ui/match-result.js';
import { FramePacer, effectiveFrameLimit, unlockedPresentation, synchronizedGateLimit, queueFrame } from '../engine/frame-pacing.js';
import { aimAngles, moveAim, weaponKick, recoverAim, resetAim } from '../weapons/camera-recoil.js';
const localRecoil = { recoilPitch: 0, recoilYaw: 0 };
import { landingDip, RULES } from '../engine/physics.js';
import { mouseAngles, canAim } from '../entities/mouse-look.js';
import { outcomeFor } from '../audio/cues.js';
import { gameConfirm, gameDialog } from '../ui/native-controls.js?v=2.5.2';
import { presentActorConfirmation, presentAssist, assistDelta } from '../ui/hit-feedback.js';
import { appendKillFeedWeapon, topScore } from '../ui/score-hud.js';
import { RoomChat } from '../ui/room-chat.js';
import { buildBarrier } from '../gameplay/barrier.js';
import { bindArenaPreview } from '../ui/arena-preview.js';
import { FireFeedback } from './fire-feedback.js';
import { castShot, pelletDirections } from '../weapons/ballistics.js';
import { bindPhaseAudio, paintBarrier, phaseView, resultStyle, resultMetrics } from '../ui/match-phase.js';
import { frameProfile, profileText, bindProfileExport, prepareProfile } from '../engine/profile.js';
import { aimFov } from '../weapons/survival.js';
import { validLoadout } from '../weapons/config.js';
import { movementCrosshair, damageDirection, presentFFAMedal, followAlly, resetCombatHUD, clearLifeFeedback, spectatorNotice } from '../ui/combat-hud.js';
import { setupGamepad } from '../ui/gamepad.js';
import { Input, bindAction } from '../entities/input.js';
import { ShopUI } from '../ui/shop.js';
import { loadSettings, bindSettings, applyHUDSettings, particleLimit } from '../ui/settings.js';
import { loadMap } from '../world/map.js';
import { stanceMuzzle } from '../weapons/tracer-origin.js';
import { WEAPONS, KNIFE, DEFAULT_LOADOUT, restoreLoadout, serializeLoadout, shotSpread } from '../weapons/config.js';
import { footMaterial } from '../world/surfaces.js';
import { sessionAudio, navigateGame } from '../audio/session.js';
import { FFA_COLORS, teamColor } from '../entities/solo.js';
import { predict, preview, reconcile, SnapshotBuffer, NET_DT } from './sync.js';
import { text } from '../ui/dom-elements.js';
import { configFields, config, readConfig } from './lobby/room-config.js';
import { renderList } from './lobby/room-list.js';
import { rankPlayers, tableRows } from '../ui/hud/lan-scoreboard.js';
import { paintIronSights } from '../ui/hud/weapon-status-common.js';
import { paintLanStatus } from '../ui/hud/lan-status.js';
const $ = id => document.getElementById(id), show = (id, on) => $(id).hidden = !on;
const fireFeedback = new FireFeedback();
const settings = loadSettings(), audio = sessionAudio(), canvas = $('game');
const RESUME_WINDOW = 120000;
audio.setMode(true);
bindPhaseAudio(audio);
let unloading = false;
function deactivateConnection() {
    unloading = true;
    clearTimeout(retryTimer);
    if (ws && ws.readyState < 2) ws.close();
}
window.addEventListener('pagehide', deactivateConnection);
window.addEventListener('afterglow:deactivate', deactivateConnection);
window.addEventListener('pageshow', e => {
    if (e.persisted) {
        unloading = false;
        retryAt = 0;
        connect();
    }
});
let ws = null, myId = null, room = null, token = null, retryAt = 0, retryTimer = null, connected = false, ping = 0, pingAt = 0, pingNo = 0, waitingResume = false, leaveRequested = false, resync = false, lastPacket = 0;
let vest = 0, kit = [...DEFAULT_LOADOUT], regularKit = null;
try {
    kit = restoreLoadout(JSON.parse(localStorage.getItem('afterglow.loadout.v2')), JSON.parse(localStorage.getItem('afterglow.loadout')));
    vest = Number(localStorage.getItem('afterglow.vest')) || 0;
    if (!validLoadout(kit, vest))
        vest = 0;
    token = sessionStorage.getItem('afterglow.lan.token');
    $('nick').value = localStorage.getItem('afterglow.nick') || 'Jogador';
}
catch {
}
const saveToken = t => {
    token = t;
    try {
        if (t)
            sessionStorage.setItem('afterglow.lan.token', t);
        else
            sessionStorage.removeItem('afterglow.lan.token');
    }
    catch {
    }
};
const send = (t, data = {}) => {
    if (ws?.readyState !== WebSocket.OPEN || !connected || ws.bufferedAmount > 65536)
        return false;
    ws.send(JSON.stringify({ t, ...data }));
    return true;
};
const chat = new RoomChat(send, () => {
    if (room?.phase === 'lobby' && !matchId)
        audio.ui('chat');
});
const notice = t => {
    $('lan-notice').textContent = t;
};
const errors = { PAIR_FULL: 'Dupla fechada. Use outro código.', LOADOUT_LOCKED: 'Troca indisponível nesta vida ou fora da base.', ROOM_UNAVAILABLE: 'Sala cheia, indisponível ou em partida.', ALREADY_IN_ROOM: 'Você já está em uma sala.', HOST_ONLY: 'Apenas o anfitrião pode fazer isso.', ROOM_FULL: 'A capacidade é menor que o número de jogadores.', NEED_PARTICIPANTS: 'Adicione outro jogador ou um bot. No TDM, é necessário ter adversários.', INVALID_LOADOUT: 'Equipamento inválido.', LOADOUT_NEXT_RESPAWN: 'Altere as armas durante a espera do respawn.', RESUME_EXPIRED: 'A reconexão expirou. Entre novamente na sala.', MATCH_RUNNING: 'A partida já começou.', ROOM_LIMIT: 'Limite de salas atingido.' };
config($('room-config'));
const updateCreatePreview = bindArenaPreview($('create-preview'), $('room-config'));
const updateLobbyPreview = bindArenaPreview($('lobby-preview'), $('lobby-config'));
updateCreatePreview();
function identity(withPair = false) {
    const nick = $('nick').value.trim() || 'Jogador';
    try {
        localStorage.setItem('afterglow.nick', nick);
    }
    catch {
    }
    // A free Duel kit is scoped to its room. Restore the budgeted kit on a new join.
    if (regularKit && !room) {
        ({ kit, vest } = regularKit);
        regularKit = null;
    }
    return withPair ? { nick, kit, vest, pair: $('pair-key').value } : { nick, kit, vest };
}
$('quick-pair').onclick = () => send('room.pair', identity(true));
$('room-config').addEventListener('change', () => show('create-pair', readConfig($('room-config')).duelSize === 2));
$('create-room').onclick = () => send('room.create', { ...identity(), pair: $('host-pair').value, name: $('room-name').value, settings: readConfig($('room-config')) });
$('refresh-rooms').onclick = () => send('room.list');
let configSig = '', configHumans = 0;
function renderLobby() {
    if (!room)
        return;
    chat.setRoom(room.roomId);
    const host = room.hostId === myId, me = room.players.find(p => p.id === myId);
    const activeHumans = room.players.filter(p => p.connected).length || room.players.length;
    show('room-browser', false);
    show('lobby', true);
    $('lobby-title').textContent = room.name;
    const duelInfo = room.settings.duelSize ? `Duelo ${room.settings.duelSize}v${room.settings.duelSize} (${room.settings.duelRounds ?? room.settings.limit}R · ${Math.round((room.settings.roundSeconds ?? 120) / 60)}m)` : '';
    $('lobby-details').textContent = `${duelInfo || (room.settings.mode === 'tdm' ? 'Mata-mata em equipes (até 3v3)' : 'Todos contra todos')} · ${activeHumans}/${room.settings.maxPlayers} humanos · ${room.botsEffective ?? 0} bots ativos · ${room.settings.map}`;
    const list = $('lobby-players');
    list.replaceChildren();
    for (const p of room.players) {
        const el = text('div', '', 'lan-member'), n = text('strong', p.nick + (p.id === myId ? ' (você)' : ''));
        if (p.team)
            n.style.color = teamColor(p.team);
        el.append(n, text('small', `${p.id === room.hostId ? 'HOST · ' : ''}${p.connected ? 'Conectado' : 'Reconectando'}${p.team ? ' · ' + (p.team === 'blue' ? 'Azul' : 'Vermelha') : ''}`));
        list.append(el);
    }
    show('team-label', room.settings.mode === 'tdm' && !room.settings.duelSize);
    $('team-choice').value = me?.team || 'blue';
    $('team-choice').disabled = room.phase !== 'lobby';
    const sig = JSON.stringify([room.roomId, room.settings, host, room.phase]);
    if (sig !== configSig || configHumans !== activeHumans) {
        let draft = sig === configSig && host && room.phase === 'lobby' ? readConfig($('lobby-config')) : room.settings;
        if (draft !== room.settings) {
            const draftCap = draft.duelSize ? draft.duelSize * 2 : draft.mode === 'tdm' ? 6 : Math.max(Number(draft.maxPlayers) || 8, activeHumans);
            if (activeHumans > draftCap) draft = room.settings;
            else if (draft.mode === 'ffa' && Number(draft.maxPlayers) < activeHumans) draft = { ...draft, maxPlayers: activeHumans };
        }
        configSig = sig;
        configHumans = activeHumans;
        config($('lobby-config'), draft, !host || room.phase !== 'lobby', configHumans);
        updateLobbyPreview();
    }
    updateLobbyActions();
    $('lobby-shop').disabled = room.phase !== 'lobby';
    if (room.settings.duelSize && !regularKit)
        regularKit = { kit: [...kit], vest };
    if (!room.settings.duelSize && regularKit) {
        ({ kit, vest } = regularKit);
        regularKit = null;
        if (room.phase === 'lobby' && validLoadout(kit, vest) && me?.kit && (me.vest !== vest || me.kit.join(',') !== kit.join(',')))
            send('room.loadout', { kit, vest });
    }
    else if (me?.kit) {
        kit = [...me.kit];
        vest = me.vest ?? 0;
    }
    for (const id of ['stop-room', 'result-stop', 'close-room', 'result-restart'])
        show(id, host);
    if (shopping)
        syncShopRoster();
}
function updateLobbyActions() {
    if (!room)
        return;
    const host = room.hostId === myId, editable = host && room.phase === 'lobby', draft = readConfig($('lobby-config'));
    const keys = draft.duelSize ? [...configFields.map(([k]) => k), 'duelRounds', 'roundSeconds'] : configFields.map(([k]) => k);
    const dirty = keys.some(key => draft[key] !== (room.settings[key] ?? (key === 'duelRounds' ? 10 : key === 'roundSeconds' ? 120 : undefined)));
    $('apply-config').disabled = !editable;
    $('start-room').disabled = !editable || dirty || room.canStart === false;
    $('lobby-note').textContent = !host ? 'Aguardando o anfitrião iniciar.' : dirty && editable ? 'Aplique as configurações antes de iniciar.' : room.waitingPair ? 'Aguardando parceiro com o mesmo código.' : room.canStart === false ? 'Configure bots ou adicione adversários para iniciar.' : 'Somente você pode iniciar e configurar a sala.';
}
$('lobby-config').addEventListener('change', updateLobbyActions);
$('close-room').onclick = () => confirmRoomAction(() => send('room.close'), 'Todos os participantes voltarão ao menu.', 'FECHAR SALA?', 'FECHAR');
$('result-restart').onclick = () => send('room.restart');
$('team-choice').onchange = () => send('room.team', { team: $('team-choice').value });
$('apply-config').onclick = () => send('room.configure', { settings: readConfig($('lobby-config')) });
$('start-room').onclick = () => send('room.start');
let navDestination = null, leaveDialog = false;
async function confirmRoomAction(action, message, title, confirmText) {
    if (!room || leaveDialog)
        return;
    const roomId = room.roomId;
    leaveDialog = true;
    try {
        if (await gameConfirm(message, { title, confirmText }) && room?.roomId === roomId)
            action();
    }
    finally {
        leaveDialog = false;
    }
}
for (const a of document.querySelectorAll('[data-leave-nav]'))
    a.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        if (!room)
            return;
        e.preventDefault();
        confirmRoomAction(() => {
            navDestination = a.href;
            leave();
        }, 'Você sairá da sala atual e voltará ao menu.', 'SAIR DA SALA?', 'SAIR');
    };
$('lan-settings').onclick = () => {
    settingsOpen = true;
    show('settings', true);
};
$('lan-controls').onclick = () => show('controls', true);
$('controls').querySelector('[data-close]').onclick = () => show('controls', false);
function leave() {
    leaveRequested = true;
    saveToken(null);
    const sent = send('room.leave');
    stopGame();
    room = null;
    chat.setRoom(null);
    show('lobby', false);
    show('room-browser', true);
    if (!sent) {
        // A disconnected room cannot acknowledge the leave. Do not keep the
        // former match mounted, or navigate to the already active LAN URL.
        waitingResume = false;
        resync = false;
        if (navDestination) {
            const dest = navDestination;
            navDestination = null;
            navigateGame(dest);
        }
    }
}
for (const id of ['leave-room', 'leave-match', 'result-leave'])
    $(id).onclick = () => confirmRoomAction(leave, 'Você será desconectado da sala atual.', 'SAIR DA SALA?', 'SAIR');
$('stop-room').onclick = () => confirmRoomAction(() => send('room.stop'), 'A partida será encerrada para todos os participantes.', 'ENCERRAR PARTIDA?', 'ENCERRAR');
$('result-stop').onclick = () => confirmRoomAction(() => send('room.stop'), 'Todos os participantes retornarão ao lobby da sala.', 'VOLTAR AO LOBBY?', 'VOLTAR');
$('error-back').onclick = () => {
    if (room) {
        navDestination = '/';
        leave();
    }
    else {
        saveToken(null);
        navigateGame('/');
    }
};
$('retry-connection').onclick = () => {
    retryAt = 0;
    show('lan-error', false);
    if (ws && ws.readyState < 2)
        ws.close();
    else
        connect();
};
let barrier = null, map = null, renderer = null, THREE = null, disposeGroup = null, Visuals = null, Effects = null, ViewModel = null, viewmodel = null, effects = null, sceneGroup = null, actorGroup = null, visuals = null, remote = [], roster = [], matchId = null, matchSettings = null, loading = false, epoch = 0, latest = null, buffer = new SnapshotBuffer(), pending = [], seq = 0, player = null, local = null, arsenal = null, acc = 0, last = performance.now(), eye = 1.6, fov = settings.fov, damageFlash = createDamageFeedback(), boardTime = 0, telemetryTime = 0, frames = 0, feed = [], lastBoard = '', generation = null, lastEvent = 0, ended = false, shopping = false, settingsOpen = false, wasGrounded = true;
// Keep a single staged view until entry. It cannot reveal subsequent enemy
// movement or spend the GPU budget behind a stationary entry prompt.
let stagedFrame = false;
window.addEventListener('resize', () => { stagedFrame = false; });
let entryAt = 0, entryPending = false, resultTimer = 0, goUntil = 0;
const input = new Input(canvas, locked => {
    if (!locked && chat.active)
        chat.close(true);
    if (!matchId || loading || ended || !player)
        return;
    if (locked) {
        const entering = entryPending;
        entryPending = false;
        if (entering && local?.awaitingEntry && !send('match.enter', { matchId, gen: local.gen })) {
            entryPending = true;
            input.release();
            return;
        }
        show('pause', false);
        if (latest?.prepare > 0)
            phaseView('prepare', latest.prepareSecond ?? latest.prepare);
        else if (entering && !goUntil) {
            if (local?.awaitingEntry) {
                goUntil = performance.now() + 680;
                phaseView('go');
            } else phaseView(null);
        }
    }
    else if (entryPending || latest?.prepare > 0) {
        entryPending = true;
        show('pause', false);
        phaseView(latest?.prepare > 0 ? 'prepare' : 'ready', latest?.prepare ?? 0, false);
    }
    else if (!shopping && !settingsOpen) {
        $('pause-shop').hidden = !canOpenDuelShop();
        show('pause', true);
    }
    if (!locked)
        show('scoreboard', false);
});
canvas.addEventListener('pointerdown', () => {
    if (matchId && !ended && !input.locked && !shopping && !settingsOpen && !chat.active && $('pause').hidden && $('controls').hidden && !entryPending && !(latest?.prepare > 0))
        lock(true);
});
chat.onClose = () => {
    input.suspended = false;
    input.clear();
};
bindAction(e => {
    if (chat.active) {
        if (e.type !== 'keydown') return;
        if (e.code === 'Tab' || e.altKey || e.metaKey || (e.ctrlKey && !['KeyA', 'KeyC', 'KeyV', 'KeyX', 'KeyZ', 'KeyY', 'ArrowLeft', 'ArrowRight', 'Backspace', 'Delete', 'ControlLeft', 'ControlRight'].includes(e.code))) {
            if (e.cancelable)
                e.preventDefault();
            e.stopImmediatePropagation();
            return;
        }
        if (e.code === 'Escape') {
            e.preventDefault();
            chat.close(true);
            e.stopImmediatePropagation();
        }
        else if (e.code === 'Enter' && !e.isComposing) {
            e.preventDefault();
            if (!e.repeat)
                chat.form.requestSubmit();
            e.stopImmediatePropagation();
        }
        return;
    }
    if (input.action(e) === 'chat' && !e.repeat && input.locked && matchId && !ended && !shopping && !settingsOpen && connected) {
        e.preventDefault();
        e.stopImmediatePropagation();
        input.clear();
        input.suspended = true;
        chat.open();
    }
}, true);
function lock(silent = false) {
    if (!player || ended || !connected || waitingResume || latest?.prepare > 0 || performance.now() < entryAt)
        return;
    audio.unlock();
    input.lock().catch(() => {
        if (silent === true)
            return;
        $('lock-error').textContent = 'Clique em Continuar para capturar o mouse.';
    });
}
$('phase-enter').onclick = () => lock();
$('resume').onclick = () => lock();
$('pause-settings').onclick = () => {
    settingsOpen = true;
    show('pause', false);
    show('settings', true);
};
$('settings').querySelector('[data-close]').onclick = () => {
    settingsOpen = false;
    show('settings', false);
    if (matchId) {
        $('pause-shop').hidden = !canOpenDuelShop();
        show('pause', true);
    }
};
function applySettings() {
    applyHUDSettings(settings);
    input.crouchKey = settings.crouchKey;
    input.configureMouse(settings);
    audio.setVolume(settings.volume);
    audio.setMusicVolume(settings.musicVolume);
    audio.setMix(settings.effectsVolume, settings.uiVolume);
    renderer?.apply(settings);
    show('telemetry-display', settings.telemetry);
    if (effects) {
        effects.limit = settings.reducedMotion ? 2 : particleLimit(settings);
        effects.setBloomMode(settings.bloom);
        effects.updateLocalGlow();
    }
}
bindSettings(settings, applySettings);
const controller = setupGamepad(input, action => {
    if (action === 'inspect') viewmodel?.inspect();
    if (action === 'shop') openShop();
});
applySettings();
bindProfileExport(settings, 'lan');
const shop = new ShopUI((ids, v) => {
    if (matchId && local && !['open','respawn'].includes(local.shop)) {
        $('shop-note').textContent = shopMessage(local.shop);
        return;
    }
    if (room && !send('room.loadout', { kit: ids, vest: v, matchId, gen: local?.gen })) {
        $('shop-note').textContent = 'Sem conexão. Tente novamente.';
        return;
    }
    saveKit(ids, v);
    closeShop();
}, () => closeShop());
function saveKit(ids, v) {
    kit = ids;
    vest = v;
    try {
        localStorage.setItem('afterglow.vest', String(v));
    }
    catch {
    }
    try {
        localStorage.setItem('afterglow.loadout.v2', JSON.stringify(serializeLoadout(kit)));
    }
    catch {
    }
}
function shopMessage(status) {
    if (matchSettings?.duelSize) return status === 'open' ? 'Fase de compra · escolha até duas armas e escudo com 8 créditos.' : 'Compra encerrada nesta rodada.';
    if (status === 'locked') return 'Você já atacou. Troca disponível ao morrer.';
    if (status === 'base') return 'Volte à base para trocar de equipamento.';
    if (status === 'respawn') return 'Equipamento para o próximo renascimento.';
    return local?.team ? 'Na base até o primeiro ataque.' : 'Troca imediata até o primeiro ataque.';
}
function syncShopRoster() {
    const cfg = matchId ? matchSettings : room?.settings;
    if (!cfg || cfg.mode !== 'tdm') {
        shop.setRoster([], false);
        return;
    }
    if (matchId && latest && local) {
        const myTeam = local.team || 'blue';
        const squadList = latest.players.filter(p => p.team === myTeam).sort((a, b) => (b.id === myId) - (a.id === myId));
        shop.setRoster(squadList.map(p => ({
            nick: p.nick || 'Operador',
            team: p.team,
            color: color(p),
            kit: p.kit || [...DEFAULT_LOADOUT],
            vest: p.vest ?? (p.armorMax >= 50 ? 2 : p.armorMax >= 25 ? 1 : 0),
            self: p.id === myId,
            bot: !!p.bot
        })), true);
        return;
    }
    if (room) {
        const me = room.players.find(p => p.id === myId);
        const myTeam = me?.team || 'blue';
        const humans = room.players.filter(p => (p.team || 'blue') === myTeam).sort((a, b) => (b.id === myId) - (a.id === myId));
        const cap = cfg.duelSize || 3;
        const totalBots = room.botsEffective ?? 0;
        const enemyHumans = room.players.length - humans.length;
        const enemyBotsNeeded = Math.max(0, Math.min(totalBots, cap - enemyHumans));
        const allyBots = Math.max(0, Math.min(cap - humans.length, totalBots - enemyBotsNeeded));
        const entries = humans.map(p => ({
            nick: p.nick || 'Jogador',
            team: myTeam,
            color: teamColor(myTeam),
            kit: p.kit || [...DEFAULT_LOADOUT],
            vest: p.vest ?? 0,
            self: p.id === myId,
            offline: !p.connected
        }));
        for (let i = 0; i < allyBots; i++)
            entries.push({ nick: `BOT ${i + 1}`, team: myTeam, color: teamColor(myTeam), kit: [...DEFAULT_LOADOUT], vest: 1, bot: true });
        shop.setRoster(entries, true);
    }
}
function canOpenDuelShop() {
    return !matchId || !matchSettings?.duelSize || latest?.duel?.phase === 'equip';
}
function openShop() {
    if (shopping || loading || ended || (matchId && (entryPending || local?.awaitingEntry)) || !canOpenDuelShop())
        return;
    shopping = true;
    show('pause', false);
    syncShopRoster();
    shop.open(kit, false, vest, false);
    $('shop-context').textContent = 'LAN / EQUIPAMENTO';
    $('shop-note').textContent = matchId ? shopMessage(local?.shop) : 'Escolha até duas armas, com oito créditos.';
    if (matchId) shop.setLocked(!['open','respawn'].includes(local?.shop));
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
    if (matchId && !ended && !entryPending)
        lock(true);
}
$('lan-arsenal').onclick = openShop;
$('lobby-shop').onclick = openShop;
$('pause-shop').onclick = openShop;
bindAction(e => {
    if (e.repeat || chat.active || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName))
        return;
    if (shopping && ((e.code && input.action(e) === 'shop') || e.code === 'Escape')) {
        e.preventDefault();
        closeShop();
    }
    else if (matchId && !ended && !shopping && !settingsOpen && $('pause').hidden && $('controls').hidden && input.action(e) === 'shop') {
        e.preventDefault();
        openShop();
    }
    else if (e.code === 'Escape' && matchId && !ended && !input.locked && !shopping && !settingsOpen && $('pause').hidden && $('controls').hidden && !entryPending && !(latest?.prepare > 0)) {
        e.preventDefault();
        $('pause-shop').hidden = !canOpenDuelShop();
        show('pause', true);
    }
});
function facade(p, slots = []) {
    return { index: p.weapon, weapon: WEAPONS[p.weapon], slot: slots[p.weapon] || { ammo: 0, reserve: 0 }, loadout: p.kit, equipped: [...p.kit, KNIFE], drawLeft: p.drawLeft, reloadLeft: p.reloadLeft, reloadTotal: p.reloadTotal, recoil: p.recoil, attackAge: p.attackAge, attackVariant: p.attackVariant, bloom: p.bloom, held: p.held ?? 0, chain: p.chain ?? 0 };
}
const color = p => p.team ? teamColor(p.team) : FFA_COLORS[p.color % FFA_COLORS.length];
function stopGame(resumeMenu = true) {
    audio.setMode(resumeMenu);
    entryPending = false;
    goUntil = 0;
    clearTimeout(resultTimer);
    phaseView(null);
    chat.close(true);
    input.suspended = false;
    fireFeedback.clear();
    cancelFinish();
    resetCombatHUD();
    resetDamage(damageFlash);
    document.documentElement.classList.remove('actor-dead');
    epoch++;
    matchId = null;
    loading = false;
    ended = false;
    latest = null;
    player = null;
    local = null;
    pending = [];
    buffer = new SnapshotBuffer();
    input.clear();
    if (input.locked)
        input.release();
    if (sceneGroup && renderer) {
        renderer.scene.remove(sceneGroup);
        disposeGroup(sceneGroup);
        sceneGroup = null;
    }
    actorGroup = null;
    visuals = null;
    effects = null;
    remote = [];
    roster = [];
    show('game', false);
    show('hud', false);
    show('pause', false);
    show('lan-result', false);
    show('scoreboard', false);
    show('settings', false);
    show('controls', false);
    show('shop', false);
    show('lan-menu', true);
    document.body.classList.remove('lan-match');
    shopping = settingsOpen = false;
}
async function startMatch(m) {
    if (m.matchId === matchId) {
        matchSettings = m.settings;
        pending = [];
        generation = null;
        resync = true;
        buffer = new SnapshotBuffer();
        return;
    }
    stopGame(false);
    frameProfile.reset();
    const run = ++epoch;
    matchId = m.matchId;
    matchSettings = m.settings;
    loading = true;
    seq = 0;
    acc = 0;
    generation = null;
    lastEvent = 0;
    feed = [];
    lastBoard = '';
    $('score-rows').dataset.rows = '';
    $('result-rows').dataset.rows = '';
    ended = false;
    notice('Carregando arena…');
    phaseView('loading');
    entryAt = 0;
    stagedFrame = false;
    try {
        const next = await loadMap(m.settings.map, m.settings.mode);
        if (!renderer) {
            const status = await fetch('/api/status').then(r => r.json());
            if (!status.threeReady)
                throw Error('Three.js ausente. Copie public/vendor da sua instalação anterior.');
            const mods = await Promise.all([import('../engine/renderer.js'), import('../entities/bot-visuals.js'), import('../weapons/effects.js'), import('../weapons/viewmodel.js'), import('/vendor/three.module.js')]);
            if (run !== epoch)
                return;
            const [r, v, e, w, t] = mods;
            THREE = t;
            disposeGroup = r.disposeGroup;
            Visuals = v.BotVisuals;
            Effects = e.Effects;
            ViewModel = w.ViewModel;
            await paintBarrier();
            if (run !== epoch) return;
            show('game', true);
            renderer = new r.ArenaRenderer(canvas, next, settings);
            viewmodel = new ViewModel();
        }
        else if (run === epoch) {
            show('game', true);
            if (map?.id !== next.id)
                renderer.setMap(next);
        }
        if (run !== epoch)
            return;
        await paintBarrier();
        if (run !== epoch) return;
        map = next;
        audio.setMode(false, map);
        sceneGroup = new THREE.Group();
        renderer.scene.add(sceneGroup);
        barrier = m.settings.duelSize ? buildBarrier(THREE, sceneGroup, map) : null;
        effects = new Effects(sceneGroup);
        effects.limit = settings.reducedMotion ? 2 : particleLimit(settings);
        effects.setBloomMode(settings.bloom);
        actorGroup = new THREE.Group();
        sceneGroup.add(actorGroup);
        viewmodel.setBloomMode(settings.bloom);
        viewmodel.setEnvironment(renderer.environment.texture);
        viewmodel.reset();
        applySettings();
        $('hud-map').textContent = map.name;
        $('hud-mode').textContent = m.settings.duelSize ? 'DUELO ' + m.settings.duelSize + 'v' + m.settings.duelSize : m.settings.mode === 'tdm' ? 'LAN / TDM 3V3' : 'LAN / FFA';
        show('train-score', false);
        show('match-header', true);
        show('ffa-leader', false);
        show('kill-feed', true);
        show('lan-menu', false);
        show('hud', true);
        document.body.classList.add('lan-match');
        shopping = settingsOpen = false;
        renderer.resize();
        await renderer.warmLevel();
        if (run !== epoch) return;
        // Kick the first world upload before starting the local three seconds.
        const spawn = latest?.players.find(p => p.id === myId);
        if (spawn) {
            renderer.render(spawn, spawn.height - RULES.eyeOffset, 0, settings.fov);
            renderer.present();
        }
        await paintBarrier();
        if (run !== epoch) return;
        loading = false;
        entryPending = true;
        show('pause', false);
        if (latest) acceptSnapshot(latest, true);
        notice('');
    }
    catch (e) {
        if (run !== epoch)
            return;
        stopGame();
        show('lan-error', true);
        $('error-text').textContent = e.message;
    }
}
function ensureRemotes(players) {
    if (visuals && matchesVisualRoster(roster, players, myId))
        return;
    const ps = players.filter(p => p.id !== myId);
    roster = ps.map(({ id, team, color }) => ({ id, team, color }));
    if (actorGroup) {
        sceneGroup.remove(actorGroup);
        disposeGroup(actorGroup);
    }
    actorGroup = new THREE.Group();
    sceneGroup.add(actorGroup);
    remote = ps.map(p => ({ ...p, id: p.nick, netId: p.id, colorIndex: p.color, number: p.color - 1, arsenal: facade(p), scaleY: p.height / 1.72 }));
    visuals = new Visuals(actorGroup, remote, { respawnSeconds: matchSettings?.respawnSeconds ?? 2 });
    visuals.setBloomMode(settings.bloom);
}
function acceptSnapshot(s, initial = false) {
    if (s.matchId !== matchId)
        return;
    latest = s;
    if (loading || !sceneGroup)
        return;
    const me = s.players.find(p => p.id === myId);
    if (!me)
        return;
    const recovering = resync;
    if (resync) {
        fireFeedback.clear();
        pending = [];
        seq = s.ack;
        generation = null;
        buffer = new SnapshotBuffer();
        resync = false;
        waitingResume = false;
        retryAt = 0;
        notice('Reconectado.');
        $('lock-error').textContent = 'Conexão restabelecida. Clique em Continuar.';
    }
    buffer.push(s, performance.now());
    ensureRemotes(s.players);
    seq = Math.max(seq, s.ack);
    const spawned = generation !== me.gen;
    const previous = local;
    local = me;
    // Operator colors belong to the accepted snapshot, not to the render clock.
    if (initial || !previous || previous.team !== me.team || previous.color !== me.color ||
        previous.colorIndex !== me.colorIndex || previous.id !== me.id) {
        viewmodel.setOperator(local);
    }
    if (spawned) {
        audio.motion = {};
        audio.resetConfirmations();
        resetDamage(damageFlash);
    }
    if (previous?.hp > 0 && me.hp <= 0)
        audio.resetConfirmations();
    if (spawned || !player || (previous?.hp > 0 && me.hp <= 0)) {
        resetAim(localRecoil);
        effects.localPellets.length = 0;
        clearLifeFeedback();
        fireFeedback.clear();
        generation = me.gen;
        pending = [];
        player = { ...me };
        eye = me.height - RULES.eyeOffset;
        fov = settings.fov;
        viewmodel.reset();
        input.clear();
    }
    else {
        const yaw = player.yaw, pitch = player.pitch;
        pending = pending.filter(c => c.seq > s.ack);
        player = reconcile(me, pending, map);
        player.yaw = yaw;
        player.pitch = pitch;
    }
    if (previous && !spawned && !initial && !hasFreshHurt(s.events || [], lastEvent, myId, me)) {
        registerDamage(damageFlash, previous.hp - me.hp, previous.armor - me.armor);
    }
    fireFeedback.sync({ ...me, ack: s.ack }, s.slots, pending);
    arsenal = facade(fireFeedback.state, fireFeedback.state.slots);
    lastEvent = consumeSnapshotEvents(s.events || [], lastEvent, initial || recovering, e => onEvent(e, s));
    if (!initial && !recovering && !spawned && previous?.hp > 0 && me.hp > 0 && !s.ended && matchSettings.mode === 'ffa')
        presentAssist(assistDelta(previous.assists, me.assists), audio);
    if (!s.ended && !previous && me.awaitingEntry) entryAt = performance.now() + 3000;
    if (!s.ended && entryPending) {
        const seconds = Math.max(s.prepare || 0, (entryAt - performance.now()) / 1000);
        show('pause', false);
        phaseView(seconds > 0 ? 'prepare' : 'ready', seconds, false);
    }
    if (!s.ended && shopping) {
        syncShopRoster();
        if (previous?.shop !== me.shop) {
            $('shop-note').textContent = shopMessage(me.shop);
            shop.setLocked(!['open', 'respawn'].includes(me.shop));
        }
    }
    if (s.ended && !ended) {
        const ads = !!input.ads;
        clearLifeFeedback();
        audio.resetConfirmations();
        resetDamage(damageFlash);
        audio.rockets([]);
        goUntil = 0;
        chat.close(true);
        ended = true;
        input.clear();
        if (input.locked)
            input.release();
        show('pause', false);
        show('shop', false);
        show('settings', false);
        show('scoreboard', false);
        entryPending = false;
        const win = s.winner || [], outcome = outcomeFor(win, matchSettings.mode === 'tdm' ? me.team : myId);
        resultStyle('lan-result', outcome);
        const run = epoch;
        hud();
        if (s.duel) paintRound(s.duel, me.team, audio, input);
        finishShot({ duel: s.duel, renderer, visuals, settings, player, players: s.players,
            map, effects, viewmodel, arsenal, alive: me.hp > 0, ads }, () => {
            if (run !== epoch || !ended) return;
            presentResult(resultModel({ mode: matchSettings.mode, duelSize: matchSettings.duelSize, map: map.name, rows: rankPlayers(s.players, matchSettings), scores: s.scores, self: myId, team: me.team, outcome }), { audio, finish: () => {
                if (epoch === run && ended) {
                    phaseView(null);
                    show('lan-result', true);
                }
            } });
        });
    }
    if (ended) {
        const win = s.winner || [];
        $('result-title').textContent = outcomeFor(win, matchSettings.mode === 'tdm' ? me.team : myId);
        $('result-note').textContent = `${s.reason} · Nova partida em ${Math.max(0, Math.ceil(s.restart))} s`;
        resultMetrics('result-metrics', [['Eliminações', me.kills], ['Mortes', me.deaths], ['Dano', Math.round(me.damageDone ?? 0)], ['Assistências', me.assists ?? 0], ['Melhor sequência', me.ffa?.bestStreak ?? me.bestStreak ?? 0], ['Precisão', `${me.shots ? Math.round(100 * me.hits / me.shots) : 0}%`]]);
    }
}
function presentShot(s) {
    const w = s.weapon;
    if (s.key && w.kind === 'shotgun' && player) {
        const origin = [player.x, player.y + player.height - RULES.eyeOffset, player.z], spread = shotSpread(w, player, s.ads, s.bloom ?? 0, s.held);
        effects.queueLocalPellets(pelletDirections(aimAngles(player, localRecoil).yaw, aimAngles(player, localRecoil).pitch, spread).map(d => castShot(map, remote, origin, d, w).point));
    }
    viewmodel.shot(w);
    audio.shot(w);
    if (local?.hp > 0 && player) {
        weaponKick(player, localRecoil, w, s.ads, s.chain, s.held);
    }
}
function onEvent(e, s) {
    const actor = s.players.find(p => p.id === e.actor), victim = s.players.find(p => p.id === e.target), own = e.actor === myId, w = WEAPONS.find(w => w.id === e.weapon);
    if (e.type === 'kill') {
        if (own && !ended && !s.ended && local?.hp > 0 && currentActorEvent(e, local) && e.ffaEvents?.length)
            presentFFAMedal(e.ffaEvents, audio, victim?.nick ?? '');
        if (victim && (e.target !== myId || currentTargetEvent(e, local)))
            audio.death(victim.id === myId ? null : e.origin || [victim.x, victim.y, victim.z], victim.id);
        feed.unshift({ value: e.selfhit ? `${actor?.nick || 'Jogador'} · AUTOELIMINAÇÃO` : `${actor?.nick || 'Jogador'} › ${w?.short || ''} › ${victim?.nick || 'Jogador'}`, attacker: actor?.nick || 'Jogador', victim: victim?.nick || 'Jogador', weapon: e.weapon, wallbang: e.wallbang === true, self: e.selfhit, own: own || e.target === myId, until: performance.now() + 5000 });
        feed = feed.slice(0, 5);
        return;
    }
    if (e.type === 'damage.direction') {
        if (e.target === myId && player && local.hp > 0 && currentTargetEvent(e, local))
            damageDirection(player, { x: e.origin[0], z: e.origin[2] });
        return;
    }
    if (e.type === 'armor.break')
        return;
    if (e.type === 'hurt') {
        if (e.target === myId) {
            if (!currentTargetEvent(e, local))
                return;
            registerDamage(damageFlash, e.health, e.shield);
        }
        audio.damage(e.target, e.target === myId ? null : e.origin, e);
        return;
    }
    if (e.type === 'step' || e.type === 'land') {
        if (!own) {
            const mat = footMaterial(map, { x: e.origin[0], y: e.origin[1], z: e.origin[2] });
            if (e.type === 'step')
                audio.footstep(e.origin, e.mode, mat, e.actor);
            else
                audio.land(own ? null : e.origin, mat, e.strength);
        }
        return;
    }
    if (!w)
        return;
    const data = { ...e, weapon: w };
    if (e.type === 'shot' || e.type === 'launch') {
        if (own) {
            const predicted = fireFeedback.confirmed(e);
            if (!predicted && e.actorGen === local.gen && local.hp > 0 && input.locked && arsenal.index === WEAPONS.indexOf(w)) {
                presentShot({ weapon: w, held: e.shotHeld ?? local.held, chain: e.shotChain ?? local.chain, ads: e.shotAds ?? input.ads });
            }
            if (!ended && !s.ended && currentActorEvent(e, local)) {
                presentActorConfirmation(data, audio, local.hp > 0);
            }
        }
        else {
            audio.shot(w, e.origin);
            const r = remote.find(p => p.netId === e.actor);
            if (r)
                visuals.fire(r, w);
        }
        if (e.type === 'shot')
            audio.impacts(data, own);
        else
            audio.rocket(e.projectileId, e.origin);
        const source = remote.find(p => p.netId === e.actor);
        effects.shot({ ...data, visualActor: !own && e.type === 'shot' ? source : null, visualOrigin: !own && e.type === 'shot' && actor ? stanceMuzzle(actor, e.direction) : undefined, localShot: own, skipTracer: own && w.kind === 'shotgun' });
    }
    else if (e.type === 'impact') {
        effects.shot(data);
        audio.event(data);
        if (own && !ended && !s.ended && currentActorEvent(e, local)) {
            presentActorConfirmation(data, audio, local.hp > 0);
        }
    }
    else if (!own || currentActorEvent(e, local) && local.hp > 0)
        audio.event(data, own ? null : e.origin || (actor ? [actor.x, actor.y + actor.height * .65, actor.z] : null), e.actor, own);
}
function hud() {
    if (!local || !latest)
        return;
    paintLanStatus(local, latest, map, player, myId, arsenal, input, ended, connected, waitingResume);
    if (latest.duel && !entryPending && !ended && !latest.prepare)
        paintRound(latest.duel, local.team, audio, input);
    const fmtClock = sec => `${Math.floor(Math.ceil(sec) / 60)}:${String(Math.ceil(sec) % 60).padStart(2, '0')}`;
    const rows = rankPlayers(latest.players, matchSettings), clock = latest.duel ? (latest.duel.phase === 'fight' ? `R${latest.duel.number} · ${fmtClock(latest.duel.timer)}` : 'R' + latest.duel.number) : fmtClock(latest.left), tdm = matchSettings.mode === 'tdm', sig = JSON.stringify([clock, latest.overtime, rows.map(p => [p.id, p.nick, p.team, p.connected, p.kills, p.deaths, p.assists, p.ffa]), latest.scores, tdm]);
    if (sig !== lastBoard) {
        lastBoard = sig;
        topScore({ rows, isSelf: p => p.id === myId, color, clock: latest.overtime ? `PRORR. ${clock}` : clock, limit: matchSettings.limit, tdm, scores: latest.scores });
    }
    const tab = input.locked && input.held('board') && !ended;
    show('scoreboard', tab);
    if (tab)
        tableRows('score-rows', rows, myId, ping, color);
    if (ended)
        tableRows('result-rows', rows, myId, ping, color);
    feed = feed.filter(f => f.until > performance.now());
    const root = $('kill-feed');
    const fs = JSON.stringify(feed);
    if (root.dataset.sig !== fs) {
        root.dataset.sig = fs;
        root.replaceChildren();
        for (const f of feed) {
            const line = text('div', f.self ? f.value : '', f.own ? 'involved' : '');
            if (!f.self)
                appendKillFeedWeapon(line, f.attacker, WEAPONS.find(w => w.id === f.weapon), f.victim, f.wallbang);
            root.append(line);
        }
    }
}
const pacer = new FramePacer();
const captureScratch = { viewport: {}, drawingBuffer: {} };
const cameraScratch = {};
let profileContinuous = false;
document.addEventListener('visibilitychange', () => {
    profileContinuous = false;
    pacer.reset();
    last = performance.now();
});
function frame(now) {
    controller.poll();
    if (ended || !player || !local || loading || !matchId || !renderer ||
        (entryPending && local.awaitingEntry && stagedFrame && !ended)) {
        last = now;
        pacer.reset();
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
        if (goUntil && now >= goUntil) {
            goUntil = 0;
            if (entryPending)
                phaseView('ready', 0, false);
            else
                phaseView(null);
        }
        if (shopping && matchSettings?.duelSize && latest?.duel && latest.duel.phase !== 'equip')
            closeShop();
        if (barrier) barrier.visible = latest?.duel?.phase === 'equip';
        const alive = local.hp > 0 && !ended, control = !latest?.duel?.waiting && latest?.duel?.phase !== 'result' && !local.awaitingEntry && !entryPending && !(latest?.prepare > 0) && connected && !waitingResume && alive && input.locked && !chat.active && !shopping && !settingsOpen && !!fireFeedback.state;
        const [dx, dy] = input.consumeMouse(elapsed), w = arsenal.weapon, [yawDelta, pitchDelta] = mouseAngles(dx, dy, settings, w, canAim(w, input, arsenal), fov);
        recoverAim(localRecoil, dt);
        if (!control)
            audio.motion = {};
        if (control) {
            const padDt = input.pad.aim(dt, canAim(w, input, arsenal), w.kind === 'sniper');
            moveAim(player, localRecoil, -yawDelta - input.pad.yaw * padDt,
                -pitchDelta - input.pad.pitch * padDt);
        }
        else
            input.mouse.reset();
        if (!ended && !local.awaitingEntry && !(latest?.prepare > 0) && connected && !waitingResume) {
            acc = Math.min(.075, acc + dt);
            while (acc >= NET_DT) {
                const cmd = { matchId, seq: ++seq, ...aimAngles(player, localRecoil), auto: settings.autoReload, ...(control ? { ...input.sample(settings.sprint), ...input.consumeCombat(), ads: !!input.ads && !arsenal.reloadLeft && !arsenal.drawLeft } : {}) };
                if (latest?.duel?.phase !== 'fight' && latest?.duel) {
                    cmd.fire = cmd.press = cmd.reload = cmd.ads = false;
                    cmd.select = null;
                    cmd.cycle = 0;
                }
                if (send('input', cmd) && alive) {
                    pending.push(cmd);
                    if (pending.length > 90)
                        pending.shift();
                    const baseYaw = player.yaw, basePitch = player.pitch;
                    predict(player, cmd, map, player.weapon ?? local.weapon, control ? (p, dt, _cmd, before) => {
                        audio.movement(dt, p, map, true, cmd, before);
                    } : null);
                    player.yaw = baseYaw;
                    player.pitch = basePitch;
                    const shots = fireFeedback.advance(cmd);
                    if (fireFeedback.state)
                        arsenal = facade(fireFeedback.state, fireFeedback.state.slots);
                    if (control)
                        for (const shot of shots) {
                            fireFeedback.mark(shot);
                            presentShot(shot);
                            if (shot.weapon.kind !== 'knife') {
                                $('ammo-count').textContent = arsenal.slot.ammo;
                                $('ammo-reserve').textContent = `/ ${arsenal.slot.reserve}`;
                            }
                        }
                }
                acc -= NET_DT;
            }
        }
        const ps = buffer.sample(now);
        for (const p of ps) {
            const b = remote.find(b => b.netId === p.id);
            if (b) {
                Object.assign(b, p, { id: p.nick, netId: p.id, colorIndex: p.color, arsenal: facade(p), hp: p.connected ? p.hp : 0, scaleY: p.height / 1.72 });
            }
        }
        audio.rockets(!ended && connected && !waitingResume ? latest.rockets || [] : []);
        const liveRockets = new Set((latest.rockets || []).map(q => q.id));
        for (const r of effects.rockets)
            if (r.id !== null && !liveRockets.has(r.id)) {
                r.id = null;
                r.life = 0;
                r.m.visible = false;
            }
        for (const q of latest.rockets || []) {
            if (!effects.rockets.some(r => r.id === q.id))
                effects.shot({ type: 'launch', projectileId: q.id, origin: q.pos, direction: q.direction });
            effects.shot({ type: 'flight', projectileId: q.id, hit: { point: q.pos } });
        }
        effects.setBloomMode(settings.bloom);
        effects.tick(dt);
        effects.updateLocalGlow();
        effects.flush();
        eye = player.height - RULES.eyeOffset;
        const aim = control && input.ads && arsenal.weapon.kind !== 'knife' && !arsenal.reloadLeft && !arsenal.drawLeft;
        fov += ((aim ? aimFov(arsenal.weapon, settings.fov) : settings.fov) - fov) * (1 - Math.exp(-dt * 14));
        movementCrosshair(shotSpread(arsenal.weapon, player, aim, arsenal.bloom, arsenal.held), dt, settings.reducedMotion);
        audio.listener({ ...player, ...aimAngles(player, localRecoil) }, eye);
        wasGrounded = player.grounded;
        const cameraPlayer = alive && connected ? preview({ ...player, ...aimAngles(player, localRecoil) }, control ? { ...input.movement(settings.sprint), ads: !!input.ads && !arsenal.reloadLeft && !arsenal.drawLeft } : {}, map, player.weapon ?? local.weapon, acc) : player;
        const watching = !alive && local.team && !ended && local.respawn < 1.4 ? ps.find(b => b.id !== myId && b.team === local.team && !b.awaitingEntry && b.hp > 0 && b.connected) : null;
        spectatorNotice(watching);
        const renderPlayer = watching ? followAlly(map, watching) : cameraPlayer, renderEye = watching ? 0 : !alive && !ended ? fallingEye(eye, local.respawn, matchSettings?.respawnSeconds) : cameraPlayer.height - RULES.eyeOffset - (settings.reducedMotion ? 0 : landingDip(cameraPlayer));
        const shake = effects.cameraShake(renderPlayer, dt, settings.reducedMotion || !alive);
        const visualCamera = Object.assign(cameraScratch, renderPlayer);
        if (!watching)
            Object.assign(visualCamera, aimAngles(player, localRecoil));
        visualCamera.roll = shake.x + shake.y * .45;
        renderer.prepareCamera(visualCamera, renderEye, 0, fov);
        visuals?.tick(dt, player, settings.bloom, renderer.camera, renderer.renderer.domElement.height);
        effects.flushRemoteTraces(visuals);
        viewmodel.setBloomMode(settings.bloom);
        viewmodel.update(Math.min(.25, elapsed), arsenal, cameraPlayer, aim, settings.reducedMotion ? 0 : dx, settings.reducedMotion ? 0 : dy, 0, settings.reducedMotion);
        paintIronSights(alive && viewmodel.ironSightsReady);
        if (effects.localPellets.length || effects.localTraces.length)
            effects.flushLocalPellets(control && arsenal.weapon.kind !== 'knife' ? viewmodel.muzzleWorld(renderer.camera, arsenal.index) : null, arsenal.weapon.id);
        effects.alignLocalRocket(alive && control && arsenal.weapon.kind === 'launcher' ? viewmodel.muzzleWorld(renderer.camera, arsenal.index) : null);
        let botCount = 0;
        for (const p of latest.players)
            if (p.bot)
                botCount++;
        captureScratch.map = map.id;
        captureScratch.gameMode = matchSettings?.mode;
        captureScratch.participants = latest.players.length;
        captureScratch.bots = botCount;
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
            stagedFrame = entryPending && !!local.awaitingEntry;
        }
        finally {
            renderer.gpuTimer.end();
        }
        paintDamage(damageFlash, dt, settings.reducedMotion);
        boardTime -= dt;
        if (boardTime <= 0) {
            boardTime = .10;
            hud();
        }
        if (profileContinuous) {
            frameProfile.sample(elapsed, renderer.renderer.info.render.calls, renderer.renderer.getPixelRatio(), settings.telemetry ? renderer.renderer.info : null, cpuStart === null ? null : performance.now() - cpuStart);
            renderer.sampleFrame(elapsed, Number(frameLimit) || 60);
        }
        profileContinuous = true;
        frames++;
        telemetryTime += elapsed;
        if (telemetryTime >= .5) {
            $('telemetry-display').textContent = profileText(ping);
            telemetryTime = 0;
            frames = 0;
        }
    }
    finally {
        queueFrame(frame, pacer, unlocked);
    }
}
requestAnimationFrame(frame);
function connect() {
    clearTimeout(retryTimer);
    const sock = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws`);
    ws = sock;
    connected = false;
    lastPacket = performance.now();
    $('connection').textContent = 'Conectando…';
    const timer = setTimeout(() => {
        if (ws === sock && !connected)
            sock.close();
    }, 8000);
    sock.onopen = () => sock.send(JSON.stringify({ t: 'hello', v: 1 }));
    sock.onmessage = e => {
        if (ws !== sock || unloading)
            return;
        lastPacket = performance.now();
        let m;
        try {
            m = JSON.parse(e.data);
        }
        catch {
            return;
        }
        switch (m.t) {
            case 'welcome':
                clearTimeout(timer);
                connected = true;
                myId = m.id;
                $('connection').textContent = 'Servidor conectado';
                show('lan-error', false);
                if (token && !leaveRequested) {
                    waitingResume = true;
                    resync = true;
                    send('resume', { token });
                }
                else {
                    retryAt = 0;
                    waitingResume = false;
                    resync = false;
                    $('create-room').disabled = false;
                    send('room.list');
                }
                break;
            case 'session':
                myId = m.id;
                saveToken(m.token);
                leaveRequested = false;
                break;
            case 'room.list':
                renderList(m.rooms, send, identity);
                break;
            case 'chat.history':
                chat.receive(m);
                chat.status('');
                break;
            case 'chat.message':
                chat.receive(m, true);
                break;
            case 'loadout.accepted':
                if (matchId && m.matchId === matchId) {
                    saveKit(m.kit, m.vest);
                    if (shopping) closeShop();
                }
                break;
            case 'room.state':
                if (leaveRequested || !m.players?.some(p => p.id === myId))
                    break;
                room = m;
                renderLobby();
                if (m.phase === 'lobby') {
                    chat.status('');
                    if (matchId) {
                        stopGame();
                        if (m.hostId !== myId)
                            gameDialog({ kind: 'alert', title: 'PARTIDA ENCERRADA', message: 'A partida terminou. Você retornou ao lobby.', confirmText: 'OK' });
                    }
                    waitingResume = false;
                    resync = false;
                    retryAt = 0;
                    notice('');
                }
                break;
            case 'room.left':
                {
                    leaveRequested = false;
                    const closed = m.reason === 'HOST_CLOSED';
                    chat.setRoom(null);
                    room = null;
                    saveToken(null);
                    $('create-room').disabled = false;
                    waitingResume = false;
                    resync = false;
                    stopGame();
                    show('lobby', false);
                    show('room-browser', true);
                    send('room.list');
                    if (navDestination) {
                        const dest = navDestination;
                        navDestination = null;
                        navigateGame(dest);
                    }
                    else if (closed) {
                        notice('O anfitrião encerrou a sala.');
                        gameDialog({ kind: 'alert', title: 'SALA ENCERRADA', message: 'O anfitrião encerrou a sala.', confirmText: 'OK' });
                    }
                    break;
                }
            case 'room.start':
                if (!leaveRequested && room && (!m.roomId || m.roomId === room.roomId))
                    startMatch(m);
                break;
            case 'snapshot':
                if (!waitingResume || m.matchId === matchId)
                    acceptSnapshot(m);
                break;
            case 'pong':
                if (m.n === pingNo) {
                    ping = Math.round(performance.now() - pingAt);
                    $('connection').textContent = `Servidor conectado · ${ping} ms`;
                }
                break;
            case 'error':
                {
                    if (m.code === 'CHAT_RATE' || m.code === 'CHAT_INVALID') {
                        chat.status(m.code === 'CHAT_RATE' ? 'Aguarde alguns segundos antes de enviar novamente.' : 'Mensagem inválida (até 240 caracteres).');
                        break;
                    }
                    const message = errors[m.code] || `Erro: ${m.code}`;
                    if (shopping) {
                        $('shop-note').textContent = message;
                        shop.setLocked(!!matchId && !['open', 'respawn'].includes(local?.shop));
                    }
                    notice(message);
                    if (matchId)
                        $('lock-error').textContent = message;
                    if (m.code === 'RESUME_EXPIRED') {
                        chat.setRoom(null);
                        saveToken(null);
                        room = null;
                        waitingResume = false;
                        resync = false;
                        retryAt = 0;
                        stopGame();
                        show('lobby', false);
                        show('room-browser', true);
                        $('create-room').disabled = false;
                        send('room.list');
                    }
                    break;
                }
        }
    };
    sock.onclose = e => {
        clearTimeout(timer);
        if (ws !== sock || unloading)
            return;
        connected = false;
        clearLifeFeedback();
        resetDamage(damageFlash);
        audio.stopAll(true);
        chat.close(true);
        chat.status('Reconectando…');
        waitingResume = !!token;
        fireFeedback.clear();
        pending = [];
        acc = 0;
        $('create-room').disabled = true;
        $('connection').textContent = 'Reconectando…';
        input.clear();
        if (input.locked)
            input.release();
        if (matchId && !ended) {
            shopping = settingsOpen = false;
            show('shop', false);
            show('settings', false);
            show('pause', true);
            $('lock-error').textContent = 'Conexão perdida. Tentando recuperar sua vaga…';
        }
        if (e.code === 4001) {
            show('lan-error', true);
            $('error-text').textContent = 'Esta sessão foi aberta em outra aba. Volte a ela ou reconecte manualmente.';
            return;
        }
        if (!retryAt)
            retryAt = Date.now();
        if (Date.now() - retryAt < RESUME_WINDOW) {
            retryTimer = setTimeout(connect, 1200);
        }
        else {
            show('lan-error', true);
            $('error-text').textContent = 'Não foi possível reconectar automaticamente. Verifique o servidor e tente novamente.';
        }
    };
    sock.onerror = () => sock.close();
}
setInterval(() => {
    if (connected) {
        if (performance.now() - lastPacket > 9000) {
            ws.close();
            return;
        }
        pingAt = performance.now();
        send('ping', { n: ++pingNo });
        if (!room && !waitingResume)
            send('room.list');
    }
}, 2000);
window.addEventListener('online', () => {
    if (!connected && (!ws || ws.readyState === WebSocket.CLOSED)) {
        retryAt = 0;
        connect();
    }
});
connect();
fetch('/api/status').then(r => r.json()).then(s => {
    const box = $('lan-links');
    if (!s.lanUrls.length && location.hostname === '127.0.0.1') {
        box.append(text('div', 'Servidor local: para jogar em outros computadores, use CONEXÃO LAN · F10 → HOSPEDAR LAN.', 'lan-link'));
    }
    for (const url of s.lanUrls.length ? s.lanUrls : [location.origin]) {
        const row = text('div', '', 'lan-link'), a = text('a', url + '/lan.html');
        a.href = url + '/lan.html';
        if (new URL(a.href).origin !== location.origin)
            a.target = '_top';
        const b = text('button', 'COPIAR', 'secondary');
        b.onclick = async () => {
            try {
                if (navigator.clipboard)
                    await navigator.clipboard.writeText(a.href);
                else {
                    const t = document.createElement('textarea');
                    t.value = a.href;
                    document.body.append(t);
                    t.select();
                    if (!document.execCommand('copy'))
                        throw Error();
                    t.remove();
                }
                b.textContent = 'COPIADO';
            }
            catch {
                b.textContent = 'COPIE O LINK';
            }
        };
        row.append(a, b);
        box.append(row);
    }
}).catch(() => {
});
document.addEventListener('arena-render-error', e => {
    stopGame();
    show('lan-error', true);
    $('error-text').textContent = e.detail;
});
bindAction(e => {
    if (!chat.active && !e.repeat && input.action(e) === 'inspect' && input.locked && viewmodel)
        viewmodel.inspect();
});
bindFullscreen(window, () => input.lockGameKeyboard());
document.addEventListener('keydown', e => {
    if (e.code === 'Escape' && !e.repeat && matchId && !chat.active && !input.locked && settingsOpen && !$('settings').hidden) {
        e.preventDefault();
        $('settings').querySelector('[data-close]').click();
    }
});
