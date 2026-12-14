# Arena Afterglow 1.5.3-hotfix.3 — Ember Tactical: Full Arena Prop Rollout

## Escopo e base

Base exata: `Arena-Afterglow-1.5.3-hotfix.2-PILOTO-COMPLETO.zip` (717 arquivos). O autor aprovou visualmente o piloto Foundry/Metro e autorizou replicar sua abordagem nas sete outras arenas. Esta é a expansão da série 1.5.3, não o início da 1.5.4. A validação visual da expansão permanece pendente.

## Implementação

- `prop-models.js`: registro das nove arenas, seleção de blocos por material e finalidade, paletas específicas, duas famílias adicionais (alvenaria e venezianas de madeira) e adaptação dos modelos de pilares às superfícies minerais. As famílias já aprovadas permanecem disponíveis. A classificação dos dois pilotos e suas paletas permanecem idênticas.
- `build.js`: usa a reconstrução volumétrica nos nove mapas, sem emitir a representação visual antiga para os blocos substituídos. A opção `legacy` permanece para comparação. Os kits planos da 1.5.3 ficam desativados durante a construção normal; faixas de rampas e volumes externos preexistentes continuam ativos.
- Componentes são construídos dentro do bloco físico, com núcleos, faces de espessura real e chanfros seletivos. Alvenaria usa juntas discretas, plinto e capeamento; venezianas utilizam lâminas volumétricas. A paleta das caixas de madeira varia por tema. Chapas pintadas retêm tons discretos de vermelho, azul e laranja quando originalmente presentes.
- Reutilização de materiais e lotes estáticos existentes. Não são introduzidas luzes dinâmicas, passes, dependências, nem alocações adicionais por frame. Não se aplica LOD aos modelos que representam sólidos físicos.
- Laboratório `/props-preview.html`: nove perfis atmosféricos, comparação com o construtor antigo, oito famílias e inspeção de materiais/limites. As duas famílias adicionais são disponibilizadas nos perfis da expansão; os pilotos conservam os seis modelos anteriores.
- Não houve mudança de layout físico, UVs da superfície original não substituída, colisão, navegação, spawns, servidor autoritativo, regras ou balanceamento. Não se remodelaram os muros perimetrais, telhados, neve, vegetação existente, rampas nem volumes externos; conservam suas representações base, sem o kit plano antigo. Isso é intencional: esta etapa reproduz o escopo de reconstrução dos objetos/painéis dos pilotos, sem adicionar nova cobertura ou alterar o tema físico do mapa.

## Direção por arena

| Arena | Blocos reconstruídos | Direção |
|---|---:|---|
| Oasis | 43 | Arenito em seções amplas, pilares, arcos, peitoris e caixas com madeira mais quente. |
| Outpost | 42 | Aço frio, módulos de hangar, carcaças, contêineres, apoios e iluminação, laranja de segurança moderado. |
| Courtyard | 34 | Pré-moldados claros, galerias, pilares minerais, jardineiras e monumentos. |
| Industrial Zone | 67 | Alvenaria logística, doca, venezianas, caixas de madeira e painéis metálicos. |
| Maze | 37 | Seções de alvenaria de tijolo em tons minerais, coberturas, painéis e caixas de treinamento. |
| Compound | 27 | Concreto e alvenaria de segurança, metal verde-oliva, caixas e depósitos. |
| Resoforge | 33 | Grafite, equipamentos de forja, volumes pintados, chapas, plataformas minerais e caixas de madeira. |
| Foundry | 35 | Piloto preservado integralmente. |
| Metro | 31 | Piloto preservado integralmente. |

Total: 283 novas substituições visuais, 349 no conjunto. São instâncias de blocos existentes, não 349 modelos inéditos.

## Validação geométrica e integração

Os testes específicos verificam fechamento dos componentes (arestas pareadas), espessuras, AABBs originais, finitude, ausência de triângulos degenerados e duplicatas exatas, determinismo, texturas e cobertura dos seletores. A ausência de duplicatas exatas não prova ausência de todo z-fighting perceptível. Os hashes SHA-256 das matrizes de lotes de Foundry e Metro foram comparados diretamente com o código do pacote piloto e são idênticos; a suíte inclui essa verificação. A cena real em Three.js/Canvas foi construída nos nove mapas, com alternância de perfil de qualidade e descarte de recursos verificados. O ambiente não retornou contexto WebGL2 mesmo usando Chromium com SwiftShader; não existem capturas visuais reais ou medições GPU nesta entrega.

## Custo geométrico

Valores estáticos medidos no mesmo construtor Three.js, perfil Médio. A contagem inclui instâncias da geometria de mundo, não personagens, efeitos ou draw calls medidos pela GPU.

| Arena | Triângulos piloto/base | Triângulos expansão | Malhas antes → depois |
|---|---:|---:|---:|
| Foundry | 23.938 | 23.938 | 19 → 19 |
| Metro | 12.432 | 12.432 | 27 → 27 |
| Oasis | 5.754 | 21.770 | 21 → 15 |
| Outpost | 6.184 | 27.552 | 27 → 19 |
| Courtyard | 5.112 | 11.158 | 22 → 19 |
| Industrial Zone | 6.422 | 30.378 | 30 → 22 |
| Maze | 4.486 | 17.046 | 26 → 22 |
| Compound | 5.362 | 17.838 | 30 → 23 |
| Resoforge | 5.360 | 21.720 | 26 → 22 |

Industrial Zone e Outpost são os primeiros candidatos ao benchmark de desempenho em Intel UHD. Não inferir FPS, 1% low ou frametime a partir dessas contagens. Não confundir a redução de malhas com uma medição de redução de draw calls.

## Preservação e instalação

Comparação byte a byte com a base dos 226 arquivos protegidos selecionados (incluindo os 193 WAVs, JSONs dos mapas, dados do servidor, física, indexação espacial, outbox, regras de LAN e agendamento de frames). As mudanças em arquivos do servidor, rede, áudio e desktop são apenas identificadores de versão/cache; nenhuma mudança de protocolo (LAN 1) ou comportamento. Nenhum asset externo foi incorporado.

Feche jogo e servidor, faça backup e extraia o PATCH na raiz da versão 1.5.3-hotfix.2 já aplicada. Nenhum arquivo deve ser excluído. O ZIP completo é uma alternativa para instalação independente, não um instalador EXE. Inicie com `iniciar.bat` ou o procedimento Electron existente. Teste cada arena em Solo, incluindo sombras desligadas e Bloom Leve/desligado. Registre FPS e frametime no laboratório `/graphics-preview.html` ou pelo exportador de desempenho. Valide partidas LAN e Electron no Windows; essas verificações práticas não foram realizadas aqui.

Commit sugerido: `feat(graphics): extend volumetric prop rebuild to all nine arenas`

## Resultados finais das suítes

- `npm test`: 644/644 aprovados na reexecução integral após corrigir cinco expectativas de versão desatualizadas. O comando invoca `node --test tests/*.test.js`.
- `node --test tests/prop-rebuild-153.test.js`: 7/7 aprovados, também incluídos na suíte completa.
- `python -B -m unittest discover -s tests -v`: 102/102 aprovados, com servidor oficial iniciado.
- `tools/check-menu-layout.py`: 9 cenários aprovados (390×844, 1366×768 e 1920×1080; Solo, Início e LAN).
- `tools/check-desktop-layout.py`: aprovado (splash, painel, controles, IPC VSync e seis casos de sidebar).
- `tools/check-prop-rebuild.py`: integração Three.js/Canvas em 9/9 arenas; descarte idempotente e troca de qualidade.
- WebGL2 indisponível no Chromium deste ambiente; aprovação artística da expansão, GPU/frametime em Intel UHD e partida Windows/Electron/LAN real pendentes.
