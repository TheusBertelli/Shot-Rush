# v0.4.4 — Arena Rebalance

## Regras atuais
- Pulse: 27 dano, 40/160, intervalo .095 s, recarga 1.75 s, dispersão .0068, penalidade de movimento .016, alcance 40. Atlas: 25 dano, 100/200, 8.5 a 11 tiros/s em 1.8 s, ADS 11/s, estabilização até 75% em 2.5 s, recarga 4.4 s. Comet: 115 direto, splash base 108.1, raio 5.2, recarga 2.85 s. Custos e coletes inalterados. Dano próprio e knockback mantidos.
- Respawn: 2 s, invulnerabilidade 2 s ou até atacar. A seleção prioriza 8 unidades de qualquer personagem e 12 de inimigos, quando possível; penaliza linha de visão, mortes recentes e histórico. Se não houver ponto seguro, busca alternativas, sem prometer distância mínima em arena lotada.
- Mapas: novas barreiras transversais, divisores escalonados, corredores de rotação e cobertura. A malha de navegação do servidor é regenerada com `node tools/generators/generate-lan-data.mjs` (apenas desenvolvimento). Geometria de rampas preservada. 16 spawns por mapa.
- Morte: queda lateral articulada do personagem, tela escurecida e câmera baixa antes da observação de aliados, contagem regressiva. Treino também aguarda 2 s em autoeliminação. Efeito é visual, sem física de cadáver.
- Ctrl+C/atalhos canceláveis interceptados durante pointer lock; Ctrl+WASD continua agachando. O botão de tela cheia no menu de pausa solicita Keyboard Lock quando suportado. Navegadores podem negar atalhos reservados, especialmente em origem HTTP LAN. Use C como alternativa. Esc continua liberando o mouse.
- Áudio: banco de amostras local opcional, fallback procedural, variação de tom e limite de vozes. Downloads externos não foram possíveis neste ambiente. Para a versão atual, consulte o [guia de áudio](../guides/audio.md).

Atualização: encerre o servidor, extraia o patch sobre v0.4.3, preservando public/vendor/ e seus arquivos de áudio, inicie novamente e atualize todos os navegadores. Não há pip/npm install.
