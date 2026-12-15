> **Arena Afterglow 1.0.0:** este documento registra fases históricas de arquitetura. Para o estado atual, consulte o [README](../../README.md), [protocolo LAN](protocol.md) e [changelog](../../CHANGELOG.md). As versões e parâmetros antigos abaixo não descrevem necessariamente a release atual.

# Arquitetura e roteiro

> Atualização 0.5.0: consulte o README atual e `docs/releases/0.5.x/0.5.0-release.md`. As regras e os números de builds antigas abaixo são históricos. Para verificar arquivos locais, execute `diagnostico.bat`.


## Base histórica — 0.2.0 (ver atualizações em SOLO.md e ARSENAL_CORE.md)
- Frontend em módulos ES. `main.js` controla menu, treino, pausa e configurações; input isolado; física pura sem DOM/Three.js; renderizador não controla regras.
- `arena.json`: unidades em metros; X lateral, Y vertical, Z longitudinal. `blocks`: centro X/Z, dimensões w/d/h e base y; `ramps`: largura, z0/z1, alturas h0/h1; `spawns`: posição, yaw em radianos e equipe; `waypoints`: posições candidatas para futuro grafo. `map.js` oferece carregamento e seleção maximin de spawn. IA e validação de posição do servidor não existem nesta fase.
- Física: AABB horizontal aproximado de raio 0,31 m, altura 1,72/1,12 m, resolução por eixos, aceleração e desaceleração, gravidade, coyote time 85 ms, pulo por evento com velocidade vertical inicial de 7,9 m/s (ápice aproximado de 1,45 m), degrau máximo 0,32 m. Simulação fixa 120 Hz, acumulador limitado a 75 ms. Ramps compartilham alturas com geometria. Não é um motor de cápsula completo; sem colisão entre entidades.
- Render: três instâncias de materiais para blocos, instâncias para marcações/spawns; texturas geradas em Canvas, iluminação hemisférica e direcional, sombras no preset alto; pixel ratio 0,75/1/1,5 limitado pelo DPR. Sem garantias de FPS até medir no hardware real.
- Backend: WebSockets 16.0 (edição portátil) HTTP e WebSocket. Servidor lê a mesma definição de mapa. Não simula o jogo nem autoriza tiros na fase 2.
- Preferências salvas em localStorage. Sem login, banco de dados, CDN em runtime ou telemetria externa.

## Combate local — fase 2
- `weapons/config.js`: quatro armas orientadas a dados e dispersão em função da postura/movimento. Valores de dano, alcance e tempo são parâmetros de balanceamento do jogo.
- `weapons/ballistics.js`: matemática pura de raycast contra AABBs e rampas convexas, alvos segmentados, piso e distância; o alvo deve estar antes da primeira obstrução. Não depende de Three.js.
- `weapons/arsenal.js`: estado por arma, cadência, recarga, saque, munição, recuo e eventos de disparo. Tick local de 120 Hz, entradas discretas retidas até o próximo tick; futuramente o servidor deverá reimplementar e validar as regras.
- `entities/targets.js`: nove alvos estáticos declarados no mapa, geometria baseada nas mesmas dimensões das hitboxes, reaparecimento local após 2,5 s. Não são bots.
- `weapons/viewmodel.js`: cena/câmera de primeira pessoa separada, modelos compostos, animações procedurais de recuo, recarga, saque e sway. A passagem separada evita clipping com paredes.
- `weapons/effects.js`: pools de 32 traçantes, 96 partículas e 48 marcas de impacto; quantidade de partículas por impacto limitada pelo preset.
- `audio/audio.js`: ruído filtrado e osciladores com envelopes, eventos de tiro, recarga, troca, acerto, eliminação, passos e aterrissagem. PannerNode para impactos e interface de áudio posicional reutilizável por bots e jogadores remotos.
- HUD básico de combate: mira dinâmica, luneta, munição, recarga, precisão e eliminações; placar completo e radar permanecem na fase 5.

## Fase 3 — 0.3.0
- `world/navigation.js`: grafo de células de 1 m derivado das mesmas caixas e rampas físicas; A* com heap e exclusão de ilhas desconectadas.
- `entities/bot-ai.js`: FSM, percepção visual e auditiva, memória, seleção de cobertura, movimento físico, dispersão e combate com Arsenal compartilhado.
- `entities/bot-visuals.js`: visual procedural, marcha, orientação, clarão e placa de HP; hitboxes orientadas pela rotação e altura, sem sincronizar as rotações individuais de membros.
- `entities/solo.js`: cronômetro, vida, mortes, proteção e respawn do jogador. Partida solo executada no navegador, não no servidor.
- A fase 4 precisará portar ou compartilhar as regras com o servidor autoritativo. O WebSocket continua um diagnóstico, sem snapshots de partidas.

## Estrutura final planejada
```
arena-afterglow/
  instalar.bat, iniciar.bat, requirements.txt, README.md
  server/
    app.py, setup_assets.py                 [fase 1]
    rooms.py, simulation.py, protocol.py    [fase 4]
    combat.py, bots.py                     [fase 4]
  public/
    index.html, css/style.css
    vendor/three.module.js, THREE-LICENSE.txt [instalação]
    js/
      main.js
      engine/physics.js, renderer.js, textures.js
      world/arena.json, map.js, build.js
      world/navigation.js                  [fase 3]
      entities/input.js
      entities/bot.js                      [fase 3]
      entities/remote-player.js            [fase 4]
      weapons/                             [fase 2]
      audio/                               [fase 2]
      network/client.js
      network/prediction.js, interpolation.js [fase 4]
      ui/settings.js
      ui/hud.js, radar.js, scoreboard.js   [fase 5]
  docs/architecture/architecture.md, PROTOCOL.md
  tests/physics.test.js, test_server.py
```
Diretórios futuros não são arquivos vazios: serão criados na fase correspondente.

## Fases seguintes
2. Arsenal, modelos, recuo, hitscan, pooling e áudio local: implementados; áudio espacial de entidades ativas e dano recebido dependem das fases 3/4.
3. FSM PATROL/INVESTIGATE/ENGAGE/RETREAT, grafo de navegação e teste de visibilidade, quatro dificuldades, modo solo.
4. Lobby, TDM/FFA, bots no servidor, simulação autoritativa a 30 Hz, previsão e reconciliação, interpolação, reconexão, limites da partida e ping.
5. Radar de combate, kill feed, indicador de dano, placar, mira avançada, perfis gráficos e profiling em GPU integrada.

## Critérios de aceite antes de avançar
Testar as quatro armas e os alvos estáticos, recarga, mira, luneta, áudio e efeitos. Explorar as três rotas, verificar obstáculos e rampas, agachar e levantar, pular, mirar e pausar; testar sensibilidade, FOV, presets e persistência. Abrir em dois computadores autorizados na mesma rede e confirmar HTTP e ping no menu LAN. Não confundir conexão LAN com partida multiplayer: cada cliente explora sua própria simulação nesta fase.

## Fase 3.1 — 0.3.1
FFA local: BotSquad compartilha os competidores vivos com Arsenal, que atribui dano e mortes ao atacante real. SoloMatch encerra a partida pela meta de qualquer competidor ou tempo e calcula a classificação. A percepção tem cadência escalonada por bot, com checagem de visibilidade no disparo. UI local: líder, feed, placar por Tab e classificação final. Não é sincronização LAN.
