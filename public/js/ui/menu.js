import { insideGameHost, publicGameURL, navigateGame, syncGameRoute } from '../audio/session.js';
const tabs = [...document.querySelectorAll('[data-room-panel]')];
for (const tab of tabs)
    tab.addEventListener('click', () => {
        for (const t of tabs) {
            const active = t === tab;
            document.getElementById(t.dataset.roomPanel).hidden = !active;
            t.classList.toggle('active', active);
            t.setAttribute('aria-pressed', String(active));
        }
        if (shell)
            shell.scrollTop = 0;
        animatePanel(document.getElementById(tab.dataset.roomPanel));
        if (tab.dataset.roomPanel === 'browse-panel')
            document.getElementById('refresh-rooms')?.click();
    });
// Semantic navigation retains the existing game handlers.
const $ = id => document.getElementById(id), shell = document.querySelector('.ev-shell'), holder = $('menu-section');
const home = shell.id === 'menu' ? $('nav-home') : null, navSolo = $('nav-solo'), solo = $('solo-mode');
let current = 'home', section = null, combatMode = 'bots';
function animatePanel(node) {
    if (!node || shell.hidden || document.documentElement.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;
    node.getAnimations().filter(a => a.id === 'menu-entry').forEach(a => a.cancel());
    const a = node.animate([{ opacity: .82, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' });
    a.id = 'menu-entry';
}
function resetScroll() {
    shell.scrollTop = 0;
    holder.scrollTop = 0;
    for (const p of shell.querySelectorAll('.panel,.buy-catalog,.buy-side'))
        p.scrollTop = 0;
}
function focusNav(id) {
    $(id)?.focus({ preventScroll: true });
}
const originals = new Map(['settings', 'controls', 'shop'].map(id => {
    const node = $(id);
    return [id, { node, parent: node.parentNode, next: node.nextSibling }];
}));
function selectNav(id) {
    for (const n of shell.querySelectorAll('.ev-sidebar nav > *')) {
        if (n.id === id || (!id && n.classList.contains('nav-current')))
            n.setAttribute('aria-current', 'page');
        else
            n.removeAttribute('aria-current');
    }
}
function restore() {
    if (!section)
        return;
    const { node, parent, next } = originals.get(section);
    node.hidden = true;
    node.classList.remove('inline-menu');
    if (next && next.parentNode === parent)
        parent.insertBefore(node, next);
    else
        parent.append(node);
    node.querySelector('[role="dialog"]')?.setAttribute('aria-modal', 'true');
    holder.hidden = true;
    shell.classList.remove('section-open');
    section = null;
    resetScroll();
}
function mode(on, training = false) {
    if (!home)
        return;
    const next = on ? 'solo' : 'home', changed = next !== current || shell.classList.contains('training-page') !== training;
    const m = $('mode-choice');
    if (on) {
        if (training) {
            if (m.value !== 'training')
                combatMode = m.value;
            m.value = 'training';
        }
        else if (m.value === 'training')
            m.value = combatMode;
        m.dispatchEvent(new Event('change', { bubbles: true }));
    }
    shell.classList.toggle('training-page', on && training);
    $('combat-mode-label').hidden = on && training;
    $('bot-options').hidden = on && training;
    $('training-menu-note').hidden = !(on && training);
    $('solo-route-title').innerHTML = training ? 'CAMPO DE <em>TREINAMENTO<span>.</span></em>' : 'JOGAR <em>SOLO<span>.</span></em>';
    $('solo-route-note').textContent = training ? 'Aprimore sua mira, movimentação e controle de armas.' : 'Configure a partida e escolha sua arena.';
    $('play').textContent = training ? 'ENTRAR NO CAMPO DE TREINAMENTO' : 'INICIAR PARTIDA SOLO';
    if (changed)
        resetScroll();
    current = next;
    document.documentElement.dataset.menuView = next;
    solo.classList.toggle('active', on);
    solo.setAttribute('aria-expanded', String(on));
    shell.classList.toggle('solo-page', on);
    selectNav(on ? (training ? 'nav-training' : 'nav-solo') : 'nav-home');
    if (changed && document.documentElement.dataset.menuReady)
        animatePanel(shell.querySelector('.menu-content'));
}
function back() {
    restore();
    if (home)
        mode(current === 'solo', shell.classList.contains('training-page'));
    else
        selectNav(null);
}
if (home) {
    $('lan-play').onclick = () => { closeSection(); navigateGame('/lan.html'); };
    $('nav-multiplayer').onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        closeSection();
        navigateGame('/lan.html');
    };
    home.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
            return;
        e.preventDefault();
        closeSection();
        mode(false);
        syncRoute(false);
    };
    document.querySelector('[data-home-nav]').onclick = home.onclick;
    navSolo.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
            return;
        e.preventDefault();
        closeSection();
        mode(true);
        syncRoute(true);
    };
    solo.onclick = () => {
        mode(true);
        syncRoute(true);
    };
    $('training-mode').onclick = $('nav-training').onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        closeSection();
        mode(true, true);
        syncRoute(true);
    };
    mode(document.documentElement.dataset.menuView === 'solo', new URLSearchParams(location.search).get('view') === 'training');
    const s = $('map-choice');
    for (const [i, id] of ['solo-prev', 'solo-next'].entries())
        $(id).onclick = () => {
            s.selectedIndex = (s.selectedIndex + (i ? 1 : -1) + s.options.length) % s.options.length;
            s.dispatchEvent(new Event('change', { bubbles: true }));
        };
}
function syncRoute(on) {
    const url = new URL(location.href);
    if (on)
        url.searchParams.set('view', shell.classList.contains('training-page') ? 'training' : 'solo');
    else
        url.searchParams.delete('view');
    if (url.href !== location.href)
        history.replaceState(history.state, '', url);
    syncGameRoute();
}
function closeSection() {
    if (!section)
        return;
    const id = section;
    const close = id === 'shop' ? $('shop-cancel') : $(id).querySelector('[data-close]');
    close?.click();
    back();
}
for (const [id, nav] of [['settings', home ? 'settings-open' : 'lan-settings'], ['controls', home ? 'controls-open' : 'lan-controls'], ['shop', home ? 'shop-open' : 'lan-arsenal']]) {
    const b = $(nav), node = $(id), original = b.onclick;
    b.onclick = e => {
        if (section === id)
            return;
        closeSection();
        original?.call(b, e);
        if (node.hidden)
            return;
        section = id;
        holder.hidden = false;
        shell.classList.add('section-open');
        holder.append(node);
        node.classList.add('inline-menu');
        node.querySelector('[role="dialog"]')?.removeAttribute('aria-modal');
        selectNav(nav);
        resetScroll();
        animatePanel(node.querySelector('.panel,.buy-window'));
    };
    for (const x of node.querySelectorAll('[data-close],#shop-cancel,#shop-confirm'))
        x.addEventListener('click', () => {
            if (section === id && node.hidden) {
                back();
                focusNav(nav);
            }
        });
}
// A remote host may start the game while a participant is browsing a section.
new MutationObserver(() => {
    if (shell.hidden && section) {
        restore();
    }
    else if (!shell.hidden) {
        resetScroll();
    }
}).observe(shell, { attributes: true, attributeFilter: ['hidden'] });
if ($('lobby-shop'))
    $('lobby-shop').onclick = () => $('lan-arsenal').click();
if (!home && $('nav-multiplayer'))
    $('nav-multiplayer').onclick = () => {
        closeSection();
        selectNav(null);
        syncGameRoute();
    };
for (const { node } of originals.values())
    new MutationObserver(() => {
        if (section === node.id && node.hidden)
            back();
    }).observe(node, { attributes: true, attributeFilter: ['hidden'] });
// Escape closes an active menu section; gameplay owns Escape while the shell is hidden.
document.addEventListener('keydown', e => {
    if (e.code === 'Escape' && !shell.hidden && section && !e.defaultPrevented) {
        e.preventDefault();
        closeSection();
    }
});
// The first paint already has the final layout; only semantic state is enhanced here.
document.documentElement.dataset.menuReady = "true";
// Allow the existing room-exit confirmation to run first. Only unhandled links
// between game views are routed into the persistent same-origin host.
document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !insideGameHost())
        return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.target || a.hasAttribute('download') || !publicGameURL(a.href, location.href))
        return;
    e.preventDefault();
    navigateGame(a.href);
});
