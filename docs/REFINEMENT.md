> Documento histórico. Arsenal, orçamento e slots atuais: veja ARSENAL_CORE.md (0.2.4).

# Fase 2.1 — decisões de design

As armas são arquétipos fictícios de arcade. A fonte de verdade é `public/js/weapons/config.js` (16 armas à distância, faca, atributos e regra de equipamento). `arsenal.js` valida o loadout, limita trocas, resolve ataques e avança projéteis com o passo fixo. O dano explosivo usa checagem de visibilidade do impacto até os alvos e decaimento por distância. A precisão contabiliza acerto por disparo, não por fragmento. A loja não altera o equipamento durante o treino. O jogador tem vida apenas representativa nesta fase, e explosões não causam dano próprio.

O ADS não tenta alinhar uma mira física improvisada com a câmera: em armas não dotadas de luneta, a arma é rebaixada e a mira de HUD preserva o centro. O deslocamento, redução de sway e zoom são suavizados. O modelo de primeira pessoa é montado sob demanda.

O mapa original tem geometria e colisões preservadas. Cada mapa novo tem sua própria definição JSON; `map.js` permite apenas os três IDs conhecidos. Renderizador reutiliza o contexto WebGL; libera geometrias, materiais e texturas do mapa e alvos antigos. Alvos estáticos têm posições verificadas por testes. Pontos de navegação são dados iniciais, ainda sem grafo IA. A qualidade alta mantém sombras; as outras priorizam desempenho. Não há alegação de FPS medido.

Próxima fase: IA, combate recebido, vida real, regra de dano próprio e testes de balanceamento. Fase 4: tornar loadouts e dano autoritativos e sincronizar o ID do mapa e do equipamento no protocolo LAN.
