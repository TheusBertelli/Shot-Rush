# 1.3.1 — Animation Overhaul

## Escopo

A 1.3.0 modificava principalmente a intensidade de movimentos anteriores. A 1.3.1 substitui o caminho normal de apresentação por coreografia procedural com keyframes normalizados de posição e rotação. O caminho da 1.3.0 é mantido exclusivamente para comparação no laboratório. Os relógios de equipar, disparar e recarregar continuam vindos do Arsenal ou do servidor LAN. Não há novos eventos de rede ou alteração de munição, dano, recuo balístico, hitboxes ou cadência.

- Pistola: inclinação para expor a base do carregador e movimento do ferrolho.
- SMG: recarga própria e novo pequeno grupo móvel de mecanismo.
- Rifle: pose de recarga com inclinação do conjunto, trajetória própria do carregador e contato da mão.
- Sniper: mão direita acompanha o mecanismo entre disparos; recarga separada. Durante ADS com luneta, a arma permanece oculta como antes.
- Metralhadora: pose mais elevada para mostrar a caixa de munição e movimento de recuperação distinto.
- Escopeta: três gestos cosméticos de recarga, mão acompanhando o cartucho e bombeamento mais amplo. Não é uma recarga por cartucho na simulação.
- Bazuca: trajetória própria do componente móvel e pose de recarga, com a mão direita acompanhando a peça traseira e a esquerda mantendo apoio frontal.
- Faca: duas trajetórias de golpe alternadas e inspeção diferenciada.

Todas as classes têm inspeção e equipagem próprias. Os modelos existentes são reutilizados. Não foram adicionadas malhas de mãos com dedos articulados, animações capturadas por motion capture, novas armas ou troca física entre dois carregadores. A animação do carregador usa o mesmo grupo visual retirado e reinserido. Mãos/antebraços continuam low-poly procedurais; a ligação usa pontos de contato e uma manga que se reorienta quando a mão se afasta. A terceira pessoa usa o mesmo relógio e coreografia, com escala visual adaptada, braços segmentados, passos mais amplos e reação do tronco. Não há animação de inspeção remota porque o protocolo não transmite essa ação.

## Comparação visual local

1. Feche o jogo desktop. Se ainda não tiver a biblioteca local, execute `preparar_desktop.bat`.
2. Execute `iniciar.bat` e abra `http://127.0.0.1:3000/animation-preview.html` no navegador. Use a porta impressa no terminal se for diferente.
3. Selecione a arma e a ação. Pause ou arraste a barra temporal. Use velocidade 25% para observar a mão e o carregador.
4. Compare os dois lados: ambos usam o ViewModel real, mesma câmera e iluminação, com o caminho visual antigo à esquerda. O cenário não é uma partida completa e não inclui o ambiente do mapa. A inspeção tem duração própria de cada versão. O texto mostra a distância e a rotação medidas nos grupos de objetos reais.
5. Confira especialmente rifle a 45–60% da recarga, metralhadora a 50%, sniper entre 0,15 e 0,40 s após disparar sem ADS, escopeta durante o bombeamento e faca em ataque/inspeção.
6. Teste também no jogo (Solo/Treino e LAN com outro jogador): trocar arma durante recarga, disparar após recarga, morrer/renascer, agachar, correr, pressionar F para inspecionar, manter ADS. Verifique se mãos não atravessam a arma de forma excessiva e se as poses cabem no campo de visão.

## Validação e limites

Os testes automatizados amostram as sequências, cancelamentos, posições dos grupos e pontos de contato; não substituem análise visual. O ambiente de geração não contém `public/vendor/three.module.js` e não conseguiu baixar a biblioteca. Portanto, não foi possível renderizar a comparação em WebGL real ou validar o executável Windows. O laboratório foi incluído para validação local com a biblioteca preparada pelo fluxo normal. Não houve benchmark de FPS e não se afirma ganho de desempenho. O modo de apresentação de FPS, Bloom, física e transporte LAN permanecem inalterados.
