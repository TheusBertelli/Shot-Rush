# Arena Afterglow — v1.5.3-hotfix.2
## True 3D Environment & Prop Rebuild — piloto Foundry / Metro

**Status:** implementação piloto, não aprovada artisticamente. Base exata: ZIP `arena-afterglow-main.zip` recebido nesta conversa, commit informado no comentário do ZIP `5ac7720a2889436da57810be922cb5ab2380c7f9`, `package.json` 1.5.3. O ZIP já contém a tentativa de hotfix superficial. O protocolo LAN permanece 1. Não houve avanço para 1.5.4.

## Diagnóstico baseado no código

- `arena-art.js`: `rectangle`, `pushRect`, `addFrame`, `addSlots` e `artBatches` emitiam quadriláteros de dois triângulos. Os offsets na faixa de 0,01–0,024 m não construíam volumes fechados. O hotfix anterior alterou o posicionamento, não a arquitetura.
- `surface-art.js`: `pattern === 'crate'` desenha molduras, parafusos e, nas variantes, diagonais em X. Sobrepor formas estruturais à textura gera duplicidade e desalinhamento.
- `panelFace()` obtém os eixos de `faceVertices()` sem garantir que `right` seja horizontal. Para faces de parede +X e −Z, o primeiro eixo retornado está alinhado a Y. A ordenação é correta para winding, mas inadequada como definição de horizontal/vertical. A biblioteca nova define eixos explícitos, com `u × v = n`, para as seis orientações.
- `build.js` mantém geometria estática agrupada por material, a partir de faces expostas; a física não depende dessas malhas renderizadas. A representação dos blocos selecionados pode ser substituída sem alterar o mapa físico, desde que permaneça compatível com a caixa física.

## Implementação

`public/js/world/prop-models.js` contém a biblioteca CPU determinística, separada do Three.js. O substrato fechado e os componentes têm profundidade real, faces laterais e chanfros seletivos. A construção é voltada para dentro das dimensões físicas. O substrato e o novo conjunto de faces substituem a superfície anterior, em vez de sobrepor uma segunda decoração sobre a textura antiga. Os componentes mantêm tampas traseiras nos modelos de origem, mas o lote renderizável descarta tampas internas ocultas e componentes em faces totalmente encobertas. A profundidade de reentrância é limitada a 5,5 cm (ou menor para peças finas); os acabamentos atingem o plano externo. Isso é uma aproximação visual da colisão AABB, não uma colisão poligonal nova.

| Família | Tratamento |
| --- | --- |
| Madeira | Tábuas separadas, substrato escuro, moldura, travessas, grão sem X pintado, cabeças hexagonais de fixadores discretas, variação determinística. |
| Equipamento metálico | Carcaça recuada, moldura, tampa e fechos. |
| Contêiner | Chaparia dobrada contínua com perfil trapezoidal, cantos, portas em uma extremidade, dobradiças e barras de travamento. |
| Painel | Divisões de chaparia e estrutura integrada aos blocos de parede de base; sem placas âmbar genéricas. |
| Luminária | Carcaça, terminais e difusor inferior integrado, nas cores quentes ou frias existentes; nenhuma luz dinâmica nova. |
| Pilar | Eixo estrutural e colares nas extremidades; concreto ou metal conforme o material original. |

`prop-render.js` converte as malhas para BufferGeometry com normais, UVs e cores lineares. Agrupa por material (três lotes de props em cada piloto), sem alocações por frame. `surface-library.js` e `surface-art.js` fornecem três materiais próprios (`propWood`, `propMetal`, `propStone`), sem desenhos estruturais duplicados. O gerenciador de recursos existente controla a qualidade e o descarte das texturas. A distância de decoração continua afetando apenas os objetos cosméticos: props que representam colisões não são removidos pelo LOD. O sistema de iluminação local, bloom e distância de neblina não foi alterado.

`build.js` ativa a substituição para 35 blocos em Foundry e 31 em Metro, eliminando os kits superficiais nesses mapas. Rampas, estruturas externas e sinalização existentes continuam representadas pelo caminho anterior. Os outros sete mapas continuam intocados artisticamente até a aprovação do piloto. A biblioteca contém seis famílias, mas ainda não substitui todos os objetos de todas as arenas, nem introduz fachadas externas novas.

## Laboratório

Com o servidor oficial iniciado, abra `http://127.0.0.1:3000/props-preview.html` (ajuste a porta se necessário). O laboratório usa o construtor real em uma cena isolada, com a opção `legacy` para comparação. Selecione família, variante, iluminação Foundry/Metro, vista frontal/lateral/superior/inferior/perspectiva/combate, qualidade de superfície, wireframe, limites AABB, texturas e Bloom HDR opcional. Arraste e use a roda para girar/ampliar. A iluminação utiliza os perfis atmosféricos existentes, sem reproduzir o ambiente completo, PMREM, sombras ou todas as luzes locais de uma partida. Para inspecionar o cenário completo e os modos de bloom reais use `/graphics-preview.html`.

## Métricas estáticas de integração

`PROP_REBUILD_153_METRICS.json` contém a comparação real das cenas construídas usando Three.js 0.160.1 e Canvas 2D reais em Chromium, com qualidade Média e sem renderização WebGL. Antes e depois são construídos no mesmo ambiente, com `legacy: true` para a versão antiga. Os números incluem a geometria de mundo e elementos instanciados, mas não personagens ou armas. Objetos na árvore e lotes NÃO equivalem a draw calls medidas.

| Métrica | Foundry anterior | Foundry piloto | Metro anterior | Metro piloto |
| --- | ---: | ---: | ---: | ---: |
| Triângulos do mundo | 5686 | 23938 | 4672 | 12432 |
| Triângulos dos lotes artísticos (inclui substituição visual) | 2000 | 21142 | 1596 | 10270 |
| Lotes artísticos | 10 | 8 | 10 | 8 |
| Filhos do grupo de mundo | 24 | 19 | 32 | 27 |
| Geometrias | 22 | 17 | 25 | 20 |
| Materiais | 14 | 14 | 18 | 18 |
| Texturas | 12 | 10 | 11 | 12 |

A quantidade de triângulos cresceu consideravelmente, apesar da redução de lotes. A chaparia contínua substituiu caixas repetidas para reduzir o custo, mas o impacto de GPU ainda precisa ser medido. O orçamento anterior de 2200 triângulos não se aplica diretamente porque parte da geometria nova substitui os próprios blocos físicos. Não declarar 60 FPS, 1% low ou frametime estável sem benchmark real. O hardware alvo continua Intel UHD 64 EUs, i3-1215U, 12 GB RAM, 1366 × 768, 60 Hz.

## Testes e limitações

1. `npm test`: 642/642 aprovados após integração inicial e correções de versão. Após o refinamento final de chaparia e fixadores, `node --test tests/desktop.test.js tests/prop-rebuild-153.test.js`: 18/18 aprovados (inclui cinco novos testes de famílias, topologia fechada, winding/pares de arestas, limites AABB, determinismo, atributos finitos, ausência de triângulos exatos duplicados, materiais e integração de kits). A suíte inteira não foi repetida depois das últimas alterações pequenas. Ausência de triângulos duplicados não certifica ausência de toda sobreposição ou z-fighting perceptível.
2. `tools/check-prop-rebuild.py`: construção das nove arenas, aplicação de qualidade Baixa/Alta, descarte idempotente e comparação de métricas; passou com Three.js e Canvas reais. Os sete mapas não-piloto obtiveram métricas idênticas nos dois caminhos. As capturas de tela não foram geradas: a navegação Chromium local retornou `ERR_BLOCKED_BY_ADMINISTRATOR`; o harness isolado sem rede retornou `Error creating WebGL context`. Não se alterou nenhuma política de segurança.
3. `tools/check-menu-layout.py`: nove casos DOM/CSS aprovados. `tools/check-desktop-layout.py`: painel, splash, clique confiável, VSync isolado e seis casos de sidebar aprovados. Não é um teste de IPC ou executável Electron real.
4. Python: a primeira execução de `python -B -m unittest discover -s tests -v` teve 102 testes, 23 erros por conexão recusada porque o servidor local não estava iniciado. O servidor oficial foi então iniciado corretamente e `/api/status` e `/props-preview.html` responderam. A segunda execução terminou com 101/102 testes aprovados e uma falha no auditor de UTF-8 causada pela leitura de JSON da nova ferramenta sem `encoding` explícito. Corrigida a leitura; o teste específico de UTF-8 foi reexecutado e aprovado. A suíte completa não foi executada novamente após essa correção isolada.
5. Não há aprovação visual real em WebGL, teste de partida Windows, GPU Intel UHD, validação de desempenho, teste de LAN entre máquinas físicas ou executável Windows gerado. A captura original do problema não está entre os dois anexos desta conversa; o diagnóstico parte dos arquivos e da descrição textual fornecida.

## Preservação e distribuição

Comparação byte a byte dos 193 WAVs, arquivos JSON dos mapas, `server/data/rules.json`, `server/match.py`, `server/outbox.py`, `server/discovery.py`, `public/js/engine/physics.js`, `public/js/world/navigation.js`, `public/js/world/spatial-index.js`, `public/js/engine/frame-pacing.js`, `desktop/frame-policy.mjs`: todos idênticos ao original. Não foram adicionadas dependências externas nem alteradas as regras de IA, armas, economia ou protocolo. O endpoint de status conserva a versão de compatibilidade 1.0.0 e informa o novo `buildVersion`; o identificador do pacote, lockfile, laboratório, interface, exportação de perfil e caches foram atualizados. O verificador de pacote inclui os arquivos novos sem enfraquecer validações existentes.

Aplicar o PATCH na raiz de uma cópia da versão 1.5.3 recebida (inclui a tentativa anterior). Fechar servidor e Electron antes de extrair, fazer backup e permitir substituir arquivos. Nenhuma exclusão manual necessária. ZIP completo contém os arquivos do projeto; não é um instalador EXE nem inclui dependências de build que não estavam no original. Não aplicar em cima de um EXE instalado. Não misturar as duas versões em execução durante a comparação.

Sugestão de commit: `feat(graphics): rebuild volumetric environment props in Foundry and Metro`.

## Próximo portão de qualidade

Inspecionar especialmente caixa de madeira (frente e topo), contêiner (frente e lateral), pilar, luzes sob o teto e cenário de combate nos dois mapas, com Bloom desligado e leve. Comparar FPS médio, 1% low, p95/p99, CPU/GPU frame time e estabilidade durante troca de mapa e alteração de qualidade usando o laboratório e uma partida real. Se a aparência for rejeitada, revisar o modelo isolado antes de expandir. Não prosseguir para os demais mapas ou 1.5.4 até aprovação do autor.
