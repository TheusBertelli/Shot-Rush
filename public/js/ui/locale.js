// Localize presentation only. Keep a reversible source for each live label,
// including the custom selects and the panels created after a match starts.
import { translate } from './strings.js';

const key = 'shot-rush.language';
const field = document.getElementById('language');
const original = new WeakMap();
const attributes = ['title','aria-label','placeholder'];
const skip = 'script,style,svg,kbd,code,textarea,.chat-msg,#kill-feed,#spectator-name,#lobby-title,[translate=no]';
let language = 'pt-BR';
function renderLabel(node, attr = '') {
    const current = attr ? node.getAttribute(attr) : node.data;
    if (!current || !/[A-Za-zÀ-ÿ]/.test(current)) return;
    const holder = attr ? node : node.parentElement;
    if (!holder || holder.closest(skip) || holder.matches('.lan-room > div')) return;
    const saved = original.get(node);
    const source = saved?.[attr]?.output === current ? saved[attr].source : current;
    const playerName = holder.matches('.score-name,.lan-member strong');
    const output = playerName ? source.replace(/ \(você\)$/, language === 'en' ? ' (you)' :
        language === 'es' ? ' (tú)' : ' (você)') : translate(source, language);
    if (output === current) return;
    const values = saved ?? {};
    values[attr] = { source, output };
    original.set(node, values);
    if (attr) node.setAttribute(attr, output);
    else node.data = output;
}
function scan(root) {
    if (root.nodeType === Node.TEXT_NODE) return renderLabel(root);
    if (root.nodeType !== Node.ELEMENT_NODE || root.matches(skip)) return;
    for (const attr of attributes) if (root.hasAttribute(attr)) renderLabel(root, attr);
    for (let node = root.firstChild; node; node = node.nextSibling) scan(node);
}
const observer = new MutationObserver(records => {
    for (const change of records) {
        if (!change.target.isConnected) continue;
        if (change.type === 'attributes') renderLabel(change.target, change.attributeName);
        else if (change.type === 'characterData') renderLabel(change.target);
        else for (const added of change.addedNodes) if (added.isConnected) scan(added);
    }
});
function apply(lang) {
    language = ['en','es'].includes(lang) ? lang : 'pt-BR';
    document.documentElement.lang = language;
    observer.disconnect();
    if (field) field.value = language;
    scan(document.body);
    if (language !== 'pt-BR') observer.observe(document.body, {
        childList:true, subtree:true, characterData:true, attributeFilter:attributes
    });
}
field?.addEventListener('change', () => {
    apply(field.value);
    try { localStorage.setItem(key, language); } catch { /* Available for this session. */ }
});
window.addEventListener('storage', e => { if (e.key === key) apply(e.newValue); });
try { apply(localStorage.getItem(key)); } catch { apply('pt-BR'); }
