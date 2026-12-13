# Arena Afterglow 1.3.14 — Performance & UX Hotfix

Base: 1.3.13 Audit & Electron. Protocolo LAN 1. Esta revisão não inicia a IA tática 1.4.0, não modifica frame pacing/VSync e não muda os valores de física ou balanceamento.

## 1. Telemetria original e diagnóstico

A captura `afterglow-desempenho(5).json` é do Electron 1.3.13 em Metro, FFA, 8 bots + jogador, Intel UHD via ANGLE/D3D11, 1366×768, monitor 60 Hz, sem switches de desbloqueio. Duração 60,0085 s, 3.385 quadros. Sombras desligadas, superfície/partículas baixas, AA e Bloom ativos, escala solicitada 150%, adaptativa ativa.

| Métrica medida | 1.3.13 |
|---|---:|
| FPS médio | 56 |
| Frame P95/P99/máximo | 33,0 / 33,7 / 83,3 ms |
| 1% low | 23,39 FPS |
| CPU P95 | 11,6 ms |
| GPU média/P95/máximo (424 amostras) | 11,03 / 12,98 / 14,38 ms |
| Frames na faixa 33–50 ms / ≥50 ms | 173 / 6 |
| Frames acima de 100 ms | 0 |
| Draw calls média/P95/máximo | 53,02 / 78 / 92 |
| Triângulos média/máximo | 18.961 / 21.456 |
| Escala média/final | 130,44% / 135% |
| Drawing buffer registrado | 1844×1036 |

Um frame a 60 Hz tem orçamento de 16,67 ms. CPU e GPU podem sobrepor trabalho; não somar seus percentis. A captura mede agregados, não timings individuais por função/passagem, e não permite atribuir cada milissegundo a Bloom, shaders, bots ou compositor. Não há captura ON/OFF pareada. O CPU P95 e GPU P95 estão ambos próximos do prazo, enquanto o P95 do intervalo entre quadros é aproximadamente dois refreshes. Hipóteses apoiadas pelo código: supersampling, iluminação forward, avaliação repetida de visibilidade, trabalho visual e alocações em loops. Não é prova de uma única causa ou de um gargalo exclusivo.

A imagem renderizada com 1844×1036 tem 1.910.384 pixels; 1366×768 tem 1.049.088. Passar para resolução nativa reduz 45,08% desses pixels, não necessariamente 45,08% do tempo de GPU. O AA extra de 4× no HDR descrito no pedido **já havia sido removido na 1.3.13**; manter a correção em vez de reintroduzir MSAA.

## 2. GPU e apresentação

- `performance.js`: janela de 1,5 s; pressão quando FPS < 92% do alvo (55,2 FPS a 60 Hz) ou mais de 5% dos intervalos excedem 111% do período (~18,5 ms a 60 Hz). Reduz 15 pontos percentuais enquanto acima de 100%, chegando primeiro a 100%; abaixo disso reduz 10 pontos até piso de 75% ou cap menor escolhido pelo usuário. Só sobe 5 pontos após cinco janelas consecutivas saudáveis (≥98% do alvo e ≤1% de intervalos atrasados). Respeita limite intencional de 30 FPS. Sem resize se escala não mudou. Não altera scheduler.
- `renderer.js` / `night-light.js`: luzes de mapa visíveis conforme `surfaceDetail`: baixo 2, médio 4, alto/ultra 6 (ou menos se o mapa tiver menos). Seleção das mais próximas com índices/distâncias reutilizados, comparação quadrática e desempate estável; sem copiar e ordenar fixtures a cada atualização. Em Metro, leve compensação da iluminação hemisférica/ambiente. O número de luzes ativas no nível baixo cai até 66,7%; impacto real no shader depende do driver/Three.js e ainda precisa ser medido. A troca de qualidade pode compilar variantes de shader.
- `bloom.js`: mantém HDR de amostra única (0× MSAA adicional), blur a 1/6 em ambos e AA espacial opcional. Elimina clears de cor redundantes nas quatro passagens de tela inteira/reduzida, pois os quads opacos escrevem todos os pixels. Preserva alocação dos alvos apenas ao variar resolução. A composição final ainda custa pixels da resolução inteira. Não adiciona um novo pipeline seletivo nem novos shaders de iluminação.
- `bot-visuals.js`: frustum da câmera corrente, matriz/esfera reutilizadas; raio conservador de 2,2 m ao redor do ator. Avança pose mínima fora do frustum, pula IK/peças/labels/sombra de contato quando não visível; se disparando, mantém a pose do cano para efeitos, sem submeter peças fora da câmera. Fallback de tracer preservado. Outlines limitados a atores visíveis a até 40 m do jogador. Não muda estado físico nem regiões de dano. Laboratórios sem câmera de culling mantêm o caminho completo. Necessária inspeção WebGL de entrada no campo visual, sombras, contornos e disparos nas bordas da tela.
- `ember-vector.css`: menus interativos da partida sem blur de fundo custoso. Layout e desenho do HUD preservados.
- `hardware-graphics.js`: perfil integrado 100% de escala, sombras baixas, detalhes/partículas baixos, Bloom desligado, AA desligado, adaptativa ligada. Não modifica mouse/FOV/áudio/VSync/limite FPS.

## 3. CPU e bots

- `bot-ai.js`: mantém física e combate em 120 Hz e todas as regras/atributos da IA. Cada passo permite até uma avaliação de alvo, uma decisão pesada de estado e uma solicitação de replanejamento de combate; as demais permanecem pendentes para passos seguintes. Intervalos nominais existentes de scan/think preservados, não se introduz personalidade ou novos comportamentos táticos. Os bots continuam verificando a linha de visão de um disparo; não se aceita visão antiga para autorizar tiros. A ordem de algumas avaliações pode mudar e, portanto, a sequência de resultados de uma partida semeada não é garantidamente idêntica.
- `ballistics.js`: adiciona somente um auxiliar booleano `worldOccluded()` para a IA, com saída antecipada na primeira obstrução, usando os mesmos testes de sólidos/rampas/chão de `cast()`. O código do raycast balístico e cálculo de dano não foi alterado. Teste de equivalência em 1.980 raios semeados nos nove mapas. O número de 42 candidatos de cobertura foi preservado para não alterar a qualidade/tendência de busca; sua avaliação usa o novo LOS e orçamento de decisões, mas uma busca de cobertura individual ainda pode ser cara.
- Lista de atores, alvos e ranking de candidatos reutilizados; expiração de mortes in-place; menor criação de arrays no LOS. Foco na carga de CPU, não em modificar regras do servidor. A IA Python do LAN permanece intacta.
- `main.js` e `network/lan.js`: atualização do listener uma vez no frame em vez de no substep + frame; dados de câmera/telemetria reutilizados; caminho vazio de foguetes no Solo sem `map`/`flatMap` de projéteis. `audio.js`: caminho vazio encerra loops de foguetes existentes sem construir Set. A frequência real de áudio de movimento permanece no substep. O radar já tinha limite de 125 ms (~8 Hz) e cache de fundo estático, por isso não foi aumentado para 20–30 Hz. HUD/placar já possuíam atualizações limitadas.
- `profile.js`: troca chave de strings gerada a cada frame por comparação de campos; copia contexto somente quando muda a captura, atualiza as dimensões do buffer em estruturas existentes; reusa registros do ring buffer. Não soma CPU/GPU nem fabrica valores.
- Ainda existem alocações nos inputs/comandos de combate, eventos, interpolação de rede, movimentos de armas e demais fluxos. Não se declara zero alocações por frame nem a meta de CPU P95 <5 ms atingida. Não há heap profiler/driver Intel neste ambiente. Não houve refatoração geral de `viewmodel.js`, `effects.js` ou batching de mundo (já possui lotes estáticos por material).

### Benchmark CPU isolado antes/depois

`node tools/benchmark-hotfix-1314.mjs /caminho/para/arena-afterglow-1.3.13` (Node 22.16.0, Linux). Aquecimento de 360 ticks; 2.400 ticks medidos em Metro, oito bots e jogador imóvel com vida reposta; seis rodadas após aquecimento, ordem alternada entre versões, sementes por rodada. Sem WebGL, DOM, áudio ou Electron. Mediana estatística das seis amostras:

| Benchmark | Antes | Depois | Redução de tempo |
|---|---:|---:|---:|
| 2.400 ticks BotSquad | 430,97 ms | 338,04 ms | 21,56% |
| 10.000 consultas LOS de mesmos pares de pontos | 118,36 ms | 52,16 ms | 55,93% |

Todos os lotes LOS tiveram 3.452 respostas livres em ambas as versões; teste unitário confirma equivalência por raio. A simulação de bots pode seguir trajetórias diferentes por conta do escalonamento, então não é microbenchmark de carga idêntica. Dados brutos em `benchmark-hotfix-1314.json`. A mediana superior originalmente mostrada no progresso foi 445,83 e 345,47 ms; a tabela usa média dos dois elementos centrais (mediana estatística). Não converter esses valores em FPS, frametime ou ganho no Windows.

Também executado `node tools/benchmark-performance.mjs`, benchmark histórico de navegação e colisão sem/com índice espacial; saída em `benchmark-performance-1314.jsonl`. Não mede a diferença entre 1.3.13 e 1.3.14; não usar como evidência de ganho desta revisão.

## 4. Pausa, tela cheia e copy

A contagem anterior tinha z-index 18 contra overlay 5. Regras CSS para ready/prepare/go agora colocam a apresentação em camada 4 e, com qualquer pausa/configuração/controles/loja visível, `display:none` na contagem. O estado `hidden`, temporizador, fase de rede, som e apresentação de resultado (`end`) permanecem independentes. Ao fechar, a fase volta a aparecer apenas se ainda existir. Overlays interativos da partida ficam em camada 21, abaixo dos resultados/modais prioritários.

`fullscreen.js`: controle na seção Gráficos das duas páginas, rótulo da pausa acompanha estado real e exibe F11. Observa `fullscreenchange` e `afterglow:fullscreenchange` do host persistente. Desktop trata F11 em `before-input-event` nativo, bloqueia repetição e mantém IPC existente para a opção de menu. Browser alterna DOM fullscreen do host por tecla se esta for entregue à página; teclado bloqueado é solicitado silenciosamente quando suportado. O modo fullscreen da interface do navegador acionado por F11 reservado ao browser não é detectável de forma confiável por Fullscreen API, e o site não pode garantir interceptação de teclas reservadas pelo navegador/sistema. O checkbox representa o fullscreen real do jogo (DOM ou Electron), não o estado da barra do browser. Validação real no Windows ainda necessária.

| Antes | Depois |
|---|---|
| SEM SERVIÇOS EXTERNOS | OFFLINE E LAN |
| PREFERÊNCIAS LOCAIS | AJUSTES |
| ARENA / PRÉVIA TÁTICA | MAPA SELECIONADO |
| OPERAÇÕES / REDE LOCAL | MULTIPLAYER LAN |
| PARTIDA SOLO / PAUSADA | JOGO PAUSADO |
| TELA CHEIA / PROTEGER ATALHOS | TELA CHEIA / SAIR DA TELA CHEIA (F11) |
| PREPARAÇÃO / ARENA | PREPARE-SE |
| OPERAÇÃO INICIADA | PARTIDA INICIADA |
| CONFIGURAR / SOLO | CONFIGURAR PARTIDA |
| OPERAÇÕES / SELEÇÃO DE PARTIDA | ESCOLHA COMO JOGAR |

Também simplificados os textos de ajuste automático e VSync. Foram mantidas mensagens funcionais de falha/captura do mouse quando necessárias.

## 5. Validação e invariantes

- `npm test` (script executa `node --test tests/*.test.js`): 565/565 em 56 arquivos; segunda execução integral após a revisão. Primeira execução: 557/558, falha de regex do favicon referindo-se a 1.3.13; atualizada e reexecutada. Os novos testes cobrem pressão de frametime, luzes, LOS, orçamento de scans, contexto de telemetria, F11/copy e culling (cena simulada).
- `python -B -m unittest discover -s tests -v`: 83/83, com servidor real ativo em 127.0.0.1:3000, buildVersion 1.3.14/protocolo 1. A execução Python ocorreu após o bump; ajustes JS seguintes foram cobertos na suíte JS integral. Não é teste LAN entre dois PCs físicos.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9 na primeira execução, repetição de layout em ambiente isolado.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-desktop-layout.py`: aprovado (DOM/CSS/preload/IPC simulado).
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-ux-1314.py`: 27 cenários aprovados. HTML/CSS/phaseView reais, estados ready/prepare/go × 4 menus × 2 páginas, controle do desktop com IPC simulado e fullscreen DOM real em página isolada. Evento F11 simulado; atalho Windows real pendente. Não é partida 3D.
- `python tools/check_install.py`: código 1; faltam Three.js local e licença neste ambiente, já ausentes na base. 9 mapas, 193 WAVs e recursos essenciais OK. Não inclui bibliotecas baixadas, binários Windows, `node_modules` ou `dist`.
- 21 arquivos críticos e todos os 193 WAVs comparados byte a byte com a base, intactos. Inclui rules.json, física, match.py, rooms.py, outbox.py, frame-pacing, frame-policy, modelos, IK, recarga, balanceamento, impactos, resultado e ícones. Protocolo LAN 1, 120 Hz/30 Hz preservados. `ballistics.js` recebeu apenas o auxiliar booleano descrito, sem tocar no cast/castShot existentes. `bot-ai.js` contém otimizações, não redesign 1.4.0.

## 6. Validação Windows e nova captura (pendente)

1. Fechar o jogo e aplicar o PATCH na **1.3.13 Audit & Electron**. Se vier de outro ZIP, preferir COMPLETO e preservar `public/vendor` preparado. Executar diagnóstico e instalar Three.js somente se ausente.
2. Abrir a mesma versão de Electron/Windows, monitor 60 Hz e VSync ligado, limite igual ao da captura anterior, Metro, FFA, oito bots, mesma dificuldade e armas, 1366×768. Desligar sombras, superfície e partículas baixas, AA e Bloom ligados, escala solicitada 150%, resolução adaptativa ligada. Ativar telemetria e selecionar 60 segundos. Aquecer jogo e shaders antes de registrar; manter condições iguais, sem abrir menus nem mudar configurações na captura.
3. Exportar `afterglow-desempenho.json` ao completar 60 segundos ativos. Comparar CPU P95, GPU P95, média/P99, 1% low, escala efetiva, drawing buffer e distribuição de intervalos. A resolução adaptativa reduz custo por sacrificar supersampling; por isso comparar também a nitidez e, se desejado, duas capturas fixas 100% Bloom ON/OFF (sem adaptativa) para isolar custo do Bloom.
4. Verificar F11 na janela desktop em menu, configurações, Central LAN, pausa e combate; toggle em Gráficos, troca Solo/LAN mantendo o shell, ESC durante contagem e resultado. No navegador, testar fullscreen do jogo e retorno quando ESC sair do fullscreen. Conferir flashes, labels, outlines, visibilidade do operador e rastros em bordas do frustum, iluminação Metro baixo vs alto e Bloom ON/OFF.
5. Nenhum benchmark real de GPU/CPU/1% Low no Windows foi feito aqui. A meta de 60 FPS estáveis e CPU P95 <5 ms é objetivo, não resultado certificado. Não liberar 1.4.0 com base apenas nos testes automatizados.
