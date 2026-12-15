"""Real Three.js CPU-side geometry/Canvas integration, no WebGL/GPU or network.
Run CHROMIUM_PATH=/path/to/chromium python tools/benchmarks/benchmark-graphics-155.py.
"""
from pathlib import Path
import os, re, json, posixpath
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]/'public'
sources={}
def visit(path):
    if path in sources:return
    sources[path]=''
    s=(root/path.lstrip('/')).read_text(encoding='utf-8')
    def repl(m):
        pre,q,spec=m.groups();resolved=posixpath.normpath(posixpath.join(posixpath.dirname(path),spec.split('?')[0])) if not spec.startswith('/') else spec.split('?')[0]
        if spec.startswith(('.','/')) and (root/resolved.lstrip('/')).is_file():
            visit(resolved);return pre+q+'afterglow:'+resolved+q
        return m.group(0)
    sources[path]=re.sub(r'''((?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+))(['"])([^'"\n]+)\2''',repl,s)
for module in ['/js/world/build.js','/js/engine/world-resources.js','/js/engine/surface-library.js','/js/engine/textures.js','/js/engine/static-geometry.js']:visit(module)
ids=['foundry','metro','oasis','outpost','courtyard','industrial-zone','maze','compound','resoforge']
ids += [i+"-ffa" for i in ids]
maps=[json.loads((root/'data/maps'/f'{id}.json').read_text(encoding='utf-8')) for id in ids]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page();page.set_content('<html><head></head><body></body></html>')
    result=page.evaluate('''async ({sources,maps})=>{
      const imports={};for(const [path,s] of Object.entries(sources))imports['afterglow:'+path]=URL.createObjectURL(new Blob([s],{type:'text/javascript'}));const im=document.createElement('script');im.type='importmap';im.textContent=JSON.stringify({imports});document.head.append(im);
      const T=await import('afterglow:/vendor/three.module.js'),{buildWorld}=await import('afterglow:/js/world/build.js'),{WorldResources}=await import('afterglow:/js/engine/world-resources.js'),{surfaceProfiles}=await import('afterglow:/js/engine/surface-library.js'),{makeSurface}=await import('afterglow:/js/engine/textures.js');
      const {geometryFootprint}=await import('afterglow:/js/engine/static-geometry.js');
      const rows=[];for(const map of maps){const snapshot=JSON.stringify(map),pair=[],exact=new Map();for(const optimize of [false,true]){const scene=new T.Scene(),profile=surfaceProfiles.medium,start=performance.now(),group=buildWorld(scene,map,profile,{optimize}),loadMs=performance.now()-start,resources=new WorldResources(group,makeSurface,profile);let triangles=0,meshes=0,staticMatrices=0;for(const mesh of group.children){if(!mesh.geometry)continue;meshes++;const geo=mesh.geometry;triangles+=(geo.index?.count??geo.attributes.position.count)/3*(mesh.isInstancedMesh?mesh.count:1);if(!mesh.matrixAutoUpdate)staticMatrices++;if(mesh.name.startsWith('ember-')){const attrs={};for(const [name,a] of Object.entries(geo.attributes)){const index=geo.index?.array,src=new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length),out=new Uint32Array((index?.length??a.count)*a.itemSize);for(let i=0;i<out.length/a.itemSize;i++){const k=(index?index[i]:i)*a.itemSize;for(let j=0;j<a.itemSize;j++)out[i*a.itemSize+j]=src[k+j];}attrs[name]=out;}if(!optimize)exact.set(mesh.name,attrs);else{const old=exact.get(mesh.name);if(!old||Object.keys(old).length!==Object.keys(attrs).length)throw Error('Art attribute mismatch '+map.id+' '+mesh.name);for(const [k,a] of Object.entries(attrs))if(a.length!==old[k].length||!a.every((v,i)=>v===old[k][i]))throw Error('Art changed '+map.id+' '+mesh.name+' '+k);}}for(const a of Object.values(geo.attributes))if(!a.array.every(Number.isFinite))throw Error('Nonfinite attribute '+map.id);}
      const snap={meshes,staticMatrices,loadMs,...geometryFootprint(resources.geometries),renderTriangles:triangles,...resources.snapshot()};pair.push(snap);for(const q of ['low','high','ultra','medium'])resources.applyQuality(surfaceProfiles[q],8);let disposal=0;for(const o of [...resources.geometries,...resources.materials,...resources.textures,...resources.instances])o.addEventListener('dispose',()=>disposal++);const expected=resources.geometries.size+resources.materials.size+resources.textures.size+resources.instances.size;resources.dispose();resources.dispose();if(disposal!==expected)throw Error('dispose '+map.id+': '+disposal+'/'+expected);scene.remove(group);}
      if(JSON.stringify(map)!==snapshot)throw Error('Map mutation');if(pair[1].geometryBytes>=pair[0].geometryBytes||pair[1].renderTriangles>pair[0].renderTriangles||pair[1].meshes!==pair[0].meshes)throw Error('Optimization regression '+map.id);rows.push({map:map.id,before:pair[0],after:pair[1],artAttributesExact:true});}return {type:'Real Three.js geometry and Canvas CPU integration, controlled optimize=false/true; no WebGL or measured draw calls/FPS',rows};}''',{'sources':sources,'maps':maps})
    print(json.dumps(result,indent=2));browser.close()
