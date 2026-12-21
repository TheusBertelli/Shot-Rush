# Roadmap do Shot Rush

Cada versão pública corresponde a uma tag Git no formato `vX.Y.Z`. O primeiro número indica uma nova geração do produto, o segundo agrupa funcionalidades compatíveis e o terceiro identifica correções. A série 2.x substitui as letras de hotfix. Uma correção após 2.0.0 recebe 2.0.1. A próxima entrega de funcionalidades recebe 2.1.0. A numeração de etapas de arte fica restrita aos registros de produção.

## Linha atual e próximos marcos

| Versão | Escopo | Critério de saída |
| --- | --- | --- |
| 2.0.0 | Transição para Shot Rush, controles, queda e som. Build e publicação por tag | Validar o instalador e o portátil Windows, o pacote de navegador, a integridade dos downloads e a primeira partida |
| 2.0.1 | Correções identificadas na distribuição | Revisar instalação e atualização, partida na Intel UHD a 1366×768 com VSync, LAN física e controles USB e Bluetooth |
| 2.1.0 | Estabilização do todos contra todos | Conferir respawns, proteção, visibilidade, classificação, empates, bots e feedback de eliminações em todas as arenas |
| 2.2.0 | Evolução do mata-mata em equipe, condicionada à aprovação do autor após estabilizar o FFA | Validar composição das equipes, rotas, HUD e reconexão em salas 3v3 |

As versões posteriores à 2.0.0 são propostas de planejamento. Não há alteração automática de dano, economia, protocolo ou frequência da simulação.

## Como localizar as entregas antigas

| Série de origem | Parte do projeto |
| --- | --- |
| 0.x | Protótipos, fundamentos de combate e primeiras partidas em rede |
| 1.0–1.2 | Distribuição, aplicativo Windows, descoberta e estabilidade LAN |
| 1.3–1.5 | Animação, som, bots, cenários e direção Ember Tactical |
| 1.6.0–1.6.1 | Combate, arsenal e treino avançado |
| 1.6.2 até a revisão 1c | Todos contra todos e feedback de combate |
| Revisões 1d–1g | Fundação Vanguarda, operadores e braços em primeira pessoa |
| Revisões 1h–1k | Equipamentos em ambas as perspectivas, materiais e movimento |
| Revisões 1l–1o | Arenas, controle de disparos, locomoção e níveis de detalhe |
| Revisões 1p–1q | Placar, sons, teclas, rosto, AWP e caixas |

O [histórico](CHANGELOG.md) conserva os nomes publicados para que tags, relatórios e comparações continuem localizáveis. A [publicação](docs/guides/distribution.md) usa a versão do produto em `package.json` e verifica a correspondência antes do build.
