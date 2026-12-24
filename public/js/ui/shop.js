import { uiCue } from '../audio/cues.js';
import { PENETRATION_LABELS, WEAPONS, KNIFE, BUDGET, DEFAULT_LOADOUT, validLoadout, MAX_SLOTS, KNIFE_KEY } from '../weapons/config.js';
import { operatorPrint } from './match-picker.js';

const $ = id => document.getElementById(id);
const ns = 'http://www.w3.org/2000/svg';

// Categorized columns mirroring competitive tactical FPS buy menus (Short Range, Rifles & Blade, Precision & Heavy).
const CATALOG_COLUMNS = Object.freeze([
    { title: 'CURTO ALCANCE', sub: 'PISTOLA · SMG · ESCOPETA', ids: [1, 0, 5] },
    { title: 'FUZIS & LÂMINA', sub: 'ASSALTO · ENERGIA · FACA', ids: [8, 6, 7] },
    { title: 'PRECISÃO & APOIO', sub: 'LMG · SNIPER · BAZUCA', ids: [3, 2, 4] }
]);

const SHIELDS = Object.freeze([
    {
        level: 1,
        cost: 1,
        hp: 25,
        name: 'ESCUDO LEVE',
        short: 'LEVE +25',
        role: 'Colete balístico tático',
        description: 'Placa frontal Vanguarda de resposta rápida. Absorve até 25 de dano antes da integridade vital sem penalizar deslocamento.',
        mobility: '100%'
    },
    {
        level: 2,
        cost: 2,
        hp: 50,
        name: 'ESCUDO PESADO',
        short: 'PESADO +50',
        role: 'Carapaça reforçada Vanguarda',
        description: 'Blindagem completa de peito e ombros para confrontos diretos. Eleva a sobrevida total para 150 pontos combinados.',
        mobility: '97%'
    }
]);

const BODY_ZONES = Object.freeze([
    { key: 'head', label: 'Cabeça', mult: 2.5 },
    { key: 'torso', label: 'Tronco', mult: 1.0 },
    { key: 'arm', label: 'Braços', mult: 0.75 },
    { key: 'leg', label: 'Pernas', mult: 0.75 }
]);

// Tactical vector silhouettes for the inventory, squad cards, and right-hand inspector.
function thumbnail(w) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 220 88');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('weapon-svg');
    const shape = (d, c, op) => {
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', d);
        p.setAttribute('fill', c);
        if (op) p.setAttribute('fill-opacity', op);
        svg.append(p);
    };
    const metal = '#b4c1cb', dark = '#4c5a67', light = '#dde6ed', accent = '#e99948';
    if (w.kind === 'knife') {
        shape('M25 49H89L102 43L176 12L204 17L150 54L98 60H25Z', light);
        shape('M102 43L176 12L192 15L124 47Z', metal);
        shape('M25 46H92V64H25Q16 55 25 46Z', dark);
        shape('M90 39H99V69H90Z', accent);
        return svg;
    }
    if (w.kind === 'pistol') {
        shape('M56 22H164L181 31V43H99L87 79H58L66 43H56Z', metal);
        shape('M60 43H99L87 79H58Z', dark);
        shape('M63 25H163V30H63Z', light);
        shape('M138 33H160V37H138Z', accent);
        shape('M99 45H123V59H95V54H117V45Z', dark);
        return svg;
    }
    if (w.kind === 'launcher') {
        shape('M28 20H178L195 29V49L178 57H28Z', metal);
        shape('M20 17H38V60H20ZM177 16H198V62H177Z', dark);
        shape('M77 52H100L87 78H67Z', dark);
        shape('M48 26H161V31H48Z', accent);
        shape('M52 36H156V40H52Z', light, '0.45');
        return svg;
    }
    if (w.kind === 'smg') {
        shape('M9 28H49L62 23H153L165 35H189V44H163L151 52H55L44 62H9V53H34V37H9Z', metal);
        shape('M54 52H73L62 81H42ZM103 51H123L131 81H110Z', dark);
        shape('M65 20H150V25H65Z', light);
        shape('M127 33H151V38H127Z', accent);
        shape('M169 34H190V46H169Z', dark);
        return svg;
    }
    if (w.kind === 'sniper') {
        shape('M8 34H51L69 29H128L140 39H204V45H137L122 53H67L49 63H8Z', metal);
        shape('M8 34H49V63H8ZM66 52H85L73 79H55ZM101 52H120V67H99Z', dark);
        shape('M73 14H134V25H73ZM62 11H80V28H62ZM132 9H149V29H132ZM82 25H89V30H82ZM124 25H131V30H124Z', dark);
        shape('M145 39H204V43H145Z', light);
        shape('M86 17H121V20H86Z', accent);
        return svg;
    }
    if (w.kind === 'shotgun') {
        shape('M8 31H49L68 25H133L145 34H211V42H136L127 51H65L48 62H8Z', metal);
        shape('M8 31H49V62H8ZM66 51H84L75 78H56ZM120 43H173V57H120Z', dark);
        shape('M144 35H211V39H144Z', light);
        shape('M124 46H170V50H124Z', accent);
        return svg;
    }
    if (w.id === 'laser') {
        shape('M8 30H52L68 23H149L164 32H204V45H151L137 54H65L48 63H8Z', dark);
        shape('M68 23H149L160 30H68Z', metal);
        shape('M71 31H154V39H71Z', '#5adbe8');
        shape('M98 53H126V75H98Z', '#5adbe8');
        shape('M69 52H89L78 77H58Z', metal);
        return svg;
    }
    if (w.kind === 'rifle') {
        shape('M8 30H55L68 23H141L151 32H183L198 38H214V44H145L133 52H60L48 64H8Z', metal);
        shape('M8 30H48V64H8ZM136 29H180V48H136ZM72 52H90L80 76H63Z', '#b57b4c');
        shape('M72 26H134V30H72Z', light);
        shape('M99 51H119Q120 66 138 78L125 86Q102 71 99 51Z', dark);
        return svg;
    }
    if (w.kind === 'lmg') {
        shape('M7 27H48L58 23H137L153 32H190V42H211V48H150L139 57H61L46 65H7Z', metal);
        shape('M7 27H48V65H7ZM62 56H81L71 80H53Z', dark);
        shape('M88 49H139V84H88Z', dark);
        shape('M88 49H139V56H88Z', light);
        shape('M61 19H135V24H61ZM105 34H134V39H105Z', accent);
        shape('M190 37H211V51H190Z', dark);
        return svg;
    }
    return svg;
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
        const bands = [{ label: '0–1,8m', dist: 1 }];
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
        <svg viewBox="0 0 116 212" aria-hidden="true" class="dummy-svg">
            <g class="dummy-grid" stroke="#ffffff12" stroke-width="1">
                <line x1="8" y1="30" x2="114" y2="30" stroke-dasharray="2 3"/>
                <line x1="8" y1="78" x2="114" y2="78" stroke-dasharray="2 3"/>
                <line x1="8" y1="118" x2="114" y2="118" stroke-dasharray="2 3"/>
                <line x1="8" y1="168" x2="114" y2="168" stroke-dasharray="2 3"/>
            </g>
            <g class="dummy-zone zone-head" data-zone="head">
                <path d="M52 10 64 10 71 18 70 34 63 42 53 42 46 34 45 18Z"/>
                <path class="zone-visor" d="M49 22 67 22 65 28 51 28Z"/>
                <circle cx="98" cy="26" r="2.6"/><line x1="72" y1="26" x2="96" y2="26"/>
            </g>
            <g class="dummy-zone zone-torso" data-zone="torso">
                <path d="M40 47 76 47 81 62 75 112 41 112 35 62Z"/>
                <circle cx="98" cy="78" r="2.6"/><line x1="80" y1="78" x2="96" y2="78"/>
            </g>
            <g class="dummy-zone zone-arm" data-zone="arm">
                <path d="M24 50 34 48 33 84 29 116 19 114 21 82Z"/>
                <path d="M82 48 92 50 95 82 97 114 87 116 83 84Z"/>
                <circle cx="98" cy="115" r="2.6"/><line x1="94" y1="115" x2="98" y2="115"/>
            </g>
            <g class="dummy-zone zone-leg" data-zone="leg">
                <path d="M41 117 56 117 54 162 52 200 38 200 39 160Z"/>
                <path d="M60 117 75 117 77 160 78 200 64 200 62 162Z"/>
                <circle cx="98" cy="168" r="2.6"/><line x1="78" y1="168" x2="96" y2="168"/>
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
            $('shop-context').textContent = inMatch ? 'PARTIDA / LOJA DE CAMPO' : 'PREPARAÇÃO / ARSENAL';
        if ($('shop-note'))
            $('shop-note').textContent = inMatch ? 'Treino pausado. Trocas preservam munição, reservas e estatísticas.' : 'Monte seu equipamento antes de entrar na arena.';
        this.render();
    }

    inspect(item) {
        if (this.inspected.type === item.type && this.inspected.id === item.id && this.inspected.level === item.level)
            return;
        this.inspected = item;
        this.syncInspectedHighlight();
        this.renderInspector(true);
    }

    syncInspectedHighlight() {
        for (const card of document.querySelectorAll('#shop [data-inspect-weapon]')) {
            const active = this.inspected.type === 'weapon' && Number(card.dataset.inspectWeapon) === this.inspected.id;
            card.classList.toggle('inspected', active);
        }
        for (const card of document.querySelectorAll('#shop [data-inspect-shield]')) {
            const active = this.inspected.type === 'armor' && Number(card.dataset.inspectShield) === this.inspected.level;
            card.classList.toggle('inspected', active);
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
        const visible = this.showTeammates && this.roster.length > 0;
        panel.hidden = !visible;
        body.dataset.team = String(visible);
        if (!visible) {
            this.rosterSig = 'hidden';
            return;
        }
        const normalized = this.roster.map(m => ({
            nick: m.nick || 'Operador',
            team: m.team || 'blue',
            color: m.color || (m.team === 'red' ? '#ef716d' : '#68b8f0'),
            kit: m.self ? [...this.draft] : (Array.isArray(m.kit) ? m.kit : [...DEFAULT_LOADOUT]),
            vest: m.self ? this.vest : (m.vest ?? 0),
            self: !!m.self,
            bot: !!m.bot,
            offline: !!m.offline
        }));
        const sig = JSON.stringify([normalized, this.free]);
        if (sig === this.rosterSig)
            return;
        this.rosterSig = sig;
        const badge = $('shop-team-badge');
        if (badge) {
            const team = normalized[0]?.team || 'blue';
            badge.textContent = team === 'red' ? 'EQUIPE VERMELHA' : 'EQUIPE AZUL';
            badge.dataset.teamColor = team;
        }
        list.replaceChildren();
        for (const ally of normalized) {
            const card = el('article', 'teammate-card' + (ally.self ? ' is-self' : '') + (ally.offline ? ' is-offline' : ''));
            card.style.setProperty('--ally-color', ally.color);

            const avatar = el('div', 'teammate-avatar');
            avatar.style.color = ally.color;
            avatar.innerHTML = operatorPrint;

            const info = el('div', 'teammate-info');
            const top = el('div', 'teammate-head');
            const nameWrap = el('div', 'teammate-name-wrap');
            nameWrap.append(el('strong', 'teammate-name', ally.nick));
            if (ally.self) nameWrap.append(el('small', 'ally-tag self-tag', 'VOCÊ'));
            else if (ally.bot) nameWrap.append(el('small', 'ally-tag', 'BOT'));
            top.append(nameWrap, miniShieldBadge(ally.vest));

            const gear = el('div', 'teammate-weapons');
            const weaponIds = ally.kit.filter(k => WEAPONS[k] && k !== KNIFE);
            if (weaponIds.length) {
                for (const wid of weaponIds) {
                    const w = WEAPONS[wid];
                    const chip = el('span', 'ally-weapon-chip');
                    chip.append(thumbnail(w), el('b', '', w.short || w.name));
                    gear.append(chip);
                }
            } else {
                const chip = el('span', 'ally-weapon-chip knife-only');
                chip.append(thumbnail(WEAPONS[KNIFE]), el('b', '', WEAPONS[KNIFE].name));
                gear.append(chip);
            }

            info.append(top, gear);
            card.append(avatar, info);
            list.append(card);
        }
    }

    renderInspector(animate = false) {
        const box = $('shop-inspector');
        if (!box)
            return;
        box.replaceChildren();

        if (this.inspected.type === 'armor') {
            const shield = SHIELDS.find(s => s.level === this.inspected.level) || SHIELDS[0];
            const equipped = this.vest === shield.level;
            const head = el('div', 'inspector-head');
            const tags = el('div', 'inspector-tags');
            tags.append(
                el('span', 'inspector-pill', 'DEFESA TÁTICA'),
                el('span', 'inspector-cost', this.free ? 'GRÁTIS' : `${shield.cost} CR`)
            );
            if (equipped) tags.append(el('span', 'inspector-pill equipped', 'EQUIPADO'));
            head.append(tags, el('h3', 'inspector-title', shield.name), el('p', 'inspector-desc', shield.description));

            const stage = el('div', 'inspector-stage shield-stage');
            stage.append(shieldThumbnail(shield.level));

            const stats = el('div', 'inspector-stats');
            for (const [k, v] of [
                ['ABSORÇÃO', `+${shield.hp} ESCUDO`],
                ['VIDA COMBINADA', `${100 + shield.hp} TOTAL`],
                ['MOBILIDADE BASE', shield.mobility],
                ['CUSTO', this.free ? 'GRÁTIS' : `${shield.cost} CR`]
            ]) {
                const cell = el('div', 'inspector-stat');
                cell.append(el('small', '', k), el('strong', '', v));
                stats.append(cell);
            }

            const vitals = el('div', 'shield-breakdown');
            vitals.append(
                el('div', 'buy-col-head', ''),
                el('div', 'shield-bar-wrap')
            );
            vitals.firstChild.innerHTML = '<span>INTEGRIDADE + ESCUDO</span><small>SOBREVIDA EM COMBATE</small>';
            const bar = vitals.lastChild;
            bar.innerHTML = `
                <div class="vital-preview-track">
                    <i class="vp-hp" style="width:${Math.round(100 / 150 * 100)}%"><b>100 HP</b></i>
                    <i class="vp-armor" style="width:${Math.round(shield.hp / 150 * 100)}%"><b>+${shield.hp}</b></i>
                </div>
                <small class="inspector-footnote">Clique esquerdo equipa o escudo · Clique direito remove a proteção atual.</small>
            `;
            box.append(head, stage, stats, vitals);
        } else {
            const wid = this.inspected.id ?? DEFAULT_LOADOUT[0];
            const w = WEAPONS[wid] || WEAPONS[0];
            const equipped = wid === KNIFE || this.draft.includes(wid);
            const fireMode = w.kind === 'knife' ? 'CORPO A CORPO' : w.blast ? 'LANÇADOR EXPLOSIVO' : w.kind === 'sniper' ? 'FERROLHO · LUNETA' : w.kind === 'shotgun' ? 'AÇÃO POR BOMBA' : w.auto ? 'AUTOMÁTICA' : 'SEMIAUTOMÁTICA';

            const head = el('div', 'inspector-head');
            const tags = el('div', 'inspector-tags');
            tags.append(
                el('span', 'inspector-pill', fireMode),
                el('span', 'inspector-cost', wid === KNIFE ? 'FIXA' : this.free ? 'GRÁTIS' : `${w.cost} CR`)
            );
            if (equipped) tags.append(el('span', 'inspector-pill equipped', wid === KNIFE ? 'SEMPRE ATIVA' : 'EQUIPADA'));
            head.append(tags, el('h3', 'inspector-title', w.name), el('p', 'inspector-desc', w.description));

            const stage = el('div', 'inspector-stage');
            stage.append(thumbnail(w));

            const cadence = `${(1 / w.interval).toFixed(1).replace('.', ',')}/s`;
            const reloadText = w.kind === 'knife' ? '—' : w.reloadPerShell ? `${(w.reloadStart + w.reloadPerShell + w.reloadEnd).toFixed(2).replace('.', ',')}–${w.reload.toFixed(2).replace('.', ',')} s` : `${w.reload.toFixed(2).replace('.', ',')} s`;
            const ammoText = w.kind === 'knife' ? 'ILIMITADA' : `${w.mag} / ${w.reserve}`;
            const penLabel = w.blast ? `${w.blast.toFixed(2).replace('.', ',')} m` : PENETRATION_LABELS[w.penetration];
            const penTitle = w.blast ? 'RAIO EXPLOSIVO' : 'PENETRAÇÃO';

            const stats = el('div', 'inspector-stats');
            for (const [label, value, ratio] of [
                ['CADÊNCIA', cadence, Math.min(1, (1 / w.interval) / 11)],
                ['MOBILIDADE', `${Math.round(w.speed * 100)}%`, Math.min(1, w.speed / 1.18)],
                ['MUNIÇÃO', ammoText, w.kind === 'knife' ? 1 : Math.min(1, w.mag / 100)],
                ['RECARGA', reloadText, w.kind === 'knife' ? 1 : Math.max(0.15, 1 - w.reload / 5)],
                [penTitle, penLabel, w.blast ? 0.92 : ({ none: 0.12, low: 0.38, medium: 0.68, high: 1 }[w.penetration] || 0.2)],
                ['ALCANCE', `${String(w.range).replace('.', ',')} m`, Math.min(1, w.range / 100)]
            ]) {
                const cell = el('div', 'inspector-stat');
                const meter = el('i', 'stat-bar');
                meter.style.setProperty('--fill', `${Math.round(ratio * 100)}%`);
                cell.append(el('small', '', label), el('strong', '', value), meter);
                stats.append(cell);
            }

            const dmgInfo = computeWeaponDamageTable(w);
            const dmgPanel = el('div', 'damage-panel');
            const dmgHead = el('div', 'buy-col-head');
            dmgHead.append(el('span', '', 'DANO POR REGIÃO'), el('small', '', dmgInfo.bands.length > 1 ? 'DISTÂNCIA' : 'ALCANCE'));

            const dmgLayout = el('div', 'damage-layout');
            const dummy = buildMannequinSvg();
            const table = el('table', 'damage-table');
            const thead = document.createElement('thead');
            const htr = document.createElement('tr');
            htr.append(el('th', '', 'PARTE'));
            for (const band of dmgInfo.bands)
                htr.append(el('th', '', band.label));
            thead.append(htr);

            const tbody = document.createElement('tbody');
            for (const row of dmgInfo.rows) {
                const tr = document.createElement('tr');
                tr.dataset.zone = row.key;
                tr.append(el('td', 'zone-name', row.label));
                for (const val of row.values) {
                    const td = el('td', 'zone-val' + (val >= 100 ? ' lethal' : ''), String(val));
                    tr.append(td);
                }
                tr.onpointerenter = () => dummy.dataset.activeZone = row.key;
                tr.onpointerleave = () => delete dummy.dataset.activeZone;
                tbody.append(tr);
            }
            table.append(thead, tbody);
            dmgLayout.append(dummy, table);
            dmgPanel.append(dmgHead, dmgLayout, el('small', 'inspector-footnote', dmgInfo.note));

            box.append(head, stage, stats, dmgPanel);
        }

        if (animate && !document.documentElement.classList.contains('reduced-motion') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            box.getAnimations().forEach(a => a.cancel());
            box.animate([{ opacity: 0.72, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 150, easing: 'cubic-bezier(.22,1,.36,1)' });
        }
    }

    render() {
        const cost = this.draft.reduce((n, i) => n + WEAPONS[i].cost, 0) + this.vest;
        const emptyDraft = this.draft.length === 0;
        $('shop-budget').textContent = this.free ? 'GRÁTIS' : `${BUDGET - cost} / ${BUDGET} CR`;
        const meter = $('shop-credit-meter');
        meter.replaceChildren();
        for (let i = 0; !this.free && i < BUDGET; i++)
            meter.append(el('i', i < BUDGET - cost ? 'free' : 'spent'));

        const list = $('shop-list');
        list.replaceChildren();
        for (const col of CATALOG_COLUMNS) {
            const colEl = el('div', 'buy-category-col');
            const head = el('div', 'buy-col-head');
            head.append(el('span', '', col.title), el('small', '', col.sub));
            colEl.append(head);

            const stack = el('div', 'buy-col-cards');
            for (const i of col.ids) {
                const w = WEAPONS[i];
                const isKnife = i === KNIFE;
                const chosen = isKnife || this.draft.includes(i);
                const slotIdx = this.draft.indexOf(i);
                const repSlot = isKnife ? -1 : replacementSlot(this.draft, this.vest, i, this.free);
                const canAppend = !isKnife && this.draft.length < MAX_SLOTS && (this.free || cost + w.cost <= BUDGET);
                const denied = !chosen && !canAppend && repSlot < 0;

                const b = el('button', 'shop-card' + (chosen ? ' chosen' : '') + (isKnife ? ' permanent-card' : ''));
                b.type = 'button';
                b.dataset.inspectWeapon = String(i);
                b.setAttribute('aria-disabled', String(denied));
                b.classList.toggle('denied', denied);
                b.setAttribute('aria-pressed', String(chosen));

                const cardTop = el('div', 'weapon-card-head');
                const priceText = isKnife ? 'SEMPRE ATIVA' : this.free ? 'GRÁTIS' : `¤ ${w.cost} CR`;
                cardTop.append(
                    el('small', 'shop-price', priceText),
                    el('small', 'weapon-slot-badge', isKnife ? `TECLA ${KNIFE_KEY}` : chosen ? `SLOT ${slotIdx + 1}` : denied ? 'SEM CR' : repSlot >= 0 ? `TROCA ${repSlot + 1}` : '')
                );

                const artWrap = el('div', 'shop-card-art');
                artWrap.append(thumbnail(w));

                const cardFoot = el('div', 'weapon-card-foot');
                cardFoot.append(
                    el('strong', 'shop-name', w.name),
                    el('small', 'weapon-role', w.role)
                );

                b.append(cardTop, artWrap, cardFoot);
                b.onpointerenter = () => this.inspect({ type: 'weapon', id: i });
                b.onfocus = () => this.inspect({ type: 'weapon', id: i });
                b.onclick = () => this.buyWeapon(i);
                b.oncontextmenu = e => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.removeWeapon(i);
                };
                b.onkeydown = e => {
                    if ((e.key === 'Delete' || e.key === 'Backspace') && chosen && !isKnife) {
                        e.preventDefault();
                        this.removeWeapon(i);
                    }
                };
                stack.append(b);
            }
            colEl.append(stack);
            list.append(colEl);
        }

        const armorPanel = $('shop-armor');
        if (armorPanel) {
            armorPanel.replaceChildren();
            for (const s of SHIELDS) {
                const chosen = this.vest === s.level;
                const denied = !chosen && !this.free && cost - this.vest + s.cost > BUDGET;
                const b = el('button', 'shop-card shield-card' + (chosen ? ' chosen' : ''));
                b.type = 'button';
                b.dataset.inspectShield = String(s.level);
                b.setAttribute('aria-disabled', String(denied));
                b.classList.toggle('denied', denied);
                b.setAttribute('aria-pressed', String(chosen));

                const top = el('div', 'weapon-card-head');
                top.append(
                    el('small', 'shop-price', this.free ? 'GRÁTIS' : `¤ ${s.cost} CR`),
                    el('small', 'weapon-slot-badge', chosen ? 'ATIVO' : `+${s.hp} HP`)
                );
                const art = el('div', 'shop-card-art');
                art.append(shieldThumbnail(s.level));
                const foot = el('div', 'weapon-card-foot');
                foot.append(el('strong', 'shop-name', s.name), el('small', 'weapon-role', `+${s.hp} Pontos de escudo`));

                b.append(top, art, foot);
                b.onpointerenter = () => this.inspect({ type: 'armor', level: s.level });
                b.onfocus = () => this.inspect({ type: 'armor', level: s.level });
                b.onclick = () => this.buyShield(s.level);
                b.oncontextmenu = e => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.removeShield(s.level);
                };
                b.onkeydown = e => {
                    if ((e.key === 'Delete' || e.key === 'Backspace') && chosen) {
                        e.preventDefault();
                        this.removeShield(s.level);
                    }
                };
                armorPanel.append(b);
            }

            const status = el('div', 'shield-status-pill' + (this.vest > 0 ? ' active' : ''));
            status.append(
                miniShieldBadge(this.vest),
                el('span', '', this.vest === 2 ? 'Escudo Pesado equipado' : this.vest === 1 ? 'Escudo Leve equipado' : 'Sem escudo equipado')
            );
            if (this.vest > 0) {
                const clearBtn = el('button', 'slot-remove', '×');
                clearBtn.type = 'button';
                clearBtn.setAttribute('aria-label', 'Remover escudo');
                clearBtn.onclick = () => this.removeShield(this.vest);
                status.append(clearBtn);
            }
            status.oncontextmenu = e => {
                e.preventDefault();
                e.stopPropagation();
                if (this.vest > 0) this.removeShield(this.vest);
            };
            armorPanel.append(status);
        }

        const slots = $('shop-equipment');
        if (slots) {
            slots.replaceChildren();
            for (let i = 0; i <= MAX_SLOTS; i++) {
                const permanent = i === MAX_SLOTS, id = permanent ? KNIFE : this.draft[i];
                const row = el('div', 'shop-slot' + (permanent ? ' permanent' : '') + (id == null ? ' empty' : ''));
                const top = el('div', 'slot-head');
                top.append(
                    el('small', '', permanent ? `${KNIFE_KEY} · CORPO A CORPO` : `${i + 1} · ARMA ${i === 0 ? 'PRIMÁRIA' : 'SECUNDÁRIA'}`),
                    el('small', 'slot-cost', id == null ? 'LIVRE' : permanent ? 'FIXA' : this.free ? 'GRÁTIS' : `${WEAPONS[id].cost} CR`)
                );
                row.append(top);

                if (id != null) {
                    const main = el('div', 'slot-main');
                    main.append(thumbnail(WEAPONS[id]), el('strong', '', WEAPONS[id].name));
                    if (!permanent) {
                        const remove = el('button', 'slot-remove', '×');
                        remove.type = 'button';
                        remove.title = 'Remover arma (Botão direito)';
                        remove.setAttribute('aria-label', `Remover ${WEAPONS[id].name}`);
                        remove.onclick = e => {
                            e.stopPropagation();
                            this.removeWeapon(id);
                        };
                        main.append(remove);
                        row.oncontextmenu = e => {
                            e.preventDefault();
                            e.stopPropagation();
                            this.removeWeapon(id);
                        };
                    }
                    row.onclick = () => this.inspect({ type: 'weapon', id });
                    row.append(main);
                } else {
                    row.append(el('p', 'slot-empty-label', emptyDraft && i === 0 ? 'Escolha ao menos 1 arma' : 'Clique esquerdo para equipar'));
                }
                slots.append(row);
            }
        }

        this.syncInspectedHighlight();
        this.renderInspector(false);
        this.renderTeammates();
        this.setLocked(this.locked);
    }
}
