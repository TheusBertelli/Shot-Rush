"""Exercise actual HTML/CSS and confirmation module without WebGL or network."""
import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'public'
source=lambda path:(ROOT/path).read_text(encoding='utf-8')
js=source('js/audio/cues.js')+'\n'+source('js/entities/ffa-performance.js')+'\n'+re.sub(r'^import .*?;\s*','',source('js/ui/hit-feedback.js'),flags=re.M)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    count=0
    for doc in ['index','lan']:
        for w,h in [(1366,768),(390,844),(854,480)]:
            page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='no-preference')
            s=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',source(doc+'.html'))
            s=re.sub(r'<link[^>]*href="(/css/[^"?]+)(?:\?[^" ]+)?"[^>]*>',lambda m:'<style>'+source(m[1][1:])+'</style>',s)
            page.set_content(s)
            page.evaluate('''async code=>{window.kc=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(code));document.getElementById('hud').hidden=false;window.played=[];window.a={confirm:(...a)=>played.push(a)};}''',js)
            fins = set()
            for n in range(1,12):
                page.evaluate('n=>kc.presentConfirmation({type:"shot",damage:100,confirmedKind:"kill",multi:n%2?1:2,streak:n,eliminated:["BOT"]},a)',n)
                el=page.locator('#kill-confirm');assert el.is_visible();assert el.get_attribute('data-stage')==str(min(n,10));assert page.evaluate('document.querySelector(".kc-emblem").getAnimations().length')==1
                assert el.get_attribute('data-streak') == str(n)
                assert page.evaluate('played.at(-1)[3]') == n
                assert el.locator('.kc-label').inner_text() == [
                    'ABATE CONFIRMADO', 'ABATE DUPLO', 'TRIPLO ABATE', 'QUATRO ABATES', 'CINCO ABATES', '6 ABATES',
                    '7 ABATES', '8 ABATES', '9 ABATES', '10 ABATES', '11 ABATES'
                ][n - 1]
                assert page.locator('.kc-pips').count() == 0
                b=el.bounding_box();assert b['x']>=0 and b['x']+b['width']<=w and b['y']+b['height']<=h,(doc,w,b)
                assert b['y'] > h / 2
                fins.add(el.locator('#kc-fin').get_attribute('d'))
                assert len(fins) == min(n,10)
                count+=1
            page.emulate_media(reduced_motion='reduce');page.evaluate('kc.presentConfirmation({type:"shot",damage:100,confirmedKind:"kill",multi:1,streak:1,eliminated:["BOT"]},a)');assert page.evaluate('document.querySelector(".kc-emblem").getAnimations().length')==0
            page.evaluate('kc.clearHitFeedback()');assert not page.locator('#kill-confirm').is_visible();count+=2;page.close()
    print(f'{count} DOM/CSS cases passed');browser.close()
