import { uiCue } from '../audio/cues.js';
import { PENETRATION_LABELS, WEAPONS, KNIFE, BUDGET, DEFAULT_LOADOUT, validLoadout, MAX_SLOTS, KNIFE_KEY } from '../weapons/config.js';
const $ = id => document.getElementById(id);
const ns = 'http://www.w3.org/2000/svg';
// Small fictional inventory silhouettes. They are not external images or gameplay geometry.
function thumbnail(w) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 220 88');
    svg.setAttribute('aria-hidden', 'true');
    const shape = (d, c) => {
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', d);
        p.setAttribute('fill', c);
        svg.append(p);
    };
    const metal = '#a1aeaa', dark = '#52615f', light = '#d1d8d0', accent = '#b8cc76';
    if (w.kind === 'knife') {
        shape('M25 49H89L102 43L176 12L204 17L150 54L98 60H25Z', metal);
        shape('M25 46H92V64H25Q16 55 25 46Z', dark);
        shape('M90 40H99V69H90Z', light);
        return svg;
    }
    if (w.kind === 'pistol') {
        shape('M56 22H164L181 31V43H99L87 79H58L66 43H56Z', metal);
        shape('M60 43H99L87 79H58Z', dark);
        shape('M63 26H163V31H63Z', light);
        shape('M99 45H123V59H95V54H117V45Z', dark);
        return svg;
    }
    if (w.kind === 'launcher') {
        shape('M28 20H178L195 29V49L178 57H28Z', metal);
        shape('M20 17H38V60H20ZM177 16H198V62H177Z', dark);
        shape('M77 52H100L87 78H67Z', dark);
        shape('M48 26H161V31H48Z', accent);
        return svg;
    }
    if (w.kind === 'smg') {
        shape('M9 28H49L62 23H153L165 35H189V44H163L151 52H55L44 62H9V53H34V37H9Z', metal);
        shape('M54 52H73L62 81H42ZM103 51H123L131 81H110Z', dark);
        shape('M65 20H150V25H65Z', light);
        shape('M129 33H151V39H129Z', accent);
        shape('M169 34H190V46H169Z', dark);
        return svg;
    }
    if (w.kind === 'sniper') {
        shape('M8 34H51L69 29H128L140 39H204V45H137L122 53H67L49 63H8Z', metal);
        shape('M8 34H49V63H8ZM66 52H85L73 79H55ZM101 52H120V67H99Z', dark);
        shape('M73 14H134V25H73ZM62 11H80V28H62ZM132 9H149V29H132ZM82 25H89V30H82ZM124 25H131V30H124Z', dark);
        shape('M145 39H204V43H145Z', light);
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
        shape('M71 29H152V39H71Z', '#5adbe8');
        shape('M98 53H126V75H98Z', '#5adbe8');
        shape('M69 52H89L78 77H58Z', metal);
        return svg;
    }
    if (w.kind === 'rifle') {
        shape('M8 30H55L68 23H141L151 32H183L198 38H214V44H145L133 52H60L48 64H8Z', metal);
        shape('M8 30H48V64H8ZM136 29H180V48H136ZM72 52H90L80 76H63Z', '#986c48');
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
function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls)
        n.className = cls;
    if (text != null)
        n.textContent = text;
    return n;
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
        $('shop-default').onclick = () => {
            this.draft = [...DEFAULT_LOADOUT];
            this.vest = 0;
            this.render();
        };
        $('shop-confirm').onclick = () => {
            if (!this.locked && validLoadout(this.draft, this.vest, this.free))
                this.onConfirm([...this.draft], this.vest);
        };
        $('shop-cancel').onclick = () => this.onCancel();
    }
    setLocked(locked) {
        this.locked = locked;
        $('shop-confirm').disabled = locked || !validLoadout(this.draft, this.vest, this.free);
        $('shop-default').disabled = locked;
        for (const id of ['shop-list', 'shop-equipment', 'shop-armor']) {
            const panel = $(id);
            if (panel) panel.inert = locked;
        }
    }
    open(ids, inMatch, vest = 0, free = false) {
        this.free = free;
        this.locked = false;
        this.vest = validLoadout(ids, vest, free) ? vest : 0;
        this.draft = validLoadout(ids, 0, free) ? [...ids] : [...DEFAULT_LOADOUT];
        $('shop-context').textContent = inMatch ? 'PARTIDA / LOJA DE CAMPO' : 'PREPARAÇÃO / ARSENAL';
        $('shop-note').textContent = inMatch ? 'Treino pausado. Trocas preservam munição, reservas e estatísticas.' : 'Monte seu equipamento antes de entrar na arena.';
        this.render();
    }
    render() {
        const cost = this.draft.reduce((n, i) => n + WEAPONS[i].cost, 0) + this.vest;
        $('shop-budget').textContent = this.free ? 'GRÁTIS' : `${BUDGET - cost} / ${BUDGET} CR`;
        const meter = $('shop-credit-meter');
        meter.replaceChildren();
        for (let i = 0; !this.free && i < BUDGET; i++)
            meter.append(el('i', i < BUDGET - cost ? 'free' : 'spent'));
        const list = $('shop-list');
        list.replaceChildren();
        for (let i = 0; i < WEAPONS.length; i++) {
            if (i === KNIFE)
                continue;
            const w = WEAPONS[i], chosen = this.draft.includes(i), b = el('button', 'shop-card' + (chosen ? ' chosen' : ''));
            b.type = 'button';
            const slot = replacementSlot(this.draft, this.vest, i, this.free);
            const denied = !chosen && slot < 0 && (this.draft.length >= MAX_SLOTS || !this.free && cost + w.cost > BUDGET);
            b.setAttribute('aria-disabled', String(denied));
            b.classList.toggle('denied', denied);
            b.setAttribute('aria-pressed', String(chosen));
            const head = el('div', 'weapon-card-head');
            head.append(el('small', 'weapon-role', w.blast ? w.role + ' · SEM PEN.' : w.role), el('small', 'shop-price', this.free ? 'GRÁTIS' : `${w.cost} CR`));
            const stat = el('div', 'weapon-card-stats');
            for (const [label, value] of [['DANO', w.pellets ? `${w.damage} × ${w.pellets}` : w.damage], ['PENTE', w.mag], ['RECARGA', w.reloadPerShell ? `${(w.reloadStart + w.reloadPerShell + w.reloadEnd).toFixed(2)}–${w.reload.toFixed(2)} s` : `${w.reload.toFixed(2)} s`], ['MOBILIDADE', `${Math.round(w.speed * 100)}%`], ['RESERVA', w.reserve], ...(w.blast ? [['RAIO', `${w.blast.toFixed(3).replace('.', ',')} m`]] : [['PENETRAÇÃO', PENETRATION_LABELS[w.penetration]]])]) {
                const cell = el('span', 'weapon-stat');
                cell.append(el('small', '', label), el('b', '', value));
                stat.append(cell);
            }
            b.append(head, thumbnail(w), el('strong', 'shop-name', w.name), el('span', 'weapon-description', w.description), stat, el('small', 'shop-action', chosen ? 'EQUIPADA · REMOVER' : denied ? 'CRÉDITOS INSUFICIENTES' : slot >= 0 ? 'SUBSTITUIR ' + (slot + 1) : 'EQUIPAR'));
            b.onclick = () => {
                if (denied) {
                    uiCue('deny');
                    return;
                }
                const next = chosen ? this.draft.filter(n => n !== i) :
                    slot >= 0 ? this.draft.map((n, k) => k === slot ? i : n) : [...this.draft, i];
                if (!next.length || validLoadout(next, this.vest, this.free)) {
                    uiCue(chosen ? 'remove' : 'equip');
                    this.draft = next;
                    this.render();
                }
            };
            list.append(b);
        }
        const slots = $('shop-equipment');
        slots.replaceChildren();
        for (let i = 0; i <= MAX_SLOTS; i++) {
            const permanent = i === MAX_SLOTS, id = permanent ? KNIFE : this.draft[i], row = el('div', 'shop-slot' + (permanent ? ' permanent' : ''));
            row.append(el('small', '', permanent ? `${KNIFE_KEY} / PERMANENTE` : `${i + 1} / ARMA`));
            if (id != null) {
                row.append(thumbnail(WEAPONS[id]), el('strong', '', WEAPONS[id].name), el('small', '', permanent ? 'GRÁTIS · +18% MOBILIDADE' : this.free ? 'GRÁTIS' : `${WEAPONS[id].cost} CR`));
                if (!permanent) {
                    const remove = el('button', 'slot-remove', 'REMOVER');
                    remove.type = 'button';
                    remove.onclick = () => {
                        uiCue('remove');
                        this.draft = this.draft.filter(n => n !== id);
                        this.render();
                    };
                    row.append(remove);
                }
            }
            else
                row.append(el('p', '', 'Vaga livre'));
            slots.append(row);
        }
        const panel = $('shop-armor');
        if (panel) {
            panel.replaceChildren();
            for (const [v, name] of ['SEM COLETE', 'LEVE · 25 HP', 'PESADO · 50 HP'].entries()) {
                const b = el('button', 'secondary' + (v === this.vest ? ' chosen' : ''), this.free ? name : `${name} · ${v} CR`);
                b.type = 'button';
                const denied = !this.free && cost - this.vest + v > BUDGET;
                b.setAttribute('aria-disabled', String(denied));
                b.classList.toggle('denied', denied);
                b.setAttribute('aria-pressed', String(v === this.vest));
                b.onclick = () => {
                    if (denied) {
                        uiCue('deny');
                        return;
                    }
                    uiCue(v === 0 ? 'remove' : 'equip');
                    this.vest = v;
                    this.render();
                };
                panel.append(b);
            }
        }
        this.setLocked(this.locked);
    }
}
