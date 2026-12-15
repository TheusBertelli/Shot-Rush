# Arena Afterglow 1.6.2-hotfix.1a — FFA Feedback & Notification Unification

Base: distribuição 1.6.2-hotfix.1 + PATCH-FEEDBACK. O PATCH desta versão é cumulativo em relação à hotfix.1 e serve também para quem já aplicou o PATCH-FEEDBACK. Fechar o jogo e servidor antes de extrair na raiz. Se estiver usando um executável Electron empacotado, reconstruir com o código atualizado. Protocolo LAN permanece 1; recomenda-se atualizar todos os participantes.

## Auditoria e correções
- Causa raiz: `hit-feedback.js` selecionava rótulos de abates múltiplos usando `streak` (eliminações sem morrer), embora `Arsenal` e o servidor mantenham `multi` (intervalo de até 3 s entre eliminações) separadamente. Agora o banner e áudio de confirmação usam `multi` quando presente. Cinco abates são chamados de CINCO ABATES, em vez de ACE; acima de cinco, o contador é explícito. A sequência FFA continua com marcos de 3, 5, 7, 10 e 15.
- Removido o elemento separado `combat-medal` dos dois HTMLs. Um único `kill-confirm` apresenta abates, marcos, rivalidade, vingança, interrupção, liderança, recuperação e assistência. Onze glifos exclusivos, cores por categoria, animações de entrada e texto com contraste; movimento reduzido respeitado. Fila limitada, prioridade para confirmação de abate e alternância com conquistas para evitar que disparos frequentes ocultem todas elas. Repetições pendentes são coalescidas; assistências pendentes são somadas. Cada conquista permanece 1,9 s. As notificações transitórias são descartadas nas transições de vida/partida; o contador de pontos permanece na partida.
- Onze sons originais sintetizados localmente, sob demanda, em buffers estéreo limitados e reutilizados. Usam o barramento de feedback, volume de interface e cancelamento de confirmações. Sem download, dependência ou mudança no manifesto WAV. A audição real em jogo ainda precisa ser avaliada.
- Solo: `recordDamage` usa eventos de `Arsenal.hurt`/`ffaStanding`; acompanha o incremento confirmado de assistências do jogador local. LAN: eventos `kill` por geração e incremento de assistências no snapshot autoritativo, sem repetir valores iniciais ou de reconexão. Assistências ganhas enquanto morto permanecem nas estatísticas mas não mostram medalha de uma vida anterior. Reinício/renascimento/saída limpam fila; cancelamento sonoro adicional ao morrer.
- Pontos, assistência, sequência atual e recorde FFA permanecem no HUD, TAB e tabela final. Pontos FFA e melhor sequência do estado FFA incluídos no resumo final. Não alteram a condição de vitória. TDM não ganha pontos FFA.
- Morte súbita: relógio destacado com rótulo próprio e assinatura de atualização considera a transição de prorrogação. Proteção de respawn: indicador explicita segundos restantes e cancelamento ao atacar; oculto quando não há proteção, em morte/fim e desconexão LAN. Regras de duração/proteção/prorrogação não modificadas.
- Arquivos de cache/versionamento ativo atualizados para 1.6.2-hotfix.1a. A interface unificada de confirmação também é compartilhada pelo TDM e treino, sem introduzir rivalidades FFA nesses modos.

## Validação executada
- `npm test`: 759/759, suíte integral.
- `PORT=3098 python -B -m unittest discover -s tests -v` com servidor local: 120/120, suíte integral.
- Testes focados: 20/20 (incluindo quatro testes novos: distinção de multi/streak, fila/limpeza/assistência, contador de proteção, síntese de áudio).
- `tools/check-ffa-hud.py`: seis cenários DOM (Solo e LAN, 390×844, 1366×768, 1920×1080), usando estados produzidos pelo Arsenal/SoloMatch e Match Python: 0 → 300 → 350 pontos, assistência 1, sequência 3; banner, fila, tabela, HUD, isolamento TDM, prorrogação e limpeza verificados.
- `tools/check-menu-layout.py`: nove cenários; `tools/check-desktop-layout.py`: aprovado (splash, painel, controles IPC isolados e seis casos de navegação).
- Tentativa de partida WebGL no Chromium: bloqueada antes do carregamento por `net::ERR_BLOCKED_BY_ADMINISTRATOR` ao navegar para o servidor local. Não foi realizada partida WebGL real, audição humana, execução do Electron Windows, medição de FPS ou LAN física. Não foi verificada a pasta instalada do autor. A validação DOM e testes de integração não substituem esse teste prático.

## Teste prático recomendado
1. Abrir Solo > Todos contra todos. Confirmar versão 1.6.2-hotfix.1a e painel de pontos.
2. Eliminar três adversários com mais de três segundos de intervalo entre abates, sem morrer: deve aparecer ABATE CONFIRMADO em cada eliminação e depois EM ASCENSÃO · 3, na mesma posição do emblema.
3. Eliminar três em sucessão rápida: TRIPLO ABATE; o marco de vida continua independente.
4. Causar dano suficiente para assistência antes da eliminação por outro jogador: +50 PTS, medalha e contador.
5. Pressionar TAB, morrer, renascer e reiniciar; conferir estatísticas e limpeza da fila. Verificar proteção de respawn e morte súbita.

Escopo: correção da etapa FFA, não início de TDM Evolution. Regras de combate, economia, mapas, IA, treino, FPS/VSync e servidor autoritativo preservados.
