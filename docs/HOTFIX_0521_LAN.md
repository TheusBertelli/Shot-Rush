# 0.5.21-hotfix.2 — LAN Stability

Manutenção anterior à 0.5.22. A física, o arsenal, os mapas, o banco de áudio e as frequências de simulação e rede não foram alterados.

## Bots e lobby
- A versão anterior desabilitava o seletor de bots em TDM e ignorava seu valor no servidor. FFA já tinha instanciação de bots. A capacidade e a quantidade efetiva agora são explícitas e validadas pelo servidor.
- `Bots (total)` funciona em FFA e TDM. A capacidade FFA varia de 2 a 9, TDM é 6. O total configurado não reserva vagas contra humanos: o efetivo é o menor entre o configurado e as vagas livres, incluindo humanos desconectados com reserva. O lobby mostra o total efetivo. Se o número escolhido exceder as vagas após entrada de outro humano, a intenção fica preservada enquanto a capacidade permitir.
- O TDM distribui bots para a equipe com menos participantes, preserva as escolhas humanas ao mudar mapa ou dificuldade e exige adversários ativos para iniciar. A escolha de 5 bots com um humano ou 4 com dois humanos completa 3v3. Zero é válido com adversários humanos. O limite de 3 por equipe permanece.
- O seletor customizado usa o select nativo como fonte de verdade, reaproveitando o controle idempotente do hotfix.1. Configurações recebidas atualizam a prévia e os campos, e alterações ainda não aplicadas não são apagadas só por entrada/saída de humanos. O início fica indisponível até aplicar alterações, evitando iniciar com a configuração antiga.
- A IA Python e a renderização remota existente são compartilhadas por humanos e bots. Os snapshots contêm `bot`, equipe, pose, arma, vida e estatísticas; o cliente usa a mesma interpolação e placar.

## Ciclo da sala
- `room.close` (host) encerra a sala, invalida os tokens e envia `room.left` com motivo `HOST_CLOSED`. O cliente retorna ao navegador de salas e mostra modal. `room.leave` mantém a migração de anfitrião; `room.stop` retorna ao lobby. A conexão WebSocket permanece intencionalmente ativa para descoberta de salas.
- `room.restart` (host, somente após resultado) cria novo matchId e reinicia o estado de partida. Reinício automático de 12 s permanece. A reconexão recebe as configurações efetivas da partida, não a quantidade solicitada no lobby.
- Loja LAN não confirma localmente uma alteração se o envio falhar; o servidor mantém validação de créditos e aplicação no respawn.

## Validação
Executar `npm test`, `python -m unittest discover -s tests -p 'test*.py'` com servidor ativo e `CHROMIUM_PATH=/path/to/chromium python tools/check-menu-layout.py`. O último é um teste isolado de DOM/CSS sem WebGL. Testes reais usam clientes WebSocket na mesma máquina; não equivalem a testes em computadores físicos diferentes. O ZIP de origem não inclui `public/vendor/three.module.js` nem WOFF2. Preserve os arquivos da instalação local ao aplicar o patch. A renderização, pointer lock, áudio percebido e estabilidade em rede física precisam de teste manual. A auditoria não implementa a otimização de filas/ticks planejada para 0.5.22, e não certifica ausência de rubber-banding.

Resultados da manutenção: 415 testes JavaScript e 64 testes Python aprovados (479 no total). A suíte Python inclui clientes WebSocket reais em loopback, simulação dos nove mapas em FFA/TDM, preparação, bots e reinício. Validação visual 3D e rede física permanecem pendentes.
