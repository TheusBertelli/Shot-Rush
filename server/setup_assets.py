"""Install a pinned, self-contained Three.js module and its MIT license."""
from pathlib import Path
from urllib.request import urlopen, Request
import tarfile
import io
import sys
ROOT = Path(__file__).resolve().parents[1]
VENDOR = ROOT / 'public' / 'vendor'
VERSION = '0.160.1'

def install():
    VENDOR.mkdir(exist_ok = True)
    target = VENDOR / 'three.module.js'
    license_file = VENDOR / 'THREE-LICENSE.txt'
    if target.is_file() and target.stat().st_size > 400000 and license_file.is_file() and license_file.stat().st_size > 100 and b'WebGLRenderer' in target.read_bytes():
        print('Three.js local: OK')
        return
    url = f'https://registry.npmjs.org/three/-/three-{VERSION}.tgz'
    print('Instalando Three.js local, versão', VERSION, flush = True)
    with urlopen(Request(url, headers = {'User-Agent': 'ArenaAfterglow-Setup/1.0.0'}), timeout = 60) as r:
        data = r.read(25_000_000)
    with tarfile.open(fileobj = io.BytesIO(data), mode = 'r:gz') as archive:
        module = archive.extractfile('package/build/three.module.js').read()
        license_data = archive.extractfile('package/LICENSE').read()
    if len(module) < 400000 or b'WebGLRenderer' not in module or b'export {' not in module:
        raise RuntimeError('Arquivo Three.js inválido')
    temp = target.with_suffix('.tmp')
    temp.write_bytes(module)
    license_file.write_bytes(license_data)
    temp.replace(target)
    print('Three.js instalado. O jogo não utiliza CDN em runtime.')

if __name__ == '__main__':
    try:
        install()
    except (OSError, RuntimeError, tarfile.TarError, KeyError) as exc:
        print(f'Falha ao preparar Three.js: {exc}. Consulte INSTALACAO.md para copiar os arquivos oficiais localmente; mantenha TLS habilitado.', file = sys.stderr)
        sys.exit(1)
