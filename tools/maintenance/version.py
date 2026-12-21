"""Check or advance the product release without touching package dependencies or old tags."""
import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
SEMVER = re.compile(r'(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)')
CURRENT = (
    'server/app.py', 'server/setup_assets.py', 'public/js/network/lan.js',
    'public/js/network/lobby/room-config.js', 'public/js/engine/profile.js',
    'public/js/audio/audio.js', 'public/js/audio/custom-bank.js',
    'public/js/labs/graphics-preview.js', 'public/js/tools/graphics-preview.js',
    'tests/integration/python/test_server.py', 'tests/integration/javascript/desktop.test.js',
    'tests/javascript/audio/official-audio-137.test.js', 'tests/desktop.test.js',
    'tests/official-audio-137.test.js', 'README.md', 'INSTALACAO.md', 'RELEASE_NOTES.md',
    'tests/README.md', 'docs/INDEX.md', 'docs/guides/desktop.md', 'docs/guides/player-browser.md',
    'docs/guides/distribution.md', 'docs/guides/lan.md'
)
CHECKS = ('ui/native-interface', 'ui/menu-stability', 'ui/menu-experience-139', 'animation/character-remodel-1310')


def load(file):
    return (ROOT / file).read_bytes().decode('utf-8')


def versions(new=None):
    pkg = json.loads(load('package.json'))
    lock = json.loads(load('package-lock.json'))
    old = pkg['version']
    if not SEMVER.fullmatch(old) or (new is not None and not SEMVER.fullmatch(new)):
        raise SystemExit('Use uma versão estável no formato X.Y.Z.')
    if old == '1.0.0' or new == '1.0.0':
        raise SystemExit('1.0.0 é o identificador reservado de compatibilidade da API.')
    if new and tuple(map(int, new.split('.'))) <= tuple(map(int, old.split('.'))):
        raise SystemExit('A nova versão deve ser superior à atual.')
    if any(m.get('name') != pkg['name'] or m.get('version') != old for m in [lock, lock['packages']['']]):
        raise SystemExit('package-lock.json diverge do produto.')
    if pkg['productName'] != pkg['build']['productName'] or pkg['productName'] != 'Shot Rush':
        raise SystemExit('Identidade desktop incorreta.')
    edits = {}
    files = [ROOT / f for f in CURRENT]
    for folder in ('desktop','public','public/labs'):
        files.extend((ROOT / folder).glob('*.html'))
    for test in CHECKS:
        files.extend([ROOT / ('tests/javascript/' + test + '.test.js'), ROOT / ('tests/' + test.split('/')[-1] + '.test.js')])
    for path in files:
        s = load(path)
        if old not in s and re.escape(old) not in s:
            raise SystemExit(f'Versão ausente ou divergente em {path.name}')
        if path.suffix == '.html':
            if any(k != old for k in re.findall(r'\?v=([\w.\-]+)', s)):
                raise SystemExit(f'Cache divergente em {path.name}')
            if re.search('arena systems|afterglow', s, re.I):
                raise SystemExit(f'Marca antiga em {path.name}')
        if new:
            # Historical reports are immutable, including links from current documents.
            if path.suffix == '.md':
                edits[path] = re.sub(r'(?<!releases/)' + re.escape(old), new, s)
            else:
                edits[path] = s.replace(old, new).replace(re.escape(old), re.escape(new))
    if new:
        # Mutate JSON fields by object path. Never search/replace through integrity, URL or version fields of dependencies.
        for obj in (pkg, lock, lock['packages']['']):
            obj['version'] = new
        for name, obj in [('package.json', pkg), ('package-lock.json', lock)]:
            edits[ROOT / name] = json.dumps(obj, ensure_ascii=False, indent=2) + '\n'
        for path, contents in edits.items():
            path.write_bytes(contents.encode('utf-8'))
        return versions()
    print(f'Shot Rush {old} · {len(files)} arquivos sincronizados · tag v{old}')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    group = args.add_mutually_exclusive_group(required=True)
    group.add_argument('--check', action='store_true')
    group.add_argument('--set', metavar='X.Y.Z')
    versions(args.parse_args().set)
