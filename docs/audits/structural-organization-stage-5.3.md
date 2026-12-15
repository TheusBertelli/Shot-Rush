# Arena Afterglow — Organização estrutural 5.3: responsabilidades compartilhadas

Base: 1.6.2-hotfix.1a — Organization Stage 5.2. Versão funcional preservada.

## Implementação

- `public/js/gameplay/modes/ranking.js`: classificação compartilhada pelo Solo (`entities/solo.js`) e pelo LAN (`ui/hud/lan-scoreboard.js`); preserva ordem por eliminações, mortes, desempate específico (nome no Solo, cor no LAN) e modo de empate por eliminações. Não modifica as entradas. Pontos FFA não decidem vitória.
- `public/js/ui/hud/scoreboard-common.js`: controle de atualização da tabela, visibilidade de colunas FFA, assistências/pontos/melhor sequência, K/D e estilo do nome. Os adaptadores mantêm suas colunas e assinaturas de cache próprias.
- `public/js/ui/hud/weapon-status-common.js`: mira, munição, progresso de recarga e mensagens compartilhadas. Os adaptadores preservam as diferenças de vida, mira após morte, avisos de munição e reconexão.
- `public/js/ui/hit-feedback.js`: `presentActorConfirmation` substitui três blocos repetidos nos pontos de entrada; confirmações póstumas continuam apenas sonoras. Guardas de autoria, geração, estado da partida e deduplicação LAN permanecem nos locais anteriores. Não altera fila, símbolos, prioridades, animações, sons ou duração.
- `tests/javascript/ui/shared-presentation.test.js`: cinco novos testes. `tools/validation/check-ffa-hud.py` passa a incluir as funções compartilhadas reais no teste DOM, sem remover cenários.
- Documentação dos contratos em [shared-presentation.md](../architecture/shared-presentation.md).

## Auditoria funcional (não corrigida nesta etapa)

Foi reproduzido um comportamento existente usando DOM e relógio simulados: medalha de vingança ativa; dois abates confirmados enquanto a medalha aparece; após os 1900 ms da medalha, o banner exibe apenas `ABATE DUPLO` referente à segunda vítima. A fila agrega pela chave `kill` e não expira avisos individualmente. O áudio é emitido no momento da confirmação, antes do banner pendente. Estes são riscos verificáveis de atraso e substituição de avisos, não uma prova de perda de pontuação ou da causa de todos os sintomas do usuário. A correção funcional fica para o hotfix reservado. Limpeza de ciclo de vida e timers já compartilhados não foram reestruturados; as diferenças de ordem Solo/LAN e de origem das assistências devem ser preservadas.

## Validação

Linux, Node 22.16.0, Python e servidor local na porta 31993. Chromium headless para validação DOM. Resultados reais:

| Verificação | Resultado |
|---|---|
| JavaScript — bateria anterior completa | 766/766 aprovados, 0 falhas (216,70 s) |
| JavaScript — cinco novos testes, executados separadamente | 5/5 aprovados |
| Python — bateria completa | 120/120 aprovados, 0 falhas (180,78 s) |
| Total distinto de testes automatizados | 891/891 |
| Testes focados (inclui 5 novos e 11 existentes) | 16/16 |
| Comparações determinísticas de classificação contra fórmulas anteriores | 3000/3000 equivalentes (verificação adicional, não somada à bateria) |
| Menus DOM | 9/9 |
| HUD FFA Solo/LAN DOM | 6/6 |
| Treinamento F3 DOM | 3/3 |
| Desktop DOM | Splash, painel, confiança, VSync e 6 cenários de sidebar aprovados |
| Módulos JavaScript alterados/novos — sintaxe e HTTP | 11/11, conteúdo HTTP igual ao disco |
| Grafo estático de imports relativos em public/js (exclui baselines históricos) | 111 módulos; nenhum caminho ausente ou ciclo detectado |
| Diagnóstico offline | Aprovado, 193/193 WAVs |

A descoberta da bateria principal JS aconteceu antes da criação do novo arquivo de testes; os cinco novos cenários foram executados separadamente. As duas funções `frame()` foram comparadas textualmente com a etapa 5.2 e permanecem idênticas. Nenhuma dependência externa adicionada. O array de ranking é copiado para preservar a entrada; não houve medição de custo ou alegação de melhora de FPS.

## Integridade e limitações

Servidor, desktop, regras, mapas, navegação, física, arma/balanceamento, áudio, HTML/CSS e políticas de FPS/VSync não foram modificados. Não houve teste em partida WebGL real, Windows/Electron real, benchmark de FPS ou rede LAN física; testes de rede loopback e DOM não substituem esses cenários. Nenhuma mudança no protocolo LAN nem no número de versão funcional. Sem arquivos movidos ou excluídos.

## Instalação

Projeto completo: extrair em diretório novo. Patch: aplicar exclusivamente sobre a etapa 5.2. Abra a pasta interna `arena-afterglow/` e copie o conteúdo para a raiz do projeto, sobrescrevendo os arquivos existentes. Os scripts BAT mantêm os caminhos. Teste manual recomendado: iniciar Solo e LAN, abrir TAB, alternar arma, recarregar, morrer, renascer e verificar os resultados. Próxima etapa: 5.4, refatoração conservadora do servidor Python, sem alterar autoridade, tick, protocolo ou simulação. O bug do banner continua pendente de hotfix funcional.

Commit: `refactor(client): share scoreboard, weapon HUD and combat confirmation logic`

## Manifesto final

856 arquivos de origem, 846 binariamente idênticos, 10 modificados, 6 novos, 0 excluídos. Total: 862 arquivos. Patch: 16 arquivos.

Arquivos modificados:
- `docs/INDEX.md`
- `public/js/entities/solo.js`
- `public/js/main.js`
- `public/js/network/lan.js`
- `public/js/ui/hit-feedback.js`
- `public/js/ui/hud/lan-scoreboard.js`
- `public/js/ui/hud/lan-status.js`
- `public/js/ui/hud/solo-scoreboard.js`
- `public/js/ui/hud/solo-status.js`
- `tools/validation/check-ffa-hud.py`

Arquivos novos:
- `docs/architecture/shared-presentation.md`
- `docs/audits/structural-organization-stage-5.3.md`
- `public/js/gameplay/modes/ranking.js`
- `public/js/ui/hud/scoreboard-common.js`
- `public/js/ui/hud/weapon-status-common.js`
- `tests/javascript/ui/shared-presentation.test.js`
