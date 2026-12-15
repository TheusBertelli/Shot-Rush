"""Isolated Chromium checks of the real preload modal and persistent fullscreen controller.
Does not launch Electron or WebGL. No external network or Three.js required.
"""
from pathlib import Path
import os,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    for preload in ('game','connect'):
        page=browser.new_page(viewport={'width':800,'height':600})
        page.set_content('<button id="source">Origem</button><main>Central LAN</main><style>'+ (ROOT/'public/css/desktop-modal.css').read_text(encoding='utf-8')+'</style>')
        page.evaluate('''()=>{window.handlers={};window.calls=[];window.require=()=>({ipcRenderer:{on:(n,fn)=>handlers[n]=fn,send:(...a)=>calls.push(a),invoke:async()=>null},contextBridge:{exposeInMainWorld:(n,v)=>window[n]=v}})}''')
        page.add_script_tag(content=(ROOT/f'desktop/{preload}-preload.cjs').read_text(encoding='utf-8'))
        page.locator('#source').focus()
        def open_modal(i,kind='confirm'):
            page.evaluate('''([id,kind])=>handlers['desktop:modal'](null,{id,kind,title:'Trocar modo',message:'Encerrar sessão?',confirmText:kind==='confirm'?'CONTINUAR':'OK'})''',[i,kind]);page.locator('[role=dialog]').wait_for()
            assert page.locator('#source').evaluate('e=>e.inert')
        def answer(i,yes):
            assert page.evaluate('calls.filter(x=>x[0]==="desktop:modal-answer").at(-1)')==['desktop:modal-answer',i,yes]
            assert page.locator('[role=dialog]').count()==0
            assert not page.locator('#source').evaluate('e=>e.inert')
        open_modal(1);assert page.evaluate('document.activeElement.textContent')=='CANCELAR';page.keyboard.press('Escape');answer(1,False)
        open_modal(2);page.keyboard.press('Tab');assert page.evaluate('document.activeElement.textContent')=='CONTINUAR';page.keyboard.press('Enter');answer(2,True)
        open_modal(3);page.locator('.ag-desktop-modal button').last.click();answer(3,True)
        open_modal(4);page.locator('.ag-desktop-modal button').first.click();answer(4,False)
        open_modal(5,'error');page.keyboard.press('Enter');answer(5,True)
        assert page.evaluate('document.activeElement.id')=='source';page.close();print(preload,'5 modal scenarios OK')
    # Check actual computed styles on initial and hovered/focused active items.
    for name,selector in [('index','#nav-home'),('lan','.ev-sidebar [aria-current=page]')]:
        page=browser.new_page(viewport={'width':1366,'height':768})
        raw=(ROOT/f'public/{name}.html').read_text(encoding='utf-8')
        raw=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',raw)
        raw=re.sub(r'<link[^>]*href="(/css/[^"?]+)(?:\?[^" ]+)?"[^>]*>',lambda m:'<style>'+(ROOT/'public'/m[1][1:]).read_text(encoding='utf-8')+'</style>',raw)
        page.set_content(raw);active=page.locator(selector).first
        def check_indicator():
            assert active.evaluate("e=>{const s=getComputedStyle(e),p=getComputedStyle(e,'::after');return parseFloat(s.borderLeftWidth)>0&&s.borderLeftColor!=='rgba(0, 0, 0, 0)'&&(p.content==='none'||p.content==='normal'||p.opacity==='0')}")
        check_indicator();active.hover();check_indicator();active.focus();check_indicator();page.close();print(name,'single active border OK (default, hover, focus)')
    # Actual fullscreen API on the top document; replace only its frame.
    page=browser.new_page();session=(ROOT/'public/js/audio/session.js').read_text(encoding='utf-8');session=re.sub(r"import\s*\{\s*AudioManager\s*\}\s*from\s*'\./audio\.js';",'class AudioManager {}',session)
    # srcdoc keeps the test same-origin without external browser navigation.
    page.set_content('<iframe allow="fullscreen" allowfullscreen srcdoc="&lt;button id=&quot;fs&quot;&gt;Fullscreen&lt;/button&gt;"></iframe>')
    page.evaluate('''async code=>{window.afterglowAudio={};window.fsModule=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(code));}''',session)
    frame=page.frames[1];frame.locator('#fs').wait_for();frame.evaluate('''()=>document.querySelector('#fs').onclick=()=>parent.fsModule.enterGameFullscreen(window)''');frame.locator('#fs').click();page.wait_for_function('document.fullscreenElement===document.documentElement',timeout=3000);page.evaluate('''()=>{window.sentinel=123;document.querySelector('iframe').srcdoc='<h1>Central LAN</h1>'}''');page.frame_locator('iframe').locator('h1').wait_for();assert page.evaluate('document.fullscreenElement===document.documentElement&&window.sentinel===123');print('Browser fullscreen host survives inner frame replacement OK');browser.close()
