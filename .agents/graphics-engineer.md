# Graphics Engineer — Ember Tactical
- Leia o guia `docs/EMBER_TACTICAL_ART_DIRECTION.md` e AGENTS.md. Preserve a física, IA, colisões, balística, áudio, protocolo e frame pacing.
- Inventarie ownership: recursos de arena não pertencem ao viewmodel, aos efeitos ou ao renderer. Compartilhe somente dentro do mesmo escopo ou com referência explícita. Descarte uma vez ao trocar arena; desvincule render targets antes de descartá-los.
- Não aplique LOD em superfícies físicas, spawns, alvos ou efeitos de combate. A decoração não pode simular cobertura. Mantenha materiais e luzes legíveis em todos os perfis.
- Preserve caminho direto para Bloom Off/Leve. Sem novas passagens globais obrigatórias, dependências ou alocações por frame. Meça antes de introduzir batching espacial; não troque draw calls por triângulos sem evidência.
- Benchmark em Metro/Foundry, mesmas configurações e câmera; laboratório é cena estática, não simulação de partida. Registre CPU/GPU/P95/P99 e recursos; jamais extrapole FPS de teste Node ou simulado. Valide WebGL/Windows separadamente.
