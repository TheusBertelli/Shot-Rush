# Roadmap do Shot Rush

Cada versão pública corresponde a uma tag Git no formato `vX.Y.Z`. A série 2.x usa versões menores para novas funções e o último número para correções. As etapas de arte permanecem nos relatórios de produção.

## Linha atual e próximos marcos

| Versão | Escopo | Critério de saída |
| --- | --- | --- |
| 2.0.0 | Transição para Shot Rush, gamepad, trilhas e publicação por tag | Base da atualização atual. A verificação do ícone no Windows falhou após a compilação |
| 2.1.0 | Entrada na arena, equipamento por vida, idiomas, contagem, operadores, faca, bots e validação ASAR | Validar a entrada e a loja em FFA e TDM, as quedas e os pacotes da versão |
| 2.1.1 | Correções de equipamento, rampas, mapas e RPG-7 | Conferir respawns, visibilidade, abates e classificação do FFA nas nove arenas, Intel UHD a 1366×768, VSync, LAN entre PCs e controles |
| 2.1.2 | Dez níveis de animação e música para abates na mesma vida, informações secundárias e prévia no laboratório | Conferir leitura e volume em combate com fones, no Windows e em LAN entre computadores |
| 2.2.0 | Duelo 1v1 e 2v2, salas, ressurgimento e bases, revisão do arsenal | Validar partidas entre computadores, leitura do escudo, áudio de recarga e desempenho no Windows |
| 2.2.1 | Seleção de mapas, avisos de Duelo, câmera lenta, coberturas e áudio | Conferir leitura dos avisos, ritmo e volume no Windows e em LAN física |
| 2.3.0 | Arsenal tático em 3 colunas, configurações horizontais, desfechos cinemáticos, opções de Duelo, correção de salas LAN e áudio CC0/CS2 | Validar usabilidade de compra LMB/RMB, transições de modo em LAN física, mixagem com fones e estabilidade a 60 FPS no Windows |
| 2.3.1 | Locuções humanas CC0 para contagem inicial (`3, 2, 1, Go`) e desfechos de rodada (`round-win`, `round-loss`) | Conferir clareza e equilíbrio de volume das novas vozes em fones no Windows e em partidas LAN |
| 2.3.2 | Anatomia e empunhaduras 3P das 9 armas, transição de mapas, proporções e funcionamento ao vivo do arsenal, economia/regras do Duelo e locuções literais *"Victory"* / *"Defeat"* | Validar proporções e mortes em partida real no Windows, equilíbrio de compra no Duelo em LAN física e volume das locuções em fones |
| 2.4.0 | Arsenal responsivo, armas nas duas perspectivas, luvas, inspeção, ajustes de proporção e céu das arenas | Conferir leitura do equipamento, mira e transições no Windows com Intel UHD, controle físico e partidas LAN |
| 2.4.1 | Ícones de escudo no arsenal, na equipe e no HUD | Conferir a leitura de cada nível durante o combate no Windows e em LAN física |
| 2.5.0 | Empunhaduras, modelos das armas, M4A1 e R-357 | Avaliar recuo, custo das duas armas novas, leitura das mãos em movimento e desempenho na Intel UHD em partidas Solo e LAN |
| 2.5.1 | Luvas em primeira pessoa e acabamento da M4A1 e do R-357 nas duas perspectivas | Conferir os punhos em movimento na Intel UHD e as armas de outros jogadores em LAN física |
| 2.5.2 | Pose da faca e movimentos das mãos em primeira pessoa | Conferir a leitura da pegada, dos dedos e das transições entre inspeção e golpes no Windows e em LAN física |

A versão em preparação é a 2.5.2. O [relatório de validação](docs/releases/2.5.2.md) registra os testes e as verificações pendentes antes da publicação.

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
