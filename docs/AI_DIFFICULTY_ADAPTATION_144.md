# 1.4.4 — Difficulty & Adaptation

Base: 1.4.3 Humanized Combat & Teamwork. Escopo: IA de jogo offline/LAN; não inicia 1.4.5 ou 1.5.0.

## Auditoria e política

A versão anterior aplicava multiplicadores de dano .32/.46/.60/.76 e velocidade .78/.90/1/1.10 em Solo e LAN. Dano agora é integral e a movimentação usa os mesmos limites físicos em todas as dificuldades (mobilidade da arma e armadura continuam existentes). Vida, economia, munição, dano de armas, autodano comum da RPG, hitboxes e protocolo não foram alterados. O dano efetivo dos bots **aumenta** em relação a todas as dificuldades antigas; é uma mudança intencional de balanceamento da IA, não um buff nas armas. A redução de precisão e aumento de tempos tentam compensar isso, mas o balanceamento percebido requer partidas humanas.

| Parâmetro | Fácil | Normal | Difícil | Especialista |
|---|---:|---:|---:|---:|
| Dano/velocidade (multiplicador) | 1/1 | 1/1 | 1/1 | 1/1 |
| Reação nominal, s (variação ±15%) | .85 | .48 | .30 | .19 |
| Erro angular máximo base (rad) | .22 | .115 | .065 | .038 |
| Estabilização mínima, s | .24 | .17 | .12 | .10 |
| Pausa de recuperação base, s | .95 | .62 | .40 | .28 |
| Rotação horizontal máxima (rad/s) | 2.6 | 3.8 | 4.7 | 5.2 |
| Multiplicador de rajada | .65 | .85 | 1 | 1.12 |
| Avaliação de risco | .65 | .85 | 1 | 1.15 |
| Peso de adaptação | .12 | .30 | .65 | 1 |

Os valores são parâmetros da política virtual, não medidas de tempo real de reação humana. A aquisição ainda exige duas avaliações visuais; a cadência e a recuperação específicas de cada arma/personalidade continuam em vigor. A pausa é o piso de dificuldade, combinada com o perfil de arma e personalidade. Não há garantia de ordenação estrita de pontuação em partidas aleatórias.

Fonte única: `server/data/ai-foundation.json`, gerada para JS por `node tools/generate-ai-config.mjs`. `DIFF` e `DIFFICULTIES` preservam suas interfaces utilizadas pelas salas/testes. Política de combate e utilidade espelhada em Python/JS. Nenhuma nova dependência.

## Adaptação

`ai-adaptation.js` e `ai_adaptation.py` acumulam média móvel exponencial de distância de encontros (limitada a 6–22 m) e pressão (número de ameaças visualmente observadas). Somente aquisição confirmada alimenta o estado, com intervalo mínimo de .5 s. Som, rádio e dano não alimentam a adaptação. Após seis amostras, a confiança e o nível escolhido modulam o ajuste: distância preferencial de armas de fogo/energia até ±18%, e pontuação de cobertura até +8. Confrontos curtos favorecem manter distância e cobertura; confrontos longos podem favorecer reduzir a distância. A confiança cai durante decisões sem visão (decaimento nominal de 18 s, sujeito à cadência de avaliação); ao renascer, o estado é reiniciado. Não há persistência, aprendizado de máquina, aumento dinâmico de dano, alteração de dificuldade automática ou perfil pessoal do jogador. Aprende condições observadas de confronto, não estratégias complexas nem identidade do adversário. A faca mantém sua distância fixa.

O laboratório `http://127.0.0.1:3000/ai-preview.html` mostra amostras, confiança, distância observada e ajustes efetivos. No laboratório o alvo é de teste, com vida reabastecida; não é um benchmark de letalidade.

## Validação

- `npm test`: 605/605, sem falhas, cancelados ou ignorados; `npm test` executa `node --test tests/*.test.js`.
- `PORT=3024 python -B -m unittest discover -s tests -v`: 99/99, servidor real local em porta 3024, encerrado após execução.
- Foco `node --test tests/ai-adaptation-144.test.js tests/ai-combat-143.test.js`: 14/14; `python -B -m unittest tests.test_ai_adaptation_144 tests.test_ai_combat_143 -v`: 7/7. Estes estão incluídos nos totais gerais.
- Duas falhas focadas iniciais: fixture de respawn sem spawns no mapa artificial e teste de aliado que supunha yaw absoluto após alvo poder morrer com dano integral. Corrigido o mapa e mantido alvo vivo no teste, comparando a mira ao ângulo observado. Teste anterior de dano monotônico atualizado intencionalmente para dano/velocidade iguais. Testes gerais passaram após isso.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9; `tools/check-desktop-layout.py`: aprovado; `tools/check-ai-preview.py`: aprovado no Canvas 2D com módulos reais e fetch local simulado, FFA/TDM sem erro.
- `python tools/check_install.py`: saída 1 exclusivamente por ausência de Three.js e sua licença; 193/193 WAVs presentes, módulos novos incluídos na verificação de pacote e diagnóstico. Não há build Windows executado.
- Testes novos: cinco JS e três Python, dano real nas quatro dificuldades, reação/estabilização/rajadas, limites/neutralização, comparação numérica da política JS/Python, observação confirmada vs som/oclusão e reset. Não provam paridade de trajetórias completas ou equilíbrio percebido.

## Benchmark CPU

`node tools/benchmark-ai-144.mjs /caminho/para/1.4.3/arena-afterglow`. Node 22.16, Linux, Metro FFA, 8 bots, aquecimento e quatro rodadas alternadas de 2400 passos fixos. A primeira bateria rodou junto às suítes (1105.07 vs 1226.05 ms, +10.95%), portanto não é um benchmark isolado. Repetição sem suítes concorrentes: 363.738 ms (1.4.3) vs 350.561 ms (1.4.4), -3.62% na mediana. Dados brutos: `ai-benchmark-144-concurrent.json` e `ai-benchmark-144.json`. O número de disparos/abates varia; a diferença não prova ganho estatístico, estabilidade de frametime ou FPS no Windows.

## Roteiro manual

1. Solo/TDM e FFA, testar Fácil e Especialista com a mesma arma e mapa: conferir reação, precisão, pausas e dano recebido. Ajustar balanceamento se Fácil ficar muito letal.
2. Laboratório: confirmar alvo repetidamente (seis observações espaçadas); comparar encontros próximos e distantes, depois ocultar o alvo e observar queda da confiança. Renascer deve zerar as amostras.
3. LAN com dois computadores na mesma versão 1.4.4: conferir dano, recarga, personalidades, navegação e comunicação sem visão oculta.
4. Metro, FFA 8 bots, Bloom Leve, mesmos ajustes da captura anterior e 60 s de telemetria. Validar FPS, P95, 1% low e custo CPU/GPU. WebGL, áudio, Electron e LAN física exigem Windows real.
