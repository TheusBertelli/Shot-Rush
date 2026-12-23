"""Offline installation diagnostics; never downloads files or modifies Windows."""
import json
import sys
import wave
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]

def check(root=ROOT):
    # Only the explicit player distribution omits developer labs and desktop icons.
    profile = root / 'distribution.json'
    player = False
    if profile.is_file():
        player = json.loads(profile.read_text(encoding='utf-8')).get('profile') == 'player-browser'
    results=[]
    def add(label, ok, detail, required=True):
        results.append(dict(item=label, ok=bool(ok), detail=detail, required=required))
    add('Python', sys.version_info >= (3,10), sys.version.split()[0]+' (3.10+)')
    vendor=root/'public/vendor/three.module.js'
    try:
        with vendor.open('rb') as f: head=f.read(1024).lstrip().lower()
        good=vendor.stat().st_size>400000 and not head.startswith((b'<!doctype html',b'<html'))
    except OSError: good=False
    add('Three.js local',good,'public/vendor/three.module.js; copie da instalação anterior se ausente')
    add('Licença Three.js',(root/'public/vendor/THREE-LICENSE.txt').is_file(),'public/vendor/THREE-LICENSE.txt')
    add('WebSockets incluso',(root/'server/_vendor/websockets/__init__.py').is_file(),'sem pip')
    for name,path in [(n.title(),n) for n in ('foundry','oasis','metro','outpost','courtyard','industrial-zone','maze','compound','resoforge')]:
        try:
            m=json.loads((root/f'public/data/maps/{path}.json').read_text(encoding='utf-8'))
            good=bool(m['spawns']) and bool(m['blocks']) and m['width']>0 and m['depth']>0
            detail=f"{len(m['spawns'])} pontos de respawn"
        except (OSError,ValueError,KeyError,TypeError):good=False;detail='Mapa ausente ou inválido'
        add(name,good,detail)
    for file in ['public/js/entities/gamepad.js', 'public/js/ui/gamepad.js', 'public/music/board-win.wav', 'public/music/round-win.wav', 'public/music/round-loss.wav', 'public/music/silent-extraction.mp3',
                 'public/music/board-loss.wav', 'public/music/board-tie.wav', 'public/index.html','public/lan.html','server/data/rules.json','public/data/maps/foundry.json','public/data/maps/foundry-ffa.json','server/data/navigation/foundry.json','server/data/navigation/foundry-ffa.json','public/labs/tactical-preview.html','public/favicon.png','public/player-shell.html','public/css/desktop-modal.css','public/css/menu-experience.css','public/css/match-result.css','public/labs/audio-preview.html','public/labs/animation-preview.html','public/labs/ai-preview.html','public/labs/graphics-preview.html','public/labs/materials-preview.html','public/js/labs/materials-preview.js','public/js/engine/surface-library.js','public/js/engine/surface-art.js','public/js/engine/textures.js','public/js/labs/graphics-preview.js','public/js/engine/world-resources.js','public/js/engine/decoration-lod.js','public/js/entities/ai-foundation.js','public/js/entities/ai-config.js','public/js/labs/ai-preview.js','server/ai_foundation.py','server/ai_combat.py','server/ai_adaptation.py','public/js/entities/ai-adaptation.js','public/js/entities/ai-combat.js','server/tactical_navigation.py','public/js/world/tactical-navigation.js','server/data/ai-foundation.json','desktop/assets/icon.ico','desktop/assets/icon.png']:
        developer_only = file.startswith(('public/labs/', 'public/js/labs/', 'desktop/assets/'))
        if not (player and developer_only):
            add(file,(root/file).is_file(),'arquivo essencial')
    try:
        manifest=json.loads((root/'public/audio/manifest.json').read_text(encoding='utf-8'))
        count=0
        if isinstance(manifest,list):
            for n in manifest:
                if not isinstance(n,str) or Path(n).name!=n:continue
                try:
                    with wave.open(str(root/'public/audio'/n),'rb') as w:
                        if w.getframerate()==48000 and w.getsampwidth()==2 and w.getnframes()>0 and w.getnchannels() in (1,2):count+=1
                except (OSError,EOFError,wave.Error):continue
    except (OSError,ValueError):count=0;manifest=[]
    add('Amostras de áudio',isinstance(manifest,list) and count==len(manifest)==198 and len(set(manifest))==198 and set(manifest)=={p.name for p in (root/'public/audio').glob('*.wav')},f'{count} de 198 arquivo(s)')
    return results

if __name__=='__main__':
    meta = ROOT/'distribution.json' if (ROOT/'distribution.json').is_file() else ROOT/'package.json'
    version=json.loads(meta.read_text(encoding='utf-8'))['version']
    print(f'SHOT RUSH {version} — DIAGNÓSTICO OFFLINE')
    results=check()
    for r in results: print(f"[{'OK' if r['ok'] else 'FALTA' if r['required'] else 'OPCIONAL'}] {r['item']}: {r['detail']}")
    print('Instalação básica pronta.' if all(r['ok'] or not r['required'] for r in results) else 'Verifique os itens obrigatórios acima e INSTALACAO.md.')
    sys.exit(0 if all(r['ok'] or not r['required'] for r in results) else 1)
