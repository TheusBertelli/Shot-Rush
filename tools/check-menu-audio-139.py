"""Isolated Chromium test: real AudioContext, menu PCM and loader; HTTP and renderer not exercised."""
from pathlib import Path
import re,json,base64,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'; imports={}
def add(p):
 p=p.resolve();name='ag/'+str(p.relative_to(root));
 if name in imports:return name
 imports[name]=''
 text=p.read_text(encoding='utf-8')
 def sub(m):return m[1]+add(p.parent/m[2])+m[3]
 text=re.sub(r"(\bfrom\s+['\"])(\.[^'\"]+)(['\"])",sub,text)
 imports[name]='data:text/javascript;base64,'+base64.b64encode(text.encode()).decode();return name
entry=add(root/'js/audio/audio.js')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 page=browser.new_page();page.set_content('<button>First gesture</button><script type="importmap">'+json.dumps({'imports':imports})+'</script>')
 # Only the real menu slot is fed to the real loader; no HTTP or WebGL needed.
 page.evaluate('''async b64=>{const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));window.fetch=async u=>u.endsWith('manifest.json')?{ok:true,json:async()=>['ag-menu.wav']}:{ok:true,arrayBuffer:async()=>bytes.buffer};const {AudioManager}=await import('ag/js/audio/audio.js');window.a=new AudioManager();a.bindGestures(document);void a.unlock();}''',base64.b64encode((root/'audio/ag-menu.wav').read_bytes()).decode())
 page.wait_for_function("a.samples.has('menu')",timeout=10000)
 page.wait_for_function("a.ctx.state==='running' && a.loops.has('menu')",timeout=6000)
 result=page.evaluate("""()=>{const src=a.loops.get('menu').src;for(let i=0;i<5;i++){a.setMode(false);if(a.musicTarget!==0)throw Error('not muted');a.setMode(true);}return {same:a.loops.get('menu').src===src,loops:a.loops.size,duration:src.buffer.duration,context:a.ctx.state,target:a.musicTarget};}""")
 print(result);assert result['same'] and result['loops']==1 and abs(result['duration']-32)<.001
 browser.close()
