# v0.5.5 — Five Arenas

## Breach
- Preço 3 CR, carregador 6, reserva 24, intervalo 0,84 s, recarga completa 2,55 s. A animação representa inserção de cartuchos; a transferência de munição acontece ao concluir a recarga, não é recarga unitária interrompível.
- Nove raios simultâneos: centro e oito posições alternadas no cone fixo, com abertura dependente de movimento, ADS e postura. Dano por pellet: 17 no torso a curta distância; a curva começa a cair após 3,5 m, até 8% do dano nominal no alcance de 24 m; multiplicador de cabeça limitado a 1,65 para a escopeta. Um tiro central a curta distância pode atingir 153 de dano teórico no torso, mas cobertura, dispersão e colete mudam o resultado.
- Todos os raios são avaliados antes de aplicar dano, agrupados por alvo e emitidos num único evento de tiro. Acertos contam no máximo uma vez por tiro. Efeitos visuais dos pellets são separados do feedback de acerto, recuo e áudio.

## Mapas e respawn
- Catálogo ativo: Foundry (48 × 60 m), Oasis (52 × 58 m), Metro (42 × 50 m), Outpost (56 × 64 m), Courtyard (50 × 54 m).
- Cada arena tem 16 pontos FFA distribuídos e 8 pontos TDM (4 por base em extremos opostos), separados no JSON. O TDM nunca usa o fallback de navegação do FFA. Em congestionamento extremo, o melhor ponto declarado da própria base é escolhido; não se garante uma distância mínima absoluta de inimigos que invadam a base.
- Cobertura, rampas, estruturas cobertas e paredes são módulos sólidos compartilhados pela física JavaScript/Python, pela balística e pelo renderizador. A malha A* deriva da mesma geometria. Tetos elevados não bloqueiam a navegação ao nível do chão; a altura livre continua sendo verificada.
- Previews isométricos e minimapa usam a definição real do mapa; tetos são representados por contornos para facilitar a leitura das rotas. Os pontos FFA/TDM mudam conforme a seleção do modo. Materiais Canvas locais, céu, iluminação, névoa, sinalização e marcas de piso variam por tema. Estilo modular low-poly, sem assets externos.
- Regenerar os mapas: `python tools/generate-arenas.py`; regenerar regras e grafos LAN: `node tools/generate-lan-data.mjs`. Os arquivos anteriores permanecem exclusivamente para compatibilidade com testes históricos de física, não aparecem no catálogo de partidas.

## HUD
Aviso central ELIMINADO + contagem de segundos, mantendo os dois segundos de respawn. Indicador de espectador separado, somente quando acompanha um aliado vivo, com nome e barra de HP.

## Validação
Testes automatizados JavaScript e Python, incluindo rede, física, rampas, caminhos A*, spawns e agrupamento de dano. A biblioteca Three.js local não está incluída. A renderização WebGL, a qualidade sonora perceptiva, desempenho real e playtest competitivo precisam de validação prática. Sem dependências adicionais; preserve `public/vendor/` e `public/audio/` ao atualizar.
