# Arena Afterglow 1.5.3-hotfix.5 — Deathmatch Identity Rework

## Diagnóstico e proposta

O autor rejeitou o layout genérico da hotfix.4. O arquivo `tools/generate-tactical-arenas.py` aplicava a mesma topologia longitudinal, conectores e plataforma central a todos os mapas. Variar dimensões e materiais não resolvia a perda de identidade. A hotfix.5 parte dos JSONs da hotfix.3, quando as arquiteturas eram distintas, e retrabalha cada mapa separadamente com novos obstáculos, espaços de combate, referências visuais e revisão de respawns. Não é uma simples reversão: os nove arquivos físicos, grafos, spawns e miniaturas foram modificados. O antigo gerador comum foi desativado; os JSONs são agora a fonte autoral.

A decisão de preservar os envelopes, materiais, abrigos e oito pontos de respawn TDM de cada mapa foi deliberada: o projeto é FFA/TDM, com renascimento contínuo, não um jogo de desarme. Não existem bombsites obrigatórios, C4, regras de ataque/defesa ou granadas novas. Há assimetrias locais e diferenças de ritmo entre mapas. As bases permanecem em extremos opostos conforme a regra existente. Não se exige elevação central ou três corredores em todo mapa.

## Pesquisa de level design (fontes consultadas)

- [Deathmatch Map Design: The Architecture of Flow — Game Developer](https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow): entrevistas com designers de Halo e Call of Duty, incluindo Skyline como exemplo de disputas que se deslocam entre regiões; variedade no conjunto de mapas, distâncias de encontro e iteração por partidas. Aplicação: topologias independentes e escala mantida.
- [Map balance — The Level Design Book](https://book.leveldesignbook.com/process/combat/balance): controle territorial não formalizado em deathmatch, mistura de visadas e integração da cobertura à arquitetura. Aplicação: objetos temáticos em vez de um modelo universal de divisórias.
- [Layout — The Level Design Book](https://book.leveldesignbook.com/process/layout): marcos reconhecíveis e necessidade de validar a planta em jogo; Warpath como exemplo de estrutura ligada ao modo. Aplicação: cinco marcos navegáveis por mapa, sem converter o jogo em controle de objetivos.
- [Professional Level Designer Talks Designing Single-Player vs Multiplayer Levels — World of Level Design](https://www.worldofleveldesign.com/categories/interviews/pete-ellis-level-design.php): equilíbrio de circulação para mata-mata em equipes e orientação por marcos. Aplicação: preservar proteção inicial de TDM e identificar regiões. Não copiamos nenhum layout ou asset comercial.

## Alterações por arena

| Arena | Alteração |
|---|---|
| Foundry | Recupera o mezanino cruciforme de 3,5 m com quatro rampas e circulação sob a estrutura. Prensas, coberturas de carga e serviço interrompem visadas no piso. |
| Metro | Recupera o trilho baixo e as plataformas laterais de 0,72 m. Dois volumes metálicos no trilho, guichês laterais e obstáculos sobre plataformas criam variações de combate. |
| Oasis | Recupera arcadas diagonais, pátio e mirante lateral. Novos muros de bazar, poço baixo, balcão e anteparos na praça. |
| Outpost | Recupera hangar coberto e pátio de neve, conectados por portões. Máquinas internas, módulos externos e quebra-vento diferenciam interior de exterior. |
| Courtyard | Praça aberta com monumento sólido não escalável, jardins, galerias, pavilhões deslocados e bancos. Sem rampas obrigatórias. |
| Industrial Zone | Dois armazéns atravessáveis substituem quatro módulos repetidos, com dois contêineres maciços em diagonais e volumes logísticos adicionais; doca elevada recuperada. |
| Maze | Novo conjunto irregular de paredes em L, anteparos e cotovelos. Sem plataforma central, nem filas de paredes repetidas. |
| Compound | Pátio fortificado e núcleo elevado recuperados; guaritas, paredes laterais e anteparos de perímetro acrescentados. |
| Resoforge | Recupera forja alongada e duas plataformas laterais; reatores, fornalhas e coberturas no topo. |

A biblioteca tridimensional, os materiais, atmosferas e efeitos existentes não foram alterados. Os novos volumes utilizam esses recursos. As formas, colisões e materiais são lidos dos mesmos JSONs pelo cliente e servidor. O laboratório tático mostra os marcos reais, spawns, rampas, coberturas e visadas, com prévia inicial também regenerada.

## Respawn, navegação e auditoria

- 144 pontos FFA (16 por arena) revisados: seleção offline a partir de posições navegáveis com folga, distribuição por metades, distância e oclusão; o ponto de regressão de Foundry foi preservado. Compound recebeu um ajuste adicional de folga após regressão. Isso não altera o algoritmo de respawn em tempo de jogo.
- 72 pontos TDM existentes preservados (8 por mapa). Nenhuma das 144 combinações de pares de spawns adversários apresenta visada direta à altura de 1,6 m. Não elimina spawn camping durante o jogo.
- 45 marcos autorais foram associados a nós alcançáveis. Regeneração dos grafos LAN e fixtures de movimento/physics; as 20 rampas foram percorridas com física real nos testes. Maze e Courtyard não têm rampas por decisão de design.
- 11.656 raios horizontais amostrados: oito direções nos pontos do chão navegável com coordenadas múltiplas de quatro, até 60 m. Mediana e P90 caracterizam a geometria, não a distância real de combate. Tempos de chegada aos marcos são estimativas por grafo/velocidade máxima com faca, não timings medidos. A distribuição de visibilidade entre spawns FFA continua imperfeita; revisar com partidas.

| Arena | Rampas | Visada mediana (m) | P90 (m) | Pares FFA visíveis / próximos (até 24 m) | Triângulos de mundo hotfix.4 → hotfix.5 |
|---|---:|---:|---:|---:|---:|
| foundry | 4 | 9.19 | 36.50 | 5/35 | 23,604 → 28,858 |
| oasis | 2 | 10.50 | 36.60 | 7/35 | 21,974 → 25,702 |
| metro | 4 | 7.50 | 27.51 | 8/52 | 20,034 → 17,504 |
| outpost | 2 | 9.19 | 37.48 | 5/37 | 39,802 → 33,480 |
| courtyard | 0 | 12.73 | 40.50 | 12/36 | 12,832 → 12,844 |
| industrial-zone | 2 | 9.00 | 32.50 | 8/44 | 37,146 → 33,854 |
| maze | 0 | 6.60 | 23.60 | 9/75 | 13,970 → 11,244 |
| compound | 2 | 9.33 | 33.50 | 6/38 | 28,298 → 19,542 |
| resoforge | 4 | 8.58 | 31.82 | 16/44 | 36,400 → 26,684 |

Triângulos: mesma metodologia de construção das cenas com Three.js e Canvas das versões anteriores. A geometria aumentou em Foundry e Oasis e caiu em várias outras; não é uma medição de FPS, draw calls em execução ou custo GPU. Sem novas dependências ou passes gráficos.

## Validação real executada

- `npm test`: 657/657 aprovados na execução final. Os testes antigos de mezanino e plataformas foram recuperados, e a obrigação de plataformas elevadas em todos os mapas foi removida somente para Maze e Courtyard, que agora têm topologia plana. Testes adicionais verificam identidade, spawns, marcos, navegação e travessia de rampas. Na primeira execução completa ocorreram três falhas (duas expectativas de elevação antigas e um spawn de Compound com folga insuficiente); após correções, 71 testes focados e a suíte completa passaram.
- `python -B -m unittest discover -s tests -v`: 102/102 na execução final, com servidor local oficial ativo. Inclui paridade, bots e testes de WebSocket local.
- `tools/check-prop-rebuild.py`: nove cenas reais com Three.js/Canvas, verificação de atributos, alteração de qualidade, descarte de recursos. Não é renderização WebGL. As mudanças finais de spawn não alteraram a geometria construída.
- `tools/check-tactical-preview.py`: 9/9 no Chromium com Canvas e respostas JSON locais simuladas. `check-menu-layout.py`: 9/9. `check-desktop-layout.py`: DOM/IPC e seis casos de sidebar aprovados.
- Chromium não criou WebGL2, inclusive na tentativa com SwiftShader. Não há capturas reais em primeira pessoa, benchmark de GPU, teste em Windows/Intel UHD ou partidas humanas. A prancha PNG é uma planta técnica extraída dos JSONs, não uma captura de jogo.

## Sistemas preservados e instalação

Física, regras, armas, balística, IA, protocolo LAN 1, frame pacing, renderer e biblioteca de props permanecem sem alteração comportamental. Os grafos de navegação e fixtures são novos. Não há novos assets externos. Todos os jogadores LAN devem atualizar para a mesma versão devido às novas colisões.

PATCH somente sobre 1.5.3-hotfix.4, extrair na raiz do projeto com servidor/Electron fechados; nenhum arquivo precisa ser apagado. ZIP completo para instalação independente. Não aplicar ao EXE já instalado.

Commit: `feat(maps): restore unique arena identities and redesign deathmatch layouts`
