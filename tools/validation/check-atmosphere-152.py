"""Actual Canvas 2D sky validation; does not exercise Three.js or WebGL."""
import base64,json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]/'public'
def encode(s):return 'data:text/javascript;base64,'+base64.b64encode(s.encode()).decode()
night=encode((root/'js/engine/night-light.js').read_text(encoding='utf-8'))
module=encode((root/'js/engine/atmosphere.js').read_text(encoding='utf-8').replace("'./night-light.js'",json.dumps(night)))
ids=['foundry','metro','oasis','outpost','courtyard','industrial-zone','maze','compound','resoforge']
maps=[json.loads((root/f'data/maps/{i}.json').read_text(encoding='utf-8')) for i in ids]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1200,'height':900})
 page.set_content('''<style>body{margin:0;padding:24px;background:#181c21;color:#eee9df;font:16px system-ui}h1{margin:0 0 20px;color:#db9358}main{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}figure{margin:0;background:#23282e;padding:9px}canvas{width:100%;height:auto;display:block}figcaption{padding-top:6px;font-size:13px}</style><h1>Ember Tactical · Céus procedurais 1.5.2</h1><main></main>''')
 results=page.evaluate('''async ({module,maps})=>{const {arenaAtmosphere,paintSky}=await import(module),results=[];for(const map of maps){const a=arenaAtmosphere(map),c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d');paintSky(ctx,c.width,c.height,a);const pixels=ctx.getImageData(0,0,c.width,c.height).data;let hash=2166136261;for(let i=0;i<pixels.length;i++)hash=Math.imul(hash^pixels[i],16777619);const first=hash;paintSky(ctx,c.width,c.height,a);const next=ctx.getImageData(0,0,c.width,c.height).data;hash=2166136261;for(let i=0;i<next.length;i++)hash=Math.imul(hash^next[i],16777619);if(first!==hash)throw Error('nondeterministic '+map.id);const figure=document.createElement('figure'),caption=document.createElement('figcaption');caption.textContent=a.name;figure.append(c,caption);document.querySelector('main').append(figure);results.push({id:map.id,hash:hash>>>0,width:c.width,height:c.height});}return results;}''',{'module':module,'maps':maps})
 assert len(set(r['hash'] for r in results))==9,results
 print(json.dumps(results,ensure_ascii=False));print('9/9 distinct deterministic 1024x512 Canvas 2D skies. Not WebGL.')
 if os.environ.get('SKY_SCREENSHOT'):page.screenshot(path=os.environ['SKY_SCREENSHOT'],full_page=True)
 b.close()
