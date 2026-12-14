# 1.5.3 — Ember Tactical: Arena Overhaul

Base: **1.5.2-hotfix.1 — Render Distance & Light Stability**. Patch aditivo, sem exclusões. Protocolo LAN permanece 1.

## Implementação

`public/js/world/arena-art.js` contém nove perfis de arte e uma biblioteca modular de acabamentos geométricos, sem texturas externas: frisos, painéis, chapas, molduras, reforços visuais de caixas, grelhas, faixas e acabamentos em superfícies. Foundry e Metro foram os primeiros perfis definidos; a verificação geométrica foi executada no conjunto dos nove mapas. Não foi possível realizar o portão de validação visual dos pilotos em WebGL real neste ambiente, portanto a extensão às outras arenas permanece sujeita à revisão visual do autor.

Os kits de superfície ficam coplanares às faces físicas expostas e são limitados a 72 faces elegíveis por mapa; não interferem na colisão, na navegação ou na linha de visão. As cores são convertidas de sRGB para linear antes de entrar nos atributos. Os acabamentos das luminárias físicas mantêm o centro emissivo e não criam novas fontes de luz. As rampas recebem duas faixas laterais acompanhando exatamente o plano inclinado. Os volumes de cenário externo são construídos além dos limites físicos, incluindo silhuetas de edifícios e módulos de cobertura/torres, sem adição ao mapa de colisão. A camada adicional é propositalmente conservadora: não há maquinário autônomo, vegetação volumétrica, toldos, tubulações soltas ou novos obstáculos dentro das rotas; esses elementos demandariam aprovação visual e eventual projeto específico de colisão. Não é a remodelagem arquitetônica volumétrica integral originalmente idealizada.

## Identidade por arena

| Arena | Acabamentos |
|---|---|
| Foundry | Nervuras industriais, aço e âmbar, silhuetas de instalações industriais |
| Metro | Painéis de ventilação, aço azulado, ciano, volumes de skyline |
| Oasis | Molduras e frisos de alvenaria em arenito |
| Outpost | Painéis de módulos técnicos em tons frios, estruturas externas polares |
| Courtyard | Ripas e acabamento arquitetônico claro |
| Industrial Zone | Chapas de carga e molduras logísticas |
| Maze | Faixas e painéis de treinamento |
| Compound | Painéis reforçados e tons militares |
| Resoforge | Módulos industriais em grafite e ciano |

## Renderização e LOD

Os lotes utilizam geometria estática e dois materiais compartilhados por arena; não geram texturas, novos shaders customizados, passes de pós-processamento ou fontes de luz. Até oito lotes de decoração por quadrantes e tiers, um de acabamento de luminárias quando aplicável e um de cenário externo. O `WorldResources` registra e libera geometrias e materiais da mesma forma que os recursos anteriores.

O LOD mantém o controle independente `decorationDistance` (48/70/95 m e Máxima). Detalhes finos usam 58% dessa distância, com raio horizontal do lote somado ao limiar para evitar sumiço próximo a qualquer ponto do lote; a histerese anterior é preservada. Máxima desativa cortes de distância adicionais. Não se trata de fade contínuo: detalhes agrupados podem aparecer/desaparecer longe. Casca física, sinalização essencial, emissivos e cenário de fundo não entram no LOD. Modo fixo/adaptativo de iluminação permanece intacto.

## Medições e validação

`node tools/benchmark-arena-art-153.mjs CAMINHO_BASE` executa os construtores reais com substitutos de Three/Canvas; `docs/arena-art-counts-153.json` registra os dados. Os hashes de posições, UVs e cores estáticos são iguais nos nove mapas. Os lotes adicionais variam de 7 a 10, triângulos de 1328 a 2088 por arena. Não são draw calls efetivamente observados em WebGL, pois há culling, sombras e passes opcionais. Nenhum ganho de FPS é afirmado.

O laboratório gráfico apresenta a contagem total de lotes e triângulos Ember, inclusive no JSON exportado. As miniaturas isométricas de menu receberam acentos visuais; `tools/check-arena-art-preview.py` executa a função real `drawArena` em Canvas 2D e pode exportar uma galeria PNG. A miniatura é esquemática, não uma renderização dos kits 3D.

### Testes

- Sete novos testes unitários: perfis determinísticos, faces físicas, não sobreposição, volumes externos, cores/raio do lote, LOD e rampas.
- Comparação com base: nove hashes de geometria, UVs e cores iguais.
- 102 testes Python aprovados, servidor HTTP/WS local na porta 3153.
- 9 layouts de menu, layout desktop e laboratório gráfico (renderer simulado) aprovados no Chromium. Nove miniaturas Canvas 2D aprovadas.
- Primeira suíte JS: 636/637, uma referência regex de favicon antiga. Corrigida e verificada em testes focados; resultado da reexecução registrado na seção de release.

### Limitações e avaliação prática

Three.js e sua licença estão ausentes no ambiente de teste. Não houve WebGL real, compilação Electron Windows ou medição de GPU/VRAM/FPS. A diferença visual, profundidade e ausência de z-fighting precisam ser verificadas na Intel UHD. Testar Foundry e Metro a 100% de escala, Bloom Off, 8 bots e mesmas opções da base; exportar captura de 60 segundos por mapa, comparar P95/P99 e 1% low. Repetir com distância Máxima e com Médio. Não confundir laboratório estático com partida. Se houver pop-in, testar Máxima, que não aplica o corte decorativo. Se a camada gráfica aumentar custo além do aceitável, reduzir distância antes de acrescentar novos volumes.

Física 120 Hz, regras, IA, protocolo, outbox, UDP, frame pacing, modelos, balanceamento, áudio e mapas físicos não foram alterados. Nenhum recurso externo ou dependência adicional.

### Release final

Reexecução integral `npm test`: 638/638, sem falhas (77,94 s no ambiente Linux). Python: 102/102 (91,97 s). Total 740 casos. Testes focados finais: 33/33. Comparação binária de 235 arquivos protegidos, incluindo 193 WAVs e 26 JSONs de mapas/configuração: idênticos. Verificações de menus 9/9, desktop 6 casos e laboratório gráfico simulado aprovadas. Sem exclusões de arquivos na entrega.
