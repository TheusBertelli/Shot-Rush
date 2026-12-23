import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const page of ['index','lan'])test(`${page}: final navigation icons present in initial HTML`,()=>{const html=read(`public/${page}.html`);const nav=html.match(/<nav aria-label="Menu principal"[\s\S]*?<\/nav>/)[0];assert.equal((nav.match(/class="nav-glyph"/g)||[]).length,page==='index'?7:6);assert.equal((nav.match(/aria-current="page"/g)||[]).length,1);assert.match(html,/nightfall\.css\?v=2\.2\.1/);});
test('solo initial route has final layout and inline geometry before modules',()=>{const html=read('public/index.html');assert.match(html,/<script>document\.documentElement\.dataset\.menuView=/);assert.match(html,/<div class="solo-heading solo-heading-route">/);assert.match(html,/<svg class="initial-map-art"[\s\S]*?<\/svg><canvas[^>]*id="map-preview"/);assert.match(html,/id="play" disabled/);const js=read('public/js/ui/menu.js');assert.doesNotMatch(js,/createElementNS|hero\.prepend|heading\.querySelector/);assert.match(js,/mode\(document\.documentElement\.dataset\.menuView==='solo',/);});
test('no cross-document snapshots or faded initial menu panels',()=>{const css=read('public/css/nightfall.css');assert.match(css,/@view-transition\{navigation:none\}/);assert.doesNotMatch(css,/::view-transition-old|::view-transition-new|navigation:auto/);assert.match(css,/\.ev-shell \.menu-content>\.hero[^\n]*animation:none/);assert.match(css,/scrollbar-gutter:stable/);assert.match(read('public/lan.html'),/class="room-loading"/);});

test('LAN chat and vitals share a single in-flow HUD stack',()=>{const html=read('public/lan.html'),css=read('public/css/centered-interface.css'),chat=read('public/js/ui/room-chat.js');assert.match(html,/<div class="hud-left-stack">[\s\S]*id="match-chat"[\s\S]*id="chat-hint"[\s\S]*class="vitals-stack"/);assert.equal((html.match(/id="chat-hint"/g)||[]).length,1);assert.match(css,/hud-left-stack\{display:flex;flex-direction:column/);assert.match(css,/hud-left-stack #chat-hint\{position:static/);assert.match(chat,/this.hint.hidden=true/);assert.match(chat,/this.hint.hidden=false/);});

test('active menu has one border indicator, no duplicate pseudo-element',()=>{const css=read('public/css/menu-experience.css');assert.doesNotMatch(css,/nav > .*::after/);assert.match(read('public/css/ember-vector.css'),/border-left:2px solid transparent/);});

test('release installation is offline-aware, and CI version is not hardcoded',()=>{
 const launch=read('scripts/windows/iniciar_desktop.bat'),build=read('desktop/build.mjs'),ci=read('.github/workflows/desktop-windows.yml'),verify=read('desktop/verify-package.mjs');
 assert.match(launch,/if not exist node_modules\\electron\\dist\\electron\.exe \(/);assert.match(build,/if\(!existsSync\(new URL\('\.\.\/node_modules\/electron\/dist\/electron\.exe'/);
 assert.match(ci,/steps\.meta\.outputs\.version/);assert.match(ci,/unittest discover/);assert.match(verify,/manifest\.json/);assert.match(verify,/asar\.extractFile/);
 for(const p of ['iniciar.bat','iniciar_lan.bat','instalar.bat','diagnostico.bat'])assert.match(read('scripts/windows/'+p),/call scripts\\windows\\run-python\.bat/);
 assert.match(read('scripts/windows/run-python.bat'),/-X utf8/);
 for(const p of ['iniciar.bat','iniciar_lan.bat','instalar.bat','diagnostico.bat','iniciar_desktop.bat','preparar_desktop.bat','gerar_executaveis.bat']){assert.ok(read(p).includes('scripts\\windows\\'+p));assert.ok(read('scripts/windows/'+p).includes('%~dp0..\\..'));}
});
