# Arena Afterglow 1.6.2-hotfix.1q — Desktop e instalação

Motor e desktop 1.6.2-hotfix.1q; protocolo LAN 1. A API `/api/status` mantém `version: 1.0.0` como identificação de compatibilidade e `buildVersion: 1.6.2-hotfix.1q` como versão real.

## Preparação no Windows x64

Requisitos de desenvolvimento: Windows compatível com Electron, Node.js 22.12+, Python 3.10+ e acesso autorizado às dependências. Não são necessárias alterações no firewall, TLS ou privilégios administrativos. Extraia o projeto numa pasta gravável, encerre instâncias antigas e preserve os arquivos preparados em `public/vendor/`.

1. Execute `preparar_desktop.bat`. Ele verifica Node/Python, instala dependências ausentes e prepara Three.js. Se `node_modules/electron/dist/electron.exe` existir, não chama o instalador do Electron novamente.
2. Execute `iniciar_desktop.bat`. A inicialização usa o binário local e o servidor filho Python, com splash e porta preferencial 3000.
3. Execute `diagnostico.bat` para verificar recursos locais. Se faltar Three.js 0.160.1, consulte `INSTALACAO.md`.
4. Execute `gerar_executaveis.bat` após validar o jogo. A compilação exige Windows x64 e o runtime CPython 3.14.11 embutido, obtido de python.org com verificação SHA-256. A preparação inicial requer rede autorizada; o build pode exigir downloads de ferramentas do electron-builder.

Os scripts de Python usam UTF-8 explicitamente, inclusive nas leituras de JSON. Isso corrige o erro `UnicodeDecodeError: 'charmap' codec can't decode byte 0x81` em sistemas CP1252. Não é preciso alterar a codificação regional do Windows. Se precisar iniciar manualmente, use `python -X utf8 -m server.app`.

## Navegação, fullscreen e LAN

F11 alterna fullscreen nativo do Electron. O shell persistente mantém áudio e tela cheia ao trocar de página interna. A Central LAN no modo local permite salas locais, mas não expõe o servidor para outros PCs. Para hospedar, use F10 → Hospedar LAN; confirme no modal Ember Vector. Uma troca real de servidor encerra a sessão anterior, não apenas a aba do menu. Para conectar, informe IPv4 privado e a porta do host. Links `/lan.html` continuam válidos. O servidor tenta 3000–3005 em caso de conflito, sem matar processos alheios. Fechar o jogo encerra seu processo filho; não alteramos a implementação de encerramento ou a política de frames.

## Distribuição

Arquivos esperados após build bem-sucedido:
- `dist/Arena-Afterglow-1.6.2-hotfix.1q-x64-setup.exe`
- `dist/Arena-Afterglow-1.6.2-hotfix.1q-x64-portable.exe`

A verificação pós-build inspeciona os recursos de `game/public`, 193 WAVs, runtime Python, ícones no `app.asar`, inicialização HTTP/WebSocket e fallback de porta ocupada. Os laboratórios e seus módulos históricos permanecem na Developer Edition, mas não integram os EXEs da etapa 6. A verificação pós-build compara os recursos de jogo com os originais byte a byte e rejeita recursos extras; os laboratórios são conferidos no código-fonte. Pacotes de áudio personalizados ficam excluídos. O instalador é por usuário, não assinado; políticas corporativas podem impedir sua execução. Não contorne essas políticas.

## GitHub Actions

O arquivo `.github/workflows/desktop-windows.yml` precisa estar no repositório. Um push na `main`, o envio de uma tag que comece com `v` ou **Actions → Arena Afterglow - Windows desktop → Run workflow** inicia a compilação. Uma nova execução da main cancela a anterior se ela ainda estiver em andamento.

O runner Windows x64 instala as dependências pelo lockfile, prepara o Three.js local, roda os testes JavaScript e Python com servidor local e chama `npm run dist:win`. A etapa de verificação confere os arquivos empacotados, o servidor, os ícones e o áudio. O fluxo exige os dois EXEs e gera `SHA256SUMS.txt`.

Abra a execução bem-sucedida em **Actions → Artifacts** e baixe o artefato com o sufixo `windows-x64-<número da execução>`. Ele fica disponível por 14 dias, sujeito às regras do repositório. Após extrair, compare os valores com `Get-FileHash -Algorithm SHA256 *.exe` no PowerShell. Use o instalador ou o portátil. Ambos são gerados sem assinatura digital.

A opção de incluir o pacote de navegador só aparece na execução manual e vem desligada. O fluxo tem acesso de leitura ao conteúdo e guarda os arquivos como artefatos. A publicação de uma Release continua manual. O primeiro build real no GitHub permanece pendente.

## Segurança e diagnóstico

O renderer permanece com sandbox, contextIsolation, webSecurity e nodeIntegration desativado; o IPC de fullscreen aceita somente a janela e frame autorizados e valores booleanos ou o comando toggle. O acesso de rede é restrito à origem selecionada. O log `desktop.log` fica no diretório de logs da aplicação. Não houve modificação do agendador de FPS/VSync.

## Validação manual obrigatória

- Abrir os scripts em Windows com Python 3.13 / CP1252; conferir diagnóstico, servidor e console.
- Gerar setup e portátil; testar em ambiente sem Python/Node instalados e sem internet após preparação.
- Testar fullscreen, F10, confirmação/cancelamento e troca Solo/LAN; conferir continuidade da música.
- Conferir áudio, Helios, M870, Bloom, ícones, partidas FFA/TDM e conexão física entre dois computadores.
- Fechar aplicativo e verificar liberação da porta e ausência de processo órfão.

A compilação e execução Electron Windows não foram realizadas no ambiente Linux desta auditoria. Consulte [auditoria histórica](../audits/1.3.13-pre-1.4-audit-and-electron.md).
