"""Regenerate the official icon from the author's exact square image (Pillow, build-time only)."""
from pathlib import Path
from PIL import Image
from base64 import b64encode
ROOT=Path(__file__).resolve().parents[2]
source=ROOT/'tools/desktop/assets/official-operator-icon.webp'
img=Image.open(source).convert('RGB')
if img.width != img.height: raise ValueError('A arte deve ser quadrada, sem distorção.')
assets=ROOT/'desktop/assets'
png=img.resize((1024,1024),Image.Resampling.LANCZOS)
png.save(assets/'icon.png',optimize=True)
png.save(assets/'icon.ico',sizes=[(n,n) for n in (16,24,32,48,64,128,256)])
favicon=ROOT/'public/favicon.png'
img.resize((256,256),Image.Resampling.LANCZOS).save(favicon,optimize=True)
data=b64encode(favicon.read_bytes()).decode('ascii')
(assets/'icon.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><image width="256" height="256" href="data:image/png;base64,{data}"/></svg>\n',encoding='utf8')
