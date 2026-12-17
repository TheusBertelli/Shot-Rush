# Arena Afterglow — Ember Tactical

> A [etapa 8.5](../releases/1.6.x/1.6.2-competitive-arenas.md) redesenha as plantas, as superfícies e o entorno das nove arenas. As seções abaixo registram a direção artística da série 1.5.x.

**Guia oficial de direção artística | Série 1.5.x | Base técnica 1.4.5**  
Direção 05 escolhida pelo autor. Revisão 1 do guia — 14/12/2026.

## 1. Visão

FPS tático low-poly refinado, com materiais semirrealistas estilizados, arquitetura industrial e militar funcional, contraste quente/frio e leitura competitiva. Referências: POLYGON (formas e economia geométrica), Valorant (legibilidade e acabamento), CS2 (profundidade e iluminação). Não copiar mapas, modelos, texturas, logotipos ou identidade de terceiros. A estética Ember Vector permanece como identidade da interface; Ember Tactical orienta o mundo 3D.

Ordem de prioridades: integridade da jogabilidade > legibilidade > estabilidade > riqueza visual. Um efeito caro é opcional, nunca requisito para jogar. A versão 1.4.5 é a referência técnica; este documento não implementa alterações nem certifica desempenho.

## 2. Paleta e linguagem formal

| Cor sRGB | Nome | Aplicação |
|---|---|---|
| #181C21 | Graphite Black | Estruturas escuras, equipamentos |
| #3F494F | Gunmetal Steel | Chaparia, vigas, ferragens |
| #827A69 | Weathered Concrete | Concreto, reboco, superfícies neutras |
| #DB9358 | Ember Amber | Sinalização, iluminação localizada e identidade |
| #EDD3A8 | Desert Sand | Materiais quentes, areia e luz natural |
| #619BAA | Cold Cyan | Tecnologia, luminárias frias e contraste |

Valores são referências sRGB de design, não valores finais de emissividade ou intensidade de luz. Converter corretamente para o espaço linear do renderer e avaliar sob tone mapping. O âmbar é acento, não filtro global. Usar bases neutras predominantes, cor local para identidade de cada mapa e poucos acentos saturados. Proporção visual inicial sugerida: 70% base, 20% secundária, 10% acentos; não é um limite matemático.

Formas: volumes legíveis, chanfros seletivos em objetos próximos, silhuetas claras, linhas estruturais com propósito. Evitar microgeometria indiscriminada, padrões repetitivos evidentes, brilho plástico, superfícies excessivamente sujas, excesso de cabos, detalhes que confundam cobertura ou pareçam adversários.

## 3. Materiais

Metal pintado: cor fosca, desgaste localizado em bordas, ferragens e juntas. Aço: reflexo controlado, sem espelhos. Concreto: porosidade sutil, variação de valor e juntas coerentes. Areia/pedra: tons quentes, variação ampla sem ruído fino. Madeira: fibras estilizadas e escala consistente. Asfalto: granulação discreta e marcas de circulação. Neve: luz fria, textura suave, acúmulo visual sem alterar apoio físico. Vidro: uso restrito, opacidade/contraste suficientes para não confundir a leitura do mapa. Emissivos: luminárias, sinalização e tecnologia, não superfícies inteiras.

Manter UVs métricos, evitar esticamento e z-fighting, compartilhar texturas e materiais compatíveis. Texturas procedurais ou recursos com licença de redistribuição comprovada; guardar autoria, origem e licença no projeto. Não depender de serviços externos para jogar. Mapas de normal/roughness/metalness seletivos, habilitados conforme qualidade; detalhes cosméticos jamais mudam a classe física do material (passos, penetração, colisão).

## 4. Identidade das nove arenas ativas

Lista confirmada no registro `public/js/world/map.js` da base 1.4.5. Os tratamentos seguintes são propostas artísticas, não alterações existentes. Arquivos históricos fora do registro ativo não serão promovidos a mapas nesta série.

| Arena | Tema visual proposto | Paleta local (sRGB) | Elementos de referência |
|---|---|---|---|
| Foundry | Fundição industrial | #3F494F, #827A69, #DB9358 | Vigas, tubulações, passarelas, sinalização de manutenção |
| Oasis | Instalação desértica | #B99B70, #EDD3A8, #687763 | Reboco, arenito, toldos decorativos, estruturas militares |
| Metro | Infraestrutura urbana noturna | #252F40, #619BAA, #DB9358 | Painéis de estação, luminárias frias e quentes, conduítes |
| Outpost | Base de pesquisa ártica | #D9E7ED, #6A8598, #C97D48 | Neve, módulos técnicos, metal frio e marcações de segurança |
| Courtyard | Complexo arquitetônico moderno | #C8C2B2, #647764, #A68A65 | Concreto claro, jardineiras visuais, madeira e linhas limpas |
| Industrial Zone | Pátio logístico | #4B5556, #8B826E, #C78B46 | Contêineres, chapas, docas e identificação de setores |
| Maze | Complexo de corredores táticos | #555E62, #A9A18D, #D0A461 | Numeração de setores, faixas e marcos de orientação |
| Compound | Instalação de segurança | #6A7062, #A49F8C, #C69054 | Painéis, muros, depósitos, marcações funcionais |
| Resoforge | Complexo metalúrgico tecnológico | #30373C, #B66F45, #6AADB9 | Módulos industriais, fornalhas visuais e conduítes energéticos |

Preservar rotas, rampas, dimensões, spawns, colisões, hitboxes, visão dos bots e grafos. Decoração sem colisão não deve parecer uma cobertura sólida nem esconder oponentes. Qualquer adição visual deve ser avaliada a partir de posições de combate e em ambos os sentidos das rotas. Não alterar os JSONs físicos nesta fase.

## 5. Iluminação e efeitos

Cada mapa terá clima, temperatura de cor e contraste próprios, sem tornar áreas jogáveis ilegíveis. Preferir vertex colors, iluminação ambiental, sombras estáticas quando aplicável, luz direcional e emissivos. Preservar orçamento atual de luzes locais como ponto de partida (2/4/6 conforme surfaceDetail). Evitar sombras dinâmicas de luzes pontuais e pós-processamentos globais obrigatórios. Não usar neblina para esconder jogadores em distâncias jogáveis; efeitos ambientais não alteram percepção da IA. Manter leitura de alvos mesmo no perfil Baixo, no Metro e com Bloom desligado.

Bloom: Desligado e Leve não exigem pipeline HDR dedicado; Completo é opcional e de custo maior. Preservar a arquitetura localizada da 1.3.15, sem acrescentar efeitos HDR obrigatórios. Partículas ambientais limitadas por distância, orçamento, visibilidade e duração; recursos pré-alocados. Evitar cintilação, flashes persistentes, ruído de alta frequência e overdraw excessivo. HUD e mira independentes do pós-processamento.

A revisão visual posterior dos operadores segue a [direção B — Vanguarda](vanguarda.md), aprovada para a série de modelos após a 1c. A seção seguinte registra o escopo original da série 1.5.x.

## 6. Personagens, armas e interface

Preservar a silhueta voxel dos operadores, com evolução visual compatível com o ambiente. Azul e vermelho permanecem distinguíveis no TDM, e as cores de equipe não devem ser confundidas com decoração. Manter contornos funcionais, leitura de pose e arma, e integridade de IK, recarga, ADS e hitboxes. Armas preservam modelos e coreografias nesta etapa; futuras revisões de material não modificam mecânicas. Helios L-1 mantém assinatura ciano. Interface Ember Vector permanece escura e âmbar, com contraste, português natural e navegação existentes. Não alterar ícone, HUD ou identidade de menu sem solicitação específica.

## 7. Orçamentos e perfis gráficos

Hardware de referência: Intel Core i3-1215U, Intel UHD 64 EUs, 12 GB RAM, 1366×768, 60 Hz. Meta, não promessa: 60 FPS estáveis, 16,67 ms por quadro, melhor 1% low e ausência de picos recorrentes. CPU e GPU podem sobrepor trabalho, portanto não somar suas medições como se fossem necessariamente sequenciais. Medir ambos separadamente e registrar P95/P99. Comparar draw calls, triângulos e recursos antes/depois; não estabelecer limites absolutos arbitrários sem baseline.

| Recurso | Baixo | Médio | Alto | Ultra |
|---|---|---|---|---|
| Textura (tamanho inicial sugerido) | 256 | 512 | 1024 | até 2048 seletivo |
| Geometria decorativa | Essencial | Moderada | Refinada | Refinada próxima |
| Normal map | Não | Seletivo | Sim, seletivo | Sim, seletivo |
| Iluminação local | até 2 | até 4 | até 6 | até 6 |
| Sombra (referência atual) | off/512 | 1024 | 2048 | 2048 |
| Atmosfera | Mínima | Leve | Moderada | Moderada |
| Bloom | off ou Leve | Leve | Leve/HDR opcional | HDR opcional |

Tabela é uma proposta de perfis de conteúdo e não uma alteração das opções existentes. Manter controles independentes; nenhum preset Competitive. Ajuste automático em GPU integrada deve priorizar escala nativa ou menor conforme benchmark, sombras off/low, Bloom Leve ou off e resolução adaptativa. Não modificar VSync, FPS, FOV, sensibilidade ou áudio.

## 8. Roadmap executável

- **1.5.0 Graphics Engine Overhaul:** auditoria real da 1.4.5, inventário de ownership/dispose de recursos, visibilidade/batching existentes, baseline e laboratório gráfico. Introduzir infraestrutura apenas onde traz benefício comprovável; não reescrever Three.js nem duplicar sistemas existentes. Criar ou atualizar agente gráfico e roteamento em AGENTS.md. Preservar aparência como referência para comparação.
- **1.5.1 Material & Texture System:** biblioteca de materiais, UVs, texturas procedurais, cache, qualidade seletiva, comparação de superfícies no laboratório.
- **1.5.2 Lighting & Atmosphere:** perfis de luz por arena, contraste, contato estático, atmosfera leve, céu; AO dinâmico somente após teste e como opção, não compromisso.
- **1.5.3 Arena Visual Overhaul:** piloto Foundry (dia) e Metro (noite/estresse), depois outras sete arenas. Decoração separada da física. Validar leitura competitiva antes de replicar.
- **1.5.4 Visual Effects & Environment:** efeitos de clima e ambiente por mapa, refinamento seletivo de impactos e halos, orçamentos de partículas.
- **1.5.5 Graphics Optimization & Stability:** regressão integral, auditoria de memória, validação de todos os mapas/perfis e pacote desktop. Corrigir regressões a cada etapa, não somente no final.

## 9. Portão de qualidade para cada entrega

1. Ler AGENTS.md e agentes aplicáveis antes de editar; proteger física 120 Hz, LAN 30 Hz/protocolo 1/outbox/UDP 3006, regras, IA, balanceamento, mapas físicos, áudio 193 WAVs, frame-pacing.js e desktop/frame-policy.mjs.
2. Registrar versão, cenário, resolução efetiva, opções, hardware e ambiente. Usar Metro + FFA + 8 bots, e Foundry como contraste; capturas de 60 s a 100%, sem adaptação para comparação controlada, VSync ligado, Bloom off e Leve em capturas separadas. Repetir pelo menos três vezes quando possível. Perfil adaptativo em captura adicional. Comparar mesma qualidade/ambiente; não misturar navegador e Electron.
3. Medir FPS médio, 1% low, frametime P95/P99/máximo, CPU/GPU P95 quando disponíveis, draw calls, triângulos, texturas/geometrias e duração de carregamento. Se o driver não fornecer timer queries, marcar como indisponível. Não extrapolar FPS a partir de benchmark de Node.
4. Capturas antes/depois em câmera fixa, exposição e qualidade equivalentes. Inspecionar combate, distâncias, esquinas, rampas, contraste dos times e estabilidade de texturas. Inspecionar troca de mapa, mudança de qualidade e descarte de recursos. Rejeitar alterações que prejudiquem a leitura de personagens ou confundam geometria decorativa com colisão.
5. Executar suítes JS/Python e validadores de layout/instalação pertinentes. Diferenciar teste matemático, integração, WebGL real e Windows/LAN real. Se não houver Three.js/GPU/Windows, marcar explicitamente a pendência. Não certificar gráficos apenas por teste simulado.
6. Manter operação offline, sem novas dependências pesadas, sem modificações de firewall, políticas do Windows ou privilégios administrativos. Relatórios, versionamento e ZIPs completo/PATCH verificados a cada versão implementada.

## 10. Status e decisões abertas

Ember Tactical foi escolhido pelo autor. Paletas locais, limites de qualidade, sequência piloto e regras de decoração são diretrizes de design propostas neste guia para orientar a implementação; podem ser refinadas com capturas reais. Nenhum conceito deste guia representa screenshot ou benchmark do jogo. A 1.5.0 ainda não foi implementada. O próximo passo é a auditoria do renderer e a infraestrutura gráfica, não a remodelagem integral imediata de todas as arenas.
