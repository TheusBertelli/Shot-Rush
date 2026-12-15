"""Isolated Chromium smoke test for desktop HTML and preload DOM (not Electron IPC)."""
from pathlib import Path
import os,re,base64
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
DESKTOP=ROOT/'desktop'
def page_html(name):
    html=(DESKTOP/f'{name}.html').read_text(encoding='utf-8')
    html=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '',html)
    html=re.sub(r'<script src="[^\"]+"></script>', '',html)
    html=html.replace(f'<link rel="stylesheet" href="{name}.css">','<style>'+ (DESKTOP/f'{name}.css').read_text(encoding='utf-8')+'</style>')
    return html.replace('assets/icon.png','data:image/png;base64,'+base64.b64encode((DESKTOP/'assets/icon.png').read_bytes()).decode())
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':480,'height':320});page.set_content(page_html('splash'));assert page.locator('h1').is_visible();assert page.locator('footer').bounding_box()['y']+page.locator('footer').bounding_box()['height']<=320
    print('Splash 480×320 OK')
    page.set_viewport_size({'width':520,'height':570});page.set_content(page_html('connect'));page.evaluate('''()=>{window.calls=[];window.afterglowConnect={choose:async(...args)=>{calls.push(args);return {ok:false,error:'Teste de resposta'}},discover:async()=>({ok:true,hosts:[{address:'192.168.1.20:3005'}]}),cancel:()=>calls.push(['cancel'])};}''');page.add_script_tag(content=(DESKTOP/'connect.js').read_text(encoding='utf-8'));assert page.locator('footer').bounding_box()['y']+page.locator('footer').bounding_box()['height']<=570
    for mode in ['local','local-lan','lan']:
        page.locator('[data-mode='+mode+']').click();assert page.locator('#error').inner_text()=='Teste de resposta'
    page.locator('#address').fill('192.168.1.5:3000');page.locator('button[type=submit]').click();page.locator('#cancel').click();assert page.evaluate('calls')==[['local',''],['local-lan',''],['lan',''],['remote','192.168.1.5:3000'],['cancel']]
    page.locator('#discover').click();page.locator('.host-result').wait_for();page.locator('.host-result').click();assert page.evaluate('calls.at(-1)')==['remote','192.168.1.20:3005'];assert page.locator('#address').input_value()=='192.168.1.20:3005';assert page.locator('footer').bounding_box()['y']+page.locator('footer').bounding_box()['height']<=570
    print('Panel 520×570, mode selection, discovery, IP and cancel OK')
    # Load isolated preload with an IPC spy, before DOMContentLoaded of a synthetic game document.
    page.set_content('<body><aside class="ev-sidebar"><span class="version">BUILD 1.0.0</span></aside></body>');page.evaluate('''()=>{window.calls=[];window.require=()=>({ipcRenderer:{send:(...args)=>calls.push(args)}})}''');page.add_script_tag(content=(DESKTOP/'game-preload.cjs').read_text(encoding='utf-8'));page.evaluate('window.dispatchEvent(new Event("DOMContentLoaded"))');assert page.locator('[data-desktop-control]').count()==1;page.evaluate('document.querySelector("[data-desktop-control]").click()');assert page.evaluate('calls')==[];page.locator('[data-desktop-control]').click();assert page.evaluate('calls')==[['desktop:open-panel']]
    print('Desktop DOM control and trusted click guard OK')
    page=browser.new_page(viewport={'width':800,'height':600});page.set_content('<label><input id="desktop-vsync" type="checkbox" checked disabled>VSync</label><p id="vsync-status"></p>');page.evaluate("""()=>{window.calls=[];window.unlocked=false;window.require=()=>({ipcRenderer:{invoke:async(...args)=>{if(args[0]==='desktop:frame-status')return {unlockedRequested:window.unlocked};calls.push(args);return false;},send:()=>{}}});}""");page.add_script_tag(content=(DESKTOP/'game-preload.cjs').read_text(encoding='utf-8'));page.evaluate('window.dispatchEvent(new Event("DOMContentLoaded"))');page.wait_for_function('!document.querySelector("#desktop-vsync").disabled');assert page.locator('#desktop-vsync').is_checked();page.evaluate('document.querySelector("#desktop-vsync").click()');assert page.evaluate('calls')==[];assert page.locator('#desktop-vsync').is_checked();page.locator('#desktop-vsync').click();page.wait_for_function('calls.length===1');assert page.evaluate('calls')==[['desktop:set-vsync',False]];assert page.locator('#desktop-vsync').is_checked();page.evaluate('async()=>{window.unlocked=true;await refreshDiagnostics()}');assert not page.locator('#desktop-vsync').is_checked();page.locator('#desktop-vsync').click();page.wait_for_function('calls.length===2');assert page.evaluate('calls')[1]==['desktop:set-vsync',True];page.close();print('VSync isolated IPC: trusted toggle, cancelled request and restored preference OK')
    # Actual game sidebar, in the same-origin iframe shape used by player-shell.
    for width,height in [(1366,650),(1366,768),(1920,1080)]:
        for doc in ['index','lan']:
            page=browser.new_page(viewport={'width':width,'height':height})
            html=(ROOT/'public'/f'{doc}.html').read_text(encoding='utf-8')
            html=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',html)
            html=re.sub(r'<link[^>]*href="(/css/[^"?]+)(?:\?[^" ]+)?"[^>]*>',lambda m:'<style>'+(ROOT/'public'/m[1][1:]).read_text(encoding='utf-8')+'</style>',html)
            page.set_content('<body style="margin:0"><iframe style="width:100vw;height:100vh;border:0"></iframe></body>')
            page.evaluate("""html=>{window.calls=[];window.require=()=>({ipcRenderer:{send:(...args)=>calls.push(args)}});document.querySelector("iframe").srcdoc=html;}""",html)
            page.add_script_tag(content=(DESKTOP/'game-preload.cjs').read_text(encoding='utf-8'));page.evaluate('window.dispatchEvent(new Event("DOMContentLoaded"))')
            button=page.frame_locator('iframe').locator('[data-desktop-control]');button.wait_for();r=button.bounding_box();assert r and r['y']+r['height']<=height and r['x']>=0,(doc,width,height,r)
            page.close()
    print('Game sidebar 1366×650, 1366×768, 1920×1080 OK (6 cases)');browser.close()
