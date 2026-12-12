# 0.5.9 — Structural Rebalance

## Construção e colisões
A causa das lajes e luminárias flutuantes era o posicionamento independente de peças no gerador experimental `architecture.py`: não havia contrato de contato entre superfícies. Substituímos as peças `arch057_*` e as coberturas parciais antigas (incluindo seus suportes) por módulos `arch059_*` construídos a partir de limites explícitos. As paredes perimetrais, coberturas de combate, plataformas, rampas e pontos de nascimento originais são preservados.

- Todas as arenas: dois salões de base cobertos, apoiados nas paredes perimetrais e nas três divisórias frontais prolongadas até a laje; aberturas entre divisórias são entradas de altura integral.
- Foundry: galpão e oficina laterais com estrutura metálica, travessas e luminárias fixadas; faixa central aberta ao céu.
- Oasis: galerias de arenito com madeira, arco central escalonado assentado sobre jambas; sem luminárias industriais nos pórticos externos.
- Metro: galeria de estação com travessas e iluminação emissiva fixada, praça de circulação aberta.
- Outpost: dois hangares/abrigos laterais com estrutura de aço, acabamento laranja e camada de neve sobre a cobertura.
- Courtyard: galerias de pedra e pérgola de madeira independente, quatro colunas, duas longarinas e nove ripas apoiadas. Praça central aberta.

Os volumes são compartilhados com física, hitscan e LAN. A união de faces do renderizador evita faces internas coplanares. Colunas e retornos são obstáculos reais; não se utiliza proxy invisível. As áreas abertas continuam sem cobertura, exceto elementos arquitetônicos específicos. A cobertura das bases é a 4,5 m do piso; as galerias possuem altura livre mínima de 4,15 m sob vigas (luminárias fixadas ao teto). A pérgola é mais baixa, mas permite salto normal no piso. As galerias laterais são pórticos com entradas abertas, não salas herméticas.

Os cinco JSON foram regenerados; malhas A* LAN atualizadas. Radar e preview representam o contorno de coberturas e os obstáculos ao nível do piso; detalhes superiores não poluem o radar. As prévias são táticas, não renderizações fotorealistas. O gerador é reproduzível com `python tools/architecture.py` seguido de `node tools/generate-lan-data.mjs`.

## Armas virtuais
| Equipamento | Alteração |
|---|---|
| Comet | raio 5,4 × 1,22 = 6,588 m; dano direto, splash máximo, preço, velocidade e impulso-base mantidos |
| Pulse | 30 no pente, 120 na reserva (redução proporcional), dano 24 |
| Sidekick | dano 30 |
| Atlas | mobilidade base 80%; ADS permanece 76% |
| Breach | mobilidade base 101% |

O limite de velocidade JS já permite até 118%; a simulação Python também aplica 101%. Com colete pesado, permanece o multiplicador 0,95. O alcance da explosão é compartilhado pelo dano e pelo efeito visual; esfera e anel atingem o raio completo antes do fade, e clarão/fumaça crescem proporcionalmente. Obstáculos ainda bloqueiam o dano e a queda radial permanece. Loja mostra reserva e raio da Comet a partir da mesma configuração. HUD usa valores de munição do estado real.

## Validação
237 testes JS e 39 testes Python aprovados. Mais 215 verificações de interface em Chromium isolado (sem WebGL, dados simulados), nas larguras 320, 390, 768, 1366 e 1920 px, incluindo os novos valores nas lojas Solo e LAN. A suíte verifica os valores exatos, a mobilidade efetiva nos dois motores, alcance da explosão, contatos de faces conectados ao solo, apoio de tetos, fixação de luminárias, ausência de interpenetração volumétrica nas peças novas, céu aberto nos pontos centrais testados, saltos nos spawns cobertos, conectividade A*, consistência dos dados do servidor e rede. Os testes históricos que pressupunham valores antigos ou geometria imutável foram atualizados para o novo contrato. Corrigida a importação inicial do WebSocket no teste de chat para execução sem pip.

Não foi possível executar WebGL completo sem Three.js local; aparência final, FPS e sensação de combate devem ser testados no navegador do jogador. O teste geométrico verifica contatos e colisões, não substitui análise visual em tempo real. Sem novas dependências para jogar.
