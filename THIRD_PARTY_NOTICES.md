# Avisos de terceiros — Shot Rush

A licença MIT na raiz se aplica às partes originais do projeto sob titularidade do autor. Componentes de terceiros mantêm suas licenças e avisos originais.

| Componente | Licença | Distribuição |
|---|---|---|
| WebSockets 16.0 | BSD-3-Clause | Incluído em `server/_vendor/websockets/`; aviso em `server/_vendor/WEBSOCKETS-LICENSE.txt` |
| Three.js 0.160.1 | MIT | Dependência local obrigatória; incluída em public/vendor/. `server/setup_assets.py` obtém módulo e licença oficiais. |
| Electron 45.7.0 | MIT e licenças de componentes Chromium/Node | Empacotamento desktop; preservar `LICENSE.electron.txt` e `LICENSES.chromium.html` gerados no pacote. |
| CPython 3.14.11 | PSF e licenças de componentes | Runtime Windows embeddable; manter `python/LICENSE.txt` na distribuição. |
| electron-builder 26.18.0 | MIT | Ferramenta de build, não necessária para execução. |
| Rajdhani e Barlow | SIL Open Font License | Opcionais e locais. Redistribuir somente com os avisos OFL originais. |

| Trilhas de resultado e placar (2.3.0) | CC0 1.0 Universal (Domínio Público) | *A Legend Will Rise (Orchestral)* (`bekjan.zv`), *Tragic ambient main menu* (`Pompei2`), *Sirens in Darkness* (`boundingBox`), *Covert Action* (`food_please`) e *Simulation Unknown* (`Bobjt`) — OpenGameArt.org, masterizadas em PCM 48 kHz estéreo. |
| Foley tático de confirmação de abate (2.3.0) | CC0 1.0 Universal (Domínio Público) | *75 CC0 breaking / falling / hit sfx* (`frances`), *100 CC0 metal and wood SFX* (`Barina`), *Metal Impact Sounds* (`Hazmat Harry`) e *Equipment Clicks II* — OpenGameArt.org, combinadas e masterizadas em `ag-confirm-kill-1..10.wav`. |
| Locuções de contagem (2.3.1) | CC0 1.0 Universal (Domínio Público) | *Voiceover Pack* por Kenney Vleugels (`kenney.nl` / OpenGameArt.org, voz de Jeffrey M. Smith), masterizadas em `ag-count-three/two/one/go.wav`. |
| Locuções literais de rodada Victory e Defeat (2.3.2) | CC0 1.0 Universal (Domínio Público) | Gravações humanas *LL-Q1860 (eng)-Grendelkhan-victory.wav* e *LL-Q1860 (eng)-Grendelkhan-defeat.wav* (`Grendelkhan`, Lingua Libre / Wikimedia Commons), masterizadas em PCM 48 kHz estéreo em `public/music/round-win.wav` e `public/music/round-loss.wav`. |

O histórico das dez faixas fornecidas pelo autor na 1.3.7 está em `docs/audio-author-tracks-137.json`. O autor as declarou originais e redistribuíveis sob MIT, sem verificação independente. A confirmação de tiro na cabeça continua no banco. Os quatro passos foram revisados; as trilhas de abate e desfecho sintetizadas em Python foram substituídas na 2.3.0, as locuções de contagem sintetizadas (`meSpeak`) foram substituídas na 2.3.1 e as locuções de desfecho de rodada foram atualizadas na 2.3.2 por gravações humanas literais (*"Victory"* e *"Defeat"*) em domínio público (CC0 1.0) masterizadas offline. A música oficial do menu (`public/music/silent-extraction.mp3`, *Silent Extraction*) foi fornecida pelo autor na 2.2.1. As medições e os hashes atualizados estão em `docs/audio-mastering-200.json`, `docs/audio-mastering-210.json`, `docs/audio-mastering-212.json` e `docs/audio-mastering-221.json`. As ferramentas de importação de áudio são opcionais. Arquivos adicionais de terceiros exigem verificação independente de licença e atribuição antes de publicação.

Referências: [WebSockets](https://github.com/python-websockets/websockets), [Three.js](https://github.com/mrdoob/three.js), [Fontsource](https://fontsource.org/), [Kenney](https://kenney.nl/), [Lingua Libre / Wikimedia Commons CC0](https://commons.wikimedia.org/), [OpenGameArt CC0](https://creativecommons.org/publicdomain/zero/1.0/).
