# Arena Afterglow 0.5.21 — Tactical Movement

## Regras e arquitetura

A movimentação é simulada em passos fixos de 120 Hz; comandos e snapshots LAN a 30 Hz. A fonte de verdade dos parâmetros físicos é `server/data/rules.json`, seção `physics`. `node tools/generate-lan-data.mjs` gera `public/js/engine/movement-rules.js` antes de importar seus consumidores, atualiza as definições de armas e os grafos de navegação. Os dados de penetração da 0.5.20 permanecem intactos. Não é preciso executar geradores para jogar.

O motor JavaScript `engine/physics.js` e a função `move()` em `server/match.py` implementam a mesma ordem de operações. As constantes de inaccuracy por classe são refletidas em `WEAPONS` e nos dados do servidor. A predição do cliente reexecuta quatro subpassos por comando, incluindo a seleção de equipamento no mesmo instante da simulação do servidor. Os snapshots agora incluem `crouchFatigue`, `crouchHeld`, `airTuck`, `jumpStamina`, `landLeft`, `landStrength`, `tagLeft`, `tagStrength`, `moveMode` e `moveMax`. Reconciliar usa o estado autoritativo e reaplica apenas comandos pendentes. Não se promete ausência de correções visuais sob perda/atraso de rede.

## Movimentação competitiva

- Corrida padrão: 5,8 m/s (a velocidade-base habitual antes da atualização), multiplicada pela mobilidade da arma e do colete pesado. A antiga velocidade de sprint de 7,9 m/s não é um terceiro ritmo: Shift alterna apenas corrida/caminhada. A preferência `sprint` e seu armazenamento não mudaram. Ao ativar a inversão, caminhada passa a ser padrão e Shift corre.
- Caminhada: 52% da velocidade máxima do equipamento; agachamento: 34%. Caminhada não emite passos, nem localmente nem no servidor. Agachamento mantém passos discretos quando não está também no modo silencioso. Pousos continuam audíveis proporcionalmente à queda.
- Aceleração vetorial, fricção no solo, direções diagonais normalizadas. Contra-aceleração quando se pressiona a direção contrária; o passo de parada não acelera imediatamente no outro sentido. Segurar ambas as direções simultaneamente é neutro, sem prioridade automática de tecla. Referência sem colete/arma: frenagem sem tecla ~200 ms, counter-strafe ~50 ms; o tempo varia conforme a velocidade do equipamento.
- Mobilidades preservadas: faca 118%, Sidekick 110%, Pulse 106%, Breach 101%, AK 94%, Precision 86%, Atlas 80%, Comet 76%. O colete pesado mantém 95% de multiplicador e ADS da Atlas mantém 76% como mobilidade antes do colete.
- No ar, aceleração lateral maior que longitudinal e limite de ganho de velocidade de 108% da velocidade máxima; conserva impulso anterior maior (por exemplo, knockback) sem permitir aumentá-lo pelo air-strafe.
- Crouch-jump recolhe até 45 cm dos pés; não empilha deslocamento se alternar o agachamento no ar. A altura física/câmera e as poses articuladas continuam sincronizadas. A folga superior é verificada ao levantar. Caixa alta de 1,85 m alcançável com aproximação e tempo apropriados; não é escalada automática.
- Fadiga de agachamento cresce por nova entrada em crouch, recupera em aproximadamente 1 s. Transição rápida inicial, mais lenta em spam.
- Pouso: perda proporcional de até 27% de velocidade e recuperação em 300 ms; dip de câmera de até 5,5 cm (desativado com movimento reduzido). Estamina de salto consumida em 0,32 por salto, recuperação no solo 0,75/s; salto mínimo 72% do impulso inicial.
- A geometria modular e colisores dos nove mapas não foram alterados; o step-up, a folga da cabeça, o suporte da rampa e o retorno de quedas seguem os colisores reais. Testes incluem velocidade constante na rampa, caixas altas e trajetórias nas nove arenas.

## Precisão e tagging

A dispersão de movimento depende da razão entre velocidade horizontal real e mobilidade máxima da arma. Limiar normal 32%; caminhada 52% e crouch 34% quando efetivamente dentro da respectiva faixa de velocidade. Abaixo do limiar a contribuição do movimento é zero, sem apagar o bloom de disparos anteriores. A contribuição cresce até a penalidade configurada para a classe. No ar existe uma penalidade adicional. A Comet continua seguindo o centro da mira quando estável, mas agora tem imprecisão por movimento e salto, por solicitação desta revisão; a trajetória oficial, colisão contínua e explosão são mantidas. Pellets da Breach continuam consolidados por disparo e penetração virtual permanece inalterada.

Agachamento completo aplica multiplicadores 0,82 à dispersão e ao recuo visual; a interpolação acompanha a altura física. A mira dinâmica interpola a abertura por deltaTime; as opções estática e ponto não são substituídas. HUD distingue corrida, caminhada, agachamento e ar.

Tagging: duração de 400 ms, piso 55% do limite da postura/arma; sem acumulação multiplicativa indefinida. Disparo aceito aplica ou renova a maior força atual (inclusive dano absorvido pelo colete); não se aplica a hits protegidos, fogo amigo rejeitado ou auto-dano. Parâmetros por arma: SMG 22%, pistola 23%, rifle 40%, sniper 45%, LMG 38%, shotgun 42%, launcher 20%, faca 16%. A desaceleração se recupera progressivamente. No ar o tagging freia deslocamentos comuns, preservando impulsos externos acima do limite aéreo. Bots recebem as mesmas regras e interrompem deslocamento para buscar precisão com rifle/sniper/LMG.

## Testes

`node --test tests/*.test.js`

`node tools/generate-physics-fixture.mjs` regenera fixtures de referência JavaScript: casos legados e os nove mapas atuais, com checkpoints de posição, velocidade, altura, fase aérea, fadiga, estamina, tagging e dispersão. `tests/movement-network-fixture.json` simula 100 comandos de rede; `tests/test_lan.py` executa o Match real e compara o snapshot a cada comando, incluindo seleção de arma, ADS da Atlas, colete, saltos e tagging. Para testes HTTP/WS, inicie o servidor e execute `python -m unittest discover -s tests -p 'test_*.py'` (variável PORT igual à do servidor).

Limitações: os valores são calibração de um jogo fictício, não reprodução exata de Source 2. Testes numéricos e de servidor não substituem partidas reais, validação de câmera, desempenho WebGL e condições de latência entre máquinas. Three.js não está incluído no ZIP base; preserve `public/vendor/three.module.js` da sua instalação. Nenhum pack externo é necessário para esta atualização.
