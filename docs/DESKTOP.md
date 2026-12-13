# Arena Afterglow 1.3.1 — Animation Overhaul (Electron)

A camada desktop mantém o ícone, splash screen e painel LAN da 1.0.1. A atualização 1.1.0 otimiza o motor sem alterar as regras ou o protocolo LAN 1. A camada Electron está separada em `desktop/` e `server/desktop_entry.py`.

## Desenvolvimento no Windows x64

Requisitos de **compilação**: Windows 10/11 x64 compatível com Electron, Node.js 22.12+ e Python 3.10+; acesso autorizado aos registros npm, GitHub (downloads Electron e electron-builder) e python.org. Não desative TLS, firewall ou políticas corporativas. No primeiro preparo, os downloads podem ser consideráveis. Os WAVs e mapas já estão no projeto; não se baixa áudio em execução.

1. Extraia o ZIP ou clone o repositório. Encerre o servidor web antigo (porta 3000).
2. Execute `preparar_desktop.bat` (`npm install` + download explícito do Electron + Three.js local). Caso já possua Three.js 0.160.1 e licença em `public/vendor/`, os arquivos são preservados.
3. Execute `iniciar_desktop.bat` (`npm run desktop`). A splash screen acompanha a inicialização real do servidor; a janela maximizada aparece após carregar o jogo.
4. Em desenvolvimento, `npm run desktop:lan` inicia diretamente no modo anfitrião. No aplicativo, pressione F10 ou clique em **CONEXÃO LAN** no rodapé do menu. Alt continua disponível para o menu nativo **Jogo**.

A execução dos scripts de navegador (`iniciar.bat`, `iniciar_lan.bat`) continua disponível. Não os execute ao mesmo tempo que o servidor desktop na porta 3000.

## Modos desktop

- **Solo / local:** bind `127.0.0.1` (porta 3000 preferida); não expõe a porta à rede. Ao entrar em Multiplayer nesse modo, o painel de conexão abre. **LAN local:** abre o lobby e permite salas com bots sem expor a porta à rede.
- **Hospedar LAN:** bind `0.0.0.0` (porta 3000 preferida); abre Multiplayer. Crie a sala pelo menu do jogo como antes. Copie o endereço LAN informado no jogo e envie aos amigos. Só utilize em redes privadas autorizadas.
- **Conectar a um anfitrião:** informe o IPv4 privado do host (10/8, 172.16/12 ou 192.168/16) e opcionalmente a porta, por exemplo `192.168.1.10:3000`. Valida `/api/status` antes de trocar de servidor. O host deve ser conhecido e confiável; o protocolo LAN usa HTTP sem autenticação criptográfica do host. Também é possível participar pelo navegador usando o link do anfitrião. O painel também pode buscar anfitriões 1.2.0 na rede local sob demanda. A lista de salas continua pertencendo ao servidor selecionado.
- **F11:** alterna tela cheia. As teclas e configurações do jogo permanecem as mesmas.
- Ao trocar de modo, o aplicativo solicita confirmação e encerra a sessão anterior, inclusive salas hospedadas. Fechar a janela encerra seu servidor filho; em caso de encerramento abrupto, a perda do pipe de entrada sinaliza ao Python para sair.

Preferências persistem no armazenamento do Chromium por origem. Caso a porta alternativa seja utilizada, o Chromium também trata a nova porta como uma origem distinta; as preferências originais não são apagadas e voltam ao usar a porta original. As preferências do navegador antigo **não** são migradas automaticamente; diferentes hosts também possuem origens diferentes. A música continua usando `player-shell.html` entre menus do mesmo host; mudar de servidor reinicia o documento, inclusive o áudio.

## Gerar distribuição

No Windows x64, após a preparação, execute `gerar_executaveis.bat` (ou `npm run dist:win`). O processo:

1. Confere Three.js e licença.
2. Obtém o CPython 3.14.11 embeddable x64 do python.org, verifica o SHA-256 oficial e testa a importação do servidor e suas dependências incluídas.
3. Empacota Electron 45.7.0 com electron-builder 26.18.0, os recursos `public/`, `server/`, o runtime Python e as licenças.
4. Valida os recursos e a inicialização do Python integrado no diretório `dist/win-unpacked` e realiza handshake WebSocket. O build falha se essa validação falhar.

Arquivos esperados na pasta `dist/`:

- `Arena-Afterglow-1.3.1-x64-setup.exe` — instalador por usuário, sem solicitação intencional de elevação.
- `Arena-Afterglow-1.3.1-x64-portable.exe` — executável sem instalação (extrai recursos temporários para execução).

Os executáveis finais devem funcionar sem Node.js, Python de sistema ou navegador externo e sem downloads durante o jogo, após validação em Windows. A versão portátil pode persistir configurações no perfil do usuário: não é promessa de armazenamento totalmente removível. Os binários serão **não assinados**; SmartScreen ou políticas corporativas podem bloqueá-los. Não contorne os controles; obtenha autorização ou assinatura apropriada. Acesso LAN depende da política de rede do host. Não há mecanismo de atualização automática nesta etapa.

### GitHub Actions (opcional)

O workflow `.github/workflows/desktop-windows.yml` é manual: envie o código ao GitHub, abra Actions → Arena Afterglow - Windows desktop → Run workflow. Depois de um build bem-sucedido, baixe o artifact. Não publica Release nem faz deploy automaticamente. Como a instalação npm não pôde ser executada neste ambiente, `package-lock.json` ainda precisa ser gerado e commitado após a primeira instalação bem-sucedida; depois o workflow usa `npm ci`. Revise as permissões e dependências antes da publicação.

## Segurança e diagnóstico

Renderer principal com sandbox, isolamento de contexto, integração Node desativada, com preload isolado que não expõe APIs ao conteúdo do jogo, navegação e requisições limitadas à origem escolhida. O preload insere apenas um botão que solicita abertura do painel mediante clique confiável. O diálogo local possui API mínima; apenas sua janela e frame principal com URL exata podem solicitar alteração de servidor. Permissões limitadas às necessidades de jogo; nenhuma alteração de firewall, certificado ou sandbox do sistema. O serviço desktop usa somente o Python que iniciou, não se conecta silenciosamente a processos desconhecidos na porta 3000. O log está em `app.getPath('logs')/desktop.log` (no Windows normalmente no perfil de aplicação do usuário). Se houver erro de porta, feche a instância web anterior; se faltar Three.js, execute a preparação novamente.

## Validação antes de disponibilizar a versão desktop

- Teste o instalador e o portátil em um Windows sem Python e sem Node, com internet desligada.
- Confira tela inicial, configurações, música contínua, Pointer Lock, mira, som e todas as teclas em Solo/Treino; teste fullscreen e Alt+Tab.
- Hospede FFA e TDM com bots, conecte outro computador pelo IP, teste reconexão, loja, reinício e encerramento.
- Confira que fechar a janela libera a porta 3000. Verifique persistência de configurações ao abrir novamente e ausência de servidores órfãos.
- Compare FPS e frame time com a versão web no mesmo hardware. Electron não é uma garantia de ganho de desempenho.

Validação histórica da integração 1.0.0 em Linux (Node.js 22.16.0 e Python 3.13.5): 419/419 testes JavaScript (415 existentes + 4 da camada desktop), 64/64 testes Python e 9/9 cenários DOM/CSS. Comparação byte a byte: todos os arquivos originais de `public/` e `server/` foram preservados. Os testes desktop utilizaram o servidor Python real, sem executar Electron.

O ambiente de preparação Linux não tem Electron instalado e as tentativas npm falharam por DNS. O usuário confirmou que a compilação 1.0.0 funcionou no Windows; o usuário confirmou funcionamento aceitável da 1.0.1; a 1.1.0 precisa ser recompilada e validada em Electron real. Não se trata de uma release binária certificada.

Referências: [Electron Security](https://www.electronjs.org/docs/latest/tutorial/security), [Electron v45.7.0](https://releases.electronjs.org/release/v45.7.0), [electron-builder](https://www.electron.build/docs/), [CPython 3.14.11](https://www.python.org/downloads/release/python-31411/).

## Atualizar a partir da 1.0.1 desktop

Encerre o jogo, aplique o patch na raiz do projeto, execute `preparar_desktop.bat` para atualizar o manifesto/lockfile local e `iniciar_desktop.bat`. Depois de validar, execute `gerar_executaveis.bat`. O número da distribuição e interface é 1.1.0. A API mantém `version: 1.0.0` como identificador de compatibilidade para clientes Electron anteriores, acrescentando `buildVersion: 1.1.0`; o protocolo continua 1. A edição de recursos do executável está habilitada para incorporar o ICO; assinatura de código continua desativada. A compilação nova precisa confirmar os ícones do setup, portátil e barra de tarefas.

### Validação da 1.0.1

- Node.js: 422/422 testes; Python/LAN: 64/64 testes; layout original: 9/9 cenários.
- `tools/check-desktop-layout.py`: splash (480×320), painel (520×470), seleção de modos/IP, botão e guarda de clique confiável em DOM isolado; 6 cenários adicionais de sidebar nos tamanhos 1366×650, 1366×768 e 1920×1080. Requer Playwright/Chromium apenas para desenvolvimento.
- Todos os arquivos originais `public/` e `server/` preservados byte a byte.
- Não foi executado o Electron nem gerado um EXE 1.0.1 neste ambiente Linux. A verificação DOM usa Chromium isolado com IPC simulado; não certifica a ponte Electron, o fullscreen, o Pointer Lock, WebGL ou a LAN física.

## Hotfix 1.1.1: falha ao hospedar LAN

O Windows reportou `WinError 10048` ao trocar de servidor local para LAN: o endereço/porta 3000 ainda estava ocupado. O erro não permite distinguir outro processo de um endereço recentemente encerrado. A versão desktop tenta a porta preferida novamente e então 3001–3005, somente quando o bind indica porta em uso. O servidor só é aceito depois de seu próprio processo sinalizar que abriu a porta. O endereço real é informado pela API e exibido no menu LAN; amigos devem utilizar o IP e porta exatos, incluindo o sufixo quando diferente de 3000. Nenhum processo de terceiros é encerrado, nem se altera o firewall. Se todas as portas estiverem ocupadas, aparece uma mensagem curta. Fechar o aplicativo cancela novas tentativas.

O leitor do pipe do processo Python usa um descritor bruto duplicado em vez de `sys.stdin.buffer`, evitando o conflito de lock de BufferedReader durante finalização após bind malsucedido. O log `desktop.log` registra tentativas e os recursos GPU reportados pelo Electron. A verificação pós-build também tenta hospedar em porta alternativa com o Python integrado.

Versão do pacote desktop 1.1.1, motor web 1.1.0, API de compatibilidade 1.0.0 e protocolo 1. Aplique o patch sobre o projeto-fonte 1.1.0, execute `preparar_desktop.bat`, `iniciar_desktop.bat`, teste F10 → Hospedar LAN e depois `gerar_executaveis.bat`. Instale o novo setup ou use o novo portátil. Não copie os arquivos do patch diretamente sobre o EXE instalado.

Não foram alterados gráficos ou mecânicas: a ausência de ganho perceptível de FPS relatada na 1.1.0 exige medir renderização real. Em Configurações → HUD, ative Mostrar FPS, jogue por aproximadamente 60 s e exporte o relatório JSON pelo botão Exportar desempenho. Compare o mesmo cenário com preset Baixo/escala 70% e com o preset usual; use o Gerenciador de Tarefas para conferir GPU 3D, CPU e RAM. Sem GPU/Windows real não é possível concluir qual componente limita FPS.

## Atualização 1.1.2

Configurações → HUD permite escolher o limite de FPS e a janela do relatório. O menu nativo Alt → Desempenho permite selecionar FPS desbloqueado (experimental), salvar, fechar e reabrir o aplicativo. Para voltar ao comportamento anterior, selecione Sincronização padrão (VSync). A política é local ao aplicativo e não é definida por um anfitrião LAN. Veja [PERFORMANCE_112.md](PERFORMANCE_112.md).

## Atualização 1.1.3

Em Configurações → Gráficos, desmarque VSync, confirme e reabra o aplicativo. O controle nativo Alt → Desempenho permanece como alternativa, inclusive quando conectado a um host remoto. O limite de FPS não força o compositor a produzir mais frames. A captura de desempenho inclui os switches aplicados, a memória e os núcleos disponíveis. Consulte [GRAPHICS_113.md](GRAPHICS_113.md).

## Atualização 1.1.4

O modo desbloqueado continua experimental. O loop aguarda o próximo intervalo com timer + rAF, e o limite efetivo fica em até 120 FPS. Use 90 FPS para o primeiro teste e VSync + 60 FPS para recuperar a apresentação sincronizada. Veja [FRAME_STABILITY_114.md](FRAME_STABILITY_114.md).

## Atualização 1.1.5

Por segurança, a preferência de desbloqueio das versões anteriores é migrada para VSync ligado. A opção experimental continua disponível com novo opt-in e reinicialização. O agendamento ativo utiliza apenas rAF sincronizado ou apenas timer monotônico no modo experimental; não combina os dois. O limite de 120 FPS permanece. Compare primeiro 60 FPS com VSync, depois 60 FPS sem VSync e só então 90 FPS. Veja [FRAME_PACING_115.md](FRAME_PACING_115.md).

## Atualização 1.2.0

A descoberta LAN usa uma consulta UDP sob demanda na porta 3006 e apresenta os IPs e portas TCP anunciados pelos anfitriões. Não troca de servidor sem confirmação. A conexão manual continua disponível. O motor web permanece 1.1.5 e a política de apresentação não foi alterada. Consulte [LAN_DISCOVERY_120.md](LAN_DISCOVERY_120.md).

## Atualização 1.2.1

O servidor LAN passa a ter um transmissor independente por WebSocket, sem esperar o envio de snapshots no loop de simulação. O protocolo 1 e o motor web 1.1.5 permanecem. Veja [NETWORK_STABILITY_121.md](NETWORK_STABILITY_121.md).
