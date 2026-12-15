"""Optional CC0 audio importer. No TLS bypass, no third-party packages."""
import argparse, io, json, re, ssl, urllib.request, wave
from pathlib import Path

PROJECT=Path(__file__).resolve().parents[2]
ROOT=PROJECT/'public'/'audio'
BASE='https://opengameart.org/sites/default/files/'
SOURCES={'gunshot.wav':'snd_gunshot1.wav','explosion.wav':'dull_explosion.wav','step.wav':'snd_footsteps1.wav','impact.wav':'snd_bullethit.wav','reload.wav':'click.wav'}
PATTERN=re.compile(r'(pistol|smg|rifle|sniper|lmg|shotgun|launcher|gunshot|explosion|step|impact|reload|death)(-[1-4])?\.(wav|ogg|mp3)',re.I)
MAX_BYTES=24*1024*1024
try:
    from .wav_info import wav_info
except ImportError:
    from wav_info import wav_info

def valid_wav(data):
    if len(data)>MAX_BYTES:raise ValueError('Arquivo muito grande')
    _,_,sr,_,frames,_=wav_info(data)
    if not 0<frames/sr<=60:raise ValueError('Duracao fora do limite')
    return data

def usable(path):
    try:
        if not path.is_file() or not 0<path.stat().st_size<=MAX_BYTES:return False
        if path.suffix.lower()=='.wav':valid_wav(path.read_bytes())
        return True
    except (OSError,ValueError,EOFError,wave.Error):return False

def register(root):
    files=sorted(p.name for p in root.iterdir() if (PATTERN.fullmatch(p.name) or re.fullmatch(r'ag-[a-z0-9-]+\.wav',p.name)) and p.name==p.name.lower() and usable(p))
    (root/'manifest.json').write_text(json.dumps(files,indent=2)+'\n',encoding='utf8')
    return files

def import_local(root,folders):
    count=0
    for folder in folders:
        if not folder.is_dir():continue
        for dest,src in SOURCES.items():
            if usable(root/dest):continue
            for p in [folder/src,*sorted(folder.glob(Path(src).stem+' (*).wav')),folder/dest]:
                if not usable(p):continue
                try:
                    (root/dest).write_bytes(valid_wav(p.read_bytes()));print('Importado:',dest,'<-',p.name);count+=1;break
                except (OSError,ValueError,wave.Error,EOFError):continue
    return count

def download(root):
    # On Windows the default SSL context loads the Windows CA stores as well.
    context=ssl.create_default_context();failed=False
    for dest,src in SOURCES.items():
        if usable(root/dest):continue
        if failed:break
        try:
            with urllib.request.urlopen(BASE+src,timeout=8,context=context) as r:data=r.read(MAX_BYTES+1)
            (root/dest).write_bytes(valid_wav(data));print('Baixado:',dest)
        except Exception as e:
            print('Download indisponivel:',dest,e);failed=True
            print('Use o guia de importacao pelo navegador. Nenhum certificado sera ignorado.')
    return not failed

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--download',action='store_true');parser.add_argument('--from-dir',type=Path,action='append',default=[]);args=parser.parse_args()
    ROOT.mkdir(parents=True,exist_ok=True)
    import_local(ROOT,[*args.from_dir,PROJECT/'workspace/audio-inbox',PROJECT/'audio_inbox',Path.home()/'Downloads'])
    if args.download:download(ROOT)
    files=register(ROOT);print('Amostras registradas:',len(files))
    missing=[name for name in SOURCES if name not in files]
    if missing:
        print('Amostras padrao ausentes:',', '.join(missing));print('Abra importar_audio.html na pasta do jogo. O sintetizador continua ativo para sons ausentes.')
    return 0 if not missing else 2

if __name__=='__main__':raise SystemExit(main())
