> **Arena Afterglow 1.0.0:** este documento registra fases históricas de solo. Para o estado atual, consulte o [README](../../README.md), [protocolo LAN](../architecture/protocol.md) e [changelog](../../CHANGELOG.md). As versões e parâmetros antigos abaixo não descrevem necessariamente a release atual.

# Fase 3 — Free-for-All (0.3.1)

## Regras
Mata-mata livre local: jogador e bots são competidores individuais, sem equipes. Selecione 1/3/5/8 adversários, Fácil/Médio/Difícil/Insano, 3/5/10 minutos e 5/15/30 eliminações. O treino estático permanece disponível. O tempo de partida é tempo de simulação, pausado em menus, perda de Pointer Lock e loja. Em FPS muito baixos a simulação pode atrasar em relação ao relógio real.

## IA
PATROL percorre pontos do grafo; INVESTIGATE procura a posição do último som, dano ou avistamento; ENGAGE realiza rajadas, deslocamentos laterais e controle de distância; COVER procura pontos com visão bloqueada quando ferido ou recarregando. A percepção usa cone visual e balística contra o cenário. O pathfinding é refeito em decisões espaçadas, não a cada frame. A física dos bots usa stepPlayer a 120 Hz; não há salto deliberado nem colisão rígida entre entidades. Separação é uma heurística, não garantia de ausência total de sobreposição.

| Dificuldade | Reação nominal | Erro angular máximo aproximado | Multiplicador de dano |
|---|---:|---:|---:|
| Fácil | 700 ms | 0,13 rad | 0,32 |
| Médio | 430 ms | 0,075 rad | 0,46 |
| Difícil | 260 ms | 0,045 rad | 0,60 |
| Insano | 150 ms | 0,026 rad | 0,76 |

Reação e erro têm variação aleatória, e a dispersão da arma também se aplica. As dificuldades alteram velocidade, visão, rajadas, pausa e probabilidade de mirar na cabeça. Os bots recebem as mesmas munições e regras de recarga das armas do jogador. Kits seguem o orçamento de 8 CR. Bots atacam qualquer adversário visível e elegível. A seleção de ameaça prioriza proximidade, continuidade do alvo e agressor recente, sem privilegiar o humano. A percepção é escalonada e cada disparo verifica novamente a visão. Ouvem outros bots e o jogador; ignoram o próprio som. Retirada por vida baixa é temporária. Os kits são válidos, incluindo bazuca + pistola. Ao morrer, bots reaparecem após 2,5 s em posições livres que priorizam distância e ausência de linha de visão. Armas do jogador não foram rebalanceadas nesta entrega, pois a v0.2.4 foi aprovada.

## Dano e partida
HP do jogador e bots: 100. Todos têm proteção de 1,5 s após reaparecer e retornam em 2,5 s. O jogador perde proteção ao atacar; bots esperam o fim da proteção. Explosões próprias causam 45% do dano splash no solo. O dano direto não é somado ao dano splash. O jogador recebe munição completa ao renascer, mantém estatísticas. A partida termina quando qualquer participante atinge a meta ou o tempo acaba. Classificação por eliminações, depois menor número de mortes, com empate exato compartilhado. Autoeliminação não concede ponto. Ao terminar a partida, os bots e o cronômetro param. Reiniciar zera a partida. O HUD oferece vida, mortes, eliminações, relógio, dano e aviso de respawn; placar por Tab, feed de eliminações, líder, posição e classificação final. Minimapa avançado segue para a Fase 5.

## Validação e limites
Testes CPU verificam navegação, simulação de bots, visibilidade, spawn, dificuldades, vida, encerramento e regressões do arsenal. Three.js é instalado localmente conforme INSTALACAO.md e não acompanha o ZIP completo. O patch reaproveita o Three.js existente. A renderização, áudio, Pointer Lock e sensação competitiva precisam de teste no navegador real. O servidor local só entrega arquivos e diagnóstico; multiplayer real com FFA e TDM são Fase 4. FFA offline está implementado.
