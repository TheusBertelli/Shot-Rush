# Arena Afterglow 1.5.4 — Visual Effects & Environment

Base: 1.5.3-hotfix.6. A atualização é exclusivamente visual. Preserva os 18 layouts, treinamento F3, física, balística, regras, IA, frame pacing, áudio e protocolo LAN 1.

## Arquitetura

`public/js/engine/environment-fx.js` planeja trajetórias determinísticas a partir do ID de mapa, limites e blocos/ramps reais. Cada trajetória tem volume varrido conservador, rejeitando interseções com obstáculos e rampas; neve evita coberturas superiores. O sistema é estritamente cosmético e não interfere na física ou percepção dos bots. A camada usa `THREE.Points`, atributos estáticos e um ShaderMaterial com animação por tempo, fase de vida, fade em distância e perto da câmera, tamanho limitado a 24 pixels. Transparência com teste de profundidade, sem escrita de profundidade, texturas, luzes ou passes adicionais. Os pontos são limitados à arena; a animação não usa RNG por quadro. O relógio é limitado a 50 ms por atualização para não saltar após pausa. A quantidade é reduzida com drawRange, e recursos são criados sob demanda e descartados ao mudar de mapa ou destruir renderer. Desligado oculta o lote e não envia draw calls; se já criado, o buffer permanece até troca/descarte para evitar recriação ao alternar qualidade. O máximo de atributos é 10.752 bytes (192 × 14 floats), excluindo overhead de objetos e driver. A qualidade não implica FPS medido.

## Perfis por mapa

| Arena | Efeitos |
|---|---|
| Foundry | Brasas, fumaça de manutenção e poeira |
| Metro | Vapor de equipamentos e poeira |
| Oasis | Areia suspensa |
| Outpost | Neve em áreas abertas e vapor de dutos |
| Courtyard | Partículas de pólen |
| Industrial Zone | Poeira e vapor localizado |
| Maze | Poeira discreta |
| Compound | Poeira e vapor localizado |
| Resoforge | Brasas e fumaça das regiões de reatores |

A configuração **Gráficos → Efeitos ambientais** é independente de **Partículas de combate**: desligado, leve (até 32), médio (72), alto (128), ultra (192). Presets aplicam valores conservadores; ajuste automático Intel UHD e modo movimento reduzido desativam a camada. O laboratório `/graphics-preview.html` expõe o controle, orçamento de pontos e quantidade de lotes. Relatórios de desempenho registram nível ambiental e movimento reduzido e reiniciam a captura quando mudam.

## Impactos

Aproveitamento do pool de combate existente. Areia/arenito e neve/gelo têm cores, velocidade e duração cosméticas próprias. Poeira de impacto varia por material e surge na direção da normal; faíscas metálicas geram menos poeira. Preservados decais, trilhas, dano, armas, hitboxes, feedback de eliminações e efeitos de projéteis. Nenhuma fumaça ambiental altera gameplay.

## Validação executada

- `npm test`: 680/680 após atualização das referências de versão (cinco falhas iniciais de regex de build corrigidas). Depois, ajuste final de telemetria e um novo teste: 38/38 em `tests/environment-154.test.js`, `tests/performance-hotfix-1314.test.js`, `tests/performance-update.test.js`. Não reexecutada a suíte inteira após esse último ajuste.
- 21 testes próprios da versão no conjunto final: planejamento de 18 variantes, política de qualidade e impactos, integração CPU com Three.js real e descarte, captura de desempenho.
- Python: 103/103 com servidor oficial ativo na porta 3094.
- `tools/check-menu-layout.py`: 9 casos aprovados, `tools/check-desktop-layout.py`: aprovado (DOM isolado), `tools/check-graphics-preview.py`: aprovado (renderer simulado).
- Chromium instalado, teste isolado com `--use-angle=swiftshader --enable-unsafe-swiftshader`: contexto WebGL2 indisponível. Shader não validado na GPU; acabamento visual, desempenho real, Electron Windows e LAN entre computadores não verificados. Não há capturas reais ou benchmark FPS.

## Como testar

1. Aplicar PATCH sobre 1.5.3-hotfix.6 (raiz do código, não sobre EXE instalado); nenhum arquivo deve ser removido.
2. Iniciar jogo. Abrir Gráficos e testar Efeitos ambientais desligados/leves/médios; testar Outpost e Resoforge com Bloom desligado.
3. Comparar a mesma arena e resolução, com FPS/VSync fixos. Usar laboratório gráfico para capturas separadas de 60 segundos; em partidas reais exportar relatório de desempenho. Conferir P95/P99, FPS médio, 1% low, draw calls e visibilidade de alvos. O laboratório é uma cena estática.
4. No Windows/Intel UHD, começar com efeitos desligados e ativar Leve para comparar. Se houver erro gráfico, desligar efeito ou restaurar backup antes de avançar à 1.5.5.

Commit: `feat(graphics): add bounded thematic environment effects and material impact polish`
