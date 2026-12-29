import { setTextIfChanged } from '../dom-elements.js';
const $ = id => document.getElementById(id);

// The caller decides ADS and crosshair visibility: Solo and LAN differ on death.
export function paintWeaponAim(w, aim, scoped, crosshairVisible) {
    $('scope').hidden = !scoped;
    const reticle = $('crosshair');
    reticle.hidden = !crosshairVisible;
    reticle.classList.toggle('focus', aim && !scoped && w.kind !== 'knife');
    reticle.classList.toggle('iron-sight', aim && !scoped && w.id === 'ak');
}

export function paintWeaponAmmo(w, slot) {
    setTextIfChanged($('weapon-name'), w.name);
    setTextIfChanged($('ammo-count'), w.kind === 'knife' ? '—' : slot.ammo);
    setTextIfChanged($('ammo-reserve'), w.kind === 'knife' ? 'CORPO A CORPO' : `/ ${slot.reserve}`);
}

export function paintReloadProgress(arsenal, w) {
    $('reload-progress').hidden = !arsenal.reloadLeft;
    $('reload-progress').style.setProperty('--progress', `${w.reload ? Math.max(0, 1 - arsenal.reloadLeft / (arsenal.reloadTotal || w.reload)) * 100 : 0}%`);
}

// Return null only when the mode must supply its own ready/ammo message.
export function pendingWeaponStatus(arsenal, w) {
    return arsenal.reloadLeft ? 'RECARREGANDO' : arsenal.drawLeft ? 'EQUIPANDO' : w.kind === 'knife' ? 'MOBILIDADE +18%' : null;
}
