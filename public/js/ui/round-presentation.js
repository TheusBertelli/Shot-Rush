import { keyName } from '../entities/bindings.js';
import { translate } from './strings.js';

// One banner per HUD. A snapshot can be repeated without restarting speech or animation.
export function roundOutcome(round, team) {
    if (!round || round.waiting) return null;
    if (round.phase === 'equip') return 'buy';
    if (round.phase !== 'result') return null;
    return !round.last ? 'tie' : round.last === team ? 'win' : 'loss';
}

const titles = { buy: 'FASE DE COMPRA', win: 'VITÓRIA', loss: 'DERROTA', tie: 'EMPATE' };
const details = { win: 'Inimigos eliminados', loss: 'Equipe eliminada', tie: 'Rodada será repetida' };
let plate, lastKind, lastRound, lastSecond = -1;

export function clearRound() {
    plate?.remove();
    plate = null;
    lastKind = lastRound = null;
    lastSecond = -1;
}

export function paintRound(round, team, audio, input, root = document) {
    const kind = roundOutcome(round, team);
    if (!kind) {
        if (plate) clearRound();
        return;
    }
    const second = Math.max(0, Math.ceil(round.timer));
    if (round.number !== lastRound || kind !== lastKind) {
        const lang = root.documentElement.lang.slice(0, 2);
        clearRound();
        const hud = root.getElementById('hud');
        if (!hud) return;
        lastKind = kind;
        lastRound = round.number;
        plate = root.createElement('section');
        plate.className = 'round-plate';
        plate.dataset.state = kind;
        plate.setAttribute('role', 'status');
        const line = (tag, value) => {
            const el = root.createElement(tag);
            el.textContent = value;
            plate.append(el);
        };
        const text = value => translate(value, lang);
        line('small', text('Rodada') + ' ' + String(round.number).padStart(2, '0'));
        line('strong', text(titles[kind]));
        if (kind === 'buy') {
            line('span', keyName(input?.bindings?.shop || 'KeyB') + ' · ' + text('Arsenal gratuito'));
            line('time', '');
            plate.lastChild.setAttribute('aria-hidden', 'true');
        } else {
            line('span', text(details[kind]));
            if (kind !== 'tie') audio?.sample('result-round-' + kind, null, .91);
        }
        hud.append(plate);
    }
    if (kind === 'buy' && lastSecond !== second) {
        lastSecond = second;
        plate.lastChild.textContent = '0:' + String(second).padStart(2, '0');
    }
}
