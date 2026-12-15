"""Real Three.js CPU-side geometry/Canvas integration, no WebGL/GPU or network.
Run CHROMIUM_PATH=/path/to/chromium python tools/validation/check-prop-rebuild.py.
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
for module in ['/js/world/build.js','/js/engine/world-resources.js','/js/engine/surface-library.js','/js/engine/textures.js']:visit(module)
ids=['foundry','metro','oasis','outpost','courtyard','industrial-zone','maze','compound','resoforge']
ids += [i+"-ffa" for i in ids]
maps=[json.loads((root/'data/maps'/f'{id}.json').read_text(encoding='utf-8')) for id in ids]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page();page.set_content('<html><head></head><body></body></html>')
    result=page.evaluate('''async ({sources,maps})=>{
      const imports={};for(const [path,s] of Object.entries(sources))imports['afterglow:'+path]=URL.createObjectURL(new Blob([s],{type:'text/javascript'}));const im=document.createElement('script');im.type='importmap';im.textContent=JSON.stringify({imports});document.head.append(im);
      const T=await import('afterglow:/vendor/three.module.js'),{buildWorld}=await import('afterglow:/js/world/build.js'),{WorldResources}=await import('afterglow:/js/engine/world-resources.js'),{surfaceProfiles}=await import('afterglow:/js/engine/surface-library.js'),{makeSurface}=await import('afterglow:/js/engine/textures.js');
      const rows=[];for(const map of maps){const snapshot=JSON.stringify(map);const pair=[];for(const legacy of [true,false]){const scene=new T.Scene(),profile=surfaceProfiles.medium,group=buildWorld(scene,map,profile,{legacy}),resources=new WorldResources(group,makeSurface,profile);let triangles=0,artTriangles=0,artMeshes=0,propMeshes=0;for(const mesh of group.children){if(!mesh.geometry)continue;const geo=mesh.geometry,n=(geo.index?.count??geo.attributes.position.count)/3*(mesh.isInstancedMesh?mesh.count:1);triangles+=n;if(mesh.name.startsWith('ember-art-')||mesh.name.startsWith('ember-prop-')){artTriangles+=n;artMeshes++;}if(mesh.name.startsWith('ember-prop-'))propMeshes++;for(const a of Object.values(geo.attributes))if(!a.array.every(Number.isFinite))throw Error('Nonfinite attribute '+map.id);}
      const snap={triangles,artTriangles,artMeshes,propMeshes,meshes:group.children.length,...resources.snapshot()};pair.push(snap);resources.applyQuality(surfaceProfiles.low,8);resources.applyQuality(surfaceProfiles.high,8);let disposal=0;for(const o of [...resources.geometries,...resources.materials,...resources.textures])o.addEventListener('dispose',()=>disposal++);const expected=resources.geometries.size+resources.materials.size+resources.textures.size;resources.dispose();resources.dispose();if(disposal!==expected)throw Error('dispose '+map.id+': '+disposal+'/'+expected);scene.remove(group);}
      if(JSON.stringify(map)!==snapshot)throw Error('Map mutation');if(pair[1].propMeshes===0||pair[0].propMeshes!==0)throw Error('Prop integration '+map.id);rows.push({map:map.id,before:pair[0],after:pair[1]});}return {type:'Real Three.js geometry and Canvas CPU integration, not WebGL or measured draw calls',rows};}''',{'sources':sources,'maps':maps})
    print(json.dumps(result,indent=2));browser.close()
