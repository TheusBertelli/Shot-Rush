"""Offline installation diagnostics; never downloads files or modifies Windows."""
import json
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

def check(root=ROOT):
    results=[]
    def add(label, ok, detail, required=True):
        results.append(dict(item=label, ok=bool(ok), detail=detail, required=required))
    add('Python', sys.version_info >= (3,10), sys.version.split()[0]+' (3.10+)')
    vendor=root/'public/vendor/three.module.js'
    try:
        with vendor.open('rb') as f: head=f.read(1024).lstrip().lower()
        good=vendor.stat().st_size>100000 and not head.startswith((b'<!doctype html',b'<html'))
    except OSError: good=False
    add('Three.js local',good,'public/vendor/three.module.js; copie da instalação anterior se ausente')
    add('Licença Three.js',(root/'public/vendor/THREE-LICENSE.txt').is_file(),'public/vendor/THREE-LICENSE.txt',False)
    add('WebSockets incluso',(root/'server/_vendor/websockets/__init__.py').is_file(),'sem pip')
    for name,path in [(n.title(),n) for n in ('foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge')]:
        try:
            m=json.loads((root/f'public/js/world/{path}.json').read_text(encoding='utf-8'))
            good=bool(m['spawns']) and bool(m['blocks']) and m['width']>0 and m['depth']>0
            detail=f"{len(m['spawns'])} pontos de respawn"
        except (OSError,ValueError,KeyError,TypeError):good=False;detail='Mapa ausente ou inválido'
        add(name,good,detail)
    for file in ['public/index.html','public/lan.html','server/data/rules.json']:
        add(file,(root/file).is_file(),'arquivo essencial')
    try:
        manifest=json.loads((root/'public/audio/manifest.json').read_text(encoding='utf-8'))
        count=sum(isinstance(n,str) and Path(n).name==n and (root/'public/audio'/n).is_file() for n in manifest) if isinstance(manifest,list) else 0
    except (OSError,ValueError):count=0
    add('Amostras de áudio',count>0,f'{count} arquivo(s); sem amostras, usa áudio procedural',False)
    return results

if __name__=='__main__':
    print('ARENA AFTERGLOW 1.0.0 — DIAGNÓSTICO OFFLINE')
    results=check()
    for r in results: print(f"[{'OK' if r['ok'] else 'FALTA' if r['required'] else 'OPCIONAL'}] {r['item']}: {r['detail']}")
    print('Instalação básica pronta.' if all(r['ok'] or not r['required'] for r in results) else 'Verifique os itens obrigatórios acima e INSTALACAO.md.')
    sys.exit(0 if all(r['ok'] or not r['required'] for r in results) else 1)
