# Protocolo LAN — versão 1 (Shot Rush)

Desde a 2.1.0, a entrada na arena exige confirmação do cliente. Use a mesma versão do jogo no host e nos clientes. A negociação continua em 1. Clientes antigos não enviam a confirmação necessária.

O servidor recusa a entrada durante a preparação e ignora confirmações de outra partida ou vida. A pessoa em espera permanece fora da simulação de combate. Em `snapshot.players`, `awaitingEntry` indica espera. O campo `shop` distingue `open` (troca imediata), `base` (fora da base), `locked` (bloqueada) e `respawn` (kit do próximo retorno). Nos abatidos, `fallX` e `fallZ` descrevem a direção horizontal da queda no mundo.

Endpoint `/ws` no mesmo host/porta HTTP. JSON UTF-8. O servidor fornece `welcome` com `phase:5`, `tickRate:30`, `id` temporário. O cliente inicia com `hello`, `v:1`. O antigo diagnóstico de ping continua compatível. O servidor limita mensagens de entrada a 4096 bytes e 60 mensagens/segundo por conexão. O limite não se aplica a snapshots de saída.

| Direção | Mensagem | Dados principais |
|---|---|---|
| C→S | hello | v:1 |
| S→C | welcome | id, phase, tickRate |
| C→S | ping | n |
| S→C | pong | n, serverTime |
| C→S | room.list | — |
| S→C | room.list | rooms (id, name, mode, map, players, botsEffective, maxPlayers, phase) |
| C→S | room.create | name, nick, kit, settings |
| C→S | room.join | roomId, nick, kit, team opcional |
| S→C | session | id, token secreto para reconexão |
| C→S | resume | token (120 s após queda) |
| S→C | room.state | roomId, name, hostId, settings, phase, players, botsEffective, canStart |
| C→S | room.configure | settings; apenas host, lobby |
| C→S | room.team | team; somente lobby |
| C→S | match.enter | matchId, gen após a contagem e a confirmação local |
| C→S | room.loadout | kit, vest e, em partida, matchId e gen |
| S→C | loadout.accepted | matchId, kit e vest aceitos em partida. Erros possíveis incluem INVALID_LOADOUT e LOADOUT_LOCKED |
| C→S | room.start | —; apenas host |
| S→C | room.start | roomId, settings efetivas, matchId |
| C→S | input | matchId, seq, yaw, pitch, forward/back/left/right, shift/sprint/crouch/jump, fire/press/reload/ads, select/cycle, auto |
| S→C | snapshot | matchId, tick, ack, left, players, slots privados, scores, ended, winner, restart, events, rockets |
| C→S | room.stop | —; apenas host |
| C→S | room.restart | apenas host, partida encerrada |
| C→S | room.close | apenas host, encerra sala e invalida tokens |
| C→S | room.leave | — |
| S→C | room.left | reason=HOST_CLOSED no fechamento pelo host |
| S→C | error | code |

`settings` aceita `mode` (ffa/tdm), `map` (foundry/oasis/metro/outpost/courtyard/industrial-zone/maze/compound/resoforge), `maxPlayers` (2–9 FFA, 6 TDM), `bots` (0–8 FFA ou 0–5 TDM, limitado à capacidade menos uma vaga humana; o total efetivo é limitado às vagas livres incluindo reservas de reconexão), `difficulty`, `limit` (5–100), `seconds` (60–1200). As mensagens de movimento não aceitam coordenadas, vida ou dano do cliente: campos extras são descartados. Entradas válidas são consumidas a no máximo uma por tick, com fila limitada a oito; sem entradas o servidor simula comandos neutros. `ack` confirma o último comando processado. Ângulos são finitos, pitch limitado e yaw normalizado.

O servidor usa quatro subpassos físicos de 1/120 s por tick de 30 Hz. Snapshots completos são produzidos a 30 Hz e contêm poses, armas, vida, respawn, estatísticas e eventos discretos. O cliente usa previsão local, reconciliação com replay de comandos pendentes, prévia de subpassos locais e interpolação remota de 75 ms. Eventos de tiros são confirmados pelo servidor; não existe rewind de hitboxes ou compensação histórica de latência nesta versão.

O mapa é lido do mesmo JSON servido ao navegador; parâmetros e grafos de navegação do servidor são gerados com `node tools/generators/generate-lan-data.mjs` durante o desenvolvimento, sem Node.js em execução. Os bots LAN têm uma implementação Python própria de patrulha, investigação, combate e cobertura; não são réplicas exatas da IA Solo.

O modo LAN usa HTTP/WS local sem TLS. Não use senhas, não exponha à Internet e só use rede autorizada. Tokens são temporários e mantidos em memória no servidor; reiniciar o processo encerra todas as salas.

### Entrega de snapshots desde 1.2.1

A simulação não aguarda operações de envio. Cada conexão tem um escritor FIFO. Se dois snapshots consecutivos do mesmo match estiverem pendentes, somente o estado mais recente é enviado, incluindo os eventos discretos de ambos na ordem original de `eventId`. Um snapshot já em envio não é substituído. Mensagens de controle, chat e transições de partida são barreiras de ordem. Não há alteração do formato JSON nem do protocolo 1.

A fila pendente é limitada a 64 mensagens, 512 KiB serializados e 256 eventos por snapshot. Envio bloqueado por 300 ms ou estouro de fila provoca encerramento 1013; o cliente pode usar o fluxo `resume` existente. A reconexão restaura estado atual, não reenvia eventos de combate perdidos durante a desconexão. A entrega efetiva pode ficar abaixo de 30 Hz quando houver congestionamento. Não há garantia de reduzir a latência física da rede ou dados já acumulados no TCP.
