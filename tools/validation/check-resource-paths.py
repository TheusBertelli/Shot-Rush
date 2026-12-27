"""Check the relocated resources through the real local HTTP server."""
import os
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'public'


def main():
    base = 'http://127.0.0.1:' + os.getenv('PORT', '3000')
    resources = []
    for file in sorted((PUBLIC / 'data/maps').glob('*.json')):
        resources.extend((('/data/maps/' + file.name, file), ('/js/world/' + file.name, file)))
    for file in sorted((PUBLIC / 'labs').glob('*.html')):
        resources.extend((('/labs/' + file.name, file), ('/' + file.name, file)))
    for file in sorted((PUBLIC / 'js/labs').rglob('*.js')):
        resources.append(('/' + file.relative_to(PUBLIC).as_posix(), file))
    for path in ('armory/*.webp', 'js/models/weapon-features.js', 'js/engine/sky-clouds.js',
                 'music/board-*.wav', 'music/round-*.wav', 'music/silent-extraction.mp3', 'js/audio/session-tracks.js', 'js/ui/round-presentation.js', 'js/ui/finish-shot.js', 'audio/ag-result-*.wav', 'favicon.png', 'js/entities/gamepad.js', 'js/ui/gamepad.js', 'css/arena-session.css', 'css/tactical-ui.css', 'js/entities/bindings.js', 'js/ui/key-editor.js'):
        for file in sorted(PUBLIC.glob(path)):
            resources.append(('/' + file.relative_to(PUBLIC).as_posix(), file))
    if not resources:
        raise RuntimeError('No resources found')
    for path, file in resources:
        with urlopen(base + path, timeout=10) as response:
            if response.status != 200 or response.read() != file.read_bytes():
                raise RuntimeError('Resource mismatch: ' + path)
    print(f'{len(resources)} HTTP resource paths verified (including compatibility URLs).')


if __name__ == '__main__':
    main()
