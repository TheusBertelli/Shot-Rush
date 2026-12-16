"""DOM smoke test using the real HUD markup and feedback module code, no WebGL."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / 'public'
def source(name):
    return (ROOT / name).read_text(encoding='utf-8')
def no_imports(code):
    return re.sub(r'^import .*?;\s*', '', code, flags=re.M)

# The exercised HUD functions use no renderer or physics. Imports not exercised are
# stripped; the actual kill scheduling and damage functions run in Chromium.
feedback = source('js/entities/ffa-performance.js') + '\n' + source('js/audio/cues.js') + '\n' + no_imports(source('js/ui/hit-feedback.js')) + '\n' + no_imports(source('js/ui/combat-hud.js')) + '\n' + source('js/ui/damage-feedback.js')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), headless=True, args=['--no-sandbox','--disable-dev-shm-usage'])
    for name in ('index', 'lan'):
        page = browser.new_page(viewport={'width':1366,'height':768}, reduced_motion='reduce')
        markup = re.sub(r'<script\b[^>]*>[\s\S]*?</script>', '', source(name+'.html'))
        markup = re.sub(r'<link[^>]*href="(/css/[^"?]+)(?:\?[^" ]+)?"[^>]*>', lambda m:'<style>'+source(m[1][1:])+'</style>', markup)
        markup = re.sub(r'<link[^>]*>', '', markup)
        page.set_content(markup)
        page.evaluate('''async code => {window.fx=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(code));}''', feedback)
        outcome = page.evaluate('''()=>{const $=id=>document.getElementById(id), audio={confirm(){}}; $('hud').hidden=false; document.documentElement.classList.add('reduced-motion'); const state=fx.createDamageFeedback(); fx.registerDamage(state,0,20);fx.paintDamage(state);const armor=$('damage-flash').dataset.kind==='armor'&&Number($('damage-flash').style.opacity)>0;fx.registerDamage(state,25,0);fx.paintDamage(state);const health=$('damage-flash').dataset.kind==='health';fx.presentAwards(['revenge'],audio,'B');fx.presentConfirmation({type:'shot',damage:100,confirmedKind:'kill',streak:2,eliminated:['A','B']},audio);fx.damageDirection({x:0,z:0,yaw:0},{x:1,z:0});fx.presentAssist(1,audio);const ids=['hitmarker','kill-confirm','award-confirm','damage-dir','assist-confirm'];const visible=ids.every(id=>!$(id).hidden);fx.clearLifeFeedback();fx.resetDamage(state);return {armor,health,visible,cleared:ids.every(id=>$(id).hidden),opacity:$('damage-flash').style.opacity};}''')
        assert outcome == dict(armor=True, health=True, visible=True, cleared=True, opacity='0'), outcome
        page.wait_for_timeout(400)
        assert page.locator('#kill-confirm').evaluate('e=>e.hidden'), 'delayed stage reopened after reset'
        page.close()
        print(name, json.dumps(outcome), 'delayed stage cancelled')
    browser.close()
