# Arena Afterglow

**Motor 1.6.2-hotfix.1q · Desktop 1.6.2-hotfix.1q · Protocolo LAN 1 · Licença MIT · Windows / navegador**

**FPS tático 3D para navegador, em português, com partidas offline e multiplayer em rede local.**

Arena Afterglow combina movimentação responsiva, combate de arena e uma estética industrial low-poly. Jogue sozinho, treine sua mira ou reúna amigos na mesma rede, sem contas, serviços externos ou servidor de internet. O projeto usa JavaScript modular, Three.js e um servidor Python autoritativo.

## 1.6.2-hotfix.1q — Abates no FFA, rosto, AWP e caixas

No FFA, cada retrato mostra o total de abates. Segure a tecla do placar para consultar os nomes. O mata-mata em equipe mantém os nomes na faixa. A atualização também ajusta o encaixe da máscara com os olhos, corrige a sobreposição na lateral da AWP e renova o som dos passos e das aterrissagens sobre caixas de madeira.

Veja as [notas da 1q](docs/releases/1.6.x/1.6.2-ffa-face-awp.md). Com o servidor Developer em execução, confira o [rosto ampliado](http://127.0.0.1:3000/labs/animation-preview.html?inspect=face), a [AWP em movimento](http://127.0.0.1:3000/labs/animation-preview.html?inspect=sniper) e a opção **Madeira · caixas** no [laboratório de áudio](http://127.0.0.1:3000/labs/audio-preview.html).

## 1.6.2-hotfix.1p — Placar, áudio e controles

O relógio fica entre os retratos dos jogadores. No mata-mata em equipe, os totais azul e vermelho aparecem ao lado do tempo. Abra o placar para conferir eliminações, mortes e outras estatísticas. O fim da partida ganhou animações e músicas próprias para vitória, derrota e empate. O menu e os nove equipamentos também têm novos sons.

Em **Configurações → Controles → Configurar teclas**, clique em uma ação e pressione a tecla desejada. Para atribuir um botão do mouse, clique novamente sobre a mesma ação com esse botão. Esc cancela. Se a tecla já estiver ocupada, as duas ações trocam de atalho.

Na edição Developer, abra a [prévia de placar e áudio](http://127.0.0.1:3000/labs/session-preview.html) com o servidor em execução. Consulte o [relatório da 1p](docs/releases/1.6.x/1.6.2-interface-audio.md) e o [guia do build automático para Windows](docs/guides/desktop.md#github-actions).

## 1.6.2-hotfix.1o — Vanguarda · Etapa 8 de 8

O jogo ajusta o detalhe do uniforme e do equipamento de cada operador conforme o espaço que ele ocupa na imagem. Aproximar a luneta ou aumentar a resolução preserva mais detalhe. A arma e as mãos na sua câmera mantêm a geometria completa.

No [comparador](http://127.0.0.1:3000/labs/animation-preview.html), pause a caminhada e selecione **Detalhe à direita**. Compare também uma recarga na câmera de equipamento. Veja a [instalação sobre a 1n](INSTALACAO.md) e o [relatório de geometria e validação](docs/releases/1.6.x/1.6.2-vanguard-lod.md).

## 1.6.2-hotfix.1n — Caminhada, spray e colunas

A arma acompanha a passada com menos oscilação. Os operadores apoiam o peso sobre o pé em contato com o chão. As colunas agora têm a base e o topo fechados. O spray das três automáticas recupera parte do recuo em pausas curtas e deixa a correção manual do mouse chegar à mira.

Confira o [comparador de caminhada](http://127.0.0.1:3000/labs/animation-preview.html?reference=1j) e o [controle de intervalo entre tiros](http://127.0.0.1:3000/labs/tactical-preview.html#spray). Veja o [relatório da 1n](docs/releases/1.6.x/1.6.2-walk-spray-columns.md).

## 1.6.2-hotfix.1m — Arenas, animações e controle de spray

Experimente a MP5, a AK-47 e a M249 contra uma parede do Treino. Mantenha a mira parada na primeira rajada. Na segunda, puxe para baixo e corrija o desvio lateral. Compare os padrões por disparo no [laboratório tático](http://127.0.0.1:3000/labs/tactical-preview.html#spray). A AK-47 custa 5 créditos. A M249 e a Helios custam 4 cada.

As 18 plantas receberam ajustes de cobertura e circulação. As caixas assentam sobre o apoio, o horizonte tem novas silhuetas e os impactos reagem ao material atingido. No [comparador de animações](http://127.0.0.1:3000/labs/animation-preview.html), escolha **Inspeção** ou **Correr, frear e agachar**. Veja [como aplicar o patch sobre a 1l](INSTALACAO.md) e o [relatório da 1m](docs/releases/1.6.x/1.6.2-arenas-spray.md).

## 1.6.2-hotfix.1l — Arenas competitivas · Etapa 8.5

As nove arenas ganharam plantas de equipes e de mata-mata livre. O Treino usa a variante livre. Na Foundry, atravesse sob a ponte para escapar da linha de tiro superior. Na Oasis, alterne entre a arcada e as vielas. No Metro, use as aberturas entre os trens para trocar de plataforma. As placas A, Meio e B identificam regiões para as chamadas da equipe. O movimento responde mais cedo ao soltar as teclas e conserva a componente lateral ao deslizar por uma parede.

Com o servidor da edição Developer ligado, abra o [laboratório tático](http://127.0.0.1:3000/labs/tactical-preview.html) para ver as plantas, os nascimentos e os tempos estimados até os setores. Veja [como aplicar o patch](INSTALACAO.md) e o [relatório da etapa 8.5](docs/releases/1.6.x/1.6.2-competitive-arenas.md). Atualize o host e os clientes antes de jogar em LAN.

## 1.6.2-hotfix.1k — Vanguarda · Etapa 7 (Movimento e poses)

Ao correr, o equipamento acompanha os passos. Ao saltar, o operador recolhe as pernas e flexiona os joelhos na aterrissagem. A recarga da RPG-7 deixa mais espaço para o cotovelo. A queda começa na eliminação, inclusive em salas com 1, 3 ou 5 segundos de respawn.

Na edição Developer, execute `iniciar.bat` e abra o [comparador de animações](http://127.0.0.1:3000/labs/animation-preview.html). Compare a 1j à esquerda e a 1k à direita. Escolha **Respawn → 5 s** para observar a queda e o retorno. Experimente **Recarga em ângulo** e **Cancelar recarga** com a RPG-7. Consulte o [relatório da etapa 7](docs/releases/1.6.x/1.6.2-vanguard-motion.md).

## 1.6.2-hotfix.1j — Vanguarda · Etapa 6 (Materiais e superfícies)

Na câmera local, as mangas têm trama, a madeira tem veios e as peças de aço e borracha refletem a luz de formas diferentes. Nos operadores do Solo e da LAN, o contraste entre as placas, o uniforme e o equipamento preserva a identificação de cada participante.

Para comparar, execute `iniciar.bat` na edição Developer e abra o [laboratório](http://127.0.0.1:3000/labs/animation-preview.html?reference=1i). Escolha **AK-47** e **Inspeção**, pause e mova **Direção da luz**. O lado esquerdo mostra a 1i e o direito mostra a versão atual com os materiais da 1j. Troque para **3ª pessoa** para ver os materiais do operador. Consulte o [relatório da etapa 6](docs/releases/1.6.x/1.6.2-vanguard-surfaces.md).

## 1.6.2-hotfix.1i — Vanguarda · Etapa 5 (Arsenal em terceira pessoa)

Os oito modelos de armas e a faca tática agora seguem a direção Vanguarda nas mãos dos bots do Solo e dos operadores remotos da LAN. A câmera local continua com o arsenal da 1h. Os alvos geométricos do Treino permanecem iguais.

Na edição Developer, execute `iniciar.bat` e abra o [comparador com o arsenal da 1h](http://127.0.0.1:3000/labs/animation-preview.html?reference=1h). A vista atual também inclui os materiais da etapa 6. Em **Nas mãos**, arraste para conferir as duas versões durante a recarga. Selecione **Equipamento isolado · 3ª** para girar as silhuetas em repouso. Consulte o [relatório da etapa 5](docs/releases/1.6.x/1.6.2-vanguard-world-arsenal.md).

## 1.6.2-hotfix.1h — Vanguarda · Etapa 4 (Arsenal em primeira pessoa)

Os nove equipamentos da câmera local ganharam novas silhuetas e acabamentos em Solo, Treino e LAN. A terceira pessoa continua na etapa 2, com os equipamentos originais. Preservamos as luvas, poses e animações da 1g.

Para rever a etapa 4, abra o [comparador com a câmera da 1g](http://127.0.0.1:3000/labs/animation-preview.html?reference=1g). Selecione **Câmera → Modelo 3D** para girar o equipamento sem os braços. Volte a **Jogador / frontal** para ver o resultado na câmera local. Consulte o [relatório da etapa 4](docs/releases/1.6.x/1.6.2-vanguard-arsenal.md).

## 1.6.2-hotfix.1g — Vanguarda · Etapa 3 (Primeira pessoa)

Os braços, punhos e luvas vistos pela câmera local agora seguem a direção Vanguarda em todas as nove armas no Solo, Campo de Treinamento e Multiplayer LAN. As mangas cobrem o antebraço com reforço facetado, os punhos trazem vedação e marca âmbar discreta, e as luvas fechadas têm placa dorsal articulada, palma própria e polegar dedicado. Os modelos das armas e os operadores em terceira pessoa da 1f permanecem inalterados.

Na edição Developer, abra o [comparador de animações](http://127.0.0.1:3000/animation-preview.html) com `?reference=1f` para rever os braços antigos à esquerda. Consulte o [relatório da etapa 3](docs/releases/1.6.x/1.6.2-vanguard-first-person.md) para medições e limites de validação.

## 1.6.2-hotfix.1f — Proporções e contornos dos operadores

Ajustamos o capacete, a largura dos ombros, o alcance dos braços e a altura do quadril. O contorno acompanha o corpo em movimento e deixou de realçar separadamente cada peça do equipamento. As áreas de dano e a câmera de primeira pessoa permanecem iguais.

Na edição Developer, use o [comparador de modelos](http://127.0.0.1:3000/animation-preview.html) com `?reference=1e` em terceira pessoa para comparar as proporções. Marque **Ocultar contornos** para avaliar as proporções. Consulte o [relatório da correção](docs/releases/1.6.x/1.6.2-vanguard-fit.md) para ver as medições e os limites da validação.

## 1.6.2-hotfix.1e — Vanguarda · Etapa 2

Os operadores em terceira pessoa usam o novo modelo no Solo e na LAN. As equipes e os jogadores do FFA têm marcações nos ombros, no capacete, nas pernas e nas costas. As três variações de acabamento compartilham a mesma silhueta. Os braços da câmera local entram na próxima etapa.

Na edição Developer, inicie o servidor com `iniciar.bat` e abra o [comparador](http://127.0.0.1:3000/animation-preview.html). Se a porta mudar, use a indicada pelo servidor. Para ver as costas e o perfil, selecione Giro completo ou use a câmera Órbita. A Player Edition inclui os novos personagens em partida. Veja o [relatório da etapa 2](docs/releases/1.6.x/1.6.2-vanguard-operators.md).

## 1.6.2-hotfix.1d — Vanguarda · Etapa 1

O estudo 3D apresenta a direção B para personagens e equipamentos. Na edição Developer, execute `iniciar.bat` e abra [a maquete](http://127.0.0.1:3000/vanguard-preview.html) ou [o comparador de animações](http://127.0.0.1:3000/animation-preview.html). Use a porta indicada pelo servidor se for diferente. A versão 1d manteve na partida os modelos da 1c. A Player Edition exclui os laboratórios.

Veja o [guia visual](docs/design/vanguarda.md) e o [relatório de validação](docs/releases/1.6.x/1.6.2-vanguard-foundation.md).

## 1.6.2-hotfix.1c — Sequência de abates

O banner e o som acompanham os abates na mesma vida, mesmo quando há uma pausa entre eles. As medalhas ficam abaixo do nome do adversário. A animação do quinto nível acompanha os abates seguintes, com a contagem real no título. Veja as [notas da correção](docs/releases/1.6.x/1.6.2-kill-progression.md).

## 1.6.2-hotfix.1b — Combat Notification Stability

Abates imediatos no banner único, medalhas pendentes limitadas e com expiração, resumo de conquistas simultâneas e supressão de replay na reconexão LAN. Menu com sete entradas em ambas as rotas, transição preparada antes da troca e tratamento de falhas. Consulte [relatório](docs/releases/1.6.x/1.6.2-combat-notification-stability.md).

## Structural & Codebase Evolution — conclusão da etapa 6

A evolução estrutural foi concluída na versão `1.6.2-hotfix.1a` (LAN 1). As etapas 1–5.5 organizaram documentação, ferramentas, testes, recursos, código cliente/servidor e reduziram trabalho redundante no HUD e nos snapshots. A etapa 6 separa a distribuição do código-fonte da edição para jogadores. Consulte [distribuição](docs/guides/distribution.md) e [índice técnico](docs/INDEX.md). Extraia a edição completa em uma pasta nova ao migrar de versões anteriores à reorganização. A atualização 1b corrige o agendamento das notificações.

## 1.6.2-hotfix.1a — FFA Feedback & Notification Unification

Banner único para abates rápidos, sequências de vida e eventos FFA. Assistências confirmadas, HUD de desempenho, proteção e prorrogação mais claros. Veja [relatório](docs/releases/1.6.x/1.6.2-ffa-feedback.md).

## 1.6.2-hotfix.1 — FFA Evolution

Rivalidades, assistências, pontuação de desempenho e sequências no FFA. Veja [relatório](docs/releases/1.6.x/1.6.2-ffa-evolution.md).

## 1.6.2 — Game Modes Foundation

Configurações de respawn e prorrogação, melhorias de seleção de nascimento. Veja [relatório](docs/releases/1.6.x/1.6.2-game-modes.md).

## 1.6.1 — Advanced Training System

Menu F3 com exercícios, quantidade, velocidade, escudos, seleção rápida de equipamento, munição e estatísticas. Veja [relatório](docs/releases/1.6.x/1.6.1-advanced-training.md).

## 1.6.0-hotfix.4 — Combat Polish & Stability

Feedback local de combate isolado por geração de renascimento, limpeza de indicadores e confirmações sonoras e feedback de dano no treino. Veja [relatório](docs/releases/1.6.x/1.6.0-hotfix-4-combat-polish.md). Todos os participantes LAN devem atualizar juntos.

## 1.6.0-hotfix.3 — Survival Mechanics

Regeneração após 6 s sem combate, recuperação parcial de munição nas partidas e reabastecimento completo no treinamento. Veja [relatório](docs/releases/1.6.x/1.6.0-hotfix-3-survival.md). Todos os participantes LAN devem atualizar juntos.

## 1.6.0-hotfix.2 — Damage & Weapon Balance

Calibração de três equipamentos, preservando cadência, economia e sobrevivência. Veja [relatório](docs/releases/1.6.x/1.6.0-hotfix-2-damage-balance.md). Todos os participantes LAN devem atualizar juntos.

## 1.6.0-hotfix.1 — Gunplay & Weapon Handling

Perfis individuais de recuo e recuperação, sequência de disparos por intervalo e dispersão acumulada compartilhada entre Solo, previsão LAN e servidor. Veja [relatório](docs/releases/1.6.x/1.6.0-hotfix-1-gunplay.md). Todos os participantes LAN devem atualizar juntos.

## 1.6.0 — Combat Evolution: primeira etapa

Mira dinâmica coerente com a dispersão efetiva, estabilidade Solo/LAN durante equipagem e recarga, resposta visual diferenciada da Helios e feedback de dano/armadura com intensidade limitada. As regras de dano, economia e cadência permanecem intactas. Veja [Combat Evolution](docs/releases/1.6.x/1.6.0-combat-evolution.md).

## 1.5.5 — Graphics Optimization & Stability

Compactação exata de vértices, união de regiões uniformes do piso e matrizes locais estáticas. O laboratório gráfico informa bytes de atributos e índices da arena. Veja [relatório](docs/releases/1.5.x/1.5.5-graphics-optimization.md).

## 1.5.4 — Visual Effects & Environment

Efeitos ambientais temáticos nas 18 variantes de arena, com qualidade independente e opção de desligar. Partículas de combate continuam separadas; movimento reduzido desativa efeitos ambientais. Compare a configuração no `/labs/graphics-preview.html`. Veja [relatório](docs/releases/1.5.x/1.5.4-visual-effects.md).

## 1.5.3-hotfix.6 — Mode Layouts & Training

Nove temas, 18 layouts físicos: FFA sem bases, TDM com bases, novas caixas de madeira e Campo de treinamento independente. Use F3 durante o treino para configurar movimento e coletes dos alvos. Veja [relatório](docs/releases/1.5.x/1.5.3-hotfix-6-mode-layouts-training.md).

## 1.5.3-hotfix.5 — Deathmatch Identity Rework

Nove layouts independentes, com topologias e ritmos próprios para FFA/TDM. Recuperação da arquitetura temática anterior à padronização das três rotas, novas coberturas e circuitos autorais, spawns FFA revisados e navegação regenerada. Veja `/labs/tactical-preview.html` e [relatório](docs/releases/1.5.x/1.5.3-hotfix-5-deathmatch-layout.md). Todos os clientes LAN devem usar a mesma versão.

## 1.5.3-hotfix.3 — Ember Tactical: Full Arena Prop Rollout

Após aprovação visual do piloto Foundry/Metro pelo autor, as sete arenas restantes receberam modelos volumétricos e paletas temáticas. Foundry e Metro permanecem inalterados artisticamente. Abra `/labs/props-preview.html` para comparar objetos sob os nove perfis. Validação visual e de desempenho das novas arenas ainda pendente. Veja [relatório](docs/releases/1.5.x/1.5.3-hotfix-3-prop-rollout.md).

## Atualização 1.5.3 — Ember Tactical: Arena Overhaul

- Nove arenas com kits arquitetônicos específicos, acabamentos de caixas e luminárias e volumes de fundo fora da área jogável.
- Detalhes agrupados por região e nível de detalhe, utilizando o controle de distância existente.
- Geometria física, iluminação local, regras e protocolo preservados. Validação visual WebGL e desempenho no Windows pendentes.
- Consulte [relatório técnico](docs/releases/1.5.x/1.5.3-arena-overhaul.md).

## Atualização 1.5.2 — Lighting & Atmosphere

- Nove perfis atmosféricos, céu alinhado à luz direcional, neblina fora do volume jogável e sombreamento estático leve.
- Laboratório gráfico inclui diagnóstico de atmosfera; sem novos passes de pós-processamento. Veja `docs/releases/1.5.x/1.5.2-lighting-atmosphere.md`.

## Atualização 1.5.1 — Material & Texture System

- Biblioteca Ember Tactical com 20 superfícies e variantes, cor 256/512/1024, relevo e rugosidade seletivos; troca de qualidade sem acumular texturas antigas.
- Galeria real Canvas 2D em `/labs/materials-preview.html`, vinculada ao laboratório gráfico.
- Veja `docs/releases/1.5.x/1.5.1-material-texture-system.md`.

## Atualização 1.5.0 — Graphics Engine Overhaul

- Direção Ember Tactical, inventário de recursos por arena, LOD decorativo conservador e laboratório gráfico em `/labs/graphics-preview.html`.
- Veja `docs/releases/1.5.x/1.5.0-graphics-engine.md` e `docs/design/ember-tactical.md`.

## Atualização 1.4.5 — AI Optimization & Stability

- Consultas booleanas de visibilidade LAN, filtragem acústica antecipada e redução de alocações dos bots.
- Reaquisição após renascimento, decaimento da adaptação por tempo de simulação e fallback de equipamento LAN.
- [Auditoria e validação](docs/releases/1.4.x/1.4.5-ai-optimization-stability.md).

## Atualização 1.4.4 — Difficulty & Adaptation

- Quatro dificuldades diferenciadas por reação, erro de mira, estabilização, tamanho de rajada, percepção e avaliação de risco, sem multiplicadores de dano ou velocidade exclusivos dos bots.
- Adaptação local por observações confirmadas: distância de confronto e pressão de ameaças, influência gradual e limitada na distância preferencial e na cobertura; memória descartada ao renascer.
- Configuração única JS/Python e indicadores no laboratório de IA. [Relatório técnico](docs/releases/1.4.x/1.4.4-ai-difficulty-adaptation.md).

## Atualização 1.4.3 — Humanized Combat & Teamwork

- Mira progressiva, rajadas com recuperação, perfis de armas e personalidades para os bots.
- Rádio tático de curto alcance entre bots da mesma equipe, com memória aproximada e destinos distintos.
- Sem alterar física, balanceamento, protocolo ou renderer. Veja `docs/releases/1.4.x/1.4.3-ai-combat-teamwork.md`.

## Atualização 1.4.1 — Tactical Navigation

- Rotas ponderadas por tráfego próximo, aliados e ameaça observada; grafo físico e rampas preservados.
- Cobertura local verificada por linha de visão, recuo quando não há cobertura e patrulha com memória de destinos.
- Recuperação de bloqueios pelo progresso real até o waypoint, sem teleporte; laboratório mostra destino, cobertura, expansões A* e recuperações.
- [Relatório técnico](docs/releases/1.4.x/1.4.1-tactical-navigation.md).

## Atualização 1.4.0 — AI Foundation

- Política de decisões por utilidade compartilhada entre Solo e LAN: combate, cobertura, recuo, recarga, investigação, busca e patrulha.
- Visão limitada pelo campo visual e obstáculos, confirmação em duas avaliações, memória com expiração e audição por eventos da simulação.
- Laboratório 2D de IA: `http://127.0.0.1:3000/labs/ai-preview.html` (ajuste a porta se necessário).
- A física, balística, rede e os modos de Bloom da 1.3.15 são preservados. A navegação foi ampliada em 1.4.1, e combate e personalidades em 1.4.3; dificuldades e adaptação em 1.4.4.
- [Relatório técnico](docs/releases/1.4.x/1.4.0-ai-foundation.md).

## Atualização 1.3.15 — Bloom Architecture Overhaul

- Três modos em Gráficos: Desligado, Leve (brilho localizado sem pós-processamento global) e Completo (HDR).
- Preferências antigas com Bloom ligado passam ao modo Leve; ajuste automático recomenda Leve para GPU integrada compatível.
- Telemetria separa tempos GPU do quadro e amostras das passagens HDR, quando o driver oferece timer queries.
- [Relatório técnico e roteiro de validação](docs/releases/1.3.x/1.3.15-bloom-architecture.md).

## Atualização 1.3.14 — Performance & UX Hotfix

- Resolução adaptativa sensível ao frametime, com recuperação lenta e redução de supersampling antes de reduzir abaixo da resolução nativa.
- Iluminação local por nível de detalhe, descarte visual de operadores fora da câmera, consultas de visibilidade mais leves e avaliações táticas escalonadas (física continua em 120 Hz).
- Tela cheia em Gráficos e atalho F11, correção da contagem sobre a pausa e textos da interface mais naturais.
- Preserva a revisão UTF-8/Electron, Helios, Bloom sem MSAA HDR adicional e 193 WAVs oficiais. [Relatório e validação](docs/releases/1.3.x/1.3.14-performance-hotfix.md).


## Recursos

- **Treino:** alvos fixos e móveis para praticar a mira.
- **Solo:** mata-mata livre (FFA) e mata-mata em equipe (TDM 3v3) contra bots com quatro dificuldades.
- **Multiplayer LAN:** salas, lobby, chat, equipamentos, reconexão e bots configuráveis em FFA (2–9 participantes) e TDM (até 3v3).
- **9 arenas:** Foundry, Oasis, Metro, Outpost, Courtyard, Industrial Zone, Maze, Compound e Resoforge.
- **8 armas + faca:** MP5, USP-45, M870, AK-47, AWP, M249, RPG-7 e Helios L-1 (rifle energético fictício). Loja de oito créditos, duas armas de fogo e colete.
- **Movimentação tática:** aceleração, fricção, counter-strafing, caminhada silenciosa, agachamento, controle aéreo, crouch-jump e tagging; física a 120 Hz.
- **Wallbang:** penetração virtual de superfícies conforme material e espessura, com feedback visual e sonoro.
- **Áudio 100% embutido:** 193 efeitos e músicas WAV locais, incluindo seis confirmações autorais intactas e quatro passos refinados na 1.3.8, incluindo passos por superfície e áudio espacial. Nenhum download de áudio é necessário.
- **Interface Ember Vector:** HUD, minimapa, placar, mira configurável, sensibilidade independente para ADS/luneta e ajustes gráficos.

## Desktop (Electron) — 1.6.0

A versão de navegador continua disponível. A versão desktop inclui ícone próprio, tela de inicialização e painel LAN (F10), preservando a compatibilidade de rede com o motor 1.0.0. A integração desktop para Windows x64 inicia o mesmo servidor automaticamente e prepara um instalador e um executável portátil com Python incluído. Para experimentar o código desktop: `preparar_desktop.bat` → `iniciar_desktop.bat`; para gerar os executáveis: `gerar_executaveis.bat`. A compilação exige Node.js, Python e acesso autorizado à internet, mas o objetivo é distribuir o pacote final sem essas dependências externas para jogar. Se a porta 3000 estiver ocupada, o desktop tenta portas 3001–3005 e anuncia a porta efetivamente aberta. Consulte [docs/guides/desktop.md](docs/guides/desktop.md) para modos LAN, GitHub Actions, restrições e validações ainda pendentes.

**Central LAN sem troca de servidor:** no menu lateral, Multiplayer abre a Central LAN do servidor atual. Se iniciado apenas neste PC, use F10 → HOSPEDAR LAN para disponibilizar a partida à rede (essa operação troca o servidor e encerra sessões após confirmação).

**Encontrar anfitriões:** no painel F10, clique em BUSCAR para encontrar servidores 1.2.0 ou posteriores na rede privada local. Escolha um IP/porta para conectar e, no servidor selecionado, entre na sala desejada. A descoberta usa UDP 3006, apenas sob demanda. A conexão manual continua disponível. Veja [docs/releases/1.2.x/1.2.0-lan-discovery.md](docs/releases/1.2.x/1.2.0-lan-discovery.md).

**Estabilidade LAN:** a 1.2.1 desacopla a transmissão dos snapshots da simulação de 30 Hz, com uma fila limitada por conexão e preservação dos eventos de combate pendentes. Consulte [docs/releases/1.2.x/1.2.1-network-stability.md](docs/releases/1.2.x/1.2.1-network-stability.md).

**Gameplay Polish:** apresentação de armas, recargas e impactos refinada, sem alterar dano, cadência, física ou protocolo. Veja [docs/releases/1.3.x/1.3.0-gameplay-polish.md](docs/releases/1.3.x/1.3.0-gameplay-polish.md).

## Desempenho — agendador 1.1.5 preservado

Em **Configurações → Gráficos**, o limite de FPS é independente de VSync. Desmarque VSync no Electron, confirme e reabra o executável para solicitar FPS desbloqueado; o driver/compositor ainda pode limitar a taxa. **Ajuste automático** recomenda gráficos a partir da GPU, memória e núcleos lógicos disponíveis, sem alterar controles ou áudio. O Bloom oferece Desligado, Leve (halos e contornos locais) e Completo (HDR com blur em 1/6 da resolução). A janela do relatório permanece em HUD. No Electron desbloqueado, o teto temporário é 120 FPS, inclusive para Livre, 144, 165 e 240. Esta atualização restaura VSync ao migrar preferências antigas. Por enquanto, mantenha VSync ligado e limite de 60 FPS; a investigação do stuttering desbloqueado está suspensa e não faz parte da 1.2.1. Veja [docs/releases/1.1.x/1.1.5-frame-pacing.md](docs/releases/1.1.x/1.1.5-frame-pacing.md).

### Otimizações anteriores — 1.1.0

A atualização introduz uma grade espacial conservadora para colisões e navegação, cache LRU de mapas (até três), reutilização de dados comuns dos snapshots LAN, remoção de preparação redundante da câmera e telemetria ampliada. Não modifica física, regras, armas, mapas, IA ou qualidade gráfica. Consulte [docs/releases/1.1.x/1.1.0-performance.md](docs/releases/1.1.x/1.1.0-performance.md) para reproduzir as medições e conhecer as limitações.

## Capturas de tela

<!-- Após adicionar os PNGs, descomente as duas imagens abaixo. -->
<!-- ![Menu principal](docs/screenshots/menu.png) -->
<!-- ![Partida em andamento](docs/screenshots/partida.png) -->

*Capturas do menu e de uma partida serão adicionadas em [`docs/screenshots/`](docs/screenshots/).* 

## Início rápido (Windows)

1. Baixe o ZIP do projeto pelo GitHub e extraia em uma pasta.
2. Instale Python 3.10 ou superior, se ainda não estiver disponível.
3. Execute `instalar.bat` para verificar/obter o Three.js local. Se a biblioteca já estiver presente, não há download. Se estiver ausente, é necessária uma obtenção inicial pela internet autorizada ou a cópia de uma instalação existente (veja [INSTALACAO.md](INSTALACAO.md)).
4. Execute `iniciar.bat` e acesse **http://127.0.0.1:3000/** no navegador.
5. Escolha Solo ou Treino. Mantenha o servidor aberto enquanto joga.

Não abra `index.html` diretamente. Após preparar o Three.js, todos os modos funcionam sem internet. O WebSockets já acompanha o projeto; não é preciso instalar dependências via pip/npm para jogar.

### Jogar com amigos (LAN)

1. Em **um único computador**, execute `iniciar_lan.bat` em uma rede autorizada.
2. Abra http://127.0.0.1:3000/ e entre em Multiplayer LAN. Crie uma sala e defina as configurações.
3. Compartilhe o endereço exibido pelo anfitrião, por exemplo `http://192.168.1.10:3000` (substitua pelo IP real do host).
4. Os amigos abrem esse mesmo endereço no navegador, informam o apelido e entram na sala. Não precisam executar outro servidor.
5. Configure bots, equipes e equipamento no lobby; aplique as configurações e inicie a partida.

O servidor usa a porta TCP 3000 para HTTP e WebSocket. A rede precisa permitir comunicação entre os dispositivos. Não exponha o servidor à internet nem altere firewall ou políticas corporativas sem autorização. Leia o [guia LAN](docs/guides/lan.md).

## Requisitos mínimos de software

| Componente | Requisito |
|---|---|
| Anfitrião / Solo | Python 3.10+ |
| Navegador | Desktop atualizado, com WebGL, módulos ES, Web Audio e Pointer Lock |
| Biblioteca gráfica | Three.js 0.160.1 (família r160), local em `public/vendor/` |
| Entrada | Teclado e mouse |
| Rede (LAN) | Mesma rede autorizada, com acesso à porta do anfitrião |

Requisitos de CPU, RAM, GPU e FPS mínimos ainda não foram certificados em hardware físico. Comece pelo preset gráfico baixo e ajuste a resolução interna se necessário. Node.js é necessário apenas para testes e ferramentas de desenvolvimento. Fontes WOFF2 opcionais possuem fallback local.

## Controles

| Tecla / ação | Função |
|---|---|
| W A S D / mouse | Movimento / visão |
| Espaço | Pular |
| Shift | Caminhada silenciosa (inversão configurável) |
| Ctrl ou C | Agachar |
| Mouse esquerdo / direito | Disparar / ADS ou luneta |
| R | Recarregar |
| 1 / 2 / 3 ou scroll | Alternar armas / faca |
| F | Inspecionar arma |
| B | Loja de equipamentos |
| Tab | Placar |
| Enter | Chat LAN |
| Esc | Menu / liberar o mouse |

Em LAN, abrir a loja ou o menu não pausa a partida. As compras durante o combate são aplicadas no próximo respawn. As preferências são salvas localmente no navegador.

## Desenvolvimento e testes

Consulte o [guia de testes](tests/README.md) para executar por domínio e para os requisitos da integração.

```sh
npm test
```

Com o servidor em execução na porta 3000, em outro terminal:

```sh
python -S -m unittest discover -s tests -t . -p "test*.py"
```

Para validar DOM/CSS (dependências opcionais de desenvolvimento: Playwright Python e Chromium):

```sh
python tools/validation/check-menu-layout.py
```

Defina `CHROMIUM_PATH` se usar um Chromium instalado no sistema. O validador isola a navegação e a rede; não substitui testes WebGL em partida. Para conferir a instalação local, use `diagnostico.bat`. Os testes não exigem instalação de dependências do jogo via npm ou pip.

## Estrutura

- `public/` — cliente, interfaces, motor 3D, mapas e banco de áudio.
- `server/` — servidor HTTP/WebSocket, salas e simulação autoritativa.
- `public/data/maps/` — dados autorais das arenas, layouts TDM e FFA.
- `public/labs/` e `public/js/labs/` — páginas e módulos dos laboratórios.
- `server/data/` — regras compartilhadas; `server/data/navigation/` — grafos de navegação LAN.
- `workspace/audio-inbox/` — entrada local de áudio personalizado.
- `tests/` — testes por domínio, integração e fixtures; consulte o [guia](tests/README.md).
- `tools/` — ferramentas de desenvolvimento por domínio; consulte o [guia de ferramentas](tools/README.md).
- `scripts/windows/` — implementações dos scripts BAT; os atalhos na raiz continuam disponíveis. Consulte [scripts/README.md](scripts/README.md).
- `docs/` — documentação técnica e histórico de evolução; consulte o [índice](docs/INDEX.md).
- `workspace/archive/` — recursos históricos fora do pacote de execução.

## Licença e histórico

Código original sob [MIT](LICENSE). Dependências redistribuídas mantêm suas próprias licenças: WebSockets (BSD-3-Clause, em `server/_vendor/WEBSOCKETS-LICENSE.txt`), Three.js (MIT, junto à biblioteca quando fornecida) e fontes opcionais (SIL OFL, junto aos respectivos arquivos quando fornecidos). Consulte [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Veja o [CHANGELOG](CHANGELOG.md), o [guia de instalação](INSTALACAO.md), o [protocolo LAN](docs/architecture/protocol.md) e a [validação da release](docs/releases/1.0.x/1.0.0-release.md). Documentos de fases anteriores são mantidos como histórico. Esta atualização atua na apresentação das animações, preservando mecânicas e balanceamento.

### Laboratório de animações (1.3.3)

Com o servidor local rodando, abra `http://127.0.0.1:3000/labs/animation-preview.html` para comparar a referência 1.3.2 com a 1.3.3 em primeira e terceira pessoa, com pausa, velocidade, câmera e inspeção de articulações. Veja [Weapon Design & Impacts](docs/releases/1.3.x/1.3.3-weapon-design-and-impacts.md). A aprovação visual permanece pendente.

### 1.3.3 — Weapon Design & Impacts

Refinamento visual do arsenal, correção de trajetória da Precision, enquadramento da Comet e decals procedurais. Consulte [o relatório técnico](docs/releases/1.3.x/1.3.3-weapon-design-and-impacts.md) para resultados e limites de validação.

### 1.3.4 — Audio & Match Result
Nova apresentação de resultado e banco local de 183 WAVs; sequência de eliminações 1–5+, sem mudança do protocolo. Consulte [documentação técnica](docs/releases/1.3.x/1.3.4-audio-and-match-result.md).

### 1.3.5 — Audio System Overhaul
Banco PCM16 48 kHz mono/estéreo, HRTF, oclusão, barramento de feedback e laboratório em `/labs/audio-preview.html`. Consulte `docs/releases/1.3.x/1.3.5-audio-system-overhaul.md`.

## Banco oficial e pacotes opcionais

O banco oficial é selecionado por padrão e já inclui as dez faixas do autor (headshot, cinco kills e quatro passos de concreto). Não é necessário instalar um pacote separado. Use o [laboratório local](/labs/audio-preview.html) para ativar um pacote opcional, se desejado. A preferência anterior foi reiniciada para evitar que um pacote antigo sobreponha as faixas oficiais. Veja [docs/releases/1.3.x/1.3.7-official-audio.md](docs/releases/1.3.x/1.3.7-official-audio.md).

## Menu Experience — 1.3.9

Música original em loop de 32 s (120 BPM), 11 efeitos táteis de interface e animações leves no menu. O Electron tenta iniciar a trilha automaticamente; navegadores com autoplay bloqueado aguardam o primeiro gesto em qualquer lugar da janela. Consulte [a documentação técnica](docs/releases/1.3.x/1.3.9-menu-experience.md) e teste em `/labs/audio-preview.html`.

## Character Remodel & Icon — 1.3.10

Operador voxel-tático com rosto, faixa, headset, colete e luvas sem dedos; ícone oficial derivado da imagem do autor. O laboratório de animações oferece as variantes Ember Vector, Azul e Vermelho. Consulte [o relatório técnico](docs/releases/1.3.x/1.3.10-character-remodel-and-icon.md).
