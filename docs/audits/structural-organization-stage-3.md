# Arena Afterglow — Structural & Codebase Evolution / Etapa 3

Base: Organization Stage 2. Versão funcional 1.6.2-hotfix.1a e protocolo 1 preservados.

## Alterações
- 82 arquivos JavaScript e 34 Python realocados por domínio, incluindo 5 arquivos de integração de cada linguagem. Arquivos mistos não foram divididos, para preservar os cenários. Seis arquivos receberam nomes funcionais; demais nomes históricos foram conservados.
- 11 fixtures e doubles realocados em physics, combat, ai, maps e doubles, com conteúdos byte a byte idênticos.
- Executor `tools/validation/run-tests.mjs`: descoberta determinística por categoria, sem globs do shell, seleção de uma ou várias categorias, listagem e propagação de códigos de saída. `npm test` mantém a bateria completa JS; `npm run test:js -- combat weapons` seleciona domínios; `npm run test:integration` executa a integração JS.
- Descoberta Python recursiva via pacotes `__init__.py`. `python -B -m unittest discover -s tests -t . -v` executa todos os testes; integração requer servidor local em execução e PORT correspondente. Guia em `tests/README.md`.
- Imports e URLs relativos, caminhos de fixtures, gerador de fixture física, benchmark de dano, workflow Windows, README e instruções de QA atualizados. Manifesto de caminhos em `docs/audits/organization-stage3-moves.json`. Nenhum gerador destrutivo foi executado; os relatórios históricos mantêm os caminhos da época.
- Nenhuma dependência nova, mudança de jogabilidade, modificação do banner ou incremento de versão.

## Integridade
Os 820 arquivos originais da etapa 2 continuam presentes por mapeamento; 127 foram movidos, 719 permanecem binariamente idênticos e 101 receberam atualizações de conteúdo. Todos os nomes de cenários JS e métodos Python foram conferidos. Os 480 arquivos de `public/`, `server/`, `desktop/` e BATs de execução conferidos permanecem byte a byte idênticos; 193 WAVs preservados. Os 11 fixtures permanecem idênticos. Nenhum teste ou asserção removido deliberadamente.

## Validação real
Linux, Node 22.16.0, Python 3.13.5, Chromium do sistema. Servidor local HOST=127.0.0.1 PORT=31987 para integração Python. Sem falhas nas baterias reportadas.

| Verificação | Resultado |
|---|---|
| `npm test` | 759/759 aprovados, 0 falhas, 115,1 s |
| `python -B -m unittest discover -s tests -t . -v` | 120/120 aprovados, 121,7 s |
| Executor JS, seleção integration (após classificação final) | 47/47 aprovados, 43,5 s |
| Executor JS, seleção desktop | 5/5 aprovados |
| Python, seleção combat | 21/21 aprovados |
| Descoberta unittest | 120 testes |
| Executor JS, listagem e categoria inválida | 13 categorias; código 2 para desconhecida |
| Menus DOM/CSS | 9/9 aprovados em três resoluções |
| Interface desktop DOM | splash, conexão, controles, VSync simulado, 6 cenários sidebar aprovados |
| Diagnóstico offline | 193/193 áudios; instalação básica pronta |

Durante a bateria JS, quatro arquivos já executados foram reclassificados em integration/javascript, sem alterações de conteúdo ou profundidade. A bateria completa original terminou 759/759 e a categoria final foi reexecutada integralmente (47/47). Os testes Python incluíram HTTP e WebSocket reais no loopback. Não foi executado o workflow Windows, BAT em Windows, compilação Electron, partida WebGL real, LAN entre computadores físicos ou medição de FPS. As verificações de interface foram simuladas em DOM; não validam a qualidade visual real do combate. O banner de eliminação continua pendente de auditoria funcional própria.

## Instalação e continuidade
Extraia em pasta nova, evitando duplicatas antigas. Os mesmos atalhos BAT da raiz e versão do jogo são preservados. Consulte `tests/README.md` para os novos comandos. Próxima etapa: recursos e dados (mapas, recursos, laboratórios e caminhos compartilhados). Ainda não há refatoração interna de gameplay.

Commit: `chore(tests): organize test suites and shared fixtures by domain`
