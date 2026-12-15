# Arena Afterglow — Structural & Codebase Evolution: etapa 6

## Escopo e base

Base oficial: `Arena-Afterglow-1.6.2-hotfix.1a-Organization-Stage5.5.zip`. Identidade funcional, versão desktop e cache de recursos: `1.6.2-hotfix.1a`; protocolo LAN 1. Etiqueta de distribuição: Structural Stage 6. A série estrutural é independente da correção funcional pendente do banner FFA e não avança TDM Evolution.

## Alterações

- A Developer Edition preserva a árvore completa, incluindo os relatórios das etapas 1–5.5, testes, geradores, sete laboratórios e backup sonoro histórico em `workspace/archive/audio/`.
- `package.json`: os filtros de recursos Electron excluem `public/labs/`, `public/js/labs/` e (como antes) `public/audio/custom/`. Não se alteraram as dependências nem a versão do pacote.
- `desktop/resource-profile.mjs` e `desktop/verify-package.mjs`: os laboratórios são conferidos no código-fonte; o verificador pós-build compara todos os arquivos esperados do cliente/servidor e licenças byte a byte, detecta arquivos faltantes, modificados e extras. Mantém as verificações de 18 mapas e grafos, 193 WAVs, runtime Python Windows, ícones ASAR, inicialização HTTP/WebSocket e fallback de porta. O pós-build real não foi executado, pois a compilação requer Windows x64.
- `tools/desktop/package-player.py`: gera o ZIP para navegador sem rede, mantendo o runtime, licenças, diagnóstico, quatro atalhos BAT e suas implementações, guia de instalação e manifesto SHA-256. O pacote é conferido após gravação. Não inclui Electron, Node.js nem Python embutido; Python 3.10+ precisa estar instalado no host. `npm run dist:player` é um atalho opcional.
- `tools/maintenance/check_install.py`: reconhece explicitamente `distribution.json` com perfil `player-browser`; ignora apenas os laboratórios e ícones desktop nesse perfil. As verificações da Developer Edition permanecem exigentes.
- CI manual Windows gera ZIP de navegador e EXEs como artefatos separados. Workflow não executado neste ambiente. README, instalação, guia desktop, changelog, avisos de licença e índice atualizados; os guias históricos restantes devem ser interpretados no contexto de suas versões.
- Dois novos testes JS para os filtros e rejeição de recursos faltantes, modificados ou extras.

## Verificações realmente executadas

| Verificação | Resultado |
|---|---|
| `npm test` | 773/773 aprovados, 87,53 s (bateria iniciada antes da adição dos dois novos testes) |
| `python -B -m unittest discover -s tests -t . -v` | 126/126 aprovados, 83,33 s, servidor local na porta 31987 |
| Dois novos testes JS | 2/2 aprovados separadamente |
| Total distinto | 901/901 (775 JS e 126 Python) |
| Reexecução focada após alteração CI | 9/9 JS aprovados, incluindo os dois novos |
| Menu em Chromium isolado | 9/9 |
| HUD FFA Solo/LAN em Chromium isolado | 6/6 |
| Desktop DOM isolado | Splash, painel, guardas de clique, VSync e 6 cenários de sidebar aprovados |
| Treinamento | Verificador das 9 arenas aprovado |
| Diagnóstico offline | Developer e Player aprovados |
| Auditoria estática de imports JS | 104 módulos de execução, 261 referências relativas, 0 destinos ausentes e 0 dependências de laboratórios (query strings removidas antes de verificar arquivos) |
| Sintaxe Python | AST dos 27 módulos próprios do servidor aprovado |
| Player Edition extraída | 442 arquivos de runtime verificados contra a fonte; 343 recursos públicos entregues via HTTP com bytes idênticos (incluindo WAVs), `/api/status` com protocolo 1, shell e handshake WebSocket aprovados |
| Exclusões HTTP Player | 4 URLs de laboratório/backup retornaram 404 |
| Arquivos públicos/servidor da Developer Edition | 465/465 idênticos à etapa 5.5 |
| Arquivos da base | 873/885 idênticos, 12 modificados, 6 novos incluindo este relatório, 0 removidos |
| ZIP completo, patch e Player | CRC e igualdade dos conteúdos verificados; patch reproduz Developer Edition byte a byte |

## Entrega e uso

- Developer Edition: 891 arquivos, incluindo todos os recursos, backup, testes e ferramentas. Extrair em nova pasta se migrar de antes da etapa 5.5.
- Patch etapa 6: 18 arquivos novos/modificados, sem remoções. Aplicar somente à etapa 5.5, copiando conteúdo da pasta `arena-afterglow/` para a raiz. Não aplicar ao EXE instalado.
- Player Edition (navegador): 460 arquivos; extrair em pasta nova, executar `diagnostico.bat` e `iniciar.bat` (ou `iniciar_lan.bat` em rede autorizada). Abrir `http://127.0.0.1:3000/`. Não usar para compilar o Electron.
- EXEs: na Developer Edition em Windows x64, executar `preparar_desktop.bat`, testar `iniciar_desktop.bat` e executar `gerar_executaveis.bat`.

## Limitações e próximos passos

A tentativa de acesso real pelo Chromium ao servidor Player isolado falhou com `net::ERR_BLOCKED_BY_ADMINISTRATOR`. Não houve partida real WebGL, execução BAT em Windows, geração de EXE, teste em dois PCs ou medição de FPS/frametime na Intel UHD. Testes DOM são simulados; sucesso HTTP e WebSocket em loopback não certifica a experiência visual nem LAN física. Não se modificou o agendador de FPS ou VSync. Os filtros Electron e o verificador pós-build foram verificados em testes estáticos e com o payload Player extraído, não com o electron-builder real. Não contorne políticas de segurança.

Conclui-se o escopo estrutural de código-fonte e distribuição de navegador. Certificação desktop Windows e teste visual real ficam pendentes. Próximo trabalho funcional: 1.6.2-hotfix.1b — Combat Notification Stability, antes de TDM Evolution. Investigar com testes reais os atrasos e substituições na fila já reproduzidos na etapa 5.3.

Commit: `chore(release): finalize structural evolution and separate player distributions`
