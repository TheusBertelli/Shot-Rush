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

O histórico das dez faixas fornecidas pelo autor na 1.3.7 está em `docs/audio-author-tracks-137.json`. O autor as declarou originais e redistribuíveis sob MIT, sem verificação independente. A confirmação de tiro na cabeça continua no banco. Os quatro passos foram revisados e as cinco trilhas de abate foram substituídas. A versão 2.1.2 inclui dez composições originais de abate sintetizadas por `tools/audio/streaks.py`. As medições e os hashes estão em `docs/audio-mastering-212.json`. As ferramentas de importação de áudio são opcionais. Arquivos adicionais de terceiros exigem verificação independente de licença e atribuição antes de publicação.

Referências: [WebSockets](https://github.com/python-websockets/websockets), [Three.js](https://github.com/mrdoob/three.js), [Fontsource](https://fontsource.org/).

A locução da contagem foi sintetizada com meSpeak 2.0.2 durante a produção. O jogo distribui os sons renderizados em PCM. O sintetizador e a gravação de referência ficam fora dos pacotes de jogo.
