# Áudio opcional local — v0.4.4

Nenhuma gravação externa foi incorporada ao ZIP: DNS/download bloqueado no ambiente de desenvolvimento. O jogo funciona com áudio procedural revisado. Não desative TLS ou políticas da empresa.

## Instalação opcional
Em um computador autorizado, execute `preparar_audio.bat`. Ele tenta obter arquivos WAV CC0 da coleção **Various Sound Effects**, Julie Damsgaard / Spring Spring, https://opengameart.org/content/various-sound-effects-0. O código valida WAV e duração. Depois copie `public/audio/` para a instalação LAN. Não é necessário instalar pacotes. A coleção é de efeitos; não se afirma que todos são gravações reais.

Para gravações reais, a coleção **Gunshot Sounds**, de Tabasco, CC0, https://opengameart.org/content/gunshot-sounds, declara gravação de disparos. Baixe o ZIP pela página oficial, escolha trechos individuais (até 12 s), e salve com os nomes `pistol.wav`, `rifle.wav`, `shotgun.wav`, `sniper.wav` etc. Há também **Gun reload sounds**, SpringySpringo, CC0: https://opengameart.org/content/gun-reload-sounds. Não reutilize áudio de CS2/Valorant.

Formatos WAV/OGG/MP3, nomes de categoria ou `gunshot`, `explosion`, `step`, `impact`, `reload`, `death`. Variantes `-1` a `-4` são suportadas. Execute `registrar_audio.bat` após copiar os arquivos; o manifesto permite carregamento offline. As amostras individuais substituem o sintetizador, com variação de pitch, limite de vozes e posicionamento 3D. Preserve fonte, autor e licença dos arquivos adicionais que escolher. CC0: https://creativecommons.org/publicdomain/zero/1.0/

## v0.4.5 — erro de certificado
Se `preparar_audio.bat` falhar, ele abre `importar_audio.html` com links oficiais. Baixe os arquivos originais pelo navegador autorizado, mantendo o nome, para Downloads ou `workspace/audio-inbox/`. Execute `registrar_audio.bat`. O script identifica, valida e copia os WAV, sem sobrescrever amostras válidas existentes. Caso o navegador também rejeite o certificado, solicite apoio do TI ou utilize outro computador autorizado. Não há bypass de TLS.

## v0.5.15 — banco embutido
As fontes acima continuam referências opcionais. Não foi possível obter os arquivos reais nesta revisão (DNS bloqueado). O banco `ag-*.wav` é original sintetizado e já distribuído; nenhum download ou importação é necessário para jogar. Consulte `SONIC_MASTER_0515.md`.
