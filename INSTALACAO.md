# Instalar o Shot Rush 2.2.0

## Windows x64

1. Em [Releases](https://github.com/TheusBertelli/arena-afterglow/releases), abra a tag correspondente e baixe um dos executáveis. Escolha **setup** para instalar no seu perfil ou **portable** para abrir diretamente.
2. Baixe também `SHA256SUMS.txt`. No PowerShell, na pasta dos downloads, execute `Get-FileHash -Algorithm SHA256 .\Shot-Rush-2.2.0-x64-portable.exe` ou troque o arquivo pelo instalador. Compare com a linha correspondente.
3. Se o hash divergir, descarte o arquivo. Se o sistema exigir assinatura ou autorização, siga a política local. Mantenha as proteções do Windows ativas.
4. Abra o jogo e escolha Solo ou Campo de treinamento. F11 alterna a tela cheia.

## Navegador

Extraia a edição Player Browser em uma pasta nova. No computador anfitrião, instale ou utilize Python 3.10+ já disponível. Execute `diagnostico.bat`, depois `iniciar.bat`. Abra [o jogo local](http://127.0.0.1:3000/) e mantenha o terminal aberto. Para compartilhar em rede autorizada, leia o [guia de LAN](docs/guides/lan.md). Os arquivos HTML devem ser servidos pelo servidor do jogo.

## Atualizar o código-fonte com o patch

O patch parte da última revisão da série 1.x na branch main. Ele contém somente arquivos novos e modificados. Use uma cópia limpa do repositório. No PowerShell, execute `git status --short` e confira se a saída está vazia. Atualize com `git pull --ff-only origin main` antes de extrair o patch na raiz, ao lado de `package.json`. Confirme a substituição dos arquivos. Se o Git informar divergência, preserve o trabalho local e use uma cópia limpa. Não force o envio.

Para testar, rode `python -B tools/maintenance/version.py --check`, `python -B tools/maintenance/check_install.py` e `npm test`. Para o desktop, veja o [guia de compilação](docs/guides/desktop.md). Para disponibilizar os downloads, consulte o [guia de publicação](docs/guides/distribution.md).
