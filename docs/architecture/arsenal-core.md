# Arsenal Core 0.2.4

Fonte de verdade: `public/js/weapons/config.js`. Todos os valores são fictícios, próprios do jogo. O alvo de treino tem 100 HP. O dano nominal ao torso, antes da redução por distância, produz 4 acertos para Pulse, 3 para Sidekick, 4 para Atlas, 1 para Precision e 1 impacto direto para Comet. A faca necessita de 2 acertos. Cabeça multiplica por 2,5, membros por 0,75 nas armas convencionais. Lançador e faca usam suas próprias regras.

| Arma | Intervalo de disparo (s) | TTK teórico torso próximo (s) | Papel |
|---|---:|---:|---|
| Pulse | 0,085 | 0,255 | Curta distância, perda de dano a partir de 12 unidades |
| Sidekick | 0,23 | 0,46 | Secundária, boa mobilidade, disparos individuais |
| Precision | 1,25 | 0 | Alto dano, movimento prejudica precisão, ciclo lento |
| Atlas | 0,12 | 0,36 | Fogo contínuo, 60 disparos, melhor dano à distância que Pulse |
| Comet | 1,2 + recarga | Depende do tempo de voo | Um impacto direto elimina; splash limitado e reduzido com distância |
| Faca | 0,48 | 0,48 | Alcance curto, mobilidade máxima |

TTK conta do primeiro impacto ao último, assumindo acertos perfeitos, alvo sem proteção, sem tempo de mira, sem recarga e sem desvio. Não equivale ao TTK real nem valida balanceamento competitivo. A sniper depende de acertar o primeiro disparo; a bazuca depende do tempo de voo e posição do alvo. O objetivo da loja é impedir combinações de dois equipamentos pesados, sem eliminar opções de secundária.

## Modelagem e licenças
Todos os modelos e ícones novos são originais e gerados por código (geometrias Three.js e SVGs de interface), para não introduzir dependências de rede, formatos GLTF externos ou licenças adicionais. A biblioteca Three.js existente continua necessária. O modelo não pretende reproduzir equipamentos reais. Não foram baixados assets do itch.io. A inspeção de renderização do navegador está bloqueada no ambiente de desenvolvimento, então a qualidade visual e de áudio precisa ser validada pelo usuário.

## Compatibilidade
Não muda o protocolo LAN, os mapas ou o motor de colisão do jogador. A migração do equipamento tenta manter, na ordem anterior, até duas categorias compatíveis com os novos créditos. Caso nenhuma seja válida, aplica Pulse+Sidekick. Para equipamentos salvos novos, usa IDs estáveis no localStorage. O atalho 3 é agora a faca; 4 permanece como alias de compatibilidade. A Fase 3 não foi iniciada.
