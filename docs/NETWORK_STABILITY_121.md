# 1.2.1 — Network Stability

Base: 1.2.0 Multiplayer Experience. Motor web 1.1.5, API de compatibilidade 1.0.0, protocolo LAN 1. A física (120 Hz), produção de snapshots (30 Hz), mapas, IA, combate, áudio e frame pacing permanecem iguais. Esta versão não tenta resolver o stuttering sem VSync.

## Causa e solução

O loop `Hub.loop()` esperava todos os `ws.send()` via `asyncio.gather`, incluindo timeout de 300 ms e espera pelo fechamento de sockets lentos. Um tick de 30 Hz tem orçamento de 33,33 ms. A espera também afetava outras salas. Mensagens de lobby podiam concorrer com snapshots e a rotina de resume podia intercalar transições com o loop.

`server/outbox.py` mantém um escritor independente por conexão. `Hub.send()` apenas enfileira JSON serializado imediatamente, congelando estado mutável. A simulação não aguarda a rede. O writer entrega FIFO; snapshots consecutivos pendentes do mesmo match são coalescidos, mantendo o estado/ack mais recente e concatenando os eventos em ordem. Mensagens de controle, chat e mudança de match são barreiras. Todos os envios pós-hello, inclusive pong e erros de parsing, usam o mesmo writer. Na substituição de uma sessão, a fila antiga é aposentada antes de registrar os estados na conexão nova.

Limites: até 64 mensagens pendentes e 512 KiB de JSON por conexão (além de uma mensagem em envio), até 256 eventos por snapshot e 300 ms por envio. O writer encerra a conexão congestionada com código 1013 em vez de perder eventos silenciosamente; a limpeza tenta fechar em 200 ms antes de abortar o transporte. A reserva de reconexão continua de 120 s. Não existe replay dos eventos ocorridos durante desconexão. Os limites não garantem um teto de memória para o buffer TCP, WebSocket ou objetos Python.

## Telemetria

`GET /api/status` retorna `network`: `activeWriters`, `coalescedSnapshots`, `slowDisconnects`, `queuePeakBytes`, `ticks`, `lateTicks`, `maxTickWorkMs`. Contadores agregados desde o início do servidor, sem identificadores de usuários. `queuePeakBytes` é o maior volume pendente observado em um escritor; `lateTicks` conta trabalho concluído depois do deadline programado, e `maxTickWorkMs` inclui simulação, serialização e enfileiramento. Não medem RTT real, latência de apresentação nem FPS.

## Testes

- `python -m unittest discover -s tests -p test_outbox.py -v`: coalescência, eventos sem duplicação, congelamento de estado, barreiras de controle/match, limites de fila/eventos, cliente bloqueado com duas salas e substituição de socket.
- Iniciar servidor local e executar `python -m unittest discover -s tests -v`: regressão de WebSocket, reconexão, bots e física.
- `npm test`; `python tools/check-menu-layout.py`; `python tools/check-desktop-layout.py`.

O teste de cliente lento usa um socket simulado com `send` bloqueado, não um emulador de perda de pacotes. Os testes de WebSocket reais usam loopback. A nova arquitetura não elimina atrasos do próprio event loop, congestionamento TCP já acumulado ou limitações de CPU. A fluidez e a latência em dois computadores Windows precisam ser medidas em rede física autorizada.

## Instalação

Aplicar o patch sobre a raiz do projeto-fonte 1.2.0, executar `iniciar_desktop.bat` para testar e `gerar_executaveis.bat` para compilar. Testar F10, descoberta, conexão manual, partidas FFA/TDM, chat, saída/retorno ao lobby e reconexão. Nenhuma alteração de firewall é exigida pelo patch; restrições existentes da rede continuam aplicáveis. Use VSync ligado e 60 FPS enquanto o desbloqueio estiver em investigação.
