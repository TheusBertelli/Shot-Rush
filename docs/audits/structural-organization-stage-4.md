# Arena Afterglow — Organização estrutural, etapa 4

Base: Organization Stage 3. Versão funcional 1.6.2-hotfix.1a e protocolo LAN 1 preservados.

## Alterações

- 66 arquivos movidos: 22 JSONs de mapas e auditoria, 20 grafos de navegação, 7 páginas de laboratórios, 16 módulos JS de laboratórios (incluindo baselines 1.3.1/1.3.2) e 1 arquivo de instruções da entrada de áudio.
- Dados autorais em `public/data/maps/`; navegação LAN em `server/data/navigation/`. Os nomes estáveis dos mapas (incluindo sufixo `-ffa`) foram mantidos em uma pasta plana para evitar renomear IDs e reduzir dependências. Mapas legados e auditoria preservados. `server/data/rules.json` e `ai-foundation.json` continuam no local original.
- Carregadores JS/Python, geradores, ferramentas, testes e verificadores do pacote ajustados. Aliases HTTP para antigos `/js/world/*.json` e páginas de laboratório na raiz, sem duplicar os arquivos. O servidor continua validando que o recurso está dentro de `public/`.
- Laboratórios em `public/labs/`, módulos em `public/js/labs/`. Mantidos no pacote Electron nesta etapa, pois o verificador existente os trata como recursos obrigatórios; eventual exclusão é assunto da etapa de distribuição.
- Banco oficial `public/audio/` mantido; entrada local em `workspace/audio-inbox/`. Importador também consulta a entrada antiga. Ferramenta histórica de substituição usa a nova entrada. Ajustados .gitignore, documentação e diagnóstico.
- Novo verificador HTTP `python -B tools/validation/check-resource-paths.py` (servidor local ativo, PORT correspondente). Verificador do pacote desktop exige os 18 layouts e seus grafos. Manifesto `docs/audits/organization-stage4-moves.json` registra os caminhos antigos e novos.
- Não foram executados geradores que sobrescrevem mapas, regras ou áudios. Nenhuma dependência adicionada, nenhuma mudança nas regras de combate, física, VSync, FPS, IA, economia, animação, mapa ou banner.

## Integridade

Todos os 837 arquivos da etapa 3 continuam presentes por mapeamento: 745 binariamente idênticos e 92 com ajustes de caminhos ou documentação, incluindo testes. Os 22 JSONs de mapas/auditoria, os 20 grafos, os 193 WAVs oficiais, os parâmetros de regras e IA e os 11 fixtures estão byte a byte intactos. Nenhum recurso original excluído.

## Validação executada

Linux, Node 22.16.0, Python 3.13.5, Chromium do sistema; servidor HTTP/WebSocket local em 127.0.0.1:31989.

| Verificação | Resultado |
|---|---|
| Bateria JS completa | 758/759 aprovados, 1 falha de caminho antigo no teste de ícones (174,1 s) |
| Reexecução do arquivo de ícones após corrigir o caminho | 3/3 aprovados, incluindo o único teste inicialmente reprovado |
| Bateria Python completa | 120/120 aprovados (179,6 s) |
| Python CP1252/UTF-8, reexecução | 2/2 aprovados |
| HTTP real e aliases antigos | 74 caminhos, respostas iguais aos arquivos |
| Geometria das arenas | 18/18 layouts aprovados |
| Diagnóstico offline | Instalação pronta; 193/193 áudios |
| Sintaxe | 74 JS e 18 Python modificados ou movidos verificados, mais o novo verificador Python executado; verificador desktop conferido |
| Menus DOM | 9/9 cenários |
| Interface desktop DOM | Aprovada, inclusive 6 cenários de sidebar |
| HUD FFA Solo/LAN | Aprovado nos cenários simulados |
| Laboratório IA | Aprovado em DOM/simulação |
| Laboratório gráfico | 9 mapas e controles aprovados com renderer simulado |
| Laboratório materiais | Aprovado em Canvas/DOM |
| Laboratório tático | 9 arenas, alternância de modos aprovada em Canvas |
| Treinamento | 9 arenas aprovadas |

A bateria JS completa não foi reexecutada de ponta a ponta após a correção do único teste de caminho. Os 759 cenários têm resultado positivo quando se considera a reexecução focalizada; não é um único run de 759/759. Nenhuma asserção foi suprimida. A tentativa de abrir o laboratório gráfico diretamente no Chromium retornou `net::ERR_BLOCKED_BY_ADMINISTRATOR`; não houve validação WebGL real. Não compilamos Electron Windows, não executamos BAT no Windows nem testamos LAN entre computadores físicos. Nenhuma medição de FPS. O banner permanece pendente de auditoria funcional separada.

## Instalação

Extrair em diretório novo; não sobrepor à etapa 3 para evitar arquivos obsoletos. Atalhos BAT da raiz e fluxo de uso mantidos. Próxima etapa: 5.1 — padronização e legibilidade do código, com mudanças conservadoras e testes.

Commit: `refactor(assets): separate arena data, navigation graphs and development labs`
