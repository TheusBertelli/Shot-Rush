Shot Rush — 193 arquivos WAV oficiais. O manifesto e as métricas ficam em manifest.json e docs/audio-mastering-1313.json. As músicas de placar ficam em public/music.

A contagem usa quatro chamadas em inglês. A faca usa dez efeitos. Para regenerar esses 14 WAVs em ambiente de produção, instale NumPy, SciPy, Node e execute npm install --prefix <pasta> mespeak@2.0.2, depois python tools/audio/arena_cues.py <pasta>. Os jogadores utilizam apenas os arquivos locais já renderizados.

Para regenerar os 14 sons originais do RPG-7 com NumPy e SciPy, use python tools/audio/launcher.py. Os arquivos mono em PCM16 a 48 kHz utilizam as chaves do banco oficial.
