"""Browser DOM/CSS smoke test, no WebGL or HTTP required. Optional Playwright.
Loads the real HTML, local styles and UI modules; game/network navigation is stubbed.
Run with CHROMIUM_PATH=/path/to/chromium python tools/validation/check-menu-layout.py.
"""
import pathlib,re,json,os
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]/'public'
def source(path):return (ROOT/path).read_text(encoding='utf-8')
def html(page,route):
 s=source(page+'.html');s=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',s);s=re.sub(r'<link[^>]*href="(/css/[^"?]+)(?:\?[^" ]+)?"[^>]*>',lambda m:'<style>'+source(m[1][1:])+'</style>',s);s=re.sub(r'<link[^>]*rel="prefetch"[^>]*>','',s);s=re.sub(r'data-menu-view="[^" ]+"',f'data-menu-view="{route}"',s,count=1);return s
def module(page,name,code):
 page.evaluate('''async ([name,code])=>{window[name]=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(code));}''',[name,code])
def no_imports(s):return re.sub(r'^import .*?;\s*','',s,flags=re.M)
NATIVE="const uiCue=()=>{};\n"+no_imports(source('js/ui/native-controls.js'))
MENU="const insideGameHost=()=>false, publicGameURL=()=>null, navigateGame=()=>{}, syncGameRoute=()=>{};\n"+no_imports(source('js/ui/menu.js'))
SETTINGS=source('js/engine/bloom-mode.js')+'\n'+source('js/ui/hardware-graphics.js')+'\n'+source('js/entities/mouse-look.js')+'\n'+source('js/entities/bindings.js')+'\n'+no_imports(source('js/ui/score-hud.js'))+'\n'+no_imports(source('js/ui/key-editor.js'))+'\n'+no_imports(source('js/ui/settings.js'))
CONFIG=(source('js/ui/match-picker.js')+'\n'+no_imports(source('js/network/lobby/room-config.js'))).replace('export ', '')
PREVIEW=no_imports(source('js/ui/arena-preview.js'))
MAPS={p.stem:json.loads(p.read_text(encoding='utf-8')) for p in (ROOT/'data/maps').glob('*.json') if p.stem in ('foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge')}
STUB='''(()=>{history.replaceState=()=>{};for(const [nav,id] of [['settings-open','settings'],['controls-open','controls'],['shop-open','shop'],['lan-settings','settings'],['lan-controls','controls'],['lan-arsenal','shop']]){const el=document.getElementById(nav);if(el)el.onclick=()=>document.getElementById(id).hidden=false;}for(const b of document.querySelectorAll('[data-close],#shop-cancel,#shop-confirm'))b.onclick=()=>b.closest('.overlay').hidden=true;})();'''
def controls(page):
 # All sources, including those on currently hidden subpages, have one owner.
 problems=page.evaluate('''()=>[...document.querySelectorAll('select,input[type=color]')].flatMap(e=>{const t=e.nextElementSibling,cls=e.tagName==='SELECT'?'game-select':'game-color';return e.dataset.agEnhanced==='true'&&getComputedStyle(e).display==='none'&&t?.classList.contains(cls)&&!t.nextElementSibling?.matches('.game-select,.game-color')?[]:[e.id||e.dataset.key||e.outerHTML.slice(0,100)]})''')
 assert not problems,problems
 assert page.locator('.game-select').count()==page.locator('select').count()
 assert page.locator('.game-color').count()==page.locator('input[type=color]').count()
def rect(page,s):
 r=page.locator(s).bounding_box();assert r is not None,s;return r
def bottom(r):return r['y']+r['height']
def right(r):return r['x']+r['width']
def below(a,b):assert bottom(a)<=b['y']+.5,(a,b)
def viewport_fit(page,s,w,h):
 r=rect(page,s);assert r['x']>=-1 and right(r)<=w+1 and r['y']>=-1 and bottom(r)<=h+1,(s,r,w,h)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);count=0
 for w,h in [(390,844),(1366,768),(1920,1080)]:
  for doc,view in [('index','solo'),('index','home'),('lan','lan')]:
   page=browser.new_page(viewport={'width':w,'height':h});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(html(doc,view));page.add_script_tag(content=STUB);assert page.locator('#nav-solo' if view=='solo' else '.ev-sidebar [aria-current=page]').first.evaluate("e=>{const s=getComputedStyle(e),p=getComputedStyle(e,'::after');return parseFloat(s.borderLeftWidth)>0&&s.borderLeftColor!=='rgba(0, 0, 0, 0)'&&(p.content==='none'||p.content==='normal'||p.opacity==='0')}")
   # Deliberately import distinct URLs to reproduce the original double-module bug.
   module(page,'native',NATIVE);module(page,'native2',NATIVE+'\n// second module URL');page.evaluate('()=>{native.enhanceControls();native2.enhanceControls();}');controls(page)
   module(page,'settingsUI',SETTINGS);page.evaluate('()=>settingsUI.bindSettings({...settingsUI.defaults},()=>{})')
   if doc=='lan':
    page.evaluate('''code=>{const text=(tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;};const enhanceControls=native.enhanceControls;const f=new Function('text','enhanceControls',code+';return {config,readConfig};')(text,enhanceControls);window.configureRoom=f.config;window.readRoomConfig=f.readConfig;configureRoom(document.getElementById('room-config'));configureRoom(document.getElementById('lobby-config'));}''',CONFIG)
    module(page,'previewUI','const MAPS='+json.dumps(MAPS)+';const loadMap=async id=>MAPS[id];\n'+PREVIEW)
    page.evaluate('''async()=>{await previewUI.bindArenaPreview(document.getElementById('create-preview'),document.getElementById('room-config'))();await previewUI.bindArenaPreview(document.getElementById('lobby-preview'),document.getElementById('lobby-config'))();}''')
   module(page,'menuUI',MENU);page.wait_for_timeout(50);controls(page)
   assert page.locator('.nav-glyph').count()==7
   if doc=='index':
    assert page.locator('#nav-'+view).get_attribute('aria-current')=='page',(w,view)
    assert page.locator('.solo-heading-route').is_visible()==(view=='solo')
    if view == 'solo':
     assert page.locator('select#map-choice, .map-select').count() == 0
     assert page.locator('.initial-map-frame .map-step button:visible').count() == 2
    if w>=1000 and view=='solo':
     viewport_fit(page,'.hero',w,h)
     for section in ['solo','training','solo']:
      page.locator('#nav-'+section).click()
      page.evaluate('''async()=>{await Promise.all(document.querySelector(".menu-content").getAnimations({subtree:true}).filter(a=>Number.isFinite(a.effect.getTiming().iterations)).map(a=>a.finished.catch(()=>{})))}''')
      viewport_fit(page,'.map-preview',w,h)
      panel,preview=rect(page,'#solo-setup'),rect(page,'.map-preview')
      assert abs(panel['y']-preview['y'])<=1 and abs(bottom(panel)-bottom(preview))<=1,(section,panel,preview)
      assert rect(page,'.initial-map-frame')['height']>=119
   else:
    assert page.locator('#nav-multiplayer').get_attribute('aria-current')=='page'
    page.locator('[data-room-panel=create-panel]').click();controls(page)
    page.evaluate('()=>{configureRoom(document.getElementById("room-config"));native2.enhanceControls();}');controls(page)
    assert page.locator('select[data-key=map], .arena-meta .eyebrow').count() == 0
    step = page.locator('#create-preview .map-step button').last
    step.click()
    assert page.evaluate("()=>readRoomConfig(document.getElementById('room-config')).map") != 'foundry'
    step.press('ArrowLeft')
    assert page.evaluate("()=>readRoomConfig(document.getElementById('room-config')).map") == 'foundry'
    page.locator('#room-config .playlist-open').click()
    page.locator('dialog[open] [data-playlist=tdm]').click()
    assert page.locator('#room-config [data-key=mode]').input_value()=='tdm'
    bot=page.locator('#room-config input[data-key=bots]')
    bot.fill('4');bot.blur()
    assert page.evaluate("()=>readRoomConfig(document.getElementById('room-config')).bots")==4
    page.locator('#room-config .bot-toggle').click()
    assert bot.is_disabled() and bot.input_value()=='0'
    page.locator('#room-config .bot-toggle').click()
    assert bot.is_enabled() and bot.input_value()=='4'
    page.locator('#room-config .playlist-open').click()
    page.locator('dialog[open] [data-playlist=ffa]').click();controls(page)
    if w>=1000:
     viewport_fit(page,'#create-preview',w,h)
     panel,preview=rect(page,'.create-fields'),rect(page,'#create-preview')
     assert abs(panel['y']-preview['y'])<=1 and abs(bottom(panel)-bottom(preview))<=1,(panel,preview)
   nav='#settings-open' if doc=='index' else '#lan-settings'
   page.locator(nav).click();assert page.locator('#settings').is_visible()
   for tab in page.locator('[data-settings-tab]').all():
    tab.click();controls(page)
    if w>=1000 and tab.get_attribute('data-settings-tab')=='graphics':
     viewport_fit(page,'.settings-actions',w,h)
     viewport_fit(page,'#export-profile',w,h)
     if h>800: viewport_fit(page,'.settings-actions+p',w,h)
     else: assert page.locator('.settings-actions+p').is_hidden()
    if tab.get_attribute('data-settings-tab')=='graphics':
     page.locator('#fpsLimit + .game-select').click();page.get_by_role('option',name='120 FPS',exact=True).click();assert page.locator('#fpsLimit').input_value()=='120';controls(page)
     assert page.locator('#desktop-vsync').is_disabled();assert page.locator('#bloom + .game-select').is_visible();page.locator('#bloom + .game-select').click();page.get_by_role('option',name='Completo — HDR',exact=True).click();assert page.locator('#bloom').input_value()=='full';page.locator('#bloom + .game-select').click();page.get_by_role('option',name='Leve — localizado',exact=True).click();assert page.locator('#bloom').input_value()=='local';detail=page.locator('#surfaceDetail').input_value();page.locator('#decorationDistance + .game-select').click();page.get_by_role('option',name='Máxima · sem corte extra',exact=True).click();assert page.locator('#decorationDistance').input_value()=='ultra';page.locator('#localLighting + .game-select').click();page.get_by_role('option',name='Fixa · todas as luzes (maior custo)',exact=True).click();assert page.locator('#localLighting').input_value()=='fixed';assert page.locator('#surfaceDetail').input_value()==detail;page.locator('#auto-graphics').click();assert page.locator('#bloom').input_value() in ('off','local');assert page.locator('#quality').input_value()=='custom';assert page.locator('#quality option[value=competitive]').count()==0
     if w>=1000:viewport_fit(page,'#fpsLimit + .game-select',w,h);viewport_fit(page,'#auto-graphics',w,h)
    if tab.get_attribute('data-settings-tab')=='controls':
     page.locator('#binding-toggle').click()
     reload_button=page.locator('[data-bind=reload]')
     reload_button.click()
     page.keyboard.press('j')
     assert reload_button.inner_text()=='J'
     page.locator('#binding-defaults').click()
     assert reload_button.inner_text()=='R'
     page.locator('#binding-toggle').click()
     assert not page.locator('#binding-editor').is_visible()
    if tab.get_attribute('data-settings-tab')=='hud':
     assert not page.locator('#fpsLimit + .game-select').is_visible()
     page.locator('#profileSeconds + .game-select').click();page.get_by_role('option',name='120 segundos',exact=True).click();assert page.locator('#profileSeconds').input_value()=='120';controls(page)
     if w>=1000:viewport_fit(page,'#profileSeconds + .game-select',w,h)
   for nav_id,section in [(('#controls-open' if doc=='index' else '#lan-controls'),'#controls'),(('#shop-open' if doc=='index' else '#lan-arsenal'),'#shop')]:
    page.locator(nav_id).click();assert page.locator(section).is_visible();controls(page)
   if doc=='index':
    page.locator('#nav-training').click();assert page.locator('#nav-training').get_attribute('aria-current')=='page';assert page.locator('#mode-choice').input_value()=='training';assert not page.locator('#combat-mode-label').is_visible();assert not page.locator('#bot-options').is_visible();assert page.locator('#training-menu-note').is_visible();page.locator('#nav-solo').click();assert page.locator('#mode-choice').input_value()=='bots';assert page.locator('.solo-heading-route').is_visible();page.locator('#nav-home').click();assert page.locator('.solo-heading-home').is_visible();controls(page)
   else:
    page.locator('#nav-multiplayer').click();page.evaluate('()=>{document.getElementById("room-browser").hidden=true;document.getElementById("lobby").hidden=false;configureRoom(document.getElementById("lobby-config"));}');controls(page)
   if doc=='lan':
    page.evaluate('()=>configureRoom(document.getElementById("lobby-config"),{mode:"tdm",map:"oasis",maxPlayers:6,bots:3,difficulty:"hard",limit:30,seconds:180},false,2)');controls(page)
    bot=page.locator('#lobby-config input[data-key=bots]');assert bot.is_enabled();bot.fill('4');bot.blur();assert page.evaluate('()=>readRoomConfig(document.getElementById("lobby-config"))')['bots']==4;controls(page)
    if w>=1000:
     viewport_fit(page,'#lobby-preview',w,h);viewport_fit(page,'#apply-config',w,h);viewport_fit(page,'#start-room',w,h)
    page.evaluate('()=>configureRoom(document.getElementById("lobby-config"),{mode:"tdm",map:"oasis",maxPlayers:6,bots:4,difficulty:"hard",limit:30,seconds:180},true,2)');assert not page.locator('#lobby-config input[data-key=bots]').is_enabled();controls(page)
   # Pause is a different parent/position than the inline menu.
   page.evaluate('()=>{document.querySelector(".ev-shell").hidden=true;document.getElementById("pause").hidden=false;}');controls(page)
   page.evaluate('()=>{document.getElementById("pause").hidden=true;document.getElementById("hud").hidden=false;}')
   if doc=='lan':
    module(page,'chatUI',source('js/ui/room-chat.js'));page.evaluate('()=>{window.chat=new chatUI.RoomChat(()=>true);chat.setRoom("test");chat.receive({roomId:"test",message:{id:1,nick:"Jogador",text:"Mensagem de teste "+"x".repeat(80),time:Date.now()}},true);}')
    below(rect(page,'#match-chat'),rect(page,'#chat-hint'));below(rect(page,'#chat-hint'),rect(page,'#armor-hud'));below(rect(page,'#armor-hud'),rect(page,'.health'))
    page.evaluate('()=>chat.open()');assert not page.locator('#chat-hint').is_visible();below(rect(page,'#match-chat-log'),rect(page,'#match-chat-form'));below(rect(page,'#match-chat'),rect(page,'#armor-hud'));below(rect(page,'#armor-hud'),rect(page,'.health'))
    page.evaluate('()=>chat.close()');assert page.locator('#chat-hint').is_visible();assert not page.locator('#match-chat-form').is_visible()
   else:below(rect(page,'#armor-hud'),rect(page,'.health'))
   assert not errs,errs;count+=1;print(w,h,view,'OK',flush=True);page.close()
 print('cases',count);browser.close()
