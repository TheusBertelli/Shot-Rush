# Arena Afterglow 1.5.3-hotfix.6 — Mode Layouts & Training

Base: 1.5.3-hotfix.5. Aplicar o PATCH na raiz do código-fonte. Não há exclusões. Todos os clientes LAN devem usar a mesma build; protocolo 1 mantido. Não é um instalador Electron.

## Level design

A identidade física das nove arenas aprovadas foi mantida: Foundry (mezanino), Metro (trilho e plataformas), Oasis (bazar e pátio), Outpost (hangar), Courtyard (praça), Industrial Zone (docas), Maze (cotovelos), Compound (núcleo) e Resoforge (forja). A intervenção foi seletiva, não uma reconstrução integral. Foram revisados os volumes sólidos, pilares, paredes, rampas e coberturas para evitar sobreposição e bloqueio dos caminhos; a maior parte da arquitetura que não precisava de intervenção permanece no lugar.

46 blocos TDM receberam modificações de geometria ou estilo, incluindo 22 operações de substituição selecionadas e caixas existentes com estilos temáticos. Foram introduzidas caixas Market (tábuas verticais), Freight (tábuas largas e reforços de carga) e Reinforced (travessas metálicas). As medidas reais variam, preservando equivalência entre volume visual, colisão e penetração. Algumas são coberturas baixas; outras bloqueiam a linha de visão em pé. A seleção é por tema, não um único modelo distribuído indiscriminadamente. Mantém a biblioteca volumétrica, materiais e batching existentes.

## Modos independentes

Nove JSONs TDM (nomes originais) e nove JSONs FFA (`-ffa`), com grafos próprios. O FFA remove barreiras, marcações e tetos/luminárias exclusivos das bases; 27 caixas neutras adicionais ajudam a ocupar regiões antes reservadas aos polos. São variantes físicas derivadas da identidade de cada arena, e não 18 ambientes artísticos inteiramente novos. 24 spawns neutros em cada FFA, seis por quadrante, com separação mínima de 3,8 m e cobertura próxima; o TDM conserva oito pontos por mapa, quatro por equipe. A escolha automática acontece no cliente, nas prévias e no servidor autoritativo. Equipes residuais em FFA são descartadas pelo servidor. A auditoria confirma zero pares de spawns TDM adversários com visada direta inicial; isso não garante ausência de spawn camping durante o combate. A retirada das bases amplia as linhas de visão FFA, especialmente Courtyard, o que deve ser observado em partidas humanas.

## Campo de treinamento

Aba independente na página principal; seleção de arena e início da sessão. O treino usa o layout FFA e oito alvos passivos por arena. F3 ou botão de pausa abre painel dentro da partida; aplicação sem reiniciar. Alvos fixos/móveis, deslocamento lateral oscilatório com verificação de colisão por subpassos, colete sem proteção, leve (25), pesado (50). A armadura usa as regras normais de absorção e é restaurada no renascimento. Os alvos não disparam nem perseguem. F3/Esc ou Cancelar descartam mudanças não aplicadas. Configurações da sessão, sem persistência entre partidas. O painel é extensível.

## Validação e limites

- JavaScript: suíte original de 657 testes aprovada após atualização de referências de versão e dimensões; os três novos testes de layouts/treinamento passaram. Reexecução focal final: 18/18 (inclui os três novos).
- Python: a primeira execução detectou um erro de equipe residual no FFA e dois pressupostos antigos de teste (tetos de base em FFA e caixas sempre quadradas). Corrigidos; testes específicos passaram. A suíte completa reexecutada após essas correções passou: 102/102. O novo teste Python específico foi executado separadamente e passou (1/1).
- Integração Three.js/Canvas CPU: 18/18 cenas construídas, troca de qualidade, descarte de recursos e atributos finitos. Não é renderização WebGL.
- Layout: 9 casos em três resoluções, incluindo navegação para Campo de treinamento; desktop aprovado na execução anterior à alteração CSS específica de treino. Laboratório tático: nove mapas em ambos os modos.
- Teste específico servidor: seleção autoritativa dos 18 layouts, equipes neutras FFA, spawns e tetos físicos aprovado.
- Sem benchmark real de GPU/frametime, partida humana em Windows ou verificação de pointer lock/F3 durante WebGL real. A interface foi testada em DOM, não em combate real.
- Física, regras, protocolo LAN, armas, áudio, IA e frame pacing permanecem protegidos. A geometria, os grafos e as fixtures compartilhadas foram atualizados.

Laboratórios: `/tactical-preview.html` (alternância FFA/TDM), `/props-preview.html` (novos estilos de caixa). As plantas PNG são projeções dos JSONs físicos, omitindo tetos para facilitar leitura; não são screenshots. JSON de métricas inclui auditoria de visibilidade e contagens de geometria.

Commit: `feat(maps): split deathmatch layouts and add in-game training controls`
