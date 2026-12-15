# Agente Especialista — Tactical AI Architect (v1.4.0)

> **STATUS ATUAL: AUTORIZADO ATÉ 1.4.5.** Escopo: fundação de percepção, memória e decisões.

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
## Série 1.4.x — autorizada pelo autor
- Fonte única dos parâmetros de percepção e Utility AI: `server/data/ai-foundation.json`. Regenerar `public/js/entities/ai-config.js` via `node tools/generators/generate-ai-config.mjs`.
- A política JS/Python deve produzir os mesmos resultados com entradas iguais. Não confundir paridade da política com trajetórias idênticas em motores distintos.
- Só gravar posição de alvo por observação legítima; audição é uma região aproximada, não uma referência viva ao ator. Dano recebido não revela coordenadas do agressor.
- Instrumentar desempenho e executar fixtures compartilhadas; não mexer em regras de combate/armas, protocolo ou frame pacing. A série 1.5.x depende de autorização.
- Navegação 1.4.1: manter grafo físico estático, penalidades locais por rota, limites de busca e progresso sem teleporte; não usar coordenadas ocultas como informação tática.

- 1.4.2/1.4.3: separar ângulo de mira de erro de disparo, contar apenas tiros reais, perfis e rádio compartilhados; nunca converter relato de aliado em autorização para disparar.

- 1.4.4: dano e velocidade iguais aos demais jogadores; adaptar distância preferencial e prioridade de cobertura apenas com observações confirmadas, sem dados persistentes, vantagens físicas ou alteração dinâmica da dificuldade escolhida.

- 1.4.5: confirmar novamente uma nova geração do alvo; otimizar consultas booleanas sem modificar balística; decaimento baseado no tempo simulado.
