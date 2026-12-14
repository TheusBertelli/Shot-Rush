# Arena Afterglow 1.4.5 — AI Optimization & Stability

Base: v1.4.4 Difficulty & Adaptation. Encerramento técnico da série 1.4.x, sem iniciar 1.5.0. Esta entrega não é uma certificação de gameplay ou performance em Windows.

## Auditoria do código e mudanças

| Série | Subsistema | Auditoria / mudança | Evidência automatizada |
|---|---|---|---|
| 1.4.0 | Percepção, memória, Utility AI | Na troca de geração do mesmo ator, o identificador permanecia igual. Limpa referência visual, pendência e estado de rajada, exige nova confirmação em duas observações. A memória histórica mantém seu próprio prazo, sem seguir o novo ator. SoloMatch agora incrementa a geração do proxy local no respawn. | `ai-stability-145.test.js`, `test_ai_stability_145.py`, `ai-foundation-140.test.js`, `test_ai_foundation_140.py` |
| 1.4.0 | Visão e audição | Servidor usava `cast` completo mesmo quando só precisava de um booleano. Nova função `ai_visible` usa os mesmos planos convexos, tolerâncias, limites e descarte AABB, retorna na primeira obstrução e não cria resultado de impacto. Usada na visão, cobertura e audição da IA; o `cast` e `visible` originais continuam para os demais usos. Pré-filtro do cone horizontal no ranking do servidor, mesma fórmula do JS, amostra de torso a 0,66 da altura. Ambos os motores evitam consulta de oclusão quando a distância garante audição com ou sem parede. | 2.160 raios aleatórios determinísticos nos nove mapas comparados com `visible`; testes de campo de visão, memória, audição e dano existentes. |
| 1.4.1 | A*, cobertura e recuperação | Grafo, pesos, penalidades, orçamento e conectores físicos preservados. Cobertura LAN usa o novo teste booleano. | `tactical-navigation-141.test.js`, `test_tactical_navigation_141.py`, simulações FFA/TDM |
| 1.4.2 | Combate | Corrige invalidação de rajada/mira quando alvo muda de geração. Fallback LAN para outra arma de fogo disponível ao detectar proximidade com lança-foguetes, como no Solo. Perfis, cadência, dano e física intactos. | `ai-combat-143.test.js`, `test_ai_combat_143.py`, aquisição após renascimento |
| 1.4.3 | Personalidades e equipe | Rádio continua restrito a aliados, posição aproximada e sem autorização de disparo. Reutiliza a lista de aliados em verificações de tiro no Solo. | testes de rádio, pontuações por perfil e bloqueio por aliado |
| 1.4.4 | Dificuldades e adaptação | Decaimento por tempo simulado sem visão, antes desacelerado pelo escalonamento de decisões. A influência ainda é recalculada na cadência normal de decisão. Mantém parâmetros de dano e velocidade iguais, seis observações para ativação e limites de adaptação. | `ai-adaptation-144.test.js`, `test_ai_adaptation_144.py`, novos casos com orçamento indisponível |
| 1.4.5 | CPU | Lista constante de timers, reuso de vetor de deslocamento, posição anterior e comandos de movimento/ataque por bot, cálculo de seno/cosseno uma vez, cone pré-calculado, origem de visão reutilizada durante uma consulta, reuso de lista de aliados. Sem alterar o loop de física ou rede. | regressão JS, benchmark comparativo |

A consulta booleana não é um novo sistema de balística. A física, `rules.json`, mapas, `frame-pacing.js`, `frame-policy.mjs`, protocolo LAN, áudio e renderer não foram alterados. Não foram acrescentadas dependências. Ajustes de IA podem alterar o número de confrontos e a sequência de resultados das simulações.

## Paridade e limites

A configuração compartilhada de IA permanece byte a byte igual à 1.4.4. As funções de utilidade, adaptação, rajadas, rádio, rotas ponderadas e testes de paridade foram mantidos. O servidor toma decisões em 30 Hz e o Solo executa física em 120 Hz, com orçamentos próprios. Não é prometida equivalência exata de trajetórias, ordem de seleção de armas, RNG ou posições de spawn. O teste visual final de disparo ainda usa uma consulta fresca, não uma cache de linha de visão. A otimização reduz alocações específicas, mas não elimina todas as alocações em `motionAudio`, Arsenal, rotas e estruturas de colisão. Não houve alteração visual ou evolução gráfica nesta versão.

## Roteiro de aprovação no Windows

1. Aplicar o PATCH apenas na 1.4.4 ou extrair o pacote completo, mantendo os recursos Three.js locais. Executar `diagnostico.bat`, `iniciar.bat` e `iniciar_desktop.bat` conforme necessário.
2. Abrir `http://127.0.0.1:3000/ai-preview.html`: observar campo visual, rotas, estado, personalidade, memória, rajada e adaptação; repetir em FFA/TDM.
3. Jogar as quatro dificuldades e verificar naturalidade de aquisição, reação, recarga, cobertura e recuperação. Testar renascimentos próximos, perda de alvo, paredes e sons próximos/distantes.
4. Repetir em LAN entre dois computadores, verificar pontuação, reconexão e bots. Todos os computadores devem usar 1.4.5; compatibilidade entre builds misturados não foi certificada.
5. Metro, FFA, oito bots, 60 segundos, repetir com as mesmas configurações da 1.4.4 (Bloom Leve, VSync e escala iguais); comparar CPU P95, GPU P95, FPS e 1% Low. Não comparar capturas com configurações ou modos distintos. Exportar os JSONs.
6. Validar WebGL e empacotamento Electron Windows antes de declarar encerrada a avaliação prática da série. Próximo marco autorizado apenas após decisão do autor: 1.5.0 Graphics Evolution.

## Resultados reais da validação

- `npm test` (executa `node --test tests/*.test.js`): **609/609** em 62 arquivos, 0 falhas, cancelados ou ignorados; 90,14 s.
- `PORT=3025 python -B -m unittest discover -s tests -v`: **102/102** em 27 arquivos, 85,27 s, servidor HTTP/WebSocket real local e encerrado ao final. Inclui simulação de FFA/TDM nos nove mapas e testes de reconexão.
- Novos testes: 4 JS e 3 Python; incluídos nos totais. Teste manual automatizado adicional do fallback LAN: uma RPG-7 equipada em confronto a 3 m troca para a arma alternativa disponível, sem disparar durante a equipagem. Não é um teste de balanceamento.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9; `tools/check-desktop-layout.py`: aprovado; `tools/check-ai-preview.py`: aprovado em Canvas 2D com módulos reais e fetch local simulado.
- `python tools/check_install.py`: saída 1 por ausência de `public/vendor/three.module.js` e `THREE-LICENSE.txt`; 193 WAVs presentes. Sem validação WebGL, Electron Windows ou LAN entre dois computadores físicos.

## Benchmarks comparativos

Com as suítes concluídas e o servidor de testes encerrado:

| Lote (mediana de 4 rodadas alternadas) | 1.4.4 | 1.4.5 | Variação |
|---|---:|---:|---:|
| Solo, Metro FFA, 8 bots, 2400 passos físicos | 404,02 ms | 406,39 ms | +0,59% |
| Servidor, Metro FFA, 8 bots, 600 ticks | 1177,63 ms | 1153,74 ms | -2,03% |
| Visibilidade isolada, 10.000 raios Metro | 144,21 ms | 89,19 ms | -38,16% |

`node tools/benchmark-ai-145.mjs /raiz/1.4.4` (Node 22.16.0) e `python -B tools/benchmark-ai-server-145.py /raiz/1.4.4` (Python 3.13.5). Dados brutos em `ai-benchmark-145.json` e `ai-benchmark-server-145.json`. As quatro contagens de raios visíveis foram idênticas (6141, 6139, 6023, 6117) entre versões. As simulações tiveram variação de disparos/abates e tempo entre rodadas. O resultado isolado de LOS é mensurável neste ambiente; a simulação total permanece próxima da anterior. Não equivale a FPS, 1% Low, frametime ou validação estatística no Windows. Não há promessa de ganho geral de desempenho.
