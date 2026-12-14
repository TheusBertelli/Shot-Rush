# Arena Afterglow

**Motor 1.5.3-hotfix.3 · Desktop 1.5.3-hotfix.3 · Protocolo LAN 1 · Licença MIT · Windows / navegador**

**FPS tático 3D para navegador, em português, com partidas offline e multiplayer em rede local.**

Arena Afterglow combina movimentação responsiva, combate de arena e uma estética industrial low-poly. Jogue sozinho, treine sua mira ou reúna amigos na mesma rede, sem contas, serviços externos ou servidor de internet. O projeto usa JavaScript modular, Three.js e um servidor Python autoritativo.

## 1.5.3-hotfix.3 — Ember Tactical: Full Arena Prop Rollout

Após aprovação visual do piloto Foundry/Metro pelo autor, as sete arenas restantes receberam modelos volumétricos e paletas temáticas. Foundry e Metro permanecem inalterados artisticamente. Abra `/props-preview.html` para comparar objetos sob os nove perfis. Validação visual e de desempenho das novas arenas ainda pendente. Veja [relatório](docs/PROP_ROLLOUT_153_HOTFIX_3.md).

## Atualização 1.5.3 — Ember Tactical: Arena Overhaul

- Nove arenas com kits arquitetônicos específicos, acabamentos de caixas e luminárias e volumes de fundo fora da área jogável.
- Detalhes agrupados por região e nível de detalhe, utilizando o controle de distância existente.
- Geometria física, iluminação local, regras e protocolo preservados. Validação visual WebGL e desempenho no Windows pendentes.
- Consulte [relatório técnico](docs/ARENA_OVERHAUL_153.md).

## Atualização 1.5.2 — Lighting & Atmosphere

- Nove perfis atmosféricos, céu alinhado à luz direcional, neblina fora do volume jogável e sombreamento estático leve.
- Laboratório gráfico inclui diagnóstico de atmosfera; sem novos passes de pós-processamento. Veja `docs/LIGHTING_ATMOSPHERE_152.md`.

## Atualização 1.5.1 — Material & Texture System

- Biblioteca Ember Tactical com 20 superfícies e variantes, cor 256/512/1024, relevo e rugosidade seletivos; troca de qualidade sem acumular texturas antigas.
- Galeria real Canvas 2D em `/materials-preview.html`, vinculada ao laboratório gráfico.
- Veja `docs/MATERIAL_TEXTURE_SYSTEM_151.md`.

## Atualização 1.5.0 — Graphics Engine Overhaul

- Direção Ember Tactical, inventário de recursos por arena, LOD decorativo conservador e laboratório gráfico em `/graphics-preview.html`.
- Veja `docs/GRAPHICS_ENGINE_150.md` e `docs/EMBER_TACTICAL_ART_DIRECTION.md`.

## Atualização 1.4.5 — AI Optimization & Stability

- Consultas booleanas de visibilidade LAN, filtragem acústica antecipada e redução de alocações dos bots.
- Reaquisição após renascimento, decaimento da adaptação por tempo de simulação e fallback de equipamento LAN.
- [Auditoria e validação](docs/AI_OPTIMIZATION_STABILITY_145.md).

## Atualização 1.4.4 — Difficulty & Adaptation

- Quatro dificuldades diferenciadas por reação, erro de mira, estabilização, tamanho de rajada, percepção e avaliação de risco, sem multiplicadores de dano ou velocidade exclusivos dos bots.
- Adaptação local por observações confirmadas: distância de confronto e pressão de ameaças, influência gradual e limitada na distância preferencial e na cobertura; memória descartada ao renascer.
- Configuração única JS/Python e indicadores no laboratório de IA. [Relatório técnico](docs/AI_DIFFICULTY_ADAPTATION_144.md).

## Atualização 1.4.3 — Humanized Combat & Teamwork

- Mira progressiva, rajadas com recuperação, perfis de armas e personalidades para os bots.
- Rádio tático de curto alcance entre bots da mesma equipe, com memória aproximada e destinos distintos.
- Sem alterar física, balanceamento, protocolo ou renderer. Veja `docs/AI_COMBAT_TEAMWORK_143.md`.

## Atualização 1.4.1 — Tactical Navigation

- Rotas ponderadas por tráfego próximo, aliados e ameaça observada; grafo físico e rampas preservados.
- Cobertura local verificada por linha de visão, recuo quando não há cobertura e patrulha com memória de destinos.
- Recuperação de bloqueios pelo progresso real até o waypoint, sem teleporte; laboratório mostra destino, cobertura, expansões A* e recuperações.
- [Relatório técnico](docs/TACTICAL_NAVIGATION_141.md).

## Atualização 1.4.0 — AI Foundation

- Política de decisões por utilidade compartilhada entre Solo e LAN: combate, cobertura, recuo, recarga, investigação, busca e patrulha.
- Visão limitada pelo campo visual e obstáculos, confirmação em duas avaliações, memória com expiração e audição por eventos da simulação.
- Laboratório 2D de IA: `http://127.0.0.1:3000/ai-preview.html` (ajuste a porta se necessário).
- A física, balística, rede e os modos de Bloom da 1.3.15 são preservados. A navegação foi ampliada em 1.4.1, e combate e personalidades em 1.4.3; dificuldades e adaptação em 1.4.4.
- [Relatório técnico](docs/AI_FOUNDATION_140.md).

## Atualização 1.3.15 — Bloom Architecture Overhaul

- Três modos em Gráficos: Desligado, Leve (brilho localizado sem pós-processamento global) e Completo (HDR).
- Preferências antigas com Bloom ligado passam ao modo Leve; ajuste automático recomenda Leve para GPU integrada compatível.
- Telemetria separa tempos GPU do quadro e amostras das passagens HDR, quando o driver oferece timer queries.
- [Relatório técnico e roteiro de validação](docs/BLOOM_ARCHITECTURE_1315.md).

## Atualização 1.3.14 — Performance & UX Hotfix

- Resolução adaptativa sensível ao frametime, com recuperação lenta e redução de supersampling antes de reduzir abaixo da resolução nativa.
- Iluminação local por nível de detalhe, descarte visual de operadores fora da câmera, consultas de visibilidade mais leves e avaliações táticas escalonadas (física continua em 120 Hz).
- Tela cheia em Gráficos e atalho F11, correção da contagem sobre a pausa e textos da interface mais naturais.
- Preserva a revisão UTF-8/Electron, Helios, Bloom sem MSAA HDR adicional e 193 WAVs oficiais. [Relatório e validação](docs/PERFORMANCE_HOTFIX_1314.md).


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

## Desktop (Electron) — 1.5.3-hotfix.3

A versão de navegador continua disponível. A versão desktop inclui ícone próprio, tela de inicialização e painel LAN (F10), preservando a compatibilidade de rede com o motor 1.0.0. A integração desktop para Windows x64 inicia o mesmo servidor automaticamente e prepara um instalador e um executável portátil com Python incluído. Para experimentar o código desktop: `preparar_desktop.bat` → `iniciar_desktop.bat`; para gerar os executáveis: `gerar_executaveis.bat`. A compilação exige Node.js, Python e acesso autorizado à internet, mas o objetivo é distribuir o pacote final sem essas dependências externas para jogar. Se a porta 3000 estiver ocupada, o desktop tenta portas 3001–3005 e anuncia a porta efetivamente aberta. Consulte [docs/DESKTOP.md](docs/DESKTOP.md) para modos LAN, GitHub Actions, restrições e validações ainda pendentes.

**Central LAN sem troca de servidor:** no menu lateral, Multiplayer abre a Central LAN do servidor atual. Se iniciado apenas neste PC, use F10 → HOSPEDAR LAN para disponibilizar a partida à rede (essa operação troca o servidor e encerra sessões após confirmação).

**Encontrar anfitriões:** no painel F10, clique em BUSCAR para encontrar servidores 1.2.0 ou posteriores na rede privada local. Escolha um IP/porta para conectar e, no servidor selecionado, entre na sala desejada. A descoberta usa UDP 3006, apenas sob demanda. A conexão manual continua disponível. Veja [docs/LAN_DISCOVERY_120.md](docs/LAN_DISCOVERY_120.md).

**Estabilidade LAN:** a 1.2.1 desacopla a transmissão dos snapshots da simulação de 30 Hz, com uma fila limitada por conexão e preservação dos eventos de combate pendentes. Consulte [docs/NETWORK_STABILITY_121.md](docs/NETWORK_STABILITY_121.md).

**Gameplay Polish:** apresentação de armas, recargas e impactos refinada, sem alterar dano, cadência, física ou protocolo. Veja [docs/GAMEPLAY_POLISH_130.md](docs/GAMEPLAY_POLISH_130.md).

## Desempenho — agendador 1.1.5 preservado

Em **Configurações → Gráficos**, o limite de FPS é independente de VSync. Desmarque VSync no Electron, confirme e reabra o executável para solicitar FPS desbloqueado; o driver/compositor ainda pode limitar a taxa. **Ajuste automático** recomenda gráficos a partir da GPU, memória e núcleos lógicos disponíveis, sem alterar controles ou áudio. O Bloom oferece Desligado, Leve (halos e contornos locais) e Completo (HDR com blur em 1/6 da resolução). A janela do relatório permanece em HUD. No Electron desbloqueado, o teto temporário é 120 FPS, inclusive para Livre, 144, 165 e 240. Esta atualização restaura VSync ao migrar preferências antigas. Por enquanto, mantenha VSync ligado e limite de 60 FPS; a investigação do stuttering desbloqueado está suspensa e não faz parte da 1.2.1. Veja [docs/FRAME_PACING_115.md](docs/FRAME_PACING_115.md).

### Otimizações anteriores — 1.1.0

A atualização introduz uma grade espacial conservadora para colisões e navegação, cache LRU de mapas (até três), reutilização de dados comuns dos snapshots LAN, remoção de preparação redundante da câmera e telemetria ampliada. Não modifica física, regras, armas, mapas, IA ou qualidade gráfica. Consulte [docs/PERFORMANCE_110.md](docs/PERFORMANCE_110.md) para reproduzir as medições e conhecer as limitações.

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

O servidor usa a porta TCP 3000 para HTTP e WebSocket. A rede precisa permitir comunicação entre os dispositivos. Não exponha o servidor à internet nem altere firewall ou políticas corporativas sem autorização. Leia o [guia LAN](docs/LAN.md).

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

```sh
npm test
```

Com o servidor em execução na porta 3000, em outro terminal:

```sh
python -S -m unittest discover -s tests -p "test*.py"
```

Para validar DOM/CSS (dependências opcionais de desenvolvimento: Playwright Python e Chromium):

```sh
python tools/check-menu-layout.py
```

Defina `CHROMIUM_PATH` se usar um Chromium instalado no sistema. O validador isola a navegação e a rede; não substitui testes WebGL em partida. Para conferir a instalação local, use `diagnostico.bat`. Os testes não exigem instalação de dependências do jogo via npm ou pip.

## Estrutura

- `public/` — cliente, interfaces, motor 3D, mapas e banco de áudio.
- `server/` — servidor HTTP/WebSocket, salas e simulação autoritativa.
- `server/data/` — regras compartilhadas e dados de navegação.
- `tests/` e `tools/` — testes automatizados e ferramentas de desenvolvimento.
- `docs/` — documentação técnica e histórico de evolução.

## Licença e histórico

Código original sob [MIT](LICENSE). Dependências redistribuídas mantêm suas próprias licenças: WebSockets (BSD-3-Clause, em `server/_vendor/WEBSOCKETS-LICENSE.txt`), Three.js (MIT, junto à biblioteca quando fornecida) e fontes opcionais (SIL OFL, junto aos respectivos arquivos quando fornecidos). Consulte [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Veja o [CHANGELOG](CHANGELOG.md), o [guia de instalação](INSTALACAO.md), o [protocolo LAN](docs/PROTOCOL.md) e a [validação da release](docs/RELEASE_100.md). Documentos de fases anteriores são mantidos como histórico. Esta atualização atua na apresentação das animações, preservando mecânicas e balanceamento.

### Laboratório de animações (1.3.3)

Com o servidor local rodando, abra `http://127.0.0.1:3000/animation-preview.html` para comparar a referência 1.3.2 com a 1.3.3 em primeira e terceira pessoa, com pausa, velocidade, câmera e inspeção de articulações. Veja [Weapon Design & Impacts](docs/WEAPON_DESIGN_AND_IMPACTS_133.md). A aprovação visual permanece pendente.

### 1.3.3 — Weapon Design & Impacts

Refinamento visual do arsenal, correção de trajetória da Precision, enquadramento da Comet e decals procedurais. Consulte [o relatório técnico](docs/WEAPON_DESIGN_AND_IMPACTS_133.md) para resultados e limites de validação.

### 1.3.4 — Audio & Match Result
Nova apresentação de resultado e banco local de 183 WAVs; sequência de eliminações 1–5+, sem mudança do protocolo. Consulte [documentação técnica](docs/AUDIO_AND_MATCH_RESULT_134.md).

### 1.3.5 — Audio System Overhaul
Banco PCM16 48 kHz mono/estéreo, HRTF, oclusão, barramento de feedback e laboratório em `/audio-preview.html`. Consulte `docs/AUDIO_SYSTEM_OVERHAUL_135.md`.

## Banco oficial e pacotes opcionais

O banco oficial é selecionado por padrão e já inclui as dez faixas do autor (headshot, cinco kills e quatro passos de concreto). Não é necessário instalar um pacote separado. Use o [laboratório local](/audio-preview.html) para ativar um pacote opcional, se desejado. A preferência anterior foi reiniciada para evitar que um pacote antigo sobreponha as faixas oficiais. Veja [docs/OFFICIAL_AUDIO_137.md](docs/OFFICIAL_AUDIO_137.md).

## Menu Experience — 1.3.9

Música original em loop de 32 s (120 BPM), 11 efeitos táteis de interface e animações leves no menu. O Electron tenta iniciar a trilha automaticamente; navegadores com autoplay bloqueado aguardam o primeiro gesto em qualquer lugar da janela. Consulte [a documentação técnica](docs/MENU_EXPERIENCE_139.md) e teste em `/audio-preview.html`.

## Character Remodel & Icon — 1.3.10

Operador voxel-tático com rosto, faixa, headset, colete e luvas sem dedos; ícone oficial derivado da imagem do autor. O laboratório de animações oferece as variantes Ember Vector, Azul e Vermelho. Consulte [o relatório técnico](docs/CHARACTER_REMODEL_AND_ICON_1310.md).
