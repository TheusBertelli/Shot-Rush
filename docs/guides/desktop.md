# Shot Rush 2.1.0 para Windows x64

## Compilar a partir do código-fonte

Use uma pasta gravável com Python 3.10+ e Node.js 22.23.5. A preparação e a compilação precisam de acesso às dependências. Quem recebe os executáveis prontos pode jogar offline.

1. Rode `preparar_desktop.bat` ou, em uma cópia limpa, `npm ci --no-audit --no-fund` e `npm run prepare:desktop`.
2. Rode `iniciar_desktop.bat` para testar ou `npm run desktop:lan` para a LAN. F11 alterna tela cheia.
3. Rode `gerar_executaveis.bat` ou `npm run dist:win`. A ferramenta baixa o CPython incorporado e valida o SHA-256 antes de extrair. O verificador inspeciona recursos, licenças e servidor do aplicativo empacotado.
4. Teste `dist/Shot-Rush-2.1.0-x64-setup.exe` e `dist/Shot-Rush-2.1.0-x64-portable.exe` em uma máquina sem Node ou Python externos. Confira o ícone, tela inicial e preferências de uma instalação anterior.

## Atualização e testes

O aplicativo conserva o identificador de instalação anterior e reutiliza o perfil existente quando disponível. Chaves de armazenamento, mensagens IPC e identificação UDP permanecem compatíveis. Nenhum desses identificadores altera o nome exibido na interface. O renderer usa sandbox e isolamento de contexto.

Confira áudio, troca de Solo para LAN, controles físicos, desconexão, retorno ao jogo e encerramento do servidor ao sair. Confira a [publicação e assinatura](distribution.md) antes de oferecer os arquivos para download.
