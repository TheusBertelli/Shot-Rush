# Arena Afterglow 1.3.10 — Character Remodel & Icon

## Auditoria e limites
Base: ZIP completo 1.3.9, package.json 1.3.9. Lidos os agentes de animação, QA e física/LAN/desktop. A versão 1.3.10 é um patch (não inicia IA 1.4.0). O antigo personagem era construído a partir de descritores de caixas chanfradas agrupadas por acabamento, com capacete fechado e visor. A cabeça e o torso usam centros de `ballistics.PARTS` através de `corePose`; quadril e pernas são controlados por `legPose`, ombros acompanham o tronco, braços e pernas são resolvidos por IK e o held prop usa `WORLD_WEAPONS`. O remodel não altera essa matemática, sockets, ângulos, cadência ou regras.

| Região | Centro em pé (m) | Dimensões autoritativas (m) |
| --- | --- | --- |
| Cabeça | (0, 1.57, 0) | .34 × .34 × .34 |
| Torso | (0, 1.08, 0) | .54 × .64 × .32 |
| Braços | (±.36, 1.06, 0) | .16 × .55 × .19 |
| Pernas | (±.15, .39, 0) | .23 × .74 × .24 |

Altura de colisão 1.72 m em pé e 1.12 m agachado; raio .31 m; olhos 1.60/1.00 m (offset .12). Cabeça e torso não comprimem seus volumes ao agachar; descem conforme `partPose`. A caixa da cabeça já alcança 1.74 m em pé. O novo conjunto de cabeça respeita o envelope local neutro de ±.17 m; o torso permanece ancorado ao centro autoritativo. A rotação visual de acessórios, outlines, extremidades, pernas, braços e arma não constitui correspondência exata vértice a vértice com as caixas estáticas, como na versão anterior. Nenhuma alteração das regiões de dano foi feita. Comprimentos IK: braços 3P .39/.38 m, pernas .33/.33 m; braços 1P .46/.43 m.

## Operador voxel-tático
- Cabeça em blocos, cabelo escuro, faixa, headset, rosto pixelado original 32×32 com sobrancelhas, olhos, barba e bigode. Textura sRGB com filtro nearest para ampliação, uma malha plana instanciada por personagem.
- Colete carvão em relevo, três pouches frontais, alças e insígnias, camisa ardósia, pernas com joelheiras, bolsos e botas. As mãos têm luva escura e bloco de dedos visíveis. Antebraços 3P e 1P usam pele; mangas e punho mantêm materiais separados. A mudança de 1P é de materiais das geometrias existentes, não uma reconstrução da cinemática. Não há dedos articulados individualmente.
- Ember Vector padrão: faixa #ef8b42, camisa #344451. TDM azul: faixa #68b8f0, camisa #304e68; vermelho: faixa #ef716d, camisa #673a3d. FFA usa as outras cores existentes para identificação individual. Outlines de partes maiores e labels seguem o destaque do operador. Não altera a lógica de times, ranking ou HUD.
- Caixa simples compartilhada para o corpo, geometria anterior preservada para as armas, lote específico para face. Desenho do rosto em canvas cacheado no módulo; um CanvasTexture, uma geometria de cada tipo e um material de cada lote por elenco. Ao reconstruir a lista LAN, os recursos GPU do elenco antigo podem ser descartados sem invalidar outros elencos. Não cria rosto/textura por bot/respawn; nenhum objeto temporário novo no caminho de atualização dos membros. Sem perfil de alocações ou benchmark de FPS.

## Comparação geométrica
Contagem extraída ao instanciar o código 1.3.9 e 1.3.10 com o test double de cena, em repouso, um ator, AK-47, sem flash. Descritores não são meshes independentes, pois os lotes são instanciados.

| Métrica | 1.3.9 | 1.3.10 |
| --- | ---: | ---: |
| Peças corporais visíveis, sem flash | 45 | 58 |
| Instâncias corpo + AK-47 | 57 | 70 |
| Lotes InstancedMesh alocados por elenco (inclui sombra/flash/outline) | 7 | 10 |
| Materiais alocados para um elenco de um ator (inclui etiqueta) | 8 | 11 |
| Instâncias outline em repouso | 57 | 31 |
| Triângulos estimados corpo + arma | 2496 | 1202 |
| Triângulos estimados outline | 2496 | 744 |

Triângulos são estimativa topológica, não medição do renderer: caixa chanfrada extrudada 44, caixa simples 12, cilindro de 10 lados 40, plano 2. Exclui sombra e etiqueta. A quantidade real submetida por draw call e o desempenho devem ser medidos no WebGL. Três lotes adicionais são compartilhados, não multiplicados pelo número de personagens. Capacidade por tipo de lote 96 descritores/ator (pior caso verificado com as oito armas); flash continua 1 por ator. O laboratório mantém comparação com a referência histórica 1.3.2, explicitamente rotulada, e visual atual 1.3.10.

## Ícone oficial
Arte fornecida pelo autor, 2048×2048 WEBP, armazenada sem alteração em `tools/assets/official-operator-icon.webp`. `tools/generate_official_icon.py` usa Pillow apenas em tempo de geração. PNG 1024×1024, favicon PNG 256×256 e ICO Windows real com 16/24/32/48/64/128/256 px, redimensionamento Lanczos sem recorte ou distorção. PNG e favicon conferidos pixel a pixel contra o redimensionamento da imagem-fonte; todos os frames ICO decodificados por Pillow. SVG de compatibilidade encapsula o PNG, não é uma reinterpretação vetorial. Splash e F10 usam PNG local; as três BrowserWindows já usam o PNG; package.json já aponta para ICO no executável e nos ícones NSIS; portable usa o ícone do alvo win. `verify-package.mjs` também exige o favicon empacotado. As cinco páginas públicas, inclusive o shell persistente de áudio, referenciam o favicon. A marca tipográfica A da navegação permanece como wordmark Ember Vector (não é o ícone do aplicativo). Nenhum recurso externo é necessário. O build de Windows não foi realizado neste ambiente.

## Roteiro de validação humana
1. Execute `iniciar.bat`, abra `http://127.0.0.1:3000/animation-preview.html`, escolha 3ª pessoa, Ember Vector/Azul/Vermelho e câmera frontal/lateral/órbita; compare rosto, headset, faixa e colete.
2. Inspecione idle, caminhada, corrida, strafe, agachamento, recarga, disparo, dano e morte. Teste todas as armas em 1P; confira dedos, luvas e materiais, Precision no fim da recarga, ADS e Comet. O sistema de IK é o mesmo da 1.3.9. Verifique clipping em WebGL e não apenas os testes matemáticos.
3. Jogue Solo FFA/TDM, Treino e LAN com vários atores. Confira a identificação dos times e o desempenho real. Nenhum benchmark de FPS foi executado.
4. No Windows execute `preparar_desktop.bat` quando necessário e `gerar_executaveis.bat`. Confira splash, painel F10, barra de tarefas, ícone portátil/instalador e favicon. O cache do Explorer pode mostrar o ícone anterior de arquivos com mesmo nome.

## Validação automatizada
- 43 testes JS focados, todos aprovados, sobre a implementação final, incluindo cena simulada, IK, cores, oito personagens, cache do rosto, ícones, interface e preservação de áudio. Nenhuma renderização WebGL nesses testes.
- 4/4 testes HTTP/WebSocket e 6/6 testes Python de banco de áudio com servidor local; favicon servido idêntico ao PNG.
- `python tools/check-menu-layout.py`: 9/9 na segunda execução (Chromium); `python tools/check-desktop-layout.py`: aprovado (splash, F10, IPC isolado e seis combinações da sidebar). Primeira tentativa de menu: seis casos até timeout.
- `npm test`: 113 aprovados antes do timeout de 75 s. `node --test tests/*.test.js`: 112 aprovados, uma falha de detecção Python em execução concorrente; teste falho aprovado isoladamente. Esses comandos foram iniciados antes do último teste de materiais e não equivalem à aprovação integral da suíte.
- Python geral: a primeira execução sem servidor teve 25 aprovações e 19 linhas de erro de conexão antes do timeout. Reexecutado com servidor local. Ver resultado final abaixo.
- 183 WAVs e 19 arquivos críticos comparados byte a byte com base 1.3.9, idênticos (regras, servidor de partida, outbox, discovery, física, frame pacing, IA, poses, IK, coreografia, world-model, balística, configs, decals, match-result, áudio e motion). `server/app.py` apenas atualiza buildVersion, LAN.js apenas cache de import, custom-bank.js apenas cache de áudio.
- Three.js ausente no ZIP de base; `npm pack three@0.160.1` falhou por DNS EAI_AGAIN. Nenhuma aprovação visual em WebGL, execução Electron Windows, perfil GPU ou teste em rede física. O ZIP não contém runtime desktop, vendor baixado, node_modules, dist ou caches.

- Reexecução geral Python com servidor: 63 linhas de aprovação, 0 linhas de erro/falha observadas; código de saída 124. 124 significa timeout, sem aprovação integral.
