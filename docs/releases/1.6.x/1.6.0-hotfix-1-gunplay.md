# Arena Afterglow — 1.6.0-hotfix.1 — Gunplay & Weapon Handling

Base: ZIP completo 1.6.0. Esta é a etapa 2 de Combat Evolution; não é a etapa 1.6.1 de treinamento. Todos os valores são parâmetros de um FPS fictício, não especificações de armas reais.

## Diagnóstico

Na 1.6.0, o recuo de câmera usava decaimento exponencial único de 8/s e quase todas as armas compartilhavam o mesmo ganho, recuperação linear e teto de dispersão acumulada. A sequência de disparos era zerada a cada soltura do gatilho, inclusive entre comandos consecutivos. No LAN, o disparo confirmado sem previsão usava os dados de mira e sequência do último snapshot, que podiam não corresponder ao disparo.

## Implementação

- `server/data/rules.json` contém `physics.weaponHandling`, com perfis por ID de equipamento; `movement-rules.js` contém a mesma configuração gerada. Os demais valores de `rules.json` são semanticamente idênticos aos da base.
- `weapons/handling.js` fornece recuperação linear de dispersão acumulada, incremento limitado por perfil e término da sequência por tempo desde o último disparo. `arsenal.js` e `network/fire-feedback.js` compartilham as funções; `server/match.py` implementa as mesmas operações em Python a 120 Hz.
- `camera-recoil.js` utiliza o perfil da arma que disparou, com resposta vertical/lateral e recuperação individual, preservando a base da mira, compensação manual, limites angulares e a estabilização especial da M249. O ADS continua reduzindo o impulso. A câmera é local como anteriormente: no LAN a direção do disparo segue o comando de mira aceito pelo servidor, que continua responsável por colisão e dano. A paridade do estado de manipulação não implica equivalência temporal perfeita da câmera sob latência.
- Eventos de disparo/lançamento incluem `shotChain`, `shotHeld`, `shotAds` para apresentação de confirmações sem previsão, com fallback para os campos anteriores. Protocolo LAN 1 mantido. Todos os jogadores devem atualizar juntos.

## Intenção de design

| Equipamento | Direção |
|---|---|
| MP5 | Resposta ágil, recuperação rápida, menor impulso inicial e menor teto de dispersão acumulada. |
| USP-45 | Recuperação mais rápida entre ações, resposta curta e alternada. |
| AK-47 | Impulso inicial moderado, sequência de recuo progressiva, maior acúmulo em disparos consecutivos. |
| M249 | Preserva a cadência dinâmica e a estabilidade sustentada, com sequência que não reinicia por uma breve soltura. |
| AWP | Resposta mais pesada e recuperação de câmera mais lenta; precisão base da luneta preservada. |
| M870 | Impulso pesado e recuperação mais lenta; padrão de nove projéteis e queda de dano preservados. |
| RPG-7 | Resposta pesada; regra de dispersão baseada no movimento preservada. |
| Helios L-1 | Resposta curta e recuperação rápida; menor dispersão acumulada, identidade energética. |
| Faca | Sem impulso balístico. |

A recuperação de dispersão é contínua; expirar a sequência não apaga instantaneamente a dispersão acumulada. Não alteramos dano, penetração, atributos nominais de dispersão, economia, cadência, velocidade, recarga, capacidade, projéteis ou sobrevivência. O acúmulo funcional de dispersão e a câmera foram intencionalmente ajustados nesta etapa. Bots utilizam a mesma dispersão funcional sem receber recuo de câmera; nenhum algoritmo de IA foi modificado. Não alteramos modelos, mapas, frame pacing, VSync, áudio nem o protocolo.

## Validação reproduzível

- `node --test tests/weapon-handling-160.test.js`: 11 testes, incluindo os nove equipamentos em 90 comandos de 4 passos por equipamento (810 amostras a 30 Hz, 3240 passos por runtime), com disparos, interrupções, recarga e ADS. Compara nove campos de estado entre Solo, previsão LAN e fixture autoritativa Python. Não compara trajetórias aleatórias de projéteis ou tempo de câmera em rede.
- `python -B -m unittest discover -s tests -p test_weapon_handling_160.py`: reexecuta a fixture autoritativa.
- `node --test tests/camera-recoil.test.js tests/fire-feedback.test.js tests/combat-evolution-160.test.js tests/arsenal-1311.test.js`: 37 testes focados aprovados antes do ajuste aditivo dos eventos.
- `python -B -m unittest discover -s tests -p test_fire_feedback.py`: 2 testes aprovados após o ajuste dos eventos.
- Comparação externa com ZIP 1.6.0: 243 arquivos protegidos (inclui WAVs, mapas, dados de servidor e arquivos selecionados de física/rede/frame pacing) byte a byte iguais; regras anteriores intactas exceto pela adição de weaponHandling.

## Limites e próximo teste

Não foi realizada inspeção visual em WebGL nem teste de partida em Windows ou na Intel UHD. Não há benchmark FPS novo. Os perfis são uma proposta de primeira calibração, não um balanceamento competitivo aprovado. Sugere-se no Campo de treinamento, com F3 e alvos fixos, comparar disparos isolados, séries curtas e contínuas das armas automáticas; conferir ADS, troca de armas, recarga e redução de movimento. Depois, testar em FFA e TDM com os mesmos ajustes gráficos e verificar o LAN com dois clientes da mesma versão. O dano e a economia serão revisados somente na etapa 3.

Commit: `feat(combat): introduce weapon-specific handling and synchronized recovery`

## Resultados finais da regressão

- `npm test`: 722/722 aprovados. A suíte iniciou antes do ajuste aditivo dos eventos de disparo; 40 testes focados foram reexecutados e aprovados após esse ajuste.
- Python: primeira execução 104/105, falha exclusiva do teste de codificação explícita da fixture nova. Corrigida a leitura UTF-8; reexecução integral com servidor local desta versão: 105/105 aprovados.
- Layout de menus Chromium: 9/9. Layout desktop: aprovado.
- Comparação de pacotes: todos os arquivos originais preservados ou substituídos via PATCH; nenhum arquivo precisa ser excluído. Aplicação do PATCH reproduz o projeto completo byte a byte (verificação no empacotamento).
