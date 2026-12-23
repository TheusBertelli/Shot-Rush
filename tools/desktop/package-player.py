"""Produce a browser-only Player Edition ZIP, offline, without changing source files."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[2]
PREFIX = 'shot-rush-player/'


def payload(root=ROOT):
    """Keep the runtime intact, exclude only explicitly developer-only files."""
    root = Path(root)
    selected = {}
    for tree in ('public', 'server'):
        for file in sorted((root / tree).rglob('*')):
            if file.is_symlink():
                raise ValueError(f'Symlink not allowed: {file}')
            if not file.is_file():
                continue
            rel = file.relative_to(root).as_posix()
            if rel == 'public/audio.zip' or (file.parent == root / 'public' and file.name.endswith('-preview.html')):
                continue
            if rel.startswith(('public/js/tools/', 'public/labs/', 'public/js/labs/', 'public/audio/custom/')):
                continue
            if tree == 'server' and ('__pycache__' in file.parts or file.suffix == '.pyc'):
                continue
            selected[rel] = file.read_bytes()
    for rel in ('LICENSE', 'THIRD_PARTY_NOTICES.md', 'requirements.txt',
                'tools/maintenance/check_install.py', 'docs/audio-author-tracks-137.json'):
        selected[rel] = (root / rel).read_bytes()
    for name in ('iniciar.bat', 'iniciar_lan.bat', 'instalar.bat', 'diagnostico.bat'):
        for rel in (name, 'scripts/windows/' + name):
            selected[rel] = (root / rel).read_bytes()
    selected['scripts/windows/run-python.bat'] = (root / 'scripts/windows/run-python.bat').read_bytes()
    guide = (root / 'docs/guides/player-browser.md').read_bytes()
    selected['README.md'] = selected['INSTALACAO.md'] = guide
    version = json.loads((root / 'package.json').read_text(encoding='utf-8'))['version']
    selected['distribution.json'] = (json.dumps({'profile': 'player-browser', 'version': version, 'product': 'Shot Rush', 'author': 'Estagiario da Silva'}, indent=2) + '\n').encode()
    for rel in ('public/js/entities/gamepad.js', 'public/js/ui/gamepad.js', 'public/music/board-win.wav', 'public/music/round-win.wav', 'public/music/round-loss.wav', 'public/music/silent-extraction.mp3',
                'public/music/board-loss.wav', 'public/music/board-tie.wav', 'public/index.html', 'public/lan.html', 'public/player-shell.html', 'server/app.py', 'public/vendor/three.module.js', 'public/vendor/THREE-LICENSE.txt', 'server/data/rules.json'):
        if rel not in selected:
            raise ValueError(f'Missing required file: {rel}')
    manifest = json.loads(selected['public/audio/manifest.json'])
    if len(manifest) != 198 or len(set(manifest)) != 198 or set('public/audio/' + x for x in manifest) != {x for x in selected if x.startswith('public/audio/') and x.endswith('.wav')}:
        raise ValueError('Invalid official audio bank')
    for arena in ('foundry', 'oasis', 'metro', 'outpost', 'courtyard', 'industrial-zone', 'maze', 'compound', 'resoforge'):
        for key in (arena, arena + '-ffa'):
            for directory in ('public/data/maps/', 'server/data/navigation/'):
                if directory + key + '.json' not in selected:
                    raise ValueError('Missing arena: ' + directory + key)
    return selected


def package(output, root=ROOT):
    output = Path(output)
    data = payload(root)
    checksums = ''.join(f'{hashlib.sha256(content).hexdigest()}  {name}\n' for name, content in sorted(data.items()))
    data['SHA256SUMS.txt'] = checksums.encode()
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, 'w', ZIP_DEFLATED, compresslevel=6) as archive:
        for name, content in sorted(data.items()):
            archive.writestr(PREFIX + name, content)
    with ZipFile(output) as archive:
        if archive.testzip() is not None or set(archive.namelist()) != {PREFIX + x for x in data}:
            raise ValueError('Invalid archive')
        for name, content in data.items():
            if archive.read(PREFIX + name) != content:
                raise ValueError(f'Content mismatch: {name}')
    return len(data)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    version = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
    parser.add_argument('--output', type=Path, default=ROOT / 'dist' / f'Shot-Rush-{version}-Player-Browser.zip')
    args = parser.parse_args()
    print(f'{package(args.output)} files: {args.output}')
