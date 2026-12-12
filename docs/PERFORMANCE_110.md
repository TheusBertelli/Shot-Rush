# Arena Afterglow 1.1.0 — Performance Update

Base: 1.0.1 Desktop Experience. Otimizações conservadoras de CPU, carregamento e preparação do frame, sem mudanças de jogabilidade. A versão web e a integração Electron continuam disponíveis.

## Alterações

- `world/spatial-index.js` e `server/spatial.py`: grade estática de 4 m, com margem conservadora de 1 m (raio atual de 0,31 m, raio de navegação de 0,38 m). A grade é criada somente para mapas estáticos carregados; a busca linear permanece como fallback para mapas sintéticos. A lista de candidatos preserva a ordem original, e os testes finos, alturas, rampas, limites e tolerâncias são os mesmos. Se mapas passarem a ser editáveis em execução, o índice deve ser reconstruído ou desativado.
- `world/map.js`: cache LRU de até três mapas e compartilhamento de requisições simultâneas. Falhas não são armazenadas. O WeakMap da navegação passa a reutilizar o grafo quando o objeto de mapa é reutilizado. O cache retém uma quantidade limitada de dados CPU, não de cenas WebGL.
- `world/navigation.js`: utiliza a grade para consultas locais na construção de grafos; mantém nós, arestas, ordem e A* originais. Não há novo download nem formato de dados.
- `engine/renderer.js`: os loops de Solo e LAN usam `renderPrepared()` após preparar a câmera para os efeitos locais. A função `render()` continua disponível para os outros caminhos. Nenhum detalhe visual foi removido.
- `server/match.py` e `server/rooms.py`: estrutura comum dos snapshots criada uma vez por sala/tick; confirmação e slots continuam específicos de cada jogador. O JSON tem os mesmos campos, a ordem dos campos do objeto não é contratual. A banda não é reduzida por essa mudança, que reduz apenas construção de objetos.
- `engine/profile.js`: exportação JSON inclui P99 de frame, 1% low (inverso da média dos 1% frames mais lentos), P95 de tempo da callback de frame em CPU, contagens Three.js de triângulos/linhas/pontos e recursos. Histórico limitado a 600 frames válidos; intervalos acima de 1 s são excluídos. Habilite Telemetria para coletar CPU e recursos; as contagens representam a última amostra coletada, não consumo de VRAM nem tempo de GPU.
- Build 1.1.0 na interface, desktop e package.json. A API `/api/status` mantém `version: 1.0.0` para compatibilidade com o verificador de versões dos desktops anteriores e acrescenta `buildVersion: 1.1.0`. O protocolo continua 1, física 120 Hz, rede 30 Hz. O cache de áudio não foi invalidado, pois o banco WAV não mudou.

## Benchmarks reproduzíveis

Na raiz, Node.js 22.16.0 e Python 3.13.5 usados nesta auditoria:

```sh
node tools/benchmark-performance.mjs
python -m tools.benchmark-server
```

Cada ferramenta alterna a ordem entre busca linear (fallback da versão atual) e grade. Seis repetições por mapa, primeira descartada; mediana das cinco restantes. A construção de grafo indexada inclui o custo da construção do índice. A movimentação usa 30 mil passos por cenário. Os tempos não são uma comparação integral de releases, nem uma previsão de FPS.

### JavaScript — rodada isolada das suítes

| Mapa | Grafo linear (ms) | Grafo indexado (ms) | Movimento linear 30 mil (ms) | Movimento indexado 30 mil (ms) |
|---|---:|---:|---:|---:|
| Foundry | 989.24 | 153.11 | 355.34 | 60.08 |
| Industrial Zone | 1141.90 | 103.60 | 551.51 | 61.11 |
| Outpost | 941.10 | 124.33 | 342.04 | 57.64 |

### Python — rodada completa preliminar

Uma sala FFA, 1 humano inativo + 8 bots médios, semente 1234, 150 ticks por repetição, descartando os primeiros 30. Mediana dos tempos por tick, depois mediana de cinco repetições. A rodada completa coincidiu parcialmente com a repetição dos testes JS; portanto, use os resultados como indicativos. A repetição isolada completou Foundry (3,13 ms linear vs 1,43 ms indexado) antes do limite de execução do ambiente. Não inclui transmissão, renderização ou latência de rede física.

| Mapa | Linear (ms/tick) | Indexado (ms/tick) |
|---|---:|---:|
| Foundry | 3.04 | 1.41 |
| Industrial Zone | 4.43 | 1.31 |
| Outpost | 2.73 | 1.20 |

## Validação

- `npm test`: 433/433 aprovados, 0 ignorados. Na primeira execução dois testes de versão esperavam a URL 1.0.0; foram atualizadas apenas essas expectativas e a suíte completa repetida.
- Com servidor local em execução, `python -B -m unittest discover -s tests -v`: 66/66 aprovados.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9 casos DOM/CSS.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-desktop-layout.py`: splash, painel, botão confiável e seis casos de enquadramento aprovados.
- Novos testes: comparações da busca linear/indexada em bordas, alturas e trajetórias; igualdade integral dos grafos dos nove mapas com os dados autoritativos; cache e retry; telemetria; compartilhamento de snapshots sem perda dos campos privados.
- Todos os arquivos de mapa, regras, armas, áudio, CSS, assets desktop e protocolo permanecem inalterados. Não foi feita alteração de balanceamento.

## Validação Windows e próximos passos

Aplique o patch à instalação funcional 1.0.1, preservando `public/vendor/` e fontes locais. Execute `preparar_desktop.bat`, `iniciar_desktop.bat`, teste Solo e LAN, e só então `gerar_executaveis.bat`. O ZIP de origem não contém Three.js, fontes opcionais ou Electron instalado; não há EXE compilado ou FPS medido neste ambiente. Validação visual DOM não é validação WebGL. Para comparar 1.0.1 e 1.1.0, use o mesmo computador, mapa, resolução, preset, número de bots e duração. Faça 3 partidas de 60 s após aquecimento e exporte o relatório nas configurações com Telemetria habilitada. Compare FPS, P95, P99, draw calls, RAM e CPU no Gerenciador de Tarefas; evite usar somente FPS médio.

Ainda não foram implementados LOD, culling individual, divisão espacial de meshes, descarregamento seletivo de áudio ou protocolo diferencial. O loop de rede ainda aguarda envios, por isso o isolamento de clientes lentos exige uma etapa separada e testes de eventos/reconexão. Essas mudanças devem ser orientadas por medições reais; não reduza qualidade visual, ticks ou dificuldade para obter números melhores.
