"""Register explicitly supplied PCM16 48kHz files already in public/audio/custom.
The stock bank remains untouched. No network or game-file extraction.
"""
from pathlib import Path
import json, hashlib, wave, struct, math
ROOT=Path(__file__).resolve().parents[2]; BANK=ROOT/'public/audio'; CUSTOM=BANK/'custom'
def main():
    names=set(json.loads((BANK/'manifest.json').read_text(encoding='utf-8'))); CUSTOM.mkdir(exist_ok=True)
    tracks=[]; digest=hashlib.sha256()
    for p in sorted(CUSTOM.glob('*.wav')):
        if p.name not in names: raise SystemExit(f'Nome inválido: {p.name}')
        with wave.open(str(p),'rb') as w:
            expected=2 if p.name.startswith(('ag-menu','ag-ui-','ag-confirm-','ag-count-','ag-result-')) else 1
            if (w.getnchannels(),w.getsampwidth(),w.getframerate())!=(expected,2,48000) or not 0<w.getnframes()/48000<=(60 if p.name=='ag-menu.wav' else 12): raise SystemExit(f'Formato ou duração inválidos: {p.name}')
            samples=[x[0] for x in struct.iter_unpack('<h',w.readframes(w.getnframes()))]
            if not samples or max(map(abs,samples))>=32767 or sum(x*x for x in samples)/len(samples)<1: raise SystemExit(f'Silêncio ou clipping: {p.name}')
        digest.update(p.name.encode());digest.update(p.read_bytes());tracks.append(p.name)
    dest=CUSTOM/'pack.json';tmp=CUSTOM/'pack.json.tmp';tmp.write_text(json.dumps({'schema':1,'revision':digest.hexdigest()[:16],'tracks':tracks},indent=2)+'\n', encoding='utf-8');tmp.replace(dest)
    print(f'{len(tracks)} faixas registradas. Reinicie o jogo.')
if __name__=='__main__':main()
