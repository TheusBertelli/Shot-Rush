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

O banco `ag-*.wav` incluído é sintetizado pelo projeto e inclui dez faixas autorais fornecidas para a 1.3.7, declaradas pelo autor como originais e redistribuíveis sob MIT (ver `docs/audio-author-tracks-137.json`). A autoria é registrada conforme declaração recebida, sem verificação independente. As ferramentas de importação de áudio são opcionais. Arquivos adicionais de terceiros exigem verificação independente de licença e atribuição antes de publicação.

Referências: [WebSockets](https://github.com/python-websockets/websockets), [Three.js](https://github.com/mrdoob/three.js), [Fontsource](https://fontsource.org/).

A locução da contagem foi sintetizada com meSpeak 2.0.2 durante a produção. O jogo distribui os sons renderizados em PCM. O sintetizador e a gravação de referência ficam fora dos pacotes de jogo.
