# Arena Afterglow — Organização estrutural, etapa 5.1

Base: Organization Stage 4. Versão funcional: **1.6.2-hotfix.1a**. Escopo: legibilidade, convenções e auditoria estática; nenhuma correção funcional do banner, mudança de regra ou otimização medida de FPS.

## Alterações

- 107 arquivos autorais JavaScript (incluindo módulos Electron) formatados. Comparação das árvores sintáticas por TypeScript e dos comentários antes/depois, com reparse. Separação de instruções, indentação, espaços e blocos; sem mudança deliberada de lógica.
- 14 módulos Python autorais formatados com expansão de suites e instruções compactadas, espaços e comparação `ast.dump` sem posições, incluindo type comments, e tokens de comentário. Não é uma migração integral para PEP 8; expressões extensas continuam presentes.
- 17 folhas de estilo formatadas usando PostCSS. Comparação de regras, seletores, propriedades, valores, `!important`, comentários e ordem. Adição de ponto e vírgula final onde necessária para preservar o valor de propriedades customizadas ao quebrar linhas.
- 14 arquivos de testes JavaScript e 4 ferramentas de validação ajustados para aceitar espaços e quebras de linha na leitura de código. Os cenários, valores esperados e doubles de teste foram preservados. Nenhum teste desativado.
- `.editorconfig`, `docs/architecture/code-style.md`, índices e regras de engenharia atualizados. Manifestos `organization-stage5.1-formatting.json` e `organization-stage5.1-dependencies.json` registram arquivos, medidas e grafo.
- Nenhuma dependência nova no projeto. TypeScript e PostCSS foram usados apenas como ferramentas locais disponíveis no ambiente de edição. As dependências de execução permanecem iguais.

## Legibilidade (medidas estáticas)

| Arquivo | Linhas antes/depois | Maior linha antes/depois (caracteres) |
|---|---:|---:|
| main.js | 100 / 1102 | 6492 / 508 |
| lan.js | 118 / 1337 | 6776 / 1104 |
| combat-hud.js | 21 / 156 | 1926 / 271 |
| solo.js | 21 / 113 | 1114 / 602 |
| match.py | 680 / 1221 | 628 / 743 |

JS: contagem por split de LF (inclui posição vazia final). Python: splitlines. O aumento de linhas decorre de formatação; o tamanho máximo de linha em match.py aumentou com espaços em expressões ainda longas. Não foi realizada extração de funções nessa etapa.

## Auditoria de acoplamento e complexidade

112 módulos JS/desktop ativos, 261 arestas internas estáticas; 15 módulos Python autorais, 16 arestas de imports relativos internos. Nenhum ciclo detectado nos grafos analisados. Dependências dinâmicas não literais, chamadas por HTML, IPC, eventos e bibliotecas externas não são abrangidas. Os números de nós de decisão são indicadores de complexidade, não uma métrica ciclomática formal.

| Componente | Indicador | Próxima ação proposta |
|---|---|---|
| lan.js | 34 dependências internas; frame: 97 nós de decisão; onEvent: 77 | Extrair adaptadores de lobby, ciclo de partida, eventos confirmados e HUD com contratos explícitos. |
| main.js | 33 dependências internas; frame: 106 nós de decisão | Separar orquestração do Solo/Treino e apresentação do HUD, preservando ordem de execução. |
| bot-ai.js | tick: 179 nós de decisão | Auditoria própria em fase posterior; preservar escalonamento e decisões. |
| match.py | 7 dependências internas; ai: 133 e combat: 77 nós de decisão | Extrair módulos pequenos na etapa 5.4 com testes de paridade e simulação. |

Não há prova suficiente de ausência de uso para exclusão de código morto. Não foram removidas funções ou variáveis, renomeadas APIs ou centralizadas novas constantes: essas mudanças requerem verificação dos consumidores e escopo próprio.

## Testes executados

Linux, Node 22.16.0, Python 3.13.5, Chromium do sistema. Servidor local Python na porta 31991 para integração.

| Verificação | Resultado |
|---|---|
| Primeira bateria JS | 719/740 aprovados; 21 falhas de verificações estáticas/mocks de imports dependentes da formatação, incluindo quatro arquivos que não chegaram a carregar seus testes |
| Reexecução focada após ajuste de verificações | 79/79 aprovados |
| Bateria JS final completa | **759/759**, 0 falhas, 0 ignorados; 158,68 s |
| Bateria Python completa | **120/120**, 85,00 s |
| Sintaxe dos JS modificados | 121/121 |
| Sintaxe dos Python modificados | 18/18 |
| Menus DOM | 9/9 cenários |
| HUD FFA DOM com lógica Solo/LAN | 6/6 cenários; ferramenta inicialmente extraía apenas a primeira linha da função, corrigida e reexecutada |
| Treinamento F3 DOM | 3/3 resoluções |
| Desktop DOM | Splash, painel, controle de confiança, VSync e 6 cenários de sidebar aprovados |
| UX 1312 | Modais, foco, borda ativa e persistência fullscreen aprovados |
| UX 1314 | 27 cenários de contagem e fullscreen aprovados |
| Diagnóstico offline | Instalação básica pronta, 193/193 WAVs |

Os testes de código-fonte passaram a aceitar espaços e múltiplas linhas sem remover as condições de verificação. Os resultados completos finais preservam a contagem de 879 testes automatizados da etapa anterior.

## Integridade e limitações

Todos os 840 arquivos originais estão presentes: 682 idênticos e 158 modificados. Foram adicionados 5 arquivos, sem exclusões.

Preservação binária: 193/193 WAV, 22/22 JSON de mapas/auditoria, 20/20 grafos de navegação, 2/2 arquivos de regras/IA, 11/11 fixtures, 65/65 arquivos protegidos (frame pacing, código gerado, baselines e dependências vendorizadas), 13/13 HTML. A formatação integral de HTML foi adiada para evitar alterações em whitespace significativo, seletores e layout. Não houve mudança na configuração de dependências, protocolo ou versão funcional. Não houve partidas WebGL reais, compilação Electron Windows, execução BAT no Windows, LAN física, nem medições de FPS. As verificações DOM são simulações, não validação visual em partida. Banner de eliminação permanece pendente de auditoria específica.

## Instalação e próximos passos

Projeto completo: extrair em diretório novo. Patch: aplicar sobre uma cópia da etapa 4, sobrescrevendo os arquivos de mesmo caminho; não há remoções ou movimentações nesta etapa. Comandos e atalhos BAT permanecem iguais.

Próxima etapa: 5.2 — refatoração do cliente, começando por extrações de baixo acoplamento do `main.js` e `lan.js`, mantendo os loops e o contrato LAN. Evitar refatoração simultânea de IA, física e combate.

Commit: `style(codebase): format runtime modules and harden source-based regression checks`
