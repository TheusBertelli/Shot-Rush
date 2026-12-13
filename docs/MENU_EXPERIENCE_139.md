# Arena Afterglow 1.3.9 — Menu Experience

## Diagnóstico da 1.3.8

O host persistente `player-shell.js` criava `AudioManager`, aplicava preferências e registrava gestos, mas não iniciava `unlock()`. Os clientes Solo/LAN chamavam `setMode(true)`, que só sincroniza um contexto já em execução. `unlock()` criava o grafo e iniciava `loadSamples()`, portanto a música dependia de um gesto que chegasse aos handlers. A decodificação já chamava `syncMusic()` quando o buffer de menu ficava pronto; a corrida não era uma falta total de callback de decode, mas a ausência de tentativa inicial e a necessidade de tratar a retomada do contexto. A política de autoplay do Electron não era configurada explicitamente. O relato de que trocar a opção iniciava o som é compatível com essa cadeia; o gesto em si era o gatilho, não necessariamente a aba.

A faixa anterior tinha 48 s, pico PCM -6,38 dBFS e RMS -19,88 dBFS (relatório 138). Os sons de UI tinham 85–300 ms. O gerador 135 usava transientes, ruído e ressonâncias; a preferência relatada por uma assinatura mais tátil e suave motivou novo desenho, não um aumento de ganho. O barramento UI continua .78 vezes a preferência; o ganho por cue passa de .26/.48 para .16/.43 (hover/outros). O limite de hover passa de 120 ms para 55 ms, com nível menor. A integração de eventos de botões, seletores e chat é preservada.

## Ciclo de áudio

- O host inicia `unlock()` após aplicar preferências, antes de criar o iframe. Uma página direta sem host tenta inicializar seu próprio gerenciador. A tentativa inicia decodificação mesmo se `resume()` estiver pendente por bloqueio de autoplay.
- O contexto registra `statechange`; a decodificação do menu e a retomada do contexto sincronizam a intenção menu/partida, independentemente da ordem. O menu é a prioridade do loader, sem duplicar `ready`.
- Gestos `pointerdown`, `keydown`, `click`, `touchend` na janela capturam a primeira interação em cada documento, com registro único por raiz via WeakSet. Navegadores podem exigir gesto real; o Electron configura `autoplay-policy=no-user-gesture-required` antes da inicialização. Não há mudança nos switches de FPS.
- Uma única fonte de loop é mantida no host: fade aproximadamente 498 ms ao retornar, 402 ms ao entrar em partida (6 constantes de tempo); ganho zero durante partida, em vez de destruir e recriar o source. Resultado e preferências mantêm prioridade. A política de autoplay e o fluxo de iframe ainda precisam ser inspecionados no Electron Windows real.

## Produção original

`tools/generate_menu_audio_139.py` produz somente 12 faixas novas, usando numpy/scipy para produção offline; nenhum asset externo. Música em 120 BPM, 16 compassos de 4/4 (32 s), Fá sustenido menor, progressão F#m/D/A/E, duas seções com variação do arpejo, kick, caixa, hats sincopados, baixo, camadas harmônicas e reflexões circulares estéreo. Eventos que cruzam o fim são enrolados para o início; correção residual de borda de 5 ms, sem acrescentar amostras. PCM16 estéreo 48 kHz, pico -6,59 dBFS, RMS -20,72 dBFS. A continuidade de amostra foi verificada; continuidade musical percebida exige ouvir várias voltas.

| UI | Duração (ms) | Direção |
|---|---:|---|
| hover | 48 | toque discreto, ruído filtrado |
| click | 82 | clique arredondado |
| select | 137 | dois pulsos ascendentes |
| tab | 154 | toque com ar filtrado |
| open | 189 | abertura ascendente |
| cancel | 142 | retorno descendente |
| equip | 203 | confirmação em dois tempos |
| remove | 158 | retirada descendente |
| deny | 211 | pulsos graves |
| chat | 127 | notificação curta |
| test | 196 | assinatura da família |

Os 11 cues são estéreo PCM16/48 kHz, com pico de hover -14,02 dBFS e os demais aproximadamente -9,9 dBFS, envelopes suaves, fades, remoção de DC e controle de pico com oversampling 4×. O fallback tem família tonal dedicada mais discreta para UI. `docs/audio-mastering-139.json` e relatório de compatibilidade 0518 contêm métricas reais. O manifesto mantém 183 slots. As outras 171 faixas são idênticas byte a byte à 1.3.8, inclusive passos e kills autorais. O laboratório `/audio-preview.html` agora oferece botões individuais para os onze efeitos.

## Movimento do menu

`menu-experience.css`: atmosfera âmbar respirando no canto, separador lateral, varredura de previews, indicador ativo, micro-elevação/pressão, entrada de categorias e modais. `menu.js` aciona fade/translate de 200 ms somente em navegação explícita; preserva primeiro paint, scroll, geometria, e contratos de seleção. `main.js` suaviza a troca do preview Solo após o primeiro desenho; LAN mantém a transição existente de `arena-preview.js`. Apenas transform/opacity animados. Os pseudo-elementos ambientais deixam de existir quando o shell está oculto; reduced motion do jogo e do SO desativa efeitos. O fechamento de modais continua imediato para preservar foco/estado; não há coreografia de saída nova nem câmera 3D no preview 2D. Não há benchmark de GPU real.

## Validação manual

1. Abra o Electron sem clicar: música deve entrar ao terminar o carregamento. No navegador com autoplay bloqueado, clique em área neutra ou pressione uma tecla; não troque de aba para desbloquear. Confirme ausência de sobreposição.
2. Abra Solo/Treino/LAN, navegue rapidamente, inicie uma partida e retorne. Teste música em zero, volume restaurado e resultado; verifique que o som não toca durante gameplay.
3. Abra `/audio-preview.html`, ouça música por dois ciclos e cada botão UI. Arraste o cursor por itens, confira sons discretos e configurações.
4. Teste menu de pausa, navegação por teclado, preview de mapas, lobby e movimento reduzido. Compare em Windows no hardware de referência. A experiência percebida ainda não foi aprovada.

## Verificações desta atualização

- `node --test tests/menu-experience-139.test.js tests/audio-session.test.js tests/audio-phase.test.js tests/audio-bank.test.js tests/audio-overhaul-135.test.js tests/official-audio-137.test.js tests/menu-stability.test.js tests/native-interface.test.js tests/kill-feedback-138.test.js`: 48/48.
- `npm test`: 112 aprovados antes de timeout (65 s), sem falha registrada até então. `node --test tests/*.test.js`: 157 aprovações, uma falha de detecção do Python em teste desktop, timeout (65 s). O teste desktop que falhou passou na reexecução isolada (1/1). Uma execução sem desktop atingiu 145 aprovações antes de timeout (30 s). Suítes não concluídas.
- `PORT=38139 python -B -m unittest discover -s tests -v`: 35 aprovações antes de timeout (65 s), incluindo integridade HTTP dos 183 WAVs.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9 após reexecução isolada, em três resoluções. `python tools/check-desktop-layout.py` com o mesmo Chromium: aprovado, sem Electron IPC real.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-audio-139.py`: passou com AudioContext real e PCM oficial, loader alimentado por fetch simulado somente para menu; uma fonte única, cinco ciclos ida/volta, duração decodificada 31,999977 s (reamostragem de contexto). Navegação HTTP bloqueada pela política do ambiente; o caso de contexto suspenso foi testado por doubles JS. Não é teste de partida nem de audição humana.
- Three.js ausente no ZIP; WebGL/Windows/LAN entre computadores e build Electron não executados. Não se declara regressão completa aprovada.
