# Arena Afterglow 1.5.5 — Graphics Optimization & Stability

## Escopo e diagnóstico

Base: 1.5.4 COMPLETO. A etapa consolida a série gráfica sem alterar os 18 layouts físicos ou o frame pacing. O construtor emitia dois triângulos por célula de piso mesmo em áreas uniformes, recalculava iluminação estática nos mesmos vértices e armazenava atributos duplicados das malhas não indexadas. Matrizes locais de malhas estáticas também eram atualizadas a cada travessia da cena.

## Implementação

- `static-geometry.js`: compactação por hash numérico com resolução de colisões e comparação exata dos bits Float32 de **todos** os atributos. Normais calculadas antes da compactação, sem soldagem por tolerância, sem reordenar triângulos. Índices de 16/32 bits; rejeição se não reduzir bytes. Recursos temporários exclusivos do carregamento.
- Piso: cache de iluminação por vértice, união de retângulos contíguos somente se todos os cantos tiverem exatamente o mesmo tom e material. Preservação das diagonais e atributos das células não uniformes. UVs métricos inalterados.
- `build.js`: produtos vetoriais escalares na construção e matrizes locais congeladas para malhas estáticas; as luzes móveis são acrescentadas depois. `optimize=false` é a referência de diagnóstico, não um novo preset.
- `renderer.js`: contagem de triângulos artísticos por índices, telemetria de bytes dos atributos/índices. Laboratório gráfico atualizado; nenhuma mudança no FPS/VSync ou passes.

## Comparação geométrica real (Three.js 0.160.1 / Canvas 2D, sem WebGL)

`CHROMIUM_PATH=/usr/bin/chromium python tools/benchmark-graphics-155.py` compara o mesmo construtor com `optimize=false/true`, perfil médio, nos 18 mapas. Valida dados finitos, preservação exata dos atributos de prop/arte ao expandir os índices, quantidade de malhas, alternância de qualidade e descarte uma única vez. A referência false mantém a nova amostragem de luz e cálculo escalar, mas não a união, indexação ou congelamento. As contagens de triângulos da referência coincidem com a base 1.5.4.

| Mapa | Triângulos antes | Depois | Bytes antes | Depois | Redução bytes |
|---|---:|---:|---:|---:|---:|
| foundry | 29838 | 29122 | 3860600 | 3095156 | 19.8% |
| metro | 18120 | 17914 | 2311852 | 1902212 | 17.7% |
| oasis | 27964 | 27366 | 3614480 | 2986912 | 17.4% |
| outpost | 30100 | 29432 | 3897752 | 3107004 | 20.3% |
| courtyard | 14944 | 14540 | 1896824 | 1513020 | 20.2% |
| industrial-zone | 32706 | 32216 | 4241480 | 3407992 | 19.7% |
| maze | 12804 | 12498 | 1614080 | 1319356 | 18.3% |
| compound | 20238 | 19456 | 2596232 | 2096192 | 19.3% |
| resoforge | 26828 | 26228 | 3463808 | 2858824 | 17.5% |
| foundry-ffa | 27854 | 26866 | 3660512 | 2908532 | 20.5% |
| metro-ffa | 16408 | 16078 | 2149780 | 1747024 | 18.7% |
| oasis-ffa | 27124 | 26192 | 3565400 | 2943816 | 17.4% |
| outpost-ffa | 27576 | 26600 | 3626384 | 2854048 | 21.3% |
| courtyard-ffa | 15228 | 14548 | 1996112 | 1605536 | 19.6% |
| industrial-zone-ffa | 30722 | 29932 | 4041392 | 3209460 | 20.6% |
| maze-ffa | 10804 | 10286 | 1413992 | 1134088 | 19.8% |
| compound-ffa | 17642 | 16652 | 2315360 | 1844900 | 20.3% |
| resoforge-ffa | 24864 | 24036 | 3268472 | 2678508 | 18.1% |

Totais: 411.764 → 399.962 triângulos (-2,87%); 1.218.422 → 930.942 vértices (-23,59%); 53.534.512 → 43.212.580 bytes (-19,28%). 334 malhas, 258 materiais e 193 texturas nos dois conjuntos; 218 geometrias indexadas após otimização. Os totais somam cenas separadas e não são VRAM de uma partida. Bytes não incluem matrizes de instâncias, materiais, texturas, render targets, driver ou demais recursos. Sem medição de draw calls reais.

Carga CPU da execução final (um par por mapa, ordem fixa, sem benchmark repetido): soma de 1.330,9 → 1.492,7 ms (+12,2%). O dado é exploratório, sujeito a JIT, GC, concorrência e cache; não indica desempenho em Windows. A primeira implementação de chave string foi substituída por tabela numérica após maior custo observado; não integra a entrega.

## Validação e limites

- 5 testes de indexação/grade e 18 testes de cobertura/material/sombreamento do piso.
- 18/18 cenas com Three.js/Canvas real; quatro perfis de superfície alternados; descarte validado; atributos de arte idênticos.
- 103/103 testes Python com servidor desta versão em porta 32155; primeira tentativa interrompida por porta 3000 já ocupada.
- 9/9 casos de layout do menu, smoke test DOM desktop aprovado.
- A suíte JS inicial encontrou cinco referências antigas de versão (regex); foram corrigidas e os testes relacionados passaram. A reexecução integral final (`npm test`, que chama `node --test tests/*.test.js`) passou: 704/704.
- Chromium testado com SwiftShader; não disponibilizou WebGL2. Não houve compilação real de shaders, screenshot de GPU, medição de FPS/frametime, instalação Electron Windows ou partida humana LAN. Risco residual: inspeção visual do piso (inclusive junções) e desempenho.

## Validação recomendada no hardware de referência

Use a mesma resolução 1366×768 e configurações em 1.5.4 e 1.5.5. Comece no laboratório gráfico (`/graphics-preview.html`), mapa Metro e Foundry, câmera fixa, escala 100%, adaptativa desligada, mesma qualidade, sombra, AA, iluminação e partículas. Faça três capturas de 60 s por cenário se possível, primeiro Bloom desligado, depois leve. Compare o JSON exportado (P95, P99, 1% low, CPU/GPU, draw calls). Em seguida repita em Solo FFA com 8 bots e VSync ligado, exporte o perfil de partida nas configurações. Use ajuste adaptativo para jogar, mas não misture configurações entre benchmarks. GPU indisponível deve permanecer nula.

A meta de 60 FPS / 16,67 ms não foi certificada. Não alterar frame pacing ou física durante a investigação. Não iniciar nova série de desenvolvimento antes de aprovação prática.

## Aplicação

PATCH sobre 1.5.4, na raiz do projeto; nenhum arquivo precisa ser removido. O ZIP completo contém o Three.js local. Protocolo LAN 1 mantido. Não aplicar diretamente sobre o executável instalado.

Commit: `perf(graphics): compact static arena geometry and preserve visual fidelity`

Auditoria de entrega: 256 arquivos protegidos comparados byte a byte (incluindo mapas físicos e banco de áudio); todos idênticos. `server/app.py`, `network/lan.js` e `audio/custom-bank.js` diferem apenas no identificador da versão.
