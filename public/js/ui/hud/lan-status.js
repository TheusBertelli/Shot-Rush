import { setTextIfChanged } from '../dom-elements.js';
import { paintWeaponAim, paintWeaponAmmo, paintReloadProgress, pendingWeaponStatus } from './weapon-status-common.js';
import { armorHUD } from '../../weapons/survival.js';
import { spawnProtectionHUD, deathNotice, radar } from '../combat-hud.js';
import { clearHitFeedback } from '../hit-feedback.js';
import { equipmentSlots } from '../score-hud.js';
import { isScoped } from '../../weapons/config.js';

const $ = id => document.getElementById(id);
const show = (id, on) => $(id).hidden = !on;

export function paintLanStatus(local, latest, map, player, myId, arsenal, input, ended, connected, waitingResume) {
    radar(map, player, local.team ? latest.players : undefined, undefined, local.team, myId, true);
    const a = arsenal, w = a.weapon, aim = input.locked && input.ads && !a.reloadLeft && !a.drawLeft && local.hp > 0, scoped = aim && isScoped(w);
    paintWeaponAim(w, aim, scoped, !scoped && local.hp > 0);
    setTextIfChanged($('hp-value'), Math.ceil(local.hp));
    armorHUD(local, !ended && connected && !waitingResume);
    $('hp-fill').style.width = `${local.hp}%`;
    spawnProtectionHUD(local.protect, !local.awaitingEntry && (local.hp > 0 || !!latest.duel) && !ended && connected && !waitingResume, local.team, local.baseWarning, latest.duel);
    show('respawn-notice', local.hp <= 0);
    document.documentElement.classList.toggle('actor-dead', local.hp <= 0 && !ended);
    deathNotice(local.hp <= 0 && !ended && latest.duel?.phase !== 'result', local.respawn, !!latest.duel);
    paintWeaponAmmo(w, a.slot);
    setTextIfChanged($('weapon-status'), pendingWeaponStatus(a, w) ?? 'PRONTO');
    paintReloadProgress(a, w);
    setTextIfChanged($('stance'), player.height < 1.4 ? 'AGACHADO' : !player.grounded ? 'NO AR' : Math.hypot(player.vx, player.vz) > .45 ? (player.moveMode === 'walk' ? 'CAMINHANDO' : 'CORRENDO') : 'EM PÉ');
    if (local.hp <= 0 || ended)
        clearHitFeedback();
    $('pause-shop').disabled = local.shop === 'locked' || local.shop === 'base';
    equipmentSlots(a.equipped, a.index);
}
