# Vanguarda · Direção B de Ember Tactical

Aprovada pelo autor em 16 de dezembro de 2026 para Character & Weapon Model Evolution. A identidade da interface continua Ember Vector. Este guia atualiza a orientação de conservar a silhueta voxel da seção 6 do guia de ambientes 1.5.x. Na etapa 1 a nova forma fica restrita ao laboratório.

![Estudo do busto Vanguarda em três vistas, renderizado externamente a partir das malhas do laboratório](../../public/labs/vanguard-study.png)

## Forma, escala e superfícies

- Operador atlético com capacete baixo, faixa de olhos visível, meia máscara de planos angulares e gola contínua. As bordas se encontram na mandíbula e na base do pescoço. Evitar esferas aparentes nas juntas.
- Peitoral afilado com recorte diagonal e dois bolsos em relevo seguindo o tórax. O canto âmbar é a assinatura visual. Preservar os centros de cabeça e torso de `corePose` durante toda a transição de altura. Não usar a escala do modelo para mudar a região de dano.
- Seções progressivas para ombros, cotovelos, punhos, quadris e joelhos. Dar espessura apenas onde há borda visível. No corpo definitivo conferir ângulos extremos de rotação, agachamento, salto e queda com as mãos em posição.
- Luva fechada de dorso articulado, manga azul-ardósia e punho com marca discreta. Dedos agrupados em terceira pessoa, volume próprio de palma e polegar na câmera local. Os dois braços da câmera preservam a perspectiva existente.
- Repetir o perfil diagonal no equipamento fictício Helios, com painel grafite, faixa clara, acento âmbar e ciano localizado. Nos demais itens usar o contorno e o contraste entre metal, madeira e polímero para distinguir cada silhueta. Nenhuma mudança no comportamento funcional.

| Papel | Referência sRGB | Uso |
|---|---|---|
| Grafite | `#242A31` | Placas principais |
| Aço | `#5C6771` | Pequenos recortes |
| Tecido | `#303945` | Base neutra |
| Borracha | `#171D23` | Articulações e vedações |
| Âmbar | `#E99948` | Assinatura visual localizada |
| Azul e vermelho | `#68B8F0` e `#EF716D` | Ombros, laterais e costas |

Usar a seleção de cores do jogo para cada ator. Preservar a identificação individual do FFA, as marcações de time e os contornos necessários à leitura. A escolha de cor não altera volume. No visor, Dia quente e Noite fria são simulações de estúdio. Não substituem a validação em Foundry, Metro e outras arenas.

## Contratos de construção

1. `public/js/models/contract.js` centraliza comprimentos visuais, referências de ombro e pulso, cores de tecido, seleção por ID visual e a capacidade atual de 96 descritores. O equipamento Helios compartilha a categoria lógica do rifle. Preservar a chave visual própria.
2. Usar as referências já existentes de conexão da mão principal, mão de apoio, peça móvel, mecanismo e efeito visual. O objeto local tem um grupo por pivô móvel. O remoto envia matrizes para lotes compartilhados. As poses corporais derivam de dados locais da simulação ou do snapshot LAN.
3. `public/js/models/profile-geometry.js` une seções convexas de mesmo número de pontos e ordem consistente. As tampas têm orientações opostas. Para peças com reentrâncias, decompor em contornos convexos. O construtor de painéis usa um deslocamento com componente normal e permite uma borda recuada. Cores entram em sRGB e os atributos são lineares. A compactação preserva as normais facetadas.
4. Usar um construtor por acabamento e por pivô rígido no estudo. Nunca criar uma geometria por quadro. No elenco, conservar instanciamento, identidade por ator e reaproveitar materiais dentro do mesmo proprietário. Descartar uma única vez os recursos do conjunto substituído. Não compartilhar recursos da arena com a câmera.
5. Reservar o detalhe para a câmera local. Na etapa 2 simplificar as seções da maquete antes de multiplicá-la por ator. Unificar superfícies internas sem leitura, retirar detalhes distantes e testar os contornos. A maquete é um estudo de forma em alta proximidade.

## Operadores em partida · Etapa 2

A versão 1e aplica os perfis a 17 articulações visuais por operador. `operator-forms.js` constrói a forma em coordenadas locais e `operator-batch.js` reutiliza a base geométrica em memória. Cada vértice acompanha um único pivô. As duas malhas do elenco representam o corpo e o contorno, com uma textura de matrizes compartilhada. A lista de triângulos visíveis só muda ao entrar ou sair do campo de visão ou do alcance do contorno. Cada elenco é dono dos recursos gráficos que usa.

O número de cor escolhe entre três acabamentos. Aplicar variações só a cores e faixas para preservar as dimensões. TDM usa azul e vermelho. FFA segue os nove índices do placar, inclusive o índice zero. O laboratório preserva uma opção adicional em laranja para o estudo Ember. Para avaliar os modelos, abra o comparador em terceira pessoa e alterne entre costas, lateral, giro e agachamento. O busto histórico permanece disponível na sua página de estudo.

### Ajuste da etapa 2 · 1f

Na postura em pé, a distância entre os pivôs dos ombros é de 43,8 cm antes do avanço da clavícula. Braço e antebraço medem 34,5 e 32 cm até o pulso. A altura de referência do quadril é de 79,5 cm. A coxa e a perna medem 35,7 cm cada. Essas dimensões regem a animação visual em terceira pessoa. A detecção de dano continua a usar a pose da simulação.

O corpo e a casca de contorno compartilham perfis e articulações. A casca descarta anéis que só separam cores e suaviza as normais para expandir a silhueta depois da animação. O equipamento mantém seus materiais e efeitos próprios. Conferir no comparador a máscara, as luvas, o cinto e a sola das botas em repouso, no giro e na corrida, com e sem contornos.

## Primeira pessoa em partida · Etapa 3

A versão 1g leva a linguagem Vanguarda aos braços, punhos e luvas da câmera local via `public/js/models/first-person-forms.js`, preservando os comprimentos de `CAMERA_ARM` (`46 + 43 cm`), as raízes de ombro, o alvo de pulso e a perspectiva existente:

- Manga completa azul-ardósia (`uniformColor(team)` em TDM) sobre braço e antebraço, com proteção de cotovelo em grafite/borracha e braçadeira diagonal com filete de aço, sem pele aparente.
- Punho articulado em grafite e borracha com fivela de aço, assinatura discreta em canto âmbar (`#E99948`) e filete secundário de identificação para equipe ou cor do FFA.
- Luva fechada com placa dorsal chanfrada, ponte de aço nos nós, volume próprio de palma aderente, polegar articulado de duas falanges e quatro dedos fechados com anéis de flexão em borracha.
- Orientação contínua pelo plano da dobradiça do cotovelo, sem alocações por quadro e com reutilização dos buffers geométricos entre as armas equipadas do mesmo `ViewModel`.

## Orçamento de partida a verificar

As metas de protótipo para a opção B são até 3.000 triângulos na câmera local e 20.000 no teste remoto com oito equipamentos variados. Buscar no máximo 18 chamadas em cada uma dessas vistas isoladas em repouso. Comparar cada item com a própria referência. A maquete isolada tem 2.330 triângulos só no busto e não deve ser usada integralmente em todos os bots. A qualidade de personagens no menu só deve aparecer após evidência de benefício mensurável.

A comparação de partida deve usar Metro e Foundry, escala de 100%, 1366 × 768, oito bots FFA, VSync ligado, três janelas de 60 s com Bloom desligado e Leve separadamente. Medir média, 1% low, P95/P99 do tempo de quadro, chamadas e triângulos. Registrar o hardware, renderer, resolução efetiva, memória e CPU/GPU quando disponíveis. Testar também TDM, treino e reconexão LAN. Preservar as políticas de quadro, mecânicas, IA e a autoridade do servidor.
