"""Remove only verified stock files from the retired 2.1.2 import workflow."""
from pathlib import Path
import argparse
import hashlib

ROOT = Path(__file__).resolve().parents[2]
# Text is compared with LF endings so a Windows Git checkout matches the archive.
RETIRED = {
    "audio_inbox/LEIA-ME.txt": "beb57ff4fbfae38c632b4b81c9d44f93fb58896e06d5d3b102b660aae2ffcafa",
    "docs/AUDIO_CC0.md": "1ffa1050692a8ad63ef7f8eedd405efcf98f8cb9ff4f431f1e4e3de983be42d0",
    "docs/architecture/audio-cc0.md": "c8e803c920fe8ba801d01ff976b3e0b0a8e027070f708556f50a929f483c1a17",
    "importar_audio.html": "c65d80927fe2d05d57e9d559cdbccf657b5945a99c5046fdc99c88832d0bb0a6",
    "preparar_audio.bat": "2c02169df3112de6468a6f90eb838b2f70150ef52eb4d1b0bc68b9c51c564034",
    "public/audio.zip": "06dde40baa4fb09bc47ffbbdd2ebcaca68fb46c95aa095bd2c24146131141927",
    "registrar_audio.bat": "8b0269e3db99026a8ae7fc5c49e345d8cbd8e13f710702471d6a21aecac5dd9a",
    "scripts/windows/preparar_audio.bat": "42908fa46ff5abc4caef65e91a3662c24fdee25001d34c528a8e8de476b6184b",
    "scripts/windows/registrar_audio.bat": "c738e0d3aeb96f07e39fdd9f60e9558f7861d8b7d0947fbca2a473215e4bd277",
    "tests/python/audio/test_audio_import.py": "cb4142966fdaeec5a98b0ae68869dc87c41e507870ba61908b5cc018a6580c10",
    "tests/test_audio_import.py": "cb4142966fdaeec5a98b0ae68869dc87c41e507870ba61908b5cc018a6580c10",
    "tools/audio/import_audio.py": "81561544de0296e6087d877d975aab3da2ea97597d9965e56fbb7c31f5c4502c",
    "tools/audio/replace_audio_135.py": "8509171726727caaea1486e7435e8b8fac43e3cabab125c068eba98906f26dc9",
    "tools/import_audio.py": "dd0946b20bd75f64ef878e11d40707079f9a3de0f744118f635deff7510e2d3e",
    "tools/replace_audio_135.py": "ee61de0b99cd4c0e9a0f9e3eb589a103116c4d0afafbf2106fe9036a8f7cfda1",
    "workspace/archive/audio/README.md": "f20b4855a4e0876bbb9552f71aa434484474c57efe797f1e5bb43c95dcb6e2ab",
    "workspace/archive/audio/audio.zip": "06dde40baa4fb09bc47ffbbdd2ebcaca68fb46c95aa095bd2c24146131141927",
    "workspace/audio-inbox/LEIA-ME.txt": "beb57ff4fbfae38c632b4b81c9d44f93fb58896e06d5d3b102b660aae2ffcafa"
}

def clean(root, apply=False):
    root = Path(root).resolve()
    removed, preserved = [], []
    if not (root / 'public/audio/manifest.json').is_file():
        raise ValueError('Banco oficial ausente. Confira a raiz do projeto.')
    for relative, expected in RETIRED.items():
        p = root / relative
        if p.is_symlink() or p.resolve() != p:
            preserved.append(relative)
            continue
        if not p.exists():
            continue
        if not p.is_file():
            preserved.append(relative)
            continue
        content = p.read_bytes()
        if p.suffix != '.zip':
            content = content.replace(b'\r\n', b'\n')
        if hashlib.sha256(content).hexdigest() != expected:
            preserved.append(relative)
            continue
        if apply:
            p.unlink()
        removed.append(relative)
    if apply:
        for directory in ('audio_inbox', 'workspace/audio-inbox', 'workspace/archive/audio'):
            folder = root / directory
            if folder.resolve() == folder and folder.is_dir() and not any(folder.iterdir()):
                folder.rmdir()
    return removed, preserved


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Limpa o importador antigo do Shot Rush.')
    parser.add_argument('--apply', action='store_true', help='Remover as cópias originais verificadas')
    args = parser.parse_args()
    selected, kept = clean(ROOT, args.apply)
    for name in selected:
        print('Removido' if args.apply else 'Removeria', name)
    for name in kept:
        print('Preservado por divergência ou link', name)
    print(f'{len(selected)} arquivos antigos identificados. {len(kept)} divergentes preservados.')
    if not args.apply:
        print('Simulação. Use --apply para efetivar a limpeza.')
