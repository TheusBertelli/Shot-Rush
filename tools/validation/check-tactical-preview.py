"""Run real tactical Canvas and UI modules with map HTTP reads substituted by local JSON."""
from pathlib import Path
import os, re, json, posixpath
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]/'public'
sources={}
def visit(path):
    if path in sources:return
    sources[path]=''
    code=(ROOT/path.lstrip('/')).read_text(encoding='utf-8')
    def replace(m):
        pre,q,spec=m.groups()
        if not spec.startswith('.'):return m.group(0)
        resolved=posixpath.normpath(posixpath.join(posixpath.dirname(path),spec));visit(resolved)
        return pre+q+'afterglow:'+resolved+q
    sources[path]=re.sub(r'''((?:\bfrom\s*|\bimport\s+))(['"])([^'"\n]+)\2''',replace,code)
entry='/js/labs/tactical-preview.js';visit(entry)
ids=['foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge']
files={f'/data/maps/{id}.json':json.loads((ROOT/f'data/maps/{id}.json').read_text(encoding='utf-8')) for id in ids+[id+'-ffa' for id in ids]+['tactical-audit']}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',(ROOT/'labs/tactical-preview.html').read_text(encoding='utf-8')))
    page.evaluate('''async ({sources,files,entry})=>{window.fetch=async path=>({ok:Object.hasOwn(files,path),json:async()=>JSON.parse(JSON.stringify(files[path]))});const imports={};for(const [path,s] of Object.entries(sources))imports['afterglow:'+path]=URL.createObjectURL(new Blob([s],{type:'text/javascript'}));const im=document.createElement('script');im.type='importmap';im.textContent=JSON.stringify({imports});document.head.append(im);await import('afterglow:'+entry);}''',dict(sources=sources,files=files,entry=entry))
    page.wait_for_function("document.querySelectorAll('#stats div').length===5")
    assert page.locator('#arena option').count()==9
    for id in ids:
        page.locator('#arena').select_option(id)
        name=files[f'/data/maps/{id}.json']['name']
        page.wait_for_function("name=>document.querySelector('#note').textContent.startsWith(name)",arg=name)
        assert page.locator('#stats div').count()==5
        page.locator('#mode').select_option('ffa');page.wait_for_function("name=>document.querySelector('#note').textContent.startsWith(name)&&document.querySelector('#note').textContent.endsWith('FFA')",arg=name);page.locator('#roof').check();page.locator('#nav').uncheck()
        page.locator('#mode').select_option('tdm');page.wait_for_function("name=>document.querySelector('#note').textContent.startsWith(name)&&document.querySelector('#note').textContent.endsWith('TDM')",arg=name);page.locator('#roof').uncheck();page.locator('#nav').check()
        assert page.locator('#plan').evaluate("c=>c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]>0")
        print(id,'OK')
    assert not errors,errors
    browser.close()
