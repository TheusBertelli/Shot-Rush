"""Optional Chromium smoke of the real laboratory modules with local map fetch stub. No WebGL."""
import re,json,base64,posixpath
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]/'public';modules={}
def collect(name):
 if name in modules:return
 s=(root/name).read_text(encoding='utf8');modules[name]=''
 def imp(m):
  p=m.group(2);target=posixpath.normpath(posixpath.join(posixpath.dirname(name),p));collect(target);return m.group(1)+'ag:'+target+m.group(3)
 s=re.sub(r"(from\s*['\"])(\.[^'\"]+)(['\"])",imp,s);modules[name]='data:text/javascript;base64,'+base64.b64encode(s.encode()).decode()
collect('js/labs/ai-preview.js');html=re.sub(r'<script type="module"[^>]*></script>','',(root/'labs/ai-preview.html').read_text(encoding='utf-8'));html=html.replace('</head>','<script type="importmap">'+json.dumps({'imports':{'ag:'+k:v for k,v in modules.items()}})+'</script></head>');maps={p.stem:json.loads(p.read_text(encoding='utf-8')) for p in (root/'data/maps').glob('*.json')}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'),args=['--no-sandbox']);page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html);page.evaluate('m=>{window.fetch=async p=>({ok:true,json:async()=>m[p.split("/").at(-1).replace(".json","")]});}',maps);page.evaluate("async()=>{await import('ag:js/labs/ai-preview.js')}");page.wait_for_function("document.querySelector('#status').textContent==='Simulação ativa'",timeout=20000);page.locator('#play').click();page.locator('#step').click();page.locator('#noise').click();page.wait_for_timeout(200);print('LAB:',page.locator('#state').inner_text());print('Errors:',errors);assert not errors;assert page.locator('#scores div').count()==7;page.locator('#mode').select_option('tdm');page.wait_for_function("document.querySelector('#status').textContent==='Simulação ativa'",timeout=20000);assert page.locator('#bot option').count()==5;assert 'Personalidade' in page.locator('#state').inner_text();print('TDM: 5 bots, painel de combate e equipe OK');b.close()
