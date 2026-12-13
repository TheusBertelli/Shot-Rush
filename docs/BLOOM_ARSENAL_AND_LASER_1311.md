# 1.3.11 — Bloom, Laser & Arsenal (candidata à validação)

Base: 1.3.10. Protocolo 1, física 120 Hz, ticks LAN 30 Hz. A identidade visual, ícone, modelos corporais, áudio anterior e frame pacing são mantidos. A alteração da recarga da M870 e a inclusão da Helios são mudanças de gameplay explícitas. Use a mesma versão em todos os computadores: preservar o número do protocolo e índices antigos não certifica interoperabilidade entre builds.

## Auditoria e correções

O tracer comum nascia da origem balística (olhos) com offset fixo na direção; o socket do modelo não era consultado como nos foguetes e pellets locais. Isso faz a origem divergir da arma, inclusive agachada. Agora os eventos de tiros remotos são enfileirados e resolvidos após o update da pose/matriz do operador. O fallback usa altura atual e orientação do ator. No local, a fila é resolvida depois de preparar câmera e atualizar viewmodel; a origem é projetada entre os FOVs. Se a arma não estiver visível (por exemplo AWP em ADS), conserva-se a origem balística. Não se modifica o raio de colisão. O flash não persiste na troca de arma; faca não o emite.

Sockets (coordenada longitudinal Z no espaço do modelo, em metros virtuais):

| ID | 1ª pessoa anterior → atual | 3ª pessoa anterior → atual |
|---|---:|---:|
| smg | -.56 → -.5375 | -.55 → -.5475 |
| pistol | -.30 → -.283 | -.29 → -.2825 |
| sniper | -.87 → -.85 | -.88 → -.8675 |
| atlas | -.85 → -.8375 | -.85 → -.8475 |
| comet | -.71 → -.6775 | -.71 → -.6475 |
| breach | -.82 → -.81 | -.82 → -.8175 |
| ak | -.704 → -.700 | -.71 → -.7075 |
| laser | -.692 (novo) | -.7075 (novo) |

A posição corresponde ao término longitudinal da geometria do cano/anel. Núcleo e halo do flash são deslocados para frente, com dimensões distintas por categoria. Não foi implementado um segundo jato traseiro de RPG; não há certificação visual de ausência de interseções.

## Bloom, feixe e marcas

O pipeline original extrai brilhos pelo máximo RGB (limiar HDR 1.15; fallback LDR .75), blur em 1/4 da resolução e composição final. Não acrescentamos passagens fullscreen. Os contornos existentes recebem ganho de 1.8 apenas com bloom ativado, flash de 3ª pessoa 2.5, núcleo explosivo 3 e núcleo/halo do laser ganhos HDR. A Helios tem um lote adicional de instâncias emissivas (três peças por operador equipado), e o pool de 32 tracers possui um halo por entrada, com geometria cilíndrica compartilhada; os halos só aparecem durante o feixe. Feixe dura 160 ms, com fade. HUD permanece DOM fora da composição. O HDR é global, não seletivo por máscara: superfícies claras ainda podem contribuir, sobretudo em fallback LDR. Custo real de GPU e ausência de stuttering não medidos.

Decals: atlas 4×4, 14 variantes, duas por superfície incluindo laser; reduz contraste exterior, rachaduras e tamanho de marcas. O laser usa marca carbonizada e flash térmico curto no pool existente. Pool de 48 decals e fade preservados. Recursos são criados na inicialização; não foi feita medição de alocações em toda a aplicação.

## Recarga M870

T = .36 + .46 × min(cartuchos faltantes, reserva) + .40 s. Um cartucho é transferido ao fim de cada ciclo, com eventos de preparação, inserção, pump e loaded. Atirar com cartucho carregado inicia fechamento de .40 s e buffer de disparo; trocar de arma cancela, conservando o tubo. Cliente Solo/Treino, previsão LAN e servidor executam os mesmos estágios. `reloadTotal` novo campo aditivo de snapshot, sem renumerar protocolo; HUD usa duração real e coreografia usa o relógio dos ciclos. Recarga vazia: 3.52 s; um cartucho: 1.22 s. Os outros tempos de recarga continuam idênticos. O laboratório de áudio simula o tubo completo.

## Arsenal

| Índice | ID | Nome |
|---:|---|---|
|0|smg|MP5|
|1|pistol|USP-45|
|2|sniper|AWP|
|3|atlas|M249|
|4|comet|RPG-7|
|5|breach|M870|
|6|ak|AK-47|
|7|knife|Faca Tática|
|8|laser|Helios L-1|

A Helios é uma arma virtual de precisão, custo 5 créditos, 14 cargas + 56 reserva, semiautomática 240 RPM, 32 de dano-base, 80 de dano nominal de cabeça (multiplicador global 2.5), sem penetração, recarga 2.15 s, alcance virtual 80. Usa a categoria interna rifle para movimento, dano e decisão de IA existentes. O modelo próprio tem célula, emissivos e dissipadores; reutiliza o perfil cinemático de rifle, o IK existente, e o sistema de equipagem/inspeção. Não foi criada uma IA específica. Parâmetros são provisórios até playtest; não são especificações de armas reais. Áudio original DSP: dez WAVs mono PCM16 48 kHz com três disparos, quatro estágios/recarga, loaded, equip e empty; detalhes reais em `audio-laser-1311.json`. Os 183 WAVs anteriores são byte a byte iguais.

## Validação realizada

- `node --test tests/{animation-scene,animation-world-scene,weapon-design-133,animation-refinement,compact-arsenal,refinement,dynamics,fire-feedback,impact-decals-133,bloom-pipeline,command-hud,character-remodel-1310,audio-bank,audio-overhaul-135,official-audio-137,arsenal-1311,menu-stability,native-interface,menu-experience-139}.test.js`: 132/132 na última execução. Inclui sockets, altura, IK, flash, recarga e previsão, tiro simulado, pool/atlas e PCM. Cenas usam double de Three.js, não renderer real.
- `python -B -m unittest discover -s tests -p test_arsenal_1311.py -v`: 3/3. `-p test_evolution.py`: 5/5 após corrigir a expectativa que supunha faca no último índice. O teste de autoridade exercita disparo, recarga e pontuação, mas não uma partida completa com laser sobre sockets de rede.
- `npm test`: 124 aprovações e 1 falha antes do timeout (65s); `node --test tests/*.test.js`: 125 aprovações e 1 falha antes do timeout (65s). Ambos registraram falhas na detecção de Python pelos testes desktop; rodaram antes dos últimos ajustes. Suíte completa inconclusiva.
- `PORT=18711 python -B -m unittest discover -s tests -v`: 37 aprovações, 1 falha de expectativa de orçamento e 1 caso em andamento no timeout (65s); expectativa corrigida e reexecutada isoladamente. Seis casos WebSocket LAN e banco HTTP passaram na execução parcial. Status HTTP confirmou build 1.3.11 e protocolo 1.
- `python tools/check-menu-layout.py` e `python tools/check-desktop-layout.py`: primeira tentativa falhou por falta do binário Playwright. Reexecução com `CHROMIUM_PATH=/usr/bin/chromium`: desktop aprovado (6 casos de sidebar e painéis); menu 4/9 antes do timeout (45s). Sem aprovação integral da suíte.
- Não há Three.js preparado no ZIP; servidor reportou `threeReady:false`. Sem validação de shader, qualidade de efeitos ou partida WebGL real. Sem compilação Electron Windows, benchmark ou audição da Helios.

## Roteiro de teste

Prepare Three.js conforme INSTALACAO.md e execute iniciar.bat. Em `http://127.0.0.1:3000/animation-preview.html`, selecione cada arma, incluindo a Helios (modo foco, sem equivalente histórico próprio), e inspecione cano e recarga. Teste `audio-preview.html` para o banco. No Treino, atire em pé, em movimento, agachado e ADS; observe bots e jogadores com Bloom ON/OFF em Oasis e Metro. Confira muzzle, linha de mira, explosão, marca térmica e HUD. Na M870, recarregue um, dois e seis cartuchos, interrompa com tiro e troca. Compre Helios por 5 créditos, teste corpo/cabeça, recarga, inspeção e ausência de wallbang. Repita em Solo e LAN com computadores na mesma versão. Só então aprove visualmente e verifique frametime em seu hardware.
