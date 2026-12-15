# Distribuição — Structural & Codebase Evolution, etapa 6

| Edição | Conteúdo e requisitos |
|---|---|
| Developer Edition | Projeto completo, laboratórios, ferramentas, testes, histórico e scripts de compilação. Python 3.10+ para servidor; Node 22.12+ para desenvolvimento desktop. |
| Player Edition — navegador | Apenas servidor, cliente, recursos ativos, licenças, diagnóstico e quatro atalhos de execução. Python 3.10+ no host. Sem npm/pip. |
| Player Edition — Electron | Setup e portátil x64, gerados em Windows com runtime incorporado. Não é o ZIP de navegador. |

Identidade funcional: `1.6.2-hotfix.1a`. A etiqueta Structural Stage 6 distingue os pacotes reorganizados sem mudar o protocolo LAN 1 nem os contratos do jogo. Extraia em pasta nova ao migrar de versões anteriores; o patch etapa 6 só se destina à etapa 5.5.

## Gerar os pacotes

- Browser: `python -B tools/desktop/package-player.py` (ou `npm run dist:player`), com arquivos em `dist/`. O ZIP é validado após a gravação e inclui SHA256SUMS.txt. Não usa a rede.
- Desktop: no Windows x64, `preparar_desktop.bat`, `iniciar_desktop.bat` para teste, `gerar_executaveis.bat`. Consulte [desktop](desktop.md). Os laboratórios são verificados no código-fonte, não enviados aos jogadores. O verificador do pacote continua exigindo runtime, mapas, áudio, ícones e testes HTTP/WebSocket/fallback.
- Desenvolvimento: conserve o ZIP completo; não use o ZIP de navegador para compilar o Electron.

Nenhum pacote personalizado de áudio deve ser redistribuído sem licença. Os laboratórios e o backup histórico de áudio são preservados apenas na edição de desenvolvimento. O banner FFA segue pendente de correção funcional. Consulte o relatório de auditoria da etapa 6 para o que foi efetivamente validado.

O workflow manual `.github/workflows/desktop-windows.yml` gera e publica separadamente o ZIP de navegador antes do build desktop; não publica releases automaticamente. A execução do workflow Windows ainda não foi certificada nesta etapa.
