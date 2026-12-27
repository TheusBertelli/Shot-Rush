import { uiCue } from '../audio/cues.js';
import { PENETRATION_LABELS, WEAPONS, KNIFE, BUDGET, DEFAULT_LOADOUT, validLoadout, MAX_SLOTS, KNIFE_KEY } from '../weapons/config.js';
import { armorCap, cadence, mobility } from '../weapons/survival.js';
import { operatorPrint } from './match-picker.js';

const $ = id => document.getElementById(id);
const ns = 'http://www.w3.org/2000/svg';

// Keep the fixed blade in the equipment strip, outside the purchasable grid.
const ORDER = ['pistol', 'smg', 'breach', 'ak', 'laser', 'atlas', 'sniper', 'comet'];
const CATALOG = ORDER.map(id => WEAPONS.findIndex(item => item.id === id));
const SHIELDS = ['Escudo leve', 'Escudo pesado'].map((name, i) => ({
    name, level: i + 1, cost: i + 1, hp: armorCap(i + 1),
    mobility: Math.round(mobility({ speed: 1 }, false, i + 1) * 100) + '%'
}));

const BODY_ZONES = Object.freeze([
    { key: 'head', label: 'Cabeça', mult: 2.5 },
    { key: 'torso', label: 'Tronco', mult: 1.0 },
    { key: 'arm', label: 'Braços', mult: 0.75 },
    { key: 'leg', label: 'Pernas', mult: 0.75 }
]);

// Side views are baked from the live model once with tools/generators/armory-previews.py.
function thumbnail(weapon) {
    const image = el('img', 'armory-weapon');
    image.alt = '';
    image.draggable = false;
    image.src = '/armory/' + weapon.id + '.webp';
    return image;
}

// Custom Vanguarda geometric shield emblems for Light (+25) and Heavy (+50) shields.
function shieldThumbnail(level) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 180 96');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('shield-svg');
    if (level === 1) {
        svg.innerHTML = `
            <path fill="#27323d" stroke="#607488" stroke-width="2" d="M90 10 132 24 128 60 90 86 52 60 48 24Z"/>
            <path fill="#3c4c5c" d="M90 16 124 28 121 56 90 78 59 56 56 28Z"/>
            <path fill="#7c96ad" fill-opacity=".34" d="M90 16 124 28 121 56 90 78Z"/>
            <path fill="none" stroke="#7fd4ee" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M72 44 90 33 108 44M77 55 90 47 103 55"/>
            <circle cx="90" cy="64" r="3.4" fill="#e99948"/>
        `;
        return svg;
    }
    svg.innerHTML = `
        <path fill="#202932" stroke="#6e8398" stroke-width="1.8" d="M32 30 56 18 62 46 42 58ZM148 30 124 18 118 46 138 58Z"/>
        <path fill="#2c3846" stroke="#e99948" stroke-width="2.2" d="M90 7 136 22 132 62 90 90 48 62 44 22Z"/>
        <path fill="#46586b" d="M90 14 128 27 124 58 90 81 56 58 52 27Z"/>
        <path fill="#9fb6c9" fill-opacity=".28" d="M90 14 128 27 124 58 90 81Z"/>
        <path fill="none" stroke="#ffad54" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="M68 39 90 26 112 39M68 51 90 38 112 51M76 62 90 54 104 62"/>
        <path fill="#7fd4ee" d="M90 65 96 70 90 75 84 70Z"/>
    `;
    return svg;
}

function miniShieldBadge(vest) {
    const span = el('span', 'ally-shield' + (vest > 0 ? ' active' : ''));
    span.dataset.vest = String(vest);
    span.innerHTML = `<svg viewBox="0 0 20 22" aria-hidden="true"><path d="M10 2 18 5.2v6.2C18 15.8 14.5 18.8 10 20.8 5.5 18.8 2 15.8 2 11.4V5.2Z" fill="${vest === 2 ? '#e9994833' : vest === 1 ? '#68b8f030' : 'none'}" stroke="currentColor" stroke-width="1.7"/>${vest === 2 ? '<path d="M6.5 10.2 10 7.8l3.5 2.4M6.5 13.6 10 11.2l3.5 2.4" fill="none" stroke="currentColor" stroke-width="1.5"/>' : vest === 1 ? '<path d="M6.8 11.5 10 9.2l3.2 2.3" fill="none" stroke="currentColor" stroke-width="1.5"/>' : ''}</svg><b>${vest === 2 ? '+50' : vest === 1 ? '+25' : '0'}</b>`;
    return span;
}

function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls)
        n.className = cls;
    if (text != null)
        n.textContent = text;
    return n;
}

// Authoritative per-body-part damage calculation matching server/gameplay/damage.py.
function distanceDamage(w, mult, dist) {
    if (w.kind === 'knife')
        return w.damage;
    const start = w.falloffStart ?? w.range * 0.35;
    const span = Math.max(0.001, w.range - start);
    const t = Math.max(0, Math.min(1, (dist - start) / span));
    if (w.kind === 'shotgun') {
        const perPellet = Math.floor(w.damage * Math.min(1.65, mult) * (w.falloff + (1 - w.falloff) * Math.pow(1 - t, 2.8)) + 0.5);
        return perPellet * (w.pellets || 1);
    }
    const fall = 1 - (1 - w.falloff) * t;
    return Math.floor(w.damage * mult * fall + 0.5);
}

export function computeWeaponDamageTable(w) {
    if (w.kind === 'knife') {
        const bands = [{ label: '0–' + String(w.range).replace('.', ',') + 'm', dist: 1 }];
        return {
            bands,
            note: 'Alcance corpo a corpo · 118% velocidade de movimento',
            rows: BODY_ZONES.map(z => ({ ...z, values: [w.damage] }))
        };
    }
    if (w.blast) {
        const splash = d => Math.max(1, Math.floor(w.damage * (w.splashScale ?? 0.846) * Math.max(0, 1 - d / w.blast) + 0.5));
        const bands = [{ label: 'DIRETO', dist: 0 }, { label: '2m', dist: 2 }, { label: '5m', dist: 5 }];
        return {
            bands,
            note: `Raio explosivo: ${w.blast.toFixed(2).replace('.', ',')} m · sem multiplicador regional`,
            rows: BODY_ZONES.map(z => ({ ...z, values: [w.damage, splash(2), splash(5)] }))
        };
    }
    const start = w.falloffStart ?? Math.round(w.range * 0.35);
    const mid = Math.round((start + w.range) / 2);
    const bands = w.falloff === 1
        ? [{ label: '0–30m', dist: 10 }, { label: '65m', dist: 65 }, { label: `${w.range}m`, dist: w.range }]
        : [{ label: `0–${String(start).replace('.', ',')}m`, dist: 0 }, { label: `${mid}m`, dist: mid }, { label: `${w.range}m`, dist: w.range }];
    const note = w.pellets
        ? `Salva completa (${w.pellets} balins · ${Math.floor(w.damage * 1.65 + 0.5)} máx/balim na cabeça)`
        : `Queda de dano a partir de ${String(start).replace('.', ',')} m até ${w.range} m`;
    return {
        bands,
        note,
        rows: BODY_ZONES.map(z => ({
            ...z,
            values: bands.map(b => distanceDamage(w, z.mult, b.dist))
        }))
    };
}

function buildMannequinSvg() {
    const wrap = el('div', 'damage-dummy');
    wrap.innerHTML = `
        <svg viewBox="0 0 116 216" aria-hidden="true" class="dummy-svg">
            <g class="dummy-grid" stroke="#ffffff12" stroke-width="1">
                <line x1="8" y1="28" x2="114" y2="28" stroke-dasharray="2 3"/>
                <line x1="8" y1="76" x2="114" y2="76" stroke-dasharray="2 3"/>
                <line x1="8" y1="114" x2="114" y2="114" stroke-dasharray="2 3"/>
                <line x1="8" y1="168" x2="114" y2="168" stroke-dasharray="2 3"/>
            </g>
            <g class="dummy-zone zone-head" data-zone="head">
                <path d="M51 9 61 9 67 16 66 31 60 39 52 39 46 31 45 16Z"/>
                <path class="zone-visor" d="M48 20 64 20 62 25 50 25Z"/>
                <circle cx="99" cy="24" r="2.5"/><line x1="68" y1="24" x2="97" y2="24"/>
            </g>
            <g class="dummy-zone zone-torso" data-zone="torso">
                <path d="M41 44 71 44 75 58 70 107 42 107 37 58Z"/>
                <circle cx="99" cy="76" r="2.5"/><line x1="75" y1="76" x2="97" y2="76"/>
            </g>
            <g class="dummy-zone zone-arm" data-zone="arm">
                <path d="M27 47 35 45 34 80 30 113 22 111 24 79Z"/>
                <path d="M77 45 85 47 88 79 90 111 82 113 78 80Z"/>
                <circle cx="99" cy="112" r="2.5"/><line x1="90" y1="112" x2="97" y2="112"/>
            </g>
            <g class="dummy-zone zone-leg" data-zone="leg">
                <path d="M42 112 55 112 53 160 51 205 39 205 40 158Z"/>
                <path d="M57 112 70 112 72 158 73 205 61 205 59 160Z"/>
                <circle cx="99" cy="168" r="2.5"/><line x1="73" y1="168" x2="97" y2="168"/>
            </g>
        </svg>
    `;
    return wrap;
}

// Prefer a free slot. With a full kit, show which weapon will be replaced
// before committing, and keep the other slot and vest whenever affordable.
export function replacementSlot(ids, vest, id, free = false) {
    if (ids.includes(id) || validLoadout([...ids, id], vest, free)) return -1;
    return ids.findIndex((_, slot) => validLoadout(ids.map((n, i) => i === slot ? id : n), vest, free));
}

export class ShopUI {
    constructor(onConfirm, onCancel) {
        this.onConfirm = onConfirm;
        this.onCancel = onCancel;
        this.draft = [...DEFAULT_LOADOUT];
        this.vest = 0;
        this.free = false;
        this.locked = false;
        this.roster = [];
        this.cards = [];
        this.showTeammates = false;
        this.rosterSig = '';
        this.inspected = { type: 'weapon', id: DEFAULT_LOADOUT[0] };

        const win = document.querySelector('#shop .buy-window');
        if (win) {
            win.addEventListener('contextmenu', e => e.preventDefault());
        }
        const def = $('shop-default');
        if (def) {
            def.onclick = () => {
                if (this.locked) return;
                uiCue('equip');
                this.draft = [...DEFAULT_LOADOUT];
                this.vest = 0;
                this.inspected = { type: 'weapon', id: this.draft[0] };
                this.render();
            };
        }
        const confirm = $('shop-confirm');
        if (confirm) {
            confirm.onclick = () => {
                if (!this.locked && validLoadout(this.draft, this.vest, this.free))
                    this.onConfirm([...this.draft], this.vest);
            };
        }
        const cancel = $('shop-cancel');
        if (cancel) {
            cancel.onclick = () => this.onCancel();
        }
    }

    setLocked(locked) {
        this.locked = locked;
        const confirm = $('shop-confirm'), def = $('shop-default');
        if (confirm) confirm.disabled = locked || !validLoadout(this.draft, this.vest, this.free);
        if (def) def.disabled = locked;
        for (const id of ['shop-list', 'shop-equipment', 'shop-armor']) {
            const panel = $(id);
            if (panel) panel.inert = locked;
        }
    }

    setRoster(entries = [], showTeammates = false) {
        this.roster = Array.isArray(entries) ? entries : [];
        this.showTeammates = !!showTeammates;
        this.renderTeammates();
    }

    open(ids, inMatch, vest = 0, free = false) {
        this.free = free;
        this.locked = false;
        this.vest = validLoadout(ids, vest, free) ? vest : 0;
        this.draft = validLoadout(ids, 0, free) ? [...ids] : [...DEFAULT_LOADOUT];
        this.inspected = { type: 'weapon', id: this.draft[0] ?? DEFAULT_LOADOUT[0] };
        this.rosterSig = '';
        if ($('shop-context'))
            $('shop-context').textContent = inMatch ? 'Loja de campo' : 'Preparação';
        if ($('shop-note'))
            $('shop-note').textContent = inMatch ? 'Trocas preservam munição e estatísticas.' : 'Até 2 armas + faca gratuita.';
        this.render();
    }

    inspect(item) {
        if (this.inspected.type === item.type && this.inspected.id === item.id && this.inspected.level === item.level)
            return;
        this.inspected = item;
        this.syncInspectedHighlight();
        this.renderInspector();
    }

    syncInspectedHighlight() {
        for (const { button, item } of this.cards) {
            button.classList.toggle('inspected', item.type === this.inspected.type &&
                item.id === this.inspected.id && item.level === this.inspected.level);
        }
    }

    buyWeapon(i) {
        this.inspect({ type: 'weapon', id: i });
        if (this.locked || i === KNIFE) {
            if (this.locked) uiCue('deny');
            return;
        }
        if (this.draft.includes(i)) {
            uiCue('click');
            return;
        }
        const cost = this.draft.reduce((n, k) => n + WEAPONS[k].cost, 0) + this.vest;
        const slot = replacementSlot(this.draft, this.vest, i, this.free);
        const canAppend = this.draft.length < MAX_SLOTS && (this.free || cost + WEAPONS[i].cost <= BUDGET);
        if (!canAppend && slot < 0) {
            uiCue('deny');
            this.pulseBudget();
            return;
        }
        const next = canAppend ? [...this.draft, i] : this.draft.map((n, k) => k === slot ? i : n);
        if (validLoadout(next, this.vest, this.free)) {
            uiCue('equip');
            this.draft = next;
            this.render();
        } else {
            uiCue('deny');
            this.pulseBudget();
        }
    }

    removeWeapon(i) {
        this.inspect({ type: 'weapon', id: i });
        if (this.locked || i === KNIFE) {
            if (this.locked) uiCue('deny');
            return;
        }
        if (!this.draft.includes(i))
            return;
        uiCue('remove');
        this.draft = this.draft.filter(n => n !== i);
        this.render();
    }

    buyShield(level) {
        this.inspect({ type: 'armor', level });
        if (this.locked) {
            uiCue('deny');
            return;
        }
        if (this.vest === level) {
            uiCue('click');
            return;
        }
        const cost = this.draft.reduce((n, k) => n + WEAPONS[k].cost, 0);
        if (!this.free && cost + level > BUDGET) {
            uiCue('deny');
            this.pulseBudget();
            return;
        }
        uiCue(level === 0 ? 'remove' : 'equip');
        this.vest = level;
        this.render();
    }

    removeShield(level) {
        if (level) this.inspect({ type: 'armor', level });
        if (this.locked) {
            uiCue('deny');
            return;
        }
        if (this.vest === 0 || (level && this.vest !== level))
            return;
        uiCue('remove');
        this.vest = 0;
        this.render();
    }

    pulseBudget() {
        const box = document.querySelector('#shop .buy-credit');
        if (!box || document.documentElement.classList.contains('reduced-motion'))
            return;
        box.getAnimations().forEach(a => a.cancel());
        box.animate(
            [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }],
            { duration: 180, easing: 'ease-out' }
        );
    }

    renderTeammates() {
        const panel = $('shop-teammates'), list = $('shop-teammate-list'), body = document.querySelector('#shop .buy-body');
        if (!panel || !list || !body)
            return;
        // The player's own kit is already visible in the strip below.
        const normalized = this.roster.filter(m => !m.self);
        const visible = this.showTeammates && normalized.length > 0;
        panel.hidden = !visible;
        body.dataset.team = String(visible);
        if (!visible) {
            this.rosterSig = 'hidden';
            return;
        }
        const sig = JSON.stringify(normalized.map(({ nick, team, color, kit, vest, offline }) =>
            [nick,team,color,kit,vest,offline]));
        if (sig === this.rosterSig) return;
        this.rosterSig = sig;
        const badge = $('shop-team-badge');
        const red = normalized[0].team === 'red';
        badge.textContent = red ? 'Equipe vermelha' : 'Equipe azul';
        badge.dataset.teamColor = red ? 'red' : 'blue';
        list.replaceChildren();
        for (const ally of normalized) {
            const card = el('article', 'teammate-card' + (ally.offline ? ' is-offline' : ''));
            const avatar = el('div', 'teammate-avatar');
            avatar.style.color = ally.color || (red ? '#ef716d' : '#68b8f0');
            avatar.innerHTML = operatorPrint;

            const name = el('strong', 'ally-name', ally.nick || 'Operador');
            name.title = name.textContent;
            name.translate = false;
            const gear = el('div', 'ally-gear');
            const kit = (Array.isArray(ally.kit) ? ally.kit : DEFAULT_LOADOUT).filter(k => WEAPONS[k] && k !== KNIFE);
            for (const id of kit.length ? kit : [KNIFE]) {
                const image = thumbnail(WEAPONS[id]);
                image.alt = image.title = WEAPONS[id].name;
                gear.append(image);
            }
            card.append(avatar, name, gear, miniShieldBadge(ally.vest || 0));
            list.append(card);
        }
    }

    renderInspector() {
        const box = $('shop-inspector');
        const armor = this.inspected.type === 'armor';
        const item = armor ? SHIELDS[this.inspected.level - 1] : WEAPONS[this.inspected.id];
        const header = el('div', 'spec-title');
        const mode = item.kind === 'knife' ? '' : item.blast ? 'Lançador explosivo' :
            item.kind === 'sniper' ? 'Ferrolho' : item.kind === 'shotgun' ? 'Ação por bomba' :
            item.auto ? 'Automática' : 'Semiautomática';
        header.append(el('small', '', armor ? 'Defesa tática' : item.role + (mode ? ' · ' + mode : '')),
            el('h3', '', item.name));
        const hero = el('div', 'armory-hero');
        hero.append(armor ? shieldThumbnail(item.level) : thumbnail(item));
        const specs = el('div', 'spec-grid');
        function stat(title, value) {
            const pair = el('div', 'spec-pair');
            pair.append(el('small', '', title), el('strong', '', value));
            specs.append(pair);
        }
        if (armor) {
            stat('Vida combinada', (100 + item.hp) + ' HP');
            stat('Mobilidade base', item.mobility);
            const compare = el('div', 'damage-panel');
            compare.append(el('h4', '', 'Integridade + escudo'));
            for (const s of SHIELDS) {
                const row = el('div', 'shield-compare' + (s === item ? ' highlighted' : ''));
                const track = el('div', 'shield-track');
                const bonus = el('b', '', '+' + s.hp);
                bonus.style.width = (100 * s.hp / (100 + armorCap(2))) + '%';
                track.append(el('b', '', '100 HP'), bonus);
                row.append(el('span', '', s.name), track);
                compare.append(row);
            }
            box.replaceChildren(header, hero, specs, compare);
            return;
        }
        const w = item;
        const melee = w.kind === 'knife';
        const decimal = value => String(value).replace('.', document.documentElement.lang === 'en' ? '.' : ',');
        const rate = w.kind === 'lmg' ?
            (1 / cadence(w, 0, false)).toFixed(1) + '–' + Math.round(1 / cadence(w, 0, true)) :
            (1 / w.interval).toFixed(1);
        stat('Cadência', decimal(rate) + '/s');
        stat('Mobilidade', Math.round(w.speed * 100) + '%');
        if (!melee) {
            stat('Munição', w.mag + ' / ' + w.reserve);
            const min = w.reloadPerShell ? decimal((w.reloadStart + w.reloadPerShell + w.reloadEnd).toFixed(2)) + '–' : '';
            stat('Recarga', min + decimal(w.reload.toFixed(2)) + ' s');
            if (w.blast) stat('Raio explosivo', decimal(w.blast.toFixed(2)) + ' m');
            else stat('Penetração', PENETRATION_LABELS[w.penetration]);
        }
        stat('Alcance', decimal(w.range) + ' m');
        if (melee) stat('Dano', String(w.damage));
        const panel = el('div', 'damage-panel');
        if (melee) {
            panel.append(el('p', 'spec-note', 'Sempre disponível no terceiro espaço. Não consome créditos.'));
            box.replaceChildren(header, hero, specs, panel);
            return;
        }
        const info = computeWeaponDamageTable(w);
        const layout = el('div', 'damage-layout');
        const table = el('table', 'damage-table');
        const head = table.createTHead().insertRow();
        head.append(el('th', '', w.blast ? 'Impacto' : 'Parte'));
        for (const band of info.bands) head.append(el('th', '', document.documentElement.lang === 'en' ? band.label.replace(',', '.') : band.label));
        const dummy = w.blast ? null : buildMannequinSvg();
        const body = table.createTBody();
        for (const row of info.rows) {
            const tr = body.insertRow();
            tr.dataset.zone = row.key;
            tr.append(el('th', '', w.blast ? 'Dano' : row.label));
            for (const val of row.values) tr.append(el('td', val >= 100 ? 'lethal' : '', String(val)));
            if (w.blast) break;
            tr.onpointerenter = () => dummy.dataset.activeZone = row.key;
            tr.onpointerleave = () => delete dummy.dataset.activeZone;
        }
        if (!w.blast) layout.append(dummy);
        layout.append(table);
        panel.append(el('h4', '', w.blast ? 'Dano por distância' : 'Dano por região'), layout);
        if (w.pellets) {
            const note = el('small', 'spec-note');
            note.append(el('span', '', 'Salva completa'), ' × ' + w.pellets);
            panel.append(note);
        }
        if (w.blast) panel.append(el('small', 'spec-note', 'Sem multiplicador regional'));
        box.replaceChildren(header, hero, specs, panel);
    }

    // Keep the same focus targets and decoded images across purchases and LAN updates.
    mountCard(parent, id, shield = null) {
        const weapon = shield ? null : WEAPONS[id];
        const fixed = id === KNIFE;
        const item = shield ? { type: 'armor', level: shield.level } : { type: 'weapon', id };
        const button = el('button', 'armory-card' + (shield ? ' shield-card' : fixed ? ' blade-card' : ''));
        button.type = 'button';
        if (shield) button.dataset.inspectShield = String(shield.level);
        else button.dataset.inspectWeapon = String(id);
        const name = el('strong', 'item-name', (shield || weapon).name);
        const price = el('span', 'item-price');
        const badge = el('span', 'item-status');
        const art = shield ? shieldThumbnail(shield.level) : thumbnail(weapon);
        button.append(name, price, art);
        if (!fixed) button.append(badge);
        if (shield) button.append(el('span', 'armor-value', '+' + shield.hp));
        button.onpointerenter = button.onfocus = () => this.inspect(item);
        button.onclick = () => shield ? this.buyShield(shield.level) : this.buyWeapon(id);
        const remove = () => shield ? this.removeShield(shield.level) : this.removeWeapon(id);
        button.oncontextmenu = e => {
            e.preventDefault();
            if (!fixed) remove();
        };
        button.onkeydown = e => {
            if (!fixed && (e.key === 'Delete' || e.key === 'Backspace')) {
                e.preventDefault();
                remove();
            }
        };
        parent.append(button);
        this.cards.push({ button, badge, price, item, shield, id, fixed });
    }

    mountCatalog() {
        for (const id of CATALOG) this.mountCard($('shop-list'), id);
        for (const shield of SHIELDS) this.mountCard($('shop-armor'), null, shield);
        for (let i = 0; i < MAX_SLOTS; i++) {
            const slot = el('div', 'armory-slot');
            const inspect = el('button', 'slot-item');
            const name = el('strong', 'slot-name');
            inspect.append(el('span', 'slot-number', String(i + 1)), name);
            inspect.type = 'button';
            inspect.onfocus = inspect.onclick = () => {
                const id = this.draft[i];
                if (id != null) this.inspect({ type: 'weapon', id });
            };
            const remove = el('button', 'slot-remove', '×');
            remove.type = 'button';
            remove.setAttribute('aria-label', i === 0 ? 'Remover arma primária' : 'Remover arma secundária');
            remove.onclick = () => {
                const id = this.draft[i];
                if (id == null) return;
                this.removeWeapon(id);
                if (remove.hidden) this.cards.find(c => c.id === id)?.button.focus({ preventScroll: true });
            };
            slot.oncontextmenu = e => {
                e.preventDefault();
                if (!remove.hidden) remove.click();
            };
            slot.append(inspect, remove);
            $('shop-equipment').append(slot);
        }
        this.mountCard($('shop-equipment'), KNIFE);
        const clear = el('button', 'slot-remove', '×');
        clear.id = 'clear-shield';
        clear.type = 'button';
        clear.setAttribute('aria-label', 'Remover escudo');
        clear.onclick = () => {
            const level = this.vest;
            this.removeShield(level);
            this.cards.find(c => c.shield?.level === level)?.button.focus({ preventScroll: true });
        };
        $('shop-armor').append(clear);
    }

    render() {
        const cost = this.draft.reduce((sum, id) => sum + WEAPONS[id].cost, 0) + this.vest;
        if (!this.cards.length) this.mountCatalog();
        $('shop-budget').textContent = this.free ? 'Grátis' : (BUDGET - cost) + ' / ' + BUDGET + ' CR';
        const meter = $('shop-credit-meter');
        if (!meter.childElementCount) {
            for (let i = 0; i < BUDGET; i++) meter.append(el('i'));
        }
        meter.hidden = this.free;
        Array.from(meter.children).forEach((tick, i) => tick.classList.toggle('free', i < BUDGET - cost));
        for (const { button, price, badge, id, shield, fixed } of this.cards) {
            const slot = this.draft.indexOf(id);
            const chosen = shield ? this.vest === shield.level : slot >= 0;
            const swap = shield || fixed ? -1 : replacementSlot(this.draft, this.vest, id, this.free);
            const denied = !this.free && !chosen && !fixed && (shield ?
                cost - this.vest + shield.cost > BUDGET : swap < 0 && cost + WEAPONS[id].cost > BUDGET);
            button.classList.toggle('chosen', chosen);
            button.classList.toggle('denied', denied);
            button.setAttribute('aria-disabled', String(denied));
            if (!fixed) button.setAttribute('aria-pressed', String(chosen));
            price.textContent = fixed ? String(KNIFE_KEY) : this.free ? 'Grátis' : (shield || WEAPONS[id]).cost + ' CR';
            if (!fixed) badge.textContent = denied ? 'Sem CR' : chosen ?
                (shield ? 'Equipado' : '✓ ' + (slot + 1)) : swap >= 0 ? 'Troca ' + (swap + 1) : '';
        }
        const clear = $('clear-shield');
        clear.hidden = !this.vest;
        clear.dataset.level = String(this.vest);
        const slots = $('shop-equipment').querySelectorAll('.armory-slot');
        slots.forEach((slot, i) => {
            const w = WEAPONS[this.draft[i]];
            slot.classList.toggle('empty', !w);
            slot.querySelector('.slot-item').disabled = !w;
            slot.querySelector('.slot-name').textContent = w?.name || (!i ? 'Escolha uma arma' : 'Espaço livre');
            slot.querySelector('.slot-remove').hidden = !w;
        });
        this.syncInspectedHighlight();
        this.renderInspector();
        this.renderTeammates();
        this.setLocked(this.locked);
    }
}
