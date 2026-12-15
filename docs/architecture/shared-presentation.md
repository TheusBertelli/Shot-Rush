# Contratos compartilhados do cliente — etapa 5.3

Base funcional 1.6.2-hotfix.1a. Nenhuma mudança de regra, protocolo ou autoridade do servidor.

| Contrato | Consumidores | Invariantes |
|---|---|---|
| `gameplay/modes/ranking.js`: `rankRows(players, killsOnly, tieBreak)` | `entities/solo.js`, `ui/hud/lan-scoreboard.js` | Não modifica a entrada; eliminações primeiro; mortes e critério de exibição preservados; empate por eliminações quando solicitado; pontos FFA não alteram classificação. |
| `ui/hud/scoreboard-common.js`: `beginScoreRows`, `showFFAColumns`, `ffaColumns`, `killDeathRatio`, `scoreName` | adaptadores Solo e LAN | Cada adaptador conserva a própria assinatura de cache, colunas, identificação e cores. |
| `ui/hud/weapon-status-common.js`: `paintWeaponAim`, `paintWeaponAmmo`, `paintReloadProgress`, `pendingWeaponStatus` | adaptadores Solo/Treino e LAN | Sem estado próprio ou objetos de contexto novos; flags de ADS, visibilidade, estado de recarga e textos específicos continuam nas origens. |
| `ui/hit-feedback.js`: `presentActorConfirmation(event, audio, alive)` | `main.js`, `network/lan.js` (shot e impact) | Vivo: confirmação normal; morto: somente áudio de abate confirmado. O chamador LAN valida geração, autoria e estado da partida antes da apresentação. |

Ranking compartilhado é exclusivamente JavaScript: o servidor Python permanece autoritativo e independente. As duas chamadas de `frame()` não foram editadas. Não foi modificada a frequência de atualização do HUD. O pequeno array de classificação é copiado para preservar a entrada; não há benchmark de desempenho desta mudança. O Solo continua arredondando a largura de HP e exibindo alerta de munição; o LAN mantém largura autoritativa, estado de reconexão, ping e colunas específicas. `clearLifeFeedback`, `resetCombatHUD`, `presentAwards`, `presentAssist` e `presentConfirmation` já são compartilhados; não foi criado um segundo gerenciador de notificações.

## Auditoria da fila de medalhas

`hit-feedback.js` mantém uma única fila. Em `enqueue`, um abate recebido durante uma medalha ativa fica pendente; `queue.findIndex(v => v.key === view.key)` substitui um abate pendente pela chave comum `kill`. Não há timestamp/TTL por aviso. As prioridades podem reordenar avisos, e o áudio de confirmação é emitido antes de a fila apresentar o banner. Reproduzido em DOM e temporizadores simulados: iniciar vingança, avançar 60 ms, confirmar abate A, confirmar abate B (multi 2), avançar 1900 ms; o banner ainda mostra vingança até o fim da medalha, depois mostra `ABATE DUPLO` com detalhe B. A confirmação individual A não aparece no banner. Isso não demonstra perda de pontuação nem prova a causa de todos os sintomas visuais reais.

Os guardas `currentActorEvent`/`currentTargetEvent` e `lastEvent` do LAN permanecem intactos; assistências Solo (delta local) e LAN (snapshot) têm origens distintas. A limpeza de ciclo de vida, reconexão e temporizadores não foi generalizada porque sua ordem depende do modo. Recomenda-se tratar o atraso e a coalescência de avisos, expiração por evento, geração e simultaneidade em hotfix funcional próprio, com testes de morte, renascimento, encerramento e partida WebGL real quando disponível.
