# Arena Afterglow 1.6.1 — Advanced Training System

Base: 1.6.0-hotfix.4. Escopo exclusivamente local, no Campo de treinamento; protocolo LAN 1, regras competitivas, mapas, IA dos bots, motor gráfico, áudio e frame pacing permanecem inalterados (exceto identificadores de versão/cache).

## Uso

1. No menu principal, abra Campo de treinamento, selecione uma arena e entre.
2. Pressione F3 durante a sessão (também disponível no menu de pausa). A simulação pausa enquanto o painel está aberto.
3. Escolha exercício, movimento, número de alvos (1–8), velocidade (0,5×, 1×, 1,5×, 2×), colete (0/25/50), equipamento rápido ou kit da loja, reserva infinita, reabastecimento por eliminação e contrafogo.
4. Aplicar e reiniciar confirma a configuração e inicia uma sessão nova na mesma arena, com estatísticas zeradas, alvos restaurados, munição e vida restauradas e jogador reposicionado em spawn. Reiniciar exercício usa a configuração já aplicada. Cancelar/F3 conserva a sessão.

## Exercícios

- Livre: 1–8 alvos, estáticos/laterais/evasivos. Revidar é opcional e desligado por padrão.
- Tracking: movimento lateral ou evasivo, número e velocidade configuráveis. Movimento estático é normalizado para lateral.
- Flick: um alvo por vez; após eliminação, o próximo aparece em outra posição de alvo após pausa de aproximadamente 350 ms.
- Reflexo: um alvo por vez, precedido de intervalo variável de 0,6–1,8 s; mede tempo do aparecimento até o primeiro acerto. O intervalo inicial também é variável.
- Controle de recuo: um alvo estático, com recarga real e opção de desligar reabastecimento por eliminação.

Flick e Reflexo reutilizam posições distribuídas nas arenas FFA existentes; não garantem que todos os alvos estejam simultaneamente no campo de visão do jogador. O tempo até o acerto inclui localização e eventual deslocamento, não deve ser interpretado como medida isolada de reflexo humano. Não há ranking, metas de tempo ou histórico persistente nesta versão.

## Implementação

- `training-session.js`: normalização de configurações, movimento limitado ao trajeto original, seleção sem repetição imediata e estatísticas.
- `targets.js`: oito alvos pré-construídos, conjunto ativo mutável com identidade estável para o arsenal; desativa malhas e hitboxes de alvos inativos. Reutiliza recursos sem criar novas malhas durante os exercícios. Atualiza no passo fixo existente.
- `training-counterfire.js`: opção experimental de contrafogo dos bonecos, apenas no modo Livre. Após dano recebido, usa o arsenal virtual existente, atraso e verificação de oclusão. Não é IA de movimentação tática, não persegue o jogador e não possui uma nova animação de arma. O feedback usa os efeitos e áudio existentes.
- `main.js` e painel F3: reserva infinita repõe reserva, não carregador; opção de reabastecimento por eliminação separada; seleção de arma temporária na sessão não altera kit salvo na loja. HUD mostra exercício, eliminações, precisão e segundos simulados; F3 mostra disparos, acertos, dano, tempo e média até primeiro acerto quando disponível. O HUD mede disparos bem-sucedidos, não contagem individual de projéteis de escopeta.
- Sem alterações nos atributos das armas, economia, regras de sobrevivência, layouts FFA/TDM, física compartilhada ou protocolo.

## Validação realizada

- `npm test`: 742/742, suíte completa aprovada.
- `PORT=31961 python -B -m unittest discover -s tests -v` com servidor local ativo: 112/112.
- Testes JS focados: 8/8 (5 novos e 3 existentes de mapas e treino). Verificações de trajetos em todos os 72 alvos, 4 velocidades e 2 tipos de movimento; contrafogo atrasado e bloqueado por parede.
- `node tools/check-training-161.mjs`: 9/9 arenas; Three.js real, Canvas 2D simulado, sem GPU. Verifica conjunto ativo, mudança de exercício, aparecimento, medição, renascimento e armadura.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-training-layout.py`: três resoluções; interface com lógica F3 real e sessão simulada. Aplica, cancela e reinicia; não é teste de captura física do mouse ou partida.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9 cenários; `check-desktop-layout.py`: aprovado (DOM, não Electron real).
- Não realizado nesta sessão: renderização WebGL real, avaliação artística/sonora em jogo, benchmark Intel UHD, teste em Windows/Electron e LAN em dispositivos distintos. Não foram medidos ganhos de FPS.

## Instalação

Aplique o PATCH sobre 1.6.0-hotfix.4 com servidor e jogo fechados; não há exclusões necessárias. Use o pacote completo para instalação independente. Commit sugerido: `feat(training): add configurable exercises and local training controls`.

Comparação byte a byte: 257 arquivos protegidos intactos; 750 arquivos originais idênticos. PATCH: 39 arquivos; completo: 789 arquivos.
