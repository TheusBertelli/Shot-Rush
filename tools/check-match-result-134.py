"""Actual Chromium DOM/CSS smoke test, without WebGL. No game data or remote dependencies."""
import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'public'
module=(ROOT/'js/ui/match-result.js').read_text(encoding='utf-8')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);count=0
    for name in ('index','lan'):
        raw=(ROOT/f'{name}.html').read_text(encoding='utf-8');raw=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',raw);raw=re.sub(r'<link[^>]*href="(/css/[^"?]+)(?:\?[^" ]+)?"[^>]*>',lambda m:'<style>'+(ROOT/m[1][1:]).read_text(encoding='utf-8')+'</style>',raw)
        for width,height in ((390,844),(1366,768)):
            page=b.new_page(viewport={'width':width,'height':height});page.set_content(raw);page.evaluate('async code=>{window.result=await import("data:text/javascript;charset=utf-8,"+encodeURIComponent(code))}',module)
            for outcome in ('VITÓRIA','DERROTA','EMPATE'):
                for mode in ('tdm','ffa'):
                    page.evaluate('''([outcome,mode])=>{window.cues=[];window.finished=0;result.presentResult(result.resultModel({mode,map:'Foundry',rows:[{id:'me',kills:15,rank:1},{id:'other',kills:13,rank:2}],self:'me',team:'blue',scores:{blue:15,red:13},outcome}),{audio:{phase:(...a)=>cues.push(a)},finish:()=>finished++,reduced:true});}''',[outcome,mode]);assert page.locator('.result-heading').inner_text()==outcome
                    box=page.locator('.result-scoreline').bounding_box();assert box['x']>=-1 and box['x']+box['width']<=width+1,(name,width,box)
                    assert page.locator('.result-heading').evaluate('(e)=>getComputedStyle(e).animationName')=='none'
                    if mode=='tdm':page.keyboard.press('Enter')
                    else:page.locator('.result-skip').click()
                    assert page.evaluate('finished')==1;assert page.evaluate('cues.length')==1;assert not page.locator('#match-phase').is_visible();assert page.locator('.result-cinema').count()==0;count+=1
            page.close()
    # Full-duration path; cancellation must not emit stale cues or finish a new match.
    page=b.new_page();page.set_content('<div id="match-phase" hidden><div class="phase-inner"></div></div>');page.evaluate('async code=>{window.result=await import("data:text/javascript;charset=utf-8,"+encodeURIComponent(code));window.cues=[];window.finished=0;}',module)
    start='result.presentResult({outcome:"VITÓRIA",context:"FFA",left:15,right:13,leftLabel:"VOCÊ",rightLabel:"LÍDER"},{audio:{phase:(...x)=>cues.push(x)},finish:()=>finished++,reduced:false})'
    page.evaluate(start);page.wait_for_timeout(1050);assert page.evaluate('cues.length')==1;assert page.evaluate('finished')==0;page.wait_for_timeout(2900);assert page.evaluate('finished')==1;count+=1
    page.evaluate(start);page.evaluate('result.cancelResult()');page.wait_for_timeout(1000);assert page.evaluate('cues.length')==1;assert page.evaluate('finished')==1;count+=1
    b.close();print(f'{count} result DOM/CSS scenarios passed')
