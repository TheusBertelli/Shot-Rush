# Responsabilidades do cliente — etapa 5.2

Base funcional: 1.6.2-hotfix.1a. Esta é uma extração estrutural, sem novos modos ou alteração de regras.

## Pontos de entrada

- `public/js/main.js`: mantém estado da sessão Solo/Treino, inicialização, ações, simulação, callbacks, respawn e ciclo de vida. `updateSoloHud` e `updateCombatHud` delegam para o módulo de apresentação; `trainingHUD` consulta o adaptador de texto do treino.
- `public/js/network/lan.js`: mantém transporte, reconexão, autoridade do snapshot, previsão, estado de sala, configuração de partida e eventos. `hud` conserva guardas, ordem de atualização, cache do placar e killfeed; delega a apresentação de status e tabelas.

## Módulos especializados

| Caminho relativo a `public/js/` | Contrato |
|---|---|
| `network/lobby/room-config.js` | `config(root, s, disabled, humans)`, `readConfig(root)`, `configFields`; preserva defaults, transições FFA/TDM, valores nativos, capacidade e identidade versionada de native-controls. |
| `network/lobby/room-list.js` | `renderList(list, send, identity)`; callback de ingresso consulta identidade no clique e usa o transporte existente. |
| `ui/dom-elements.js` | `text(tag, value, cls)`; mantém textContent, sem HTML injetado. |
| `ui/hud/solo-scoreboard.js` | `renderRows(id, rows)`; preserva colunas, cache e cores Solo. |
| `ui/hud/lan-scoreboard.js` | `rankPlayers(players, matchSettings)`, `tableRows(id, rows, myId, ping, color)`; não modifica snapshot; mantém desempate, empate FFA e cache sensível ao ping. |
| `ui/hud/solo-status.js` | `paintSoloHealth(solo, trainingBody, show)`, `paintSoloWeapon(arsenal, solo, settings, aim, trainingHUD)`; estado recebido explicitamente. |
| `ui/hud/lan-status.js` | `paintLanStatus(local, latest, map, player, myId, arsenal, input, ended, connected, waitingResume)`; não altera a autoridade do servidor. |
| `ui/menus/training-controls.js` | `trainingFields`, `readTraining(targets)`, `describeTraining()`, `trainingHudText(arsenal, targets)`; normalização permanece em `entities/training-session.js`. |

Os módulos novos não iniciam partidas, não abrem sockets, não registram listeners globais e não criam objetos de contexto por frame. O formulário de sala continua registrando listeners somente ao construir o formulário, como antes. Os adaptadores acessam os mesmos IDs de DOM no momento da chamada. Os módulos de apresentação não importam os pontos de entrada.

## Próxima fase

Unificar apenas apresentação e contratos realmente equivalentes. Preservar diferenças intencionais: Solo arredonda a largura da barra de HP, LAN mantém o valor autoritativo; Solo apresenta alertas de munição, LAN usa o texto anterior; o placar LAN inclui equipe, ping e bots. Não transformar diferenças de apresentação em mudanças silenciosas de gameplay. A extração de eventos e ciclo de vida exige testes de ordem, deduplicação, respawn, encerramento e reconexão. Banner de eliminação será auditado separadamente. Os loops `frame()` permanecem idênticos nesta etapa.
