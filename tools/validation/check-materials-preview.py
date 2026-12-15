"""Real Canvas 2D material generation + isolated gallery DOM; no WebGL claims."""
import base64,json,os,posixpath,re,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]/'public';modules={}
def encode(s):return 'data:text/javascript;base64,'+base64.b64encode(s.encode()).decode()
def collect(name):
 if name in modules:return
 s=(root/name).read_text(encoding='utf-8');modules[name]=''
 def imp(m):
  target=posixpath.normpath(posixpath.join(posixpath.dirname(name),m.group(2)));collect(target);return m.group(1)+'ag:'+target+m.group(3)
 s=re.sub(r"(from\s*['\"]|import\(['\"])(\.[^'\"]+)(['\"])",imp,s);modules[name]=encode(s)
collect('js/labs/materials-preview.js');html=re.sub(r'<script type="module"[^>]*></script>','',(root/'labs/materials-preview.html').read_text(encoding='utf-8'));html=html.replace('</head>','<script type="importmap">'+json.dumps({'imports':{'ag:'+k:v for k,v in modules.items()}})+'</script></head>')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1366,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
 page.evaluate("async()=>{await import('ag:js/labs/materials-preview.js')}");page.wait_for_function("document.querySelector('#summary').textContent.startsWith('20 superfícies')");assert page.locator('.tile').count()==20
 if len(sys.argv)>1:page.screenshot(path=sys.argv[1],full_page=True)
 rows=page.evaluate('''async()=>{const {surfaceKinds,surfaceProfiles,estimateSurfaceBytes}=await import('ag:js/engine/surface-library.js'),{renderSurface}=await import('ag:js/engine/surface-art.js');const rows=[];for(const [quality,profile] of Object.entries(surfaceProfiles)){let bytes=0,ms=0,generated=0;for(const kind of surfaceKinds){const start=performance.now(),r=renderSurface(kind,profile);ms+=performance.now()-start;bytes+=estimateSurfaceBytes(r.spec);for(const [canvas,expected] of [[r.color,r.spec.width],[r.height,r.spec.relief],[r.roughness,r.spec.rough]]){if(!expected){if(canvas!==null)throw Error('Unexpected map');continue;}if(canvas.width!==expected||canvas.height!==Math.round(expected*r.spec.aspect))throw Error('Wrong dimensions '+kind);const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let min=255,max=0;for(let i=0;i<data.length;i+=4){min=Math.min(min,data[i]);max=Math.max(max,data[i]);if(data[i+3]!==255)throw Error('Alpha hole '+kind);if(canvas!==r.color&& (data[i]!==data[i+1]||data[i]!==data[i+2]))throw Error('Nonlinear data map');}if(max-min<2)throw Error('Blank texture '+kind);generated++;}}rows.push({quality,generated,estimatedBytes:bytes,canvasGenerationMs:ms});}const a=renderSurface('metal',surfaceProfiles.low).color,b=renderSurface('metal',surfaceProfiles.low).color;if(a.toDataURL()!==b.toDataURL())throw Error('Non-deterministic');return rows;}''')
 page.locator('#quality').select_option('low');page.wait_for_function("document.querySelector('#summary').textContent.startsWith('20 superfícies')");assert page.locator('.tile canvas').count()==20;page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors;print(json.dumps({'type':'Canvas 2D real; generation times are exploratory, not GPU measurements','rows':rows,'determinism':True,'layout':True},indent=2));b.close()
