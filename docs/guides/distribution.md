# Distribuição — Arena Afterglow 1.6.2-hotfix.1q

| Edição | Conteúdo e requisitos |
|---|---|
| Developer Edition | Projeto completo, laboratórios, ferramentas, testes, histórico e scripts de compilação. Python 3.10+ para servidor; Node 22.12+ para desenvolvimento desktop. |
| Player Edition — navegador | Apenas servidor, cliente, recursos ativos, licenças, diagnóstico e quatro atalhos de execução. Python 3.10+ no host. Sem npm/pip. |
| Player Edition — Electron | Setup e portátil x64, gerados em Windows com runtime incorporado. Não é o ZIP de navegador. |

A versão `1.6.2-hotfix.1q` usa o protocolo LAN 1. Esta entrega contém apenas o patch da edição Developer para a base `1.6.2-hotfix.1p`. Feche o jogo e o servidor, preserve uma cópia da base e extraia o patch na pasta que contém `package.json` e `iniciar.bat`. Substitua os arquivos correspondentes e reinicie o servidor. O patch exige a edição Developer. Atualize o host e os clientes em conjunto para que todos carreguem a mesma faixa de abates, os modelos e os sons de madeira. Preserve a pasta `.github` da base.

## Gerar os pacotes

- Browser: `python -B tools/desktop/package-player.py` (ou `npm run dist:player`), com arquivos em `dist/`. O ZIP é validado após a gravação e inclui SHA256SUMS.txt. Não usa a rede.
- Desktop: no Windows x64, `preparar_desktop.bat`, `iniciar_desktop.bat` para teste, `gerar_executaveis.bat`. Consulte [desktop](desktop.md). Os laboratórios são verificados no código-fonte, não enviados aos jogadores. O verificador do pacote continua exigindo runtime, mapas, áudio, ícones e testes HTTP/WebSocket/fallback.
- Desenvolvimento: conserve o ZIP completo; não use o ZIP de navegador para compilar o Electron.

Nenhum pacote personalizado de áudio deve ser redistribuído sem licença. Os laboratórios e o backup histórico de áudio são preservados apenas na edição de desenvolvimento. Consulte o [relatório da etapa 7](../releases/1.6.x/1.6.2-vanguard-motion.md), o [relatório da etapa 6](../releases/1.6.x/1.6.2-vanguard-surfaces.md), o [relatório da etapa 5](../releases/1.6.x/1.6.2-vanguard-world-arsenal.md), o [relatório do arsenal](../releases/1.6.x/1.6.2-vanguard-arsenal.md), o [relatório da primeira pessoa](../releases/1.6.x/1.6.2-vanguard-first-person.md), o [relatório dos operadores](../releases/1.6.x/1.6.2-vanguard-fit.md) e as [notas sobre o banner e a validação](../releases/1.6.x/1.6.2-kill-progression.md).

Em cada envio à main ou de uma tag v*, o [workflow de Windows](desktop.md#github-actions) gera os dois executáveis e os hashes SHA-256. O ZIP de navegador continua disponível como opção da execução manual.
