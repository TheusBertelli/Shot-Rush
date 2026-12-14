# Arena Afterglow 1.3.15 — Bloom Architecture Overhaul

## Diagnóstico e limites da evidência
A base auditada é o ZIP completo da 1.3.14. O Bloom completo desenha a cena e a arma em um render target HDR (HalfFloat se suportado), seguido de extração, blur horizontal/vertical em 1/6 da resolução e composição em resolução integral com AA espacial opcional. O custo existe mesmo sem efeitos de combate. A GPU integrada compartilha banda de memória com a CPU, tornando esse caminho um suspeito importante de instabilidade. O relato do jogador confirma uma associação com Bloom ligado; não há uma captura A/B controlada da 1.3.14 que isole as passagens. Não há medição de ganho de FPS nesta atualização.

## Modos e migração
`settings.bloom` agora é `off`, `local` ou `full`. Preferências booleanas antigas `true` migram para `local`; `false` permanece desligado. Valores inválidos caem em `off`. Instalações novas continuam desligadas até escolha do jogador; o Ajuste automático para GPU integrada reconhecida recomenda `local`, sem alterar VSync/limite de FPS. O modo completo permanece explícito e optativo. O modo Leve utiliza exatamente o caminho sem Bloom do renderer (incluindo a política de AA existente). Com AA nativo ativo, desenha diretamente no framebuffer padrão. Se o AA nativo for desativado, o renderer ainda usa o render target de cópia já existente para desligar MSAA sem recriar contexto; isso não é um alvo de Bloom.

## Efeitos locais
- Textura radial de 64×64, criada uma vez por proprietário (viewmodel, elenco e pool de efeitos), sem dependências. Sprites aditivos com teste de profundidade, sem escrita de profundidade. A criação é tardia, na ativação do modo/elenco ou na primeira construção visual de cada arma; não se recriam recursos a cada disparo ou quadro em regime estável.
- Primeira pessoa: halo atrelado ao flash, e dois halos pequenos na Helios (cano e célula, que acompanha a mão/recarga). Não modifica sockets, IK, geometria da arma, cadência ou dano.
- Terceira pessoa: dois sprites reutilizados por ator; visíveis apenas quando necessários, dentro do frustum e do alcance de contorno de 40 m. Mantém o contorno instanciado já existente, ligeiramente mais largo e luminoso no Leve; não é desfoque de silhueta real.
- Explosões e impactos térmicos: quatro sprites reutilizam a vida, posição e escala do pool de flashes já existente. O feixe laser mantém o pool de 32 rastros, com halo de raio diferente por modo. Não adiciona luzes dinâmicas.
- Modos Off e Completo ocultam todos os sprites extras do Leve. O Completo retém a implementação HDR anterior e libera seus alvos ao desativá-lo. Não há alteração de HUD ou simulação.
- O laboratório de animações oferece um checkbox para inspecionar o brilho localizado no modelo atual; a referência histórica permanece intacta.

## Instrumentação
O relatório JSON registra `graphics.bloom` como modo explícito e `detail.gpuBloomPassMs` para `scene`, `extract`, `blurHorizontal`, `blurVertical`, `composite`. Quando o driver oferece `EXT_disjoint_timer_query_webgl2`, a amostragem alterna consultas do frame inteiro e de uma passagem HDR; no máximo uma consulta ativa, fila de até quatro, polling não bloqueante e descarte por geração/disjoint. Não se somam médias de passagens medidas em frames diferentes. As passagens isoladas não contaminam `gpuFrameMs`. Em outros modos/sem suporte, os campos de passagens ficam nulos. A etapa scene inclui mundo e viewmodel, não a preparação de CPU.

## Validação executada
- `npm test` (equivale a `node --test tests/*.test.js`): primeira execução 570 testes, 565 aprovados e cinco falhas por expectativas de cache/versionamento 1.3.14. Corrigidas as expressões de versão; suíte final focada de 12 arquivos: 73/73, abrangendo as cinco falhas e todos os novos testes, inclusive um sexto teste novo acrescentado após o início da execução integral. Não houve uma segunda execução monolítica sobre o ZIP final.
- `PORT=18315 python -B -m unittest discover -s tests -v` com servidor local real nessa porta: 83/83. Servidor de teste encerrado.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9, incluindo seleção dos três modos pelo controle real do menu.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-desktop-layout.py`: aprovado (DOM e IPC simulado).
- `python tools/check_install.py`: recursos essenciais e 193 WAVs presentes; Three.js local e licença ausentes, como no ZIP base. `node --check` nos módulos alterados: aprovado.
- Não executado: partida WebGL real, benchmark GPU Intel UHD ou Electron Windows. Testes com cenas simuladas não provam aparência ou FPS.

## Roteiro de comparação no Windows
1. Instale o PATCH sobre 1.3.14 preservando `public/vendor` e `node_modules`, ou prepare as dependências do projeto completo.
2. Abra o jogo, selecione Metro, FFA, 8 bots, sombras off, detalhes/partículas baixo, resolução 100%, adaptativa desligada, AA ligado, VSync ligado e monitor 60 Hz. Fixe ambiente (navegador ou Electron) e demais opções.
3. Faça aquecimento e três capturas de 60 s, uma em cada modo Off/Leve/Completo, com rotas e ações semelhantes. Exporte o JSON em cada modo. Para maior confiabilidade, repita as rodadas. Não misture capturas de diferentes modos nem de resoluções distintas.
4. Compare FPS médio, p95/p99, 1% low, CPU P95, GPU P95, escala efetiva e frames acima de 50 ms. Para o Completo, examine as passagens individuais e o número de amostras; nulo significa indisponível, não zero custo.
5. Inspecione Helios, disparos, explosões e inimigos atrás de paredes, compare Solo/Treino/LAN e alternância dos modos em pausa. O objetivo é aproximar o custo do Leve ao Off, não garantir 60 FPS sem medição. Halos locais ainda podem custar overdraw e draw calls; sua aparência não é idêntica ao HDR.
