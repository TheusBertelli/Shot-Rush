# Arena Afterglow 1.5.0 — Graphics Engine Overhaul

Base: 1.4.5 AI Optimization & Stability. Protocolo LAN 1. Direção oficial: [Ember Tactical](EMBER_TACTICAL_ART_DIRECTION.md).

## Auditoria da base

- `world/build.js` já combina faces expostas em lotes estáticos por material, com UVs métricas, cor de vértice, marcações e sombras de contato instanciadas. Preservar esse trabalho; subdividir em células pode aumentar draw calls e exige medição real.
- O construtor gerava materiais e superfícies procedurais para candidatos mesmo quando o lote ficava vazio. Agora gera apenas para lotes não vazios. As placas repetidas compartilham a geometria dentro de uma mesma arena.
- `renderer.js` percorria toda a árvore de objetos e revisava repetidamente materiais compartilhados ao mudar a qualidade. `WorldResources` registra recursos únicos uma vez por arena, aplica qualidade aos materiais únicos e descarta recursos da arena, inclusive bump maps temporariamente desativados. O descarte de grupos transitórios usa a mesma deduplicação; não é um cache global entre cenas. Sky, PMREM, sombras, copy quad e render targets têm lifecycle separado. O target sem AA é desvinculado do material de cópia antes do descarte. O método `ArenaRenderer.dispose()` remove listeners e libera recursos próprios para uso pelo laboratório. Não descarte recursos de viewmodel/efeitos independentes por meio desse método.
- LOD inicial: somente as duas placas de setores A/MID/B na fronteira, limites de 48/70/95 m para baixo/médio/alto e sem limite para ultra; retorno a 85% do limite para evitar oscilação. Placas principais de identificação, paredes, pisos, rampas, spawns, luminárias, operadores e efeitos ficam fora do LOD. Frustum culling existente de Three.js e dos operadores preservado. Não foi introduzida simplificação de malha ou culling por oclusão.
- A iluminação existente (`night-light.js`), a resolução adaptativa, o pipeline HDR e o caminho direto do Bloom localizado permanecem intactos. Não alterar AA/FramePacer para mascarar gargalos. O custo de render target sem AA continua sendo o da base.
- Nesta fase não introduzimos atlas, shader precompile ou novos shaders, novos materiais, iluminação artística, reconstrução dos mapas nem configuração independente de LOD. São decisões a avaliar com baseline real, não metas declaradas concluídas.

## Comparação reproduzível de construção

`node tools/benchmark-graphics-150.mjs /caminho/para/arena-afterglow-1.4.5` executa os construtores reais com substitutos de Three/Canvas; contabiliza chamadas de criação de superfícies, materiais e geometrias, e calcula SHA-256 dos arrays position/uv/color de todos os lotes estáticos. Não executa textura procedural, GPU, renderização ou benchmark de tempo. Resultado bruto: `graphics-resource-counts-150.json`.

| Arena | Superfícies solicitadas antes / depois | Geometrias criadas antes / depois |
|---|---:|---:|
| Foundry | 6 / 5 | 14 / 12 |
| Metro | 7 / 6 | 17 / 15 |
| Oasis | 8 / 4 | 12 / 10 |
| Outpost | 9 / 8 | 17 / 15 |
| Courtyard | 6 / 3 | 12 / 10 |
| Industrial Zone | 11 / 11 | 20 / 18 |
| Maze | 10 / 7 | 16 / 14 |
| Compound | 11 / 11 | 20 / 18 |
| Resoforge | 11 / 7 | 16 / 14 |
| Total de uma construção de cada mapa | 79 / 62 | 144 / 126 |

Hashes dos lotes estáticos e número de meshes iguais nos nove mapas. São 17 chamadas evitadas (21,52%) e 18 geometrias a menos na construção acumulada, não redução comprovada de memória residente, tempo de carregamento ou FPS. A base já descartava materiais vazios; o ganho esperado é evitar sua criação.

## Laboratório gráfico

`http://127.0.0.1:3000/graphics-preview.html` (usar a porta real informada pelo servidor). Execute `instalar.bat` se faltar Three.js e `iniciar.bat`. Não altera preferências do jogo. Usa ArenaRenderer real, mapas locais e câmera fixa de spawn voltada ao centro; três pontos selecionáveis. Permite alterar escala, sombras, superfícies, AA e Bloom; adaptação desligada para comparação. Exibe contadores da cena/recursos, duração CPU da construção e, após captura, FPS e frametime. Capture 60 s e exporte `afterglow-graphics-lab.json`; GPU e passagens HDR disponíveis somente com suporte de timer query. O tempo de carregamento não inclui toda a compilação de shaders/primeiro frame. Cenas sem bots, viewmodel, combate, HUD e rede; não são benchmarks de partida. Troca de configuração, câmera, tamanho ou visibilidade cancela captura para evitar misturar cenários. Botão liberar/recriar exercita descarte e inicialização; não garante liberação imediata de memória pelo driver. Off/Leve na cena estática podem ser iguais porque os efeitos de combate não estão presentes.

## Portão de validação no Windows

1. Preservar uma cópia 1.4.5. Usar os mesmos executáveis/ambiente e configurações. Abrir Foundry e Metro, câmera 1, 100%, superfícies low, sombras off, AA igual. Inspecionar placas, rampas, materiais, sombras e sinais. O lab foi introduzido nesta versão; para comparar 1.4.5 use a telemetria de partida existente.
2. Capturar 60 s em cada versão, Metro FFA 8 bots, VSync ligado, 100%, adaptação off, sombras off, partículas low, AA ligado, Bloom off e Leve em capturas distintas. Repetir em Foundry. Fazer três repetições quando possível. Exportar os JSONs, não misturar navegador/Electron. Não extrapolar o teste de construção para FPS.
3. Comparar média, 1% low, P95/P99, GPU/CPU P95, draw calls e recursos. No laboratório alternar mapas e qualidade várias vezes e observar crescimento persistente de geometrias/texturas. Capturar imagens de câmera fixa. Nenhum benchmark GPU/CPU de partida real foi realizado nesta entrega.
4. Testar Solo, Treino, LAN FFA/TDM e compilação Windows. A meta continua 60 FPS na Intel UHD, não uma garantia.

## Testes e limitações

- `node --test tests/graphics-engine-150.test.js tests/bloom-local-1315.test.js tests/graphics-update.test.js`: 15/15 antes dos ajustes de texto do lab; arquivo novo 5/5 reexecutado após ajuste.
- `python -B -m unittest discover -s tests -v`: 102/102 com servidor real local (a tentativa inicial sem servidor foi interrompida após erros de conexão). `python -B -m server.app` em porta 3000, protocolo 1.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9; `check-desktop-layout.py`: aprovado, DOM/IPC simulado. `check-graphics-preview.py`: aprovado no Chromium com renderer double, módulos reais da UI, captura simulada, invalidação, troca de mapa, liberação/recriação, desktop/mobile. A tentativa de acesso direto por Chromium retornou ERR_BLOCKED_BY_ADMINISTRATOR; HTTP dos quatro recursos novos retornou 200 via curl.
- `python tools/check_install.py`: Three.js e licença faltantes; 193/193 WAVs presentes e novos arquivos essenciais encontrados. Não houve teste real WebGL, de shaders/VRAM, GPU Windows ou build NSIS. Nenhum arquivo Three.js foi baixado ou substituído. Não confundir contadores de mocks com medidas de GPU.
- Comparação binária: 20 arquivos protegidos selecionados, todos os 25 JSONs de mapas/regras e os 193 WAVs iguais à 1.4.5. Server/app.py e lan.js sofreram somente alterações de versão/cache. A inteligência artificial, física, rede, FPS, balanceamento e áudio não foram reescritos.
- `npm test` (`node --test tests/*.test.js`): primeira rodada 609/614, cinco expectativas de cache/favicon da versão antiga; corrigidas e reexecutadas. Segunda rodada 614/614, 0 falhas, 0 ignorados. O ajuste final de mensagens do laboratório foi coberto pelo teste focado e pelo validador de DOM; sem nova execução monolítica depois desse ajuste exclusivamente no laboratório.
