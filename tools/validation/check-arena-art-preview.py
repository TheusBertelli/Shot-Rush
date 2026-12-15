"""Render actual menu miniatures in Canvas 2D. Not a game/WebGL screenshot."""
from pathlib import Path
import json,re,os,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]/'public'
ids=['foundry','metro','oasis','outpost','courtyard','industrial-zone','maze','compound','resoforge']
maps=[json.loads((root/'data/maps'/f'{name}.json').read_text(encoding='utf-8')) for name in ids]
source=re.sub(r'^import .*?;\s*','',(root/'js/ui/arena-preview.js').read_text(encoding='utf-8'),flags=re.M)
source='const MAPS={};\n'+source
html='''<html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#181c21;color:#f1e5d1;font:16px Arial;padding:24px}h1{font-size:28px;margin:0 0 8px;color:#DB9358}p{margin:0 0 20px;color:#b8c1c4}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.tile{background:#242c32;border:1px solid #41505a;border-radius:9px;padding:10px}h2{font-size:16px;margin:0 0 6px}canvas{width:100%;height:auto;display:block}</style></head><body><h1>ARENA AFTERGLOW 1.5.3 / EMBER TACTICAL</h1><p>Miniaturas isométricas reais do menu · Canvas 2D · não são capturas de WebGL</p><div class="grid"></div></body></html>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':1200},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
 page.evaluate('''async ([source,maps])=>{const {drawArena}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(source));for(const m of maps){const tile=document.createElement('div');tile.className='tile';const title=document.createElement('h2');title.textContent=m.name;const c=document.createElement('canvas');c.width=760;c.height=460;tile.append(title,c);document.querySelector('.grid').append(tile);drawArena(c,m);const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data; if(!data.some((v,i)=>i%4===3&&v>0))throw Error('Empty canvas: '+m.id);}}''',[source,maps]);assert not errors,errors;assert page.locator('canvas').count()==9
 if len(sys.argv)>1:page.screenshot(path=sys.argv[1],full_page=True)
 print('9 actual menu previews in Canvas 2D OK; no WebGL.')
 b.close()
