"""Explicit replacement of stock bank tracks with user-owned PCM WAV files.
Never fetch audio. Keeps original backups and validates the complete selection first.
"""
from pathlib import Path
import json, shutil, argparse
from wav_info import wav_info
ROOT=Path(__file__).resolve().parents[2];BANK=ROOT/'public/audio';INBOX=ROOT/'workspace/audio-inbox';BACKUP=INBOX/'originals'
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--apply',action='store_true');args=parser.parse_args()
    INBOX.mkdir(parents=True,exist_ok=True);names=set(json.loads((BANK/'manifest.json').read_text(encoding='utf-8')));selected=[]
    for f in sorted(INBOX.glob('*.wav')):
        if f.name not in names:raise SystemExit(f'Nome não consta no manifesto: {f.name}')
        code,ch,sr,bits,n,_=wav_info(f.read_bytes());expected=2 if f.name.startswith(('ag-menu','ag-ui-','ag-confirm-','ag-count-','ag-result-')) else 1
        if (code,ch,sr,bits)!=(1,expected,48000,16) or not 0<n/sr<=(60 if f.name=='ag-menu.wav' else 12):raise SystemExit(f'Formato/duração inválidos: {f.name}; PCM16 48 kHz, {expected} canal(is)')
        selected.append(f)
    for f in selected:print(f.name)
    if not selected:print('Nenhum WAV compatível na pasta workspace/audio-inbox.');return
    if not args.apply:print('Simulação. Execute com --apply para substituir.');return
    BACKUP.mkdir(exist_ok=True)
    for f in selected:
        target=BANK/f.name;backup=BACKUP/f.name
        if not backup.exists():shutil.copy2(target,backup)
        shutil.copy2(f,target)
    print('Substituídos:',len(selected),'| Os relatórios de masterização originais não descrevem arquivos personalizados; testes do banco original podem falhar. Reinicie o jogo.')
if __name__=='__main__':main()
