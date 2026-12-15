"""Chromium DOM and fullscreen regression (no WebGL, native IPC is simulated)."""
import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]/'public'
def read(p):return (ROOT/p).read_text(encoding='utf-8')
def strip_imports(s):return re.sub(r'^import .*?;\s*','',s,flags=re.M)
def html(name):
 s=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',read(name+'.html'))
 return re.sub(r'<link[^>]*href="(/css/[^"?]+)(?:\?[^" ]+)?"[^>]*>',lambda m:'<style>'+read(m[1][1:])+'</style>',s)
phase='const cancelResult=()=>{},RESULT_SECONDS=3.8;\n'+strip_imports(read('js/ui/match-phase.js'));phase=re.sub(r'export\s*\{\s*RESULT_SECONDS\s*\};','',phase)
fs='class AudioManager{};\n'+strip_imports(read('js/audio/session.js'))+'\n'+strip_imports(read('js/ui/fullscreen.js'))
def module(p,name,code):p.evaluate('async ([name,s])=>window[name]=await import("data:text/javascript;charset=utf-8,"+encodeURIComponent(s))',[name,code])
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 cases=0
 for name in ('index','lan'):
  page=browser.new_page(viewport={'width':1366,'height':768});page.set_content(html(name));module(page,'ph',phase);module(page,'fullscreen',fs)
  page.evaluate('''()=>{for(const id of ['menu','lan-menu','pause','settings','controls','shop']){const e=document.getElementById(id);if(e)e.hidden=true;}document.getElementById('game').hidden=false;}''')
  for kind in ('ready','prepare','go'):
   for overlay in ('pause','settings','controls','shop'):
    page.evaluate('([kind,overlay])=>{ph.phaseView(kind,2);document.getElementById(overlay).hidden=false;}',[kind,overlay]);assert page.locator('#match-phase').evaluate('e=>getComputedStyle(e).display')=='none',(name,kind,overlay)
    page.evaluate('id=>document.getElementById(id).hidden=true',overlay);assert page.locator('#match-phase').evaluate('e=>getComputedStyle(e).display')!='none';cases+=1
  page.evaluate("()=>{ph.phaseView('end','VITÓRIA');document.getElementById('pause').hidden=false;}");assert page.locator('#match-phase').evaluate('e=>getComputedStyle(e).display')!='none';page.evaluate("()=>{ph.phaseView(null);document.getElementById('pause').hidden=true;}")
  # Native IPC simulated: actual control binding and events. Browser native fullscreen tested separately.
  page.evaluate('''()=>{window.calls=[];window.afterglowDesktopFullscreen={toggle:async()=>{calls.push('toggle');document.documentElement.dataset.desktopFullscreen=String(document.documentElement.dataset.desktopFullscreen!=='true');document.dispatchEvent(new Event('afterglow:fullscreenchange'));return true;}};fullscreen.bindFullscreen(window);document.getElementById('settings').hidden=false;document.querySelector('[data-settings-category="graphics"]').hidden=false;}''')
  box=page.locator('#game-fullscreen');page.evaluate("()=>document.getElementById('game-fullscreen').click()");page.wait_for_function("document.querySelector('#game-fullscreen').checked");assert page.locator('#fullscreen-play').inner_text().startswith('SAIR DA TELA CHEIA');page.evaluate("()=>{document.documentElement.dataset.desktopFullscreen='false';document.dispatchEvent(new Event('afterglow:fullscreenchange'));}");assert not box.is_checked();assert page.evaluate('calls')==['toggle'];cases+=1;page.close()
 # Real browser fullscreen on the host; request through a trusted click. Simulated key event covers F11 dispatch.
 page=browser.new_page();page.set_content('<button id="fullscreen-play">Tela cheia</button><input id="game-fullscreen" type="checkbox"><p id="lock-error"></p>');module(page,'fullscreen',fs);page.evaluate('fullscreen.bindFullscreen(window)');page.locator('#fullscreen-play').click();page.wait_for_function('!!document.fullscreenElement');assert page.locator('#game-fullscreen').is_checked();page.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{code:'F11',cancelable:true}))");page.wait_for_function('!document.fullscreenElement');assert not page.locator('#game-fullscreen').is_checked();cases+=1;print(f'{cases} cenários de contagem e fullscreen OK');browser.close()
