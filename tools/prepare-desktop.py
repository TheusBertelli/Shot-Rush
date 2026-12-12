"""Download and verify the pinned official CPython Windows x64 embeddable runtime."""
from pathlib import Path
import hashlib, io, shutil, tempfile, urllib.request, zipfile, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
VERSION='3.14.11'
SHA256='52b9775fe08eb7344068fb2ea161482cd78fdccbbe921603271cd60aaaec5964'
URL=f'https://www.python.org/ftp/python/{VERSION}/python-{VERSION}-embed-amd64.zip'
DEST=ROOT/'desktop'/'runtime'/'python'

def main():
    if sys.platform!='win32': raise SystemExit('A compilação Windows deve ser feita em Windows x64.')
    DEST.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=DEST.parent) as temp:
        stage=Path(temp)/'python';stage.mkdir()
        print('Obtendo CPython',VERSION,flush=True)
        with urllib.request.urlopen(URL,timeout=90) as response:
            payload=response.read(32_000_000)
        if hashlib.sha256(payload).hexdigest()!=SHA256: raise SystemExit('SHA-256 inválido. Build interrompido.')
        with zipfile.ZipFile(io.BytesIO(payload)) as z: z.extractall(stage)
        (stage/'python314._pth').write_text('python314.zip\n.\n../game\n',encoding='ascii')
        # Test the actual Windows binary and bundled WebSockets before packaging.
        subprocess.run([str(stage/'python.exe'),'-B','-c',f'import sys; sys.path.insert(0,{str(ROOT)!r}); import server.app; print(sys.version); print(server.app.VERSION)'],check=True,cwd=ROOT)
        if not (stage/'LICENSE.txt').exists():raise SystemExit('Licença do runtime ausente.')
        if DEST.exists():shutil.rmtree(DEST)
        shutil.move(str(stage),str(DEST))
    print('Runtime pronto:',DEST)
if __name__=='__main__':main()
