import { setTextIfChanged } from '../dom-elements.js';
import { paintWeaponAim, paintWeaponAmmo, paintReloadProgress, pendingWeaponStatus } from './weapon-status-common.js';
import { armorHUD } from '../../weapons/survival.js';
import { spawnProtectionHUD, deathNotice } from '../combat-hud.js';
import { clearHitFeedback } from '../hit-feedback.js';
import { equipmentSlots } from '../score-hud.js';
import { isScoped } from '../../weapons/config.js';

const $ = id => document.getElementById(id);

export function paintSoloHealth(solo, trainingBody, show) {
    const hp = Math.ceil(solo ? solo.hp : trainingBody?.hp ?? 100);
    armorHUD(solo?.proxy || trainingBody, !solo?.ended);
    if ($('hp-value').textContent !== String(hp))
        $('hp-value').textContent = hp;
    $('hp-fill').style.width = `${hp}%`;
    $('hp-fill').style.background = hp < 35 ? '#e88860' : '';
    spawnProtectionHUD(solo?.protection ?? 0, !!solo && (solo.hp > 0 || !!solo.duel) && !solo.ended, solo?.proxy.team, solo?.proxy.inSpawn && !solo.protection, solo?.duel);
    const dead = solo ? !solo.hp && !solo.ended && solo.duel?.phase !== 'result' : trainingBody?.hp === 0;
    if (dead)
        clearHitFeedback();
    show('respawn-notice', !!dead);
    document.documentElement.classList.toggle('actor-dead', !!dead);
    deathNotice(!!dead, solo?.respawn ?? trainingBody?.respawn ?? 0, !!solo?.duel);
}

export function paintSoloWeapon(arsenal, solo, settings, aim, trainingHUD) {
    const a = arsenal, w = a.weapon, s = a.slot;
    const scoped = isScoped(w) && aim && !a.reloadLeft && !a.drawLeft;
    paintWeaponAim(w, aim, scoped, !scoped);
    paintWeaponAmmo(w, s);
    $('ammo-count').classList.toggle('low', w.kind !== 'knife' && s.ammo <= Math.ceil(w.mag * .2));
    paintReloadProgress(a, w);
    setTextIfChanged($('weapon-status'), pendingWeaponStatus(a, w) ?? (s.ammo === 0 ? (s.reserve ? (settings.autoReload ? 'AUTO RECARGA' : 'SEM MUNIÇÃO · R') : 'SEM RESERVA') : s.ammo <= Math.ceil(w.mag * .2) ? 'MUNIÇÃO BAIXA' : 'PRONTO'));
    setTextIfChanged($('train-score'), solo ? `${a.kills}/${solo.limit} ELIM. · ${solo.deaths} MORTES · ${Math.floor(Math.ceil(solo.left) / 60)}:${String(Math.ceil(solo.left) % 60).padStart(2, '0')}` : trainingHUD());
    equipmentSlots(a.equipped, a.index);
}
