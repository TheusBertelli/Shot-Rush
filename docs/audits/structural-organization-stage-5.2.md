# Arena Afterglow — Organização estrutural 5.2: refatoração do cliente

Base: 1.6.2-hotfix.1a — Organization Stage 5.1. A versão funcional permanece 1.6.2-hotfix.1a.

## Escopo e decisões

Extração conservadora de oito módulos: `network/lobby/room-config.js`, `network/lobby/room-list.js`, `ui/dom-elements.js`, `ui/hud/solo-scoreboard.js`, `ui/hud/lan-scoreboard.js`, `ui/hud/solo-status.js`, `ui/hud/lan-status.js`, `ui/menus/training-controls.js` (todos sob `public/js/`). Os contratos completos estão em [Responsabilidades do cliente](../architecture/client-responsibilities.md).

`main.js` passou de 1101 para 1028 linhas e `network/lan.js` de 1336 para 1204 linhas (splitlines, sem posição final vazia), total de 205 linhas retiradas dos pontos de entrada. A lógica foi transferida, não descartada. Formulários e placares mantêm defaults, IDs, cache, tipos e ordem das operações. O ingresso de salas ainda consulta a identidade no clique. Os adaptadores de status recebem o estado explicitamente, preservam os textos e diferenças Solo/LAN e não introduzem um objeto de contexto por atualização. O URL versionado de native-controls é o mesmo nas duas importações LAN e no HTML.

As funções `frame()` dos dois pontos de entrada, `onEvent()` e `startMatch()` do LAN, `reset()`, `start()`, `recordDamage()` e `combatEvent()` do Solo são textualmente idênticas à etapa 5.1. `acceptSnapshot()` e `connect()` do LAN receberam somente as chamadas com argumentos explícitos para classificação e renderização da lista de salas. O resto da lógica de sessão, eventos, killfeed, estado e transporte permanece nos pontos de entrada. Não foi feita uma reescrita integral do cliente. O servidor e o desktop não foram modificados.

Foram ajustados dois arquivos de teste estático (nine-arenas, native-interface) e três ferramentas de validação DOM (menu, FFA, treino) para consultar os módulos reais nas novas localizações, preservando as condições anteriores. Adicionado `tests/javascript/ui/client-extraction.test.js`, sete testes: ranking e empates, colunas/cache/ping, ingresso em salas, tipos de configuração, normalização do treino, status Solo e status LAN/reconexão. Não há dependência nova.

## Validação realizada

Linux, Node 22.16.0, Python 3.13.5; Chromium headless e servidor Python real em loopback, porta 31992. Os testes novos foram executados separadamente porque a descoberta da bateria JS original havia ocorrido antes da criação do arquivo.

| Verificação | Resultado |
|---|---|
| JavaScript — bateria original completa (`npm test`) | 759/759, 0 falhas, 213,19 s |
| JavaScript — sete novos testes (`node --test tests/javascript/ui/client-extraction.test.js`) | 7/7, 0 falhas |
| Python — bateria completa | 120/120, 0 falhas, 224,79 s |
| Total dos cenários automatizados distintos | 886/886 |
| Menus DOM | 9/9 cenários |
| HUD FFA Solo/LAN DOM | 6/6 cenários |
| Treinamento F3 DOM | 3/3 resoluções |
| Desktop DOM | Splash, painel, confiança, VSync e 6 cenários de sidebar aprovados |
| Sintaxe dos 2 pontos de entrada e 8 módulos novos | 10/10 |
| HTTP real dos mesmos 10 módulos | 10/10, conteúdo idêntico ao disco |
| Grafo estático de imports relativos no cliente (exclui baselines históricos e vendor) | 108 módulos, 279 arestas; nenhum caminho relativo ausente ou ciclo detectado |
| Diagnóstico offline | Instalação básica pronta, 193/193 WAVs |

## Integridade e limitações

Todos os 845 arquivos originais permanecem no pacote, oito modificados (dois pontos de entrada, dois testes, três ferramentas de validação e índice de documentação). Os 837 restantes são binariamente idênticos. Onze arquivos adicionados (oito módulos, um teste e dois documentos). 856 arquivos no projeto completo; 19 no patch. Sem exclusões, renomeações ou movimentações. Preservados todos os 193 WAVs, mapas, regras, grafos de navegação, CSS, HTML, servidor, desktop, frame pacing e dependências. O manifesto de versão funcional não foi modificado.

A tentativa de abrir `http://127.0.0.1:31992/` no Chromium retornou `net::ERR_BLOCKED_BY_ADMINISTRATOR`; não houve partida WebGL real. Não houve teste Windows, compilação Electron real, medição de FPS ou LAN física. As ferramentas DOM e os testes de integração não substituem essas verificações. A refatoração não corrige o banner de eliminação; o problema continua pendente. A unificação das responsabilidades compartilhadas, extração de ciclo de vida e eventos mais acoplados ficam para etapa 5.3 e auditorias específicas, sem transferência da autoridade do servidor.

## Instalação e sequência

Projeto completo: extrair em diretório novo. Patch: extrair na raiz da etapa 5.1, sobrescrevendo os arquivos de mesmo caminho; se o ZIP contém `arena-afterglow/`, abra essa pasta e copie seu conteúdo para a raiz correspondente. Não é necessário excluir arquivos. Atalhos BAT e procedimentos permanecem iguais. Recomenda-se testar manualmente menus, ingresso LAN, placar TAB, respawn, proteção, mira/munição e F3. Próximo passo: 5.3, unificação de responsabilidades comuns sem alterar regras, com atenção especial à apresentação dos eventos e ao banner.

Commit: `refactor(client): extract lobby, scoreboard and HUD presentation modules`
