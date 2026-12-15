# 1.3.0 — Gameplay Polish

Base: 1.2.1 Network Stability. Desktop e cliente 1.3.0, API de compatibilidade 1.0.0, protocolo LAN 1. Esta etapa modifica apresentação de combate, não a simulação. O desbloqueio de FPS continua experimental e o agendador 1.1.5 permanece inalterado.

## Mudanças

- `weapons/animation.js`: curvas estáticas de apresentação, resposta imediata do ferrolho visual da pistola, ciclos próprios de sniper e escopeta, recarga pesada distinta e três gestos de inserção visual da escopeta. Nenhuma alteração no número de cartuchos efetivamente repostos ou no tempo de recarga. Suavização reaproveita o objeto de estado por personagem.
- `weapons/viewmodel.js`: impulso, duração do flash e recuperação visual próprios por classe. A troca de arma limpa o flash/impulso de um disparo anterior. A faca não recebe flash nem impulso de disparo. Inclinação lateral suave do modelo da arma (reduzida no ADS e desativada com movimento reduzido), sem inclinar a câmera ou modificar a mira. Projeção recalculada apenas quando o aspect ratio muda; vetor do ponto de saída visual reutilizado.
- `weapons/effects.js` e `impact-style.js`: impacto em madeira, metal, pedra e alvo com paleta, tamanho e duração próprios; marcas achatadas orientadas pela normal da superfície. Fallback seguro se a normal não estiver disponível. A fumaça/flash de explosões não herdam opacidade da utilização anterior; a interpolação de projéteis visuais reutiliza vetor. Os mesmos pools e limites de partículas são mantidos.
- `ui/hit-feedback.js`: confirmação de prioridade inferior não reinicia o timer de um marcador mais importante ainda visível. Nenhum marcador é produzido por predição local de dano.
- Solo, Treino e LAN usam os mesmos módulos de apresentação. A predição LAN e a confirmação de dano continuam separadas.

## Preservado

Não há alterações no dano, cadência, recarga lógica, munição, dispersão, recuo real, hitboxes, regras de física (120 Hz), IA, mapas, arquivos WAV, snapshots (30 Hz), filas de rede, Bloom ou controle de FPS. Os ajustes são cosméticos; não foi medido ganho de FPS nesta versão.

## Roteiro de validação manual (Windows)

1. Instale o patch sobre a 1.2.1 ou use o fonte completo e compile com `gerar_executaveis.bat`. Mantenha VSync ligado e 60 FPS para a referência.
2. No Treino, alterne entre todas as armas e faca; verifique inspeção, disparo, recarga parcial/completa, ADS/luneta e troca rápida. Confirme que flash de arma anterior não aparece na próxima arma. Na escopeta, confira os gestos de recarga e o ciclo entre disparos.
3. Caminhe lateralmente em ambas as direções, compare ADS e modo de movimento reduzido. A mira e o deslocamento físico não devem mudar.
4. Atire em madeira, metal, parede, chão e alvos; verifique marcas em ângulos distintos e wallbang. Teste explosões consecutivas. Confira que os pools não criam meshes extras durante o combate.
5. Solo FFA e TDM com bots: confirme as animações de personagens, respawn e hitmarkers. Em LAN com outro computador, confira que a resposta local não é duplicada pelo servidor e que os acertos só são confirmados pelo servidor.

Limitações: os testes de lógica não substituem inspeção de renderização real no Electron Windows. O projeto fonte mantém o fluxo existente de obtenção do Three.js em `preparar_desktop.bat`. Esta entrega não inclui um executável compilado. Não pretende resolver o stuttering em FPS desbloqueado.
