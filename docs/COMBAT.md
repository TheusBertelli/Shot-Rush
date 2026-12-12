> Documento histórico. Arsenal, orçamento e slots atuais: veja ARSENAL_CORE.md (0.2.4).

# Combat Dynamics — 0.2.3

Parâmetros fictícios do jogo; não representam especificações de armamento real. Os valores de dano são unidades de vida do treino antes da dispersão, multiplicadores de zona ou queda com distância. Intervalos e recargas são segundos. Velocidade relativa ao rifle original. Não é um benchmark competitivo; os valores serão reavaliados na fase 3 com bots.

| Arma | Pente/reserva | Dano base | Intervalo | Recarga | Mobilidade | Créditos |
|---|---:|---:|---:|---:|---:|---:|
| RIFLE DE ASSALTO | 30/120 | 35 | 0.105 | 1.85 | 100% | 4 |
| SUBMETRALHADORA | 32/128 | 24 | 0.075 | 1.48 | 104% | 3 |
| PRECISÃO | 5/20 | 105 | 1.150 | 2.50 | 86% | 5 |
| PISTOLA TÁTICA | 12/48 | 32 | 0.220 | 1.15 | 108% | 2 |
| VANGUARD | 24/96 | 42 | 0.130 | 2.05 | 98% | 4 |
| SPECTRE | 36/108 | 29 | 0.090 | 2.05 | 100% | 4 |
| WARDEN | 12/48 | 58 | 0.290 | 2.05 | 94% | 4 |
| ECHO | 24/96 | 20 | 0.060 | 2.05 | 109% | 3 |
| PULSE | 40/120 | 26 | 0.092 | 2.05 | 103% | 3 |
| ATLAS | 65/130 | 34 | 0.120 | 3.70 | 83% | 5 |
| FORGE | 90/90 | 27 | 0.095 | 4.10 | 78% | 5 |
| BREACH | 6/24 | 17 × 8 | 0.820 | 2.35 | 96% | 4 |
| HORIZON | 8/24 | 72 | 0.740 | 2.05 | 89% | 5 |
| SIDEKICK | 18/54 | 25 | 0.180 | 2.05 | 108% | 2 |
| COMET | 1/3 | 100 | 1.200 | 2.75 | 76% | 6 |
| NOVA | 2/4 | 72 | 1.100 | 3.30 | 79% | 6 |
| FACA | 0/0 | 55 | 0.480 | 0.00 | 118% | 0 |

## Regras
- Lançadores: impacto direto aplica o dano base; outros alvos recebem no máximo 86% do dano base com redução pela distância até um ponto visível de sua hitbox. Não acumula dano direto com área. Comet raio 3,8; Nova raio 3,0. Impactos em superfícies usam uma pequena margem na normal externa. Cobertura sólida protege os alvos se todas as amostras estiverem bloqueadas. Cada projétil conta um acerto, mesmo atingindo vários alvos. A fase de treino não contém dano ao jogador local.
- Auto reload ligado por padrão. O carregador vazio inicia recarga após o cooldown quando há reserva. R permite recarga manual. Troca cancela a recarga; a loja mantém a munição de todas as armas. Semiautomáticas não disparam continuamente e têm buffer curto de clique. A faca não usa reserva.
- Animações são amostradas em curvas normalizadas de simulação, não dependem da taxa de FPS. Recargas em etapas, saque por classe, movimento de peças e mãos, alternância de golpe da faca. O acerto lógico da faca é imediato no clique, sem esperar o término da animação. Os sons de recarga são disparados por eventos das etapas em vez de temporizadores que continuariam após cancelar.

## Roteiro manual
1. Equipe Comet ou Nova na loja B. Mire no chão ao lado de dois alvos (não diretamente nos corpos); observe HP dos alvos e o resumo de dano no HUD. Repita com alvo protegido por parede e em rampa/plataforma.
2. Dispare até acabar o pente em uma arma automática e em uma semiautomática; observe a recarga e a retomada de fogo. Desative a recarga automática nas configurações e repita com R. Teste reserva vazia e troca durante recarga.
3. Equipe a faca, ataque duas vezes, observe alternância e retorno à pose inicial. Teste próximo de um alvo e atrás de uma parede. Confira mobilidade.
4. Confira as animações em todas as classes, ADS, loja, som e FPS em cada preset.

## Validação
89 testes de lógica JavaScript e 2 testes de servidor local passaram na edição 0.2.3. Todos os módulos JavaScript passaram em node --check. O navegador real e o áudio não foram testados neste ambiente, que não contém a biblioteca Three.js. O patch preserva a biblioteca instalada no computador do usuário. O teste competitivo depende das fases 3/4.
