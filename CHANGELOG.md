# 1.5.3-hotfix.3 — Ember Tactical: Full Arena Prop Rollout

- Expansão da reconstrução volumétrica para Oasis, Outpost, Courtyard, Industrial Zone, Maze, Compound e Resoforge.
- Paletas locais, alvenaria e venezianas de madeira; remoção dos kits planos legados nas sete arenas.
- Foundry e Metro preservados; laboratório com nove perfis de iluminação. Física, LAN, áudio, balanceamento e frame pacing intactos.
- Validação artística das novas arenas e desempenho em Intel UHD ainda pendentes.

# 1.5.3-hotfix.2 — True 3D Environment & Prop Rebuild (piloto)

- Modelos volumétricos em Foundry e Metro; seis famílias, materiais próprios, laboratório de inspeção.
- Demais arenas preservadas até aprovação artística. Protocolo LAN 1, física e balanceamento intactos.

## 1.5.3 — Ember Tactical: Arena Overhaul

- Nove kits arquitetônicos em faces expostas, acabamentos de caixas/luminárias e silhuetas externas.
- LOD de decoração por região e tier, sem alterar o controle de distância ou as fontes de luz.
- Miniaturas táticas atualizadas e métricas dos lotes Ember no laboratório. Física intacta; validação WebGL/Windows pendente.

## 1.5.2-hotfix.1 — Render Distance & Light Stability

- Controles independentes para distância das decorações e orçamento de luzes locais.
- Pool adaptativo com histerese e transições de intensidade; modo fixo mantém todas as luminárias.
- Telemetria e laboratório registram as duas opções.

## 1.5.2 — Lighting & Atmosphere

- Céus e cores de preenchimento próprios por arena; brilho do céu alinhado à luz direcional.
- Neblina além da diagonal jogável; sombreamento estático por vértices e correção de sombras em blocos elevados.
- Diagnóstico de atmosfera no laboratório, sem passes adicionais.

## 1.5.1 — Material & Texture System

- 20 superfícies procedurais Ember Tactical, com resolução real por perfil, desgaste controlado, relevo e rugosidade seletivos.
- Troca de qualidade com descarte de texturas, biblioteca Canvas 2D e estimativas de armazenamento no laboratório gráfico.
- UVs, geometrias estáticas, física, IA, áudio e protocolo preservados. Veja `docs/MATERIAL_TEXTURE_SYSTEM_151.md`.

## 1.5.0 — Graphics Engine Overhaul

- Inventário de recursos por arena, descarte explícito, criação de materiais sob demanda, LOD restrito à decoração e laboratório gráfico.
- Direção Ember Tactical documentada. Sem remodelagem física de mapas.

## 1.4.5 — AI Optimization & Stability

- Visibilidade booleana LAN, filtros de percepção e reaproveitamento de estruturas do Solo.
- Corrige aquisição após renascimento, decaimento de adaptação independente do orçamento de decisões e troca de arma LAN em confronto próximo.
- Preserva regras, protocolo LAN 1 e renderer; auditoria em `docs/AI_OPTIMIZATION_STABILITY_145.md`.

## 1.4.4 — Difficulty & Adaptation

- Parâmetros das quatro dificuldades centralizados em `ai-foundation.json`; dano e velocidade sem multiplicadores por dificuldade.
- Reação, estabilização, erro, rajadas e avaliação de risco ajustados em Solo e LAN.
- Adaptação visual gradual e limitada, com decaimento de confiança, sem leitura de inimigos ocultos; diagnóstico no laboratório de IA.
- Física, regras de armas, rede, gráficos e banco de áudio preservados. Veja `docs/AI_DIFFICULTY_ADAPTATION_144.md`.

## 1.4.3 — Humanized Combat & Teamwork (inclui 1.4.2)

- Política de combate compartilhada JS/Python: estabilização, rajadas, recuperação e erro de mira transitório.
- Perfis para as nove armas e seis personalidades; rádio de equipe aproximado, destinos complementares e prevenção de disparo na linha de aliados.
- Laboratório de IA com FFA/TDM e indicadores de combate; testes de paridade e diagnóstico de desempenho.
- Física, balanceamento, protocolo LAN 1, áudio e renderização preservados. Veja `docs/AI_COMBAT_TEAMWORK_143.md`.

## 1.4.1 — Tactical Navigation

- Planejador A* ponderado com custos locais de tráfego, risco observado e recuperação de bloqueios, em JS e Python.
- Seleção local de cobertura, patrulha com destinos recentes, chegada confirmada e atalhos conservadores no mesmo nível.
- Corrige caminho residual do LAN que revelava coordenadas exatas ao disparar.
- Laboratório de IA com diagnóstico de navegação; preserva física, armas, Bloom, frame pacing e protocolo 1.

## 1.4.0 — AI Foundation

- Utility AI compartilhada com sete ações, memória de observações e estabilidade de decisão.
- Percepção visual por campo visual/oclusão, confirmação em duas avaliações e audição aproximada por eventos de jogo em Solo e LAN.
- Laboratório de IA 2D, fixtures de paridade e benchmark CPU comparativo.
- Sem alterações na física, regras de armas, frame pacing, renderização ou protocolo.

## 1.3.15 — Bloom Architecture Overhaul

- Novo modo de brilho localizado, sem as quatro passagens globais do Bloom HDR.
- Mantém o modo Completo e a opção Desligado; migra preferências booleanas antigas.
- Halos com teste de profundidade, feixes e contornos existentes reaproveitados.
- Amostragem GPU assíncrona por passagem HDR, separada do tempo total do quadro.

## 1.3.14 — Performance & UX Hotfix

- Resolução adaptativa guiada por pressão de frametime, orçamento de luzes locais, descarte visual por câmera e menos trabalho nos loops.
- Checagem booleana de visibilidade com saída antecipada, decisões de bots escalonadas e reutilização de estruturas de telemetria.
- Tela cheia em Gráficos/F11, contagem sob a pausa e revisão dos textos.

# 1.3.13 — revisão de auditoria pré-1.4.0

- UTF-8 explícito no servidor e ferramentas; scripts Windows validam Python e preservam código de saída.
- Evita instalar Electron a cada inicialização, verifica recursos locais e amplia verificação de pacote.
- Corrige duplicação da barra de navegação e completa a interface de fullscreen.
- Nome do artefato CI dinâmico, testes Python antes do build, documentação atualizada.
- Preserva regras de combate, protocolo 1, frame pacing e 193 WAVs.

# 1.3.13 — Helios, Bloom & Menu Audio (validação pendente)

- Remodelagem compartilhada da Helios e coreografia própria de célula/impulso energético.
- Bloom sem MSAA HDR adicional, suavização espacial opcional e blur em 1/6 de resolução.
- Onze efeitos UI derivados do clique fornecido pelo autor; telemetria com versão correta.

# 1.3.12 — UX, Fullscreen & Audio Fix (validação pendente)

- Central LAN no servidor atual sem abrir automaticamente a seleção de servidor; shell e música persistentes. O documento interno da view ainda é substituído.
- Fullscreen da raiz do shell no navegador e fullscreen nativo via IPC restrito no Electron.
- Confirmações de troca de servidor/VSync e erros em modais HTML; fallback nativo apenas quando não há janela do jogo.
- Seis WAVs de metal refinados, com limiar auditivo de queda e cooldown de aterrissagem em JS/Python, sem mudar a física.
- Os 11 WAVs de UI permanecem intactos porque o novo sample de clique não foi anexado.
- Consulte `docs/UX_FULLSCREEN_AUDIO_FIX_1312.md` para resultados e limitações.

# 1.3.11 — Bloom, Laser & Arsenal

- Sockets visuais de cano revisados; tracers usam a pose atual ou fallback de altura.
- Bloom existente recebe núcleos de flash, contornos, explosão e feixe energético; decals refinados.
- M870 com recarga por cartucho, interrupção e previsão/autoridade LAN.
- Nomes de exibição atualizados; Helios L-1 acrescentada sem renumerar a faca ou armas anteriores.
- Dez novos WAVs locais originais. Consulte `docs/BLOOM_ARSENAL_AND_LASER_1311.md` para testes e limites.

# 1.3.10 — Character Remodel & Icon

- Operadores voxel-táticos com rosto texturizado, faixa, headset, colete e luvas sem dedos.
- Geometria instanciada e textura de rosto compartilhada por elenco, com rig e hitboxes preservados.
- Braços em primeira pessoa com manga ardósia, antebraço de pele e dedos visíveis.
- Ícone oficial PNG/ICO, favicon web e painéis desktop; seletor de variantes no laboratório.
- Protocolo LAN 1, áudio, armas, física e frame pacing preservados.

# 1.3.9 — Menu Experience

- Inicialização antecipada de áudio, sincronização no decode/resume, autoplay explícito no Electron e fades sem fontes duplicadas.
- Nova música original 120 BPM, 32 s, 11 sons UI suaves, laboratório expandido e masterização PCM 48 kHz.
- Atmosfera e microinterações Ember Vector, transições leves sem animação ambiental durante gameplay e movimento reduzido.
- Preserva as 171 outras faixas, regras, rede, animações e frame pacing.

# 1.3.8 — Tactical Kill Feedback

- Corrige duplo impacto nas quatro amostras de concreto; ganho de passos reduzido e variação não repetitiva.
- Cinco emblemas animados de sequência de abates com sons oficiais preservados, em Solo/Treino/LAN.
- Mantém física, protocolo, balanço e duração real dos sons de kill.

# 1.3.7 — Official Audio Integration

- Dez WAVs autorais fornecidos passam ao banco oficial, sem reprocessamento; os outros 173 permanecem intactos.
- Perfil oficial padrão, preferências antigas não sobrepõem automaticamente as novas faixas; packs opcionais preservados.
- Relatórios PCM e hashes atualizados; protocolo LAN 1 e mecânicas preservados.

# 1.3.6 — Custom Audio Packs

- Banco alternativo opcional por faixa, fallback original, seletor no laboratório e exclusão de áudio personalizado do build.
- Sem alterações na simulação ou no protocolo.

# 1.3.5 — Audio System Overhaul

- Banco integral regenerado em PCM16 48 kHz, fontes espaciais mono e cues estéreo.
- HRTF, oclusão por blocos estáticos, barramentos de movimento e feedback, laboratório auditivo.
- Física, balanceamento, protocolo e apresentação de resultado preservados.

# Changelog

## 1.3.4 — Audio & Match Result (candidata a validação)

- Apresentação Ember Vector de Vitória/Derrota/Empate com placares, animações CSS e avanço manual.
- 20 passos, 2 confirmações, 5 estágios de eliminação e 3 stingers sintetizados; 183 WAVs locais.
- Progressão a partir das confirmações existentes, com camada adicional de headshot, cooldown e fallback.
- Sem mudanças de física, regras, armas ou protocolo LAN.

## 1.3.3 — Weapon Design & Impacts (candidata experimental)

- Precision: retorno da mão de apoio ao guarda-mão e manipulação final do mecanismo pela mão dominante, com arco lateral.
- Comet: seção transversal menor, visor lateral e pose inferior.
- Detalhes visuais adicionais em todos os modelos e curvas de recarga com continuidade de primeira derivada nas chaves; encaixe de carregadores no estágio de áudio de 68%.
- Decals procedurais em atlas de 12 variantes com 48 instâncias e fade individual.
- Laboratório 1.3.2/1.3.3 com estimativa de cobertura, complexidade e amostras de impacto.
- Sem mudança de física, regras de combate, protocolo ou frame pacing. Validação visual real pendente.

## 1.3.2 — Animation Refinement (candidata a validação visual)

- IK analítico de dois segmentos nos braços de primeira e terceira pessoa e nas pernas em terceira pessoa; âncoras da câmera independentes da arma.
- Transferência do componente de recarga para a hierarquia da mão na primeira pessoa; gestos de cartucho com contato integral.
- Coreografias de recarga/inspeção mais contidas, estágios de ação e retorno, molas amortecidas para sway, bob, ADS e recuperação visual do disparo.
- Paleta dedicada para manga, punho e luva. Passadas em função da velocidade local, inclinação e contrarrotação visual.
- Laboratório comparativo 1.3.1/1.3.2 em duas perspectivas; referência anterior preservada apenas para o laboratório.
- Testes geométricos e documentação. Validação WebGL e em partida real pendentes; não há benchmark de desempenho nem alteração das regras físicas, protocolo ou balanceamento.

## 1.3.1 — Animation Overhaul

- Sequências de equipar, recarregar, disparar e inspecionar por classe, aplicadas aos modelos reais. Mãos seguem pontos de contato dos componentes móveis.
- Coreografia de terceira pessoa compartilhada e passos visuais com maior amplitude, sem alterar hitboxes ou movimento físico.
- Laboratório local lado a lado com o caminho visual anterior; controles de pausa, tempo e velocidade.
- Preservados regras de combate, protocolo LAN 1, outbox, mapas, áudio, FPS e pós-processamento.

## 1.3.0 — Gameplay Polish

- Resposta visual de disparos por classe, com recuperação e flash próprios.
- Curvas de manejo e recarga com gestos distintos, inclusive a escopeta; nenhum tempo de combate alterado.
- Impactos por material e marcas alinhadas à superfície, reaproveitando os mesmos pools.
- Menos alocações temporárias em animações e projéteis visuais; projeção da arma recalculada apenas quando a proporção muda.
- Preservados a física, regras de armas, IA, arquitetura de transmissão, protocolo 1 e agendador de FPS.

## 1.2.1 — Network Stability

- Transmissão WebSocket desacoplada do loop autoritativo, com fila limitada por conexão.
- Coalescência de snapshots pendentes do mesmo match, sem descartar seus eventos discretos enquanto a conexão estiver saudável. Mensagens de controle preservam ordem FIFO.
- Desconexão de clientes congestionados com código 1013 e reconexão existente, sem acumular filas ilimitadas.
- Métricas agregadas de transmissão e simulação em `/api/status`.
- Motor web 1.1.5, protocolo 1, física, layout, gráficos e FPS preservados.

## 1.2.0 — Multiplayer Experience (etapa de descoberta LAN)

- Painel F10 com busca de anfitriões na rede IPv4 privada, seleção de IP e porta efetiva.
- Respondedor UDP opcional na porta 3006, apenas em hospedagem LAN; conexão manual preservada.
- Validação do servidor antes de trocar a sessão, rejeição do próprio endereço e busca cancelável.
- Nenhuma mudança no motor web 1.1.5, frame pacing, física, gráficos ou protocolo LAN 1.
- Diagnóstico do stuttering desbloqueado adiado.

## 1.1.5 — Frame Pacing hotfix

- Um único agendador ativo por modo, sem timer + rAF no caminho experimental, e sem rajadas de compensação após um frame atrasado.
- No Electron sincronizado, evita dupla limitação quando o limite selecionado corresponde ou excede a frequência informada do monitor.
- Migração conservadora da preferência VSync antiga; desbloqueio requer novo opt-in.
- Relatório inclui histograma dos intervalos e variação entre frames consecutivos; não mede a apresentação física do monitor.
- Sem mudanças de mecânicas, mapas, balanceamento, pipeline gráfico ou protocolo LAN.

## 1.1.4 — Frame Stability hotfix

- Agendamento com espera no modo Electron desbloqueado, teto temporário de 120 FPS e relatório do limite efetivo.
- Interpolação visual da posição/altura do jogador Solo no modo desbloqueado, sem alterar mira, colisão ou regras.
- Configurações gráficas, Bloom opcional e compatibilidade LAN preservados.
- Recomenda-se VSync + 60 FPS para recuperação imediata, e 90 FPS no teste desbloqueado.

## 1.1.3 — Graphics Update

- Controle VSync independente na aba Gráficos (Electron, reinício necessário), limite de FPS separado e registro dos switches aplicados.
- Ajuste automático por GPU, memória e núcleos lógicos; migração do antigo Competitive para Personalizado.
- Bloom opcional HDR quando suportado, blur em resolução reduzida e liberação de recursos ao desativar.
- Física, balanceamento, mapas, áudio e protocolo LAN preservados.

## 1.1.2 — Frame Unlocked

- Modo experimental de FPS desbloqueado no Electron, com opção de sincronização padrão e preferência persistente.
- Limites de FPS configuráveis em Solo e LAN, preset Competitive opcional e resolução adaptativa compatível com limite de 30 FPS.
- Captura local de desempenho de 30/60/120 segundos, contexto da arena e GPU, estatísticas de frames lentos, tempo GPU assíncrono quando suportado e diagnóstico desktop.
- Redução de trabalho em menus e de alterações de texto redundantes no HUD Solo.
- Preserva correção de bind/build da 1.1.1, API de compatibilidade 1.0.0, protocolo 1 e regras físicas.
- Não há ganho de FPS certificado em hardware real; a validação Windows e WebGL continua necessária.

## 1.1.1 — Desktop LAN Hotfix

- Corrige falha de bind na troca de servidor (`WinError 10048`): nova tentativa na porta 3000 e fallback 3001–3005 somente em caso de porta ocupada.
- Corrige leitor de stdin do Python integrado para evitar falha fatal de finalização após erro de bind.
- Mensagens curtas; logs locais preservados; cancelamento da tentativa ao fechar.
- Verificação adicional do runtime Python empacotado e diagnóstico local de aceleração GPU.
- Motor web 1.1.0, protocolo LAN 1, mapas e jogabilidade inalterados. Não há ganho de FPS comprovado nesta hotfix.

## 1.1.0 — Performance Update

- Grade espacial de colisores estáticos em JavaScript e Python; mesmos testes de colisão fina e ordem de avaliação.
- Navegação acelerada e cache LRU limitado de mapas, com deduplicação de requisições simultâneas.
- Uma preparação da câmera por frame ativo e reutilização dos dados públicos de snapshots LAN.
- Relatório local de desempenho ampliado com P99, 1% low, tempo de CPU e contagem de recursos gráficos.
- Protocolo LAN 1, física a 120 Hz, rede a 30 Hz e layout preservados.
- Novos testes de equivalência e ferramentas de benchmark. Veja `docs/PERFORMANCE_110.md`.


## 1.0.1 — Desktop Experience

- Ícone original em SVG, PNG e ICO multirresolução, identidade Windows e splash screen durante a inicialização.
- Painel de conexão desktop com modo Solo, LAN local, anfitrião LAN e entrada por IPv4; acesso pelo menu e F10.
- Janela com tema nativo escuro, preservando o layout do jogo e os controles Windows.
- Integração de IPC limitada ao painel local e validação de remetente; recuperação de falhas de inicialização.
- Mantido o motor 1.0.0 e protocolo LAN 1. Binários Windows 1.0.1 ainda precisam de compilação e validação.


## [1.0.0] — 2026-12-11

Primeira versão estável numerada do Arena Afterglow, baseada na `0.5.21-hotfix.2`.

### Release
- Versão 1.0.0 na interface, API, diagnóstico, telemetria exportada e URLs de cache.
- README e instalação atualizados, espaço para capturas, licença MIT e avisos de terceiros.
- Higiene do repositório: caches, logs e importações locais de áudio ignorados; dependências locais necessárias e licenças aptas a versionamento.
- Nenhuma mudança de mecânica, layout, balanceamento, mapas ou banco de áudio nesta passagem de release.

### Recursos consolidados
- Treino com alvos fixos/móveis, Solo FFA/TDM e LAN autoritativo com salas, chat, reconexão, loja e bots configuráveis.
- Nove arenas, sete armas de fogo e faca, interface Ember Vector e minimapa.
- Física tática compartilhada a 120 Hz, snapshots LAN a 30 Hz, penetração virtual por material e espessura.
- Banco de 178 WAVs originais, passos por superfície, áudio espacial e música de menu persistente.

## [0.5.21-hotfix.2] — LAN Stability
- Bots configuráveis nos dois modos, capacidade efetiva no lobby, sincronização de configurações, reinício e fechamento de salas.
- Veja [HOTFIX_0521_LAN](docs/HOTFIX_0521_LAN.md).

## [0.5.21-hotfix.1] — Stability
- Dropdowns idempotentes, enquadramento e chat/HUD corrigidos, recuperação de recuo compartilhada e novos passos secos.
- Veja [HOTFIX_0521](docs/HOTFIX_0521.md).

## [0.5.21] — Tactical Movement
- Aceleração, fricção, counter-strafe, caminhada silenciosa, agachamento, salto, tagging e paridade física.
- Veja [TACTICAL_MOVEMENT_0521](docs/TACTICAL_MOVEMENT_0521.md).

## [0.5.17–0.5.20]
- Nove arenas, mixagem revisada, precisão de mouse e wallbang.
- Veja [NINE_ARENAS_0517](docs/NINE_ARENAS_0517.md), [CLEAN_MIX_0518](docs/CLEAN_MIX_0518.md), [PRECISION_INPUT_0519](docs/PRECISION_INPUT_0519.md) e [WALLBANG_0520](docs/WALLBANG_0520.md).

## Versões anteriores
- Desenvolvimento incremental do motor 3D, arsenal, bots Solo, multiplayer e polimento de interface/áudio. Registros históricos em `docs/`.
