# Arena Afterglow — Organização estrutural 5.5: otimização técnica

**Base:** Organization Stage 5.4. **Versão funcional preservada:** 1.6.2-hotfix.1a.

## Escopo e implementação

- `public/js/ui/dom-elements.js`: `setTextIfChanged` compara o valor com o DOM atual, não com um cache potencialmente desatualizado. A escrita mantém a coerção nativa do DOM.
- `public/js/ui/hud/weapon-status-common.js`: evita reescrever nome da arma, munição e reserva quando não mudaram; `solo-status.js` e `lan-status.js` usam o mesmo helper para os respectivos textos de estado, treino, HP LAN e postura. Sem mudar frequência de HUD, escopo da mira, cálculo de munição, classes, estilos ou comportamento de recarga.
- `public/js/ui/combat-hud.js`, `public/js/main.js` e `public/js/ui/hud/lan-status.js`: movem a seleção de aliados para dentro do redesenho do radar, após o gate de 125 ms. Não alocam arrays filtrados a cada chamada. Preservam marcadores, ordem, exclusão do próprio jogador e desconectados no LAN e comportamento do Solo. Chamadas antigas com lista já filtrada continuam válidas.
- `server/gameplay/snapshot.py`: lista de campos imutável criada uma vez; cada participante é serializado em um único dicionário, acrescentando `ffa` quando aplicável. Mesmos campos, ordem, referências e dados, sem modificar o snapshot privado, tick, coalescência ou I/O do Outbox.

Não foram adicionadas dependências de execução. Não houve alterações nos testes existentes. Os módulos de física, IA, renderização, animações, materiais, áudio, rede e frame pacing não foram reescritos. A auditoria de `renderer.js` e `world-resources.js` identificou ownership e descarte explícitos; não comprovou ausência de vazamentos. `hit-feedback.js` e sua fila permanecem intocados. Não foi feita uma otimização generalizada de IA, GC, FPS, alocação de vetores ou timers sem perfil real.

## Benchmarks comparativos

`tools/benchmarks/benchmark-hud-snapshot-55.py --baseline CAMINHO_DA_ETAPA_5.4` compara os módulos originais e modificados. Linux, Python 3.13.5, Chromium 144.0.7559.96. Uma rodada de aquecimento e oito amostras medidas por versão em ordem alternada. Playwright/Chromium são ferramentas de desenvolvimento opcionais. A primeira tentativa maior foi interrompida; as duas rodadas completas com amostras menores estão registradas em [organization-stage5.5-benchmarks.json](organization-stage5.5-benchmarks.json).

| Medida | Antes → depois, primeira rodada | Antes → depois, repetição |
|---|---:|---:|
| Mutações de texto observadas em 600 chamadas do HUD de munição | 1.800 → 12 | 1.800 → 12 |
| Mediana de 10.000 chamadas síncronas do HUD | 111,00 → 30,15 ms | 38,30 → 8,95 ms |
| Mediana da construção de snapshot FFA (9 atores, amostras de 1.000 chamadas) | 62,18 → 52,06 µs/chamada | 39,75 → 29,01 µs/chamada |
| Mediana da construção de snapshot TDM (6 atores, amostras de 1.000 chamadas) | 34,66 → 35,55 µs/chamada | 43,37 → 39,57 µs/chamada |

No cenário de munição, há uma mudança a cada 60 chamadas; os textos finais são exatamente iguais. Redução de 99,33% de registros de mutação dos três elementos observados. O teste de duração não usa MutationObserver nem força layout; não mede renderização de frames. O teste de snapshot mede construção do objeto compartilhado, não JSON de saída, tráfego, latência ou custo integral do tick. Primeira rodada simultânea a baterias de regressão; repetição começou na fase final da bateria Python e terminou após ela. Há ruído importante; o TDM inclusive apresentou ligeira regressão na primeira rodada. Não extrapolar as medidas para o jogo completo, a Intel UHD, GC, memória, FPS ou P95/P99 de frametime.

## Validação executada

- `npm test`: 773/773 aprovados, 0 falhas (211,23 s); dois novos testes.
- `python -B -m unittest discover -s tests -t . -v`: 126/126 aprovados (227,29 s); um novo teste.
- Testes focados JS: 14/14, incluídos na bateria completa. Teste Python focado: 1/1, incluído na bateria completa.
- Novo teste JS de HUD: nenhuma reescrita redundante em 600 chamadas, reflete troca, recarga e escrita externa. Novo teste de radar: equivalência de pontos Solo/LAN e gate de 125 ms.
- Novo teste Python: JSON exato contra algoritmo anterior, incluindo eventos de dano e respawn em FFA e TDM.
- `tools/validation/trace-server.py`: 36/36 hashes iguais aos da etapa 5.4 (nove arenas, dois modos, duas sementes, 64 ticks por cenário; 2.304 ticks). Compara snapshots, eventos, slots privados e RNG. [Resultados](organization-stage5.5-server-traces.json).
- Menus Chromium 9/9, HUD FFA Solo/LAN 6/6, treinamento F3 3/3, interface desktop DOM/IPC aprovada.
- Diagnóstico offline aprovado; 193 WAVs ativos. HTTP e WebSocket locais testados nas baterias, servidor local protocolo 1, porta de teste 31995.
- Sintaxe dos seis módulos JavaScript alterados e dos três arquivos Python novos/alterados aprovada.

## Limitações e uso

Não foi executada uma partida WebGL real, compilação Windows, medição na Intel UHD ou conexão entre dois computadores físicos nesta etapa. Não se demonstrou ganho de FPS nem correção do stuttering. A investigação de frame pacing permanece suspensa. O banner de eliminações ainda necessita da atualização funcional independente. Recomenda-se testar Solo/Treino/LAN com as mesmas configurações, conferir munição, recarga, troca de arma, HUD e radar TDM, e coletar telemetria no hardware de referência antes de otimizar o renderer.

Use o ZIP completo em pasta nova ou sobreponha o patch à raiz da etapa 5.4. Não há arquivos removidos ou movidos.

**Commit:** `perf(runtime): avoid redundant HUD mutations and snapshot allocations`

## Manifesto e integridade

- Base: 879 arquivos. Completo: 885 arquivos.
- 871 arquivos originais intactos, 8 modificados, 6 novos, nenhum removido.
- Patch: 14 arquivos. Excluídos apenas caches Python gerados pela validação.

**Modificados:**

- `docs/INDEX.md`
- `public/js/main.js`
- `public/js/ui/combat-hud.js`
- `public/js/ui/dom-elements.js`
- `public/js/ui/hud/lan-status.js`
- `public/js/ui/hud/solo-status.js`
- `public/js/ui/hud/weapon-status-common.js`
- `server/gameplay/snapshot.py`

**Novos:**

- `docs/audits/organization-stage5.5-benchmarks.json`
- `docs/audits/organization-stage5.5-server-traces.json`
- `docs/audits/structural-organization-stage-5.5.md`
- `tests/javascript/ui/hud-efficiency.test.js`
- `tests/python/gameplay/test_snapshot_efficiency.py`
- `tools/benchmarks/benchmark-hud-snapshot-55.py`
