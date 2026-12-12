# Avisos de terceiros — Arena Afterglow 1.0.0

A licença MIT na raiz se aplica às partes originais do projeto sob titularidade do autor. Componentes de terceiros mantêm suas licenças e avisos originais.

| Componente | Licença | Distribuição |
|---|---|---|
| WebSockets 16.0 | BSD-3-Clause | Incluído em `server/_vendor/websockets/`; aviso em `server/_vendor/WEBSOCKETS-LICENSE.txt` |
| Three.js 0.160.1 | MIT | Dependência local obrigatória; não presente no ZIP de origem. `server/setup_assets.py` obtém módulo e licença oficiais. |
| Rajdhani e Barlow | SIL Open Font License | Opcionais; WOFF2 não presentes no ZIP de origem. Redistribuir somente com os avisos OFL originais. |

O banco `ag-*.wav` incluído é sintetizado pelo próprio projeto; não é extraído de outros jogos. As ferramentas de importação de áudio são opcionais. Arquivos adicionais de terceiros exigem verificação independente de licença e atribuição antes de publicação.

Referências: [WebSockets](https://github.com/python-websockets/websockets), [Three.js](https://github.com/mrdoob/three.js), [Fontsource](https://fontsource.org/).
