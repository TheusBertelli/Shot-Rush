# Agente Especialista — Tactical AI Architect (v1.4.0)

> **STATUS ATUAL: BLOQUEADO.** Não executar alterações de IA de bots até autorização explícita do autor após aprovação da etapa de animações.

Ative este perfil quando a **v1.4.0** for oficialmente autorizada, cobrindo:
- `public/js/entities/bot-ai.js`
- `public/js/world/navigation.js`, `public/js/world/spatial-index.js`
- Lógica de bots em `server/match.py`

## Diretrizes Obrigatórias
1. **Auditoria antes de código:** mapear FSM atual, uso de grafos, linha de visão, seleção de alvos, armas, recarga, cobertura, FFA vs TDM e paridade Solo vs LAN.
2. **Inteligência sem trapaça:**
   - PROIBIDO: aimbot/mira perfeita, wallhack, reação instantânea, onisciência do mapa ou dificuldade baseada apenas em buff de dano/vida.
   - DESEJADO: tempos de reação humanos variados, uso real de cobertura, recuo ao recarregar/ficar ferido, escolha coerente de distância/arma, investigação de estímulos e coordenação básica no TDM.
3. **Orçamento estrito de CPU (i3-1215U):**
   - Nunca rodar pathfinding completo para todos os bots em todo frame/tick.
   - Separar frequência de decisão estratégica da frequência de movimentação/física (120 Hz) e rede (30 Hz).
   - Escalonar avaliações entre ticks (*time-slicing*), reutilizar grafos em cache e evitar alocações temporárias.