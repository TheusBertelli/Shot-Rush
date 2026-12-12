# Arena Afterglow 1.0.0 — Desktop Preview (Electron)

Primeira etapa da distribuição desktop. A versão web 1.0.0 permanece funcional; o motor e o protocolo LAN não são modificados. A camada Electron está separada em `desktop/` e `server/desktop_entry.py`.

## Desenvolvimento no Windows x64

Requisitos de **compilação**: Windows 10/11 x64 compatível com Electron, Node.js 22.12+ e Python 3.10+; acesso autorizado aos registros npm, GitHub (downloads Electron e electron-builder) e python.org. Não desative TLS, firewall ou políticas corporativas. No primeiro preparo, os downloads podem ser consideráveis. Os WAVs e mapas já estão no projeto; não se baixa áudio em execução.

1. Extraia o ZIP ou clone o repositório. Encerre o servidor web antigo (porta 3000).
2. Execute `preparar_desktop.bat` (`npm install` + Three.js local). Caso já possua Three.js 0.160.1 e licença em `public/vendor/`, os arquivos são preservados.
3. Execute `iniciar_desktop.bat` (`npm run desktop`). O Electron abre uma janela maximizada e inicia o servidor Python local automaticamente.
4. Em desenvolvimento, `npm run desktop:lan` inicia diretamente no modo anfitrião. No aplicativo, pressione Alt para exibir o menu nativo **Jogo**.

A execução dos scripts de navegador (`iniciar.bat`, `iniciar_lan.bat`) continua disponível. Não os execute ao mesmo tempo que o servidor desktop na porta 3000.

## Modos desktop

- **Jogo → Solo / servidor local:** bind `127.0.0.1:3000`; não expõe a porta à rede. Multiplayer com bots locais também é possível.
- **Jogo → Hospedar LAN:** bind `0.0.0.0:3000`; abre Multiplayer. Crie a sala pelo menu do jogo como antes. Copie o endereço LAN informado no jogo e envie aos amigos. Só utilize em redes privadas autorizadas.
- **Jogo → Conectar a um anfitrião…:** informe o IPv4 privado do host (10/8, 172.16/12 ou 192.168/16) e opcionalmente a porta, por exemplo `192.168.1.10:3000`. Valida `/api/status` antes de trocar de servidor. O host deve ser conhecido e confiável; o protocolo LAN usa HTTP sem autenticação criptográfica do host. Também é possível participar pelo navegador usando o link do anfitrião. Não é descoberta automática entre computadores; a lista de salas pertence ao servidor selecionado.
- **F11:** alterna tela cheia. As teclas e configurações do jogo permanecem as mesmas.
- Ao trocar de modo, o aplicativo solicita confirmação e encerra a sessão anterior, inclusive salas hospedadas. Fechar a janela encerra seu servidor filho; em caso de encerramento abrupto, a perda do pipe de entrada sinaliza ao Python para sair.

Preferências persistem no armazenamento do Chromium por origem. As preferências do navegador antigo **não** são migradas automaticamente; diferentes hosts também possuem origens diferentes. A música continua usando `player-shell.html` entre menus do mesmo host; mudar de servidor reinicia o documento, inclusive o áudio.

## Gerar distribuição

No Windows x64, após a preparação, execute `gerar_executaveis.bat` (ou `npm run dist:win`). O processo:

1. Confere Three.js e licença.
2. Obtém o CPython 3.14.11 embeddable x64 do python.org, verifica o SHA-256 oficial e testa a importação do servidor e suas dependências incluídas.
3. Empacota Electron 45.7.0 com electron-builder 26.18.0, os recursos `public/`, `server/`, o runtime Python e as licenças.
4. Valida os recursos e a inicialização do Python integrado no diretório `dist/win-unpacked` e realiza handshake WebSocket. O build falha se essa validação falhar.

Arquivos esperados na pasta `dist/`:

- `Arena-Afterglow-1.0.0-x64-setup.exe` — instalador por usuário, sem solicitação intencional de elevação.
- `Arena-Afterglow-1.0.0-x64-portable.exe` — executável sem instalação (extrai recursos temporários para execução).

Os executáveis finais devem funcionar sem Node.js, Python de sistema ou navegador externo e sem downloads durante o jogo, após validação em Windows. A versão portátil pode persistir configurações no perfil do usuário: não é promessa de armazenamento totalmente removível. Os binários serão **não assinados**; SmartScreen ou políticas corporativas podem bloqueá-los. Não contorne os controles; obtenha autorização ou assinatura apropriada. Acesso LAN depende da política de rede do host. Não há mecanismo de atualização automática nesta etapa.

### GitHub Actions (opcional)

O workflow `.github/workflows/desktop-windows.yml` é manual: envie o código ao GitHub, abra Actions → Arena Afterglow - Windows desktop preview → Run workflow. Depois de um build bem-sucedido, baixe o artifact. Não publica Release nem faz deploy automaticamente. Como a instalação npm não pôde ser executada neste ambiente, `package-lock.json` ainda precisa ser gerado e commitado após a primeira instalação bem-sucedida; depois o workflow usa `npm ci`. Revise as permissões e dependências antes da publicação.

## Segurança e diagnóstico

Renderer principal com sandbox, isolamento de contexto, integração Node desativada, sem preload privilegiado, navegação e requisições limitadas à origem escolhida. Diálogo local de conexão possui uma API mínima e validação do remetente. Permissões limitadas às necessidades de jogo; nenhuma alteração de firewall, certificado ou sandbox do sistema. O serviço desktop usa somente o Python que iniciou, não se conecta silenciosamente a processos desconhecidos na porta 3000. O log está em `app.getPath('logs')/desktop.log` (no Windows normalmente no perfil de aplicação do usuário). Se houver erro de porta, feche a instância web anterior; se faltar Three.js, execute a preparação novamente.

## Validação antes de disponibilizar a versão desktop

- Teste o instalador e o portátil em um Windows sem Python e sem Node, com internet desligada.
- Confira tela inicial, configurações, música contínua, Pointer Lock, mira, som e todas as teclas em Solo/Treino; teste fullscreen e Alt+Tab.
- Hospede FFA e TDM com bots, conecte outro computador pelo IP, teste reconexão, loja, reinício e encerramento.
- Confira que fechar a janela libera a porta 3000. Verifique persistência de configurações ao abrir novamente e ausência de servidores órfãos.
- Compare FPS e frame time com a versão web no mesmo hardware. Electron não é uma garantia de ganho de desempenho.

Validação da integração em Linux (Node.js 22.16.0 e Python 3.13.5): 419/419 testes JavaScript (415 existentes + 4 da camada desktop), 64/64 testes Python e 9/9 cenários DOM/CSS. Comparação byte a byte: todos os arquivos originais de `public/` e `server/` foram preservados. Os testes desktop utilizaram o servidor Python real, sem executar Electron.

O ambiente de preparação Linux não tem Electron instalado e as tentativas npm falharam por DNS. A validação de UI Electron, instalador e executável portátil Windows ainda não ocorreu. Não se trata de uma release binária certificada.

Referências: [Electron Security](https://www.electronjs.org/docs/latest/tutorial/security), [Electron v45.7.0](https://releases.electronjs.org/release/v45.7.0), [electron-builder](https://www.electron.build/docs/), [CPython 3.14.11](https://www.python.org/downloads/release/python-31411/).
