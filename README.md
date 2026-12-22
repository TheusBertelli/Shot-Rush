# Shot Rush 2.1.2

FPS tático de **Estagiario da Silva**. Jogue sozinho contra bots, treine na Foundry ou reúna a turma em uma rede local. O jogo inclui nove arenas, variantes de todos contra todos e mata-mata em equipe, oito armas e uma faca.

[Downloads](https://github.com/TheusBertelli/arena-afterglow/releases/latest) · [Instalação](INSTALACAO.md) · [Novidades](RELEASE_NOTES.md) · [Roadmap](ROADMAP.md) · [Documentação](docs/INDEX.md)

## Escolha seu pacote

| Arquivo da release | Para quem |
| --- | --- |
| `*-x64-setup.exe` | Quem quer instalar o jogo no Windows x64 e ter um atalho |
| `*-x64-portable.exe` | Quem prefere abrir o jogo sem instalar |
| `*-Player-Browser.zip` | Quem vai iniciar o servidor com Python 3.10 ou superior e jogar no navegador |

Os executáveis incluem o servidor e seu runtime. O jogo usa arquivos locais. O download de código-fonte do GitHub é destinado ao desenvolvimento.

## Primeira partida

1. Abra **Campo de treinamento** para experimentar o equipamento. F3 abre as opções do treino.
2. Em **Configurações → Controles**, ajuste o mouse, as teclas ou os botões do gamepad.
3. Escolha **Solo** para jogar com bots ou **Multiplayer** para criar uma sala. Siga o [guia da LAN](docs/guides/lan.md) para adicionar outros computadores.

4. Na LAN, aguarde a contagem e clique em **Entrar na arena**. No Solo e na LAN, use **B** antes do primeiro ataque para editar o kit. Com dois espaços ocupados, selecione **Substituir 1** ou **Substituir 2** no cartão da nova arma e confirme. Em equipe, faça isso na base. Ao morrer, você pode escolher o kit do próximo retorno.

A sequência conta os abates na mesma vida. Cada um dos dez primeiros tem um emblema, uma animação e um tema musical próprios. A partir do 11º, o número continua subindo com o emblema e a trilha do décimo. Medalhas e assistências aparecem abaixo do nome da vítima.

Para jogar em português, inglês ou espanhol, abra **Configurações → Jogabilidade → Idioma da interface**. A locução da contagem é em inglês.

| Ação padrão | PC | Xbox | PS4 / PS5 |
| --- | --- | --- | --- |
| Mover e mirar | WASD e mouse | Analógicos | Analógicos |
| Atirar e mirar pela arma | Mouse esquerdo e direito | RT e LT | R2 e L2 |
| Pular e agachar | Espaço e C / Ctrl | A e B | × e ○ |
| Recarregar e trocar | R e E | X e Y | □ e △ |
| Arma anterior e faca | Q e 3 | LB e RB | L1 e R1 |
| Caminhar e inspecionar | Shift e F | LS e RS | L3 e R3 |
| Armas 1 e 2 | 1 e 2 | ↑ e ↓ | ↑ e ↓ |
| Opções de treino e loja | F3 e B | ← e → | ← e → |
| Placar e pausa | Tab e Esc | View e Menu | Share / Create e Options |

Em **Gamepad**, pressione um botão para ativar o dispositivo. Para remapear, selecione a ação e pressione o botão desejado. Se já estiver ocupado, as duas funções trocam de lugar. Esc cancela. A configuração fica salva no perfil local. O direcional percorre os menus, A ou × confirma e B ou ○ volta quando há uma ação de retorno. O chat utiliza o teclado.

## Desenvolvimento

O cliente usa Three.js, o servidor autoritativo usa Python e o aplicativo Windows usa Electron. O produto segue uma única versão definida em `package.json`. O protocolo LAN continua na versão 1. A identificação de compatibilidade `version` de `/api/status` continua em 1.0.0. Leia `buildVersion` para identificar a versão jogável.

Use `python -B -m server.app` na raiz e acesse [o servidor local](http://127.0.0.1:3000/). Os laboratórios de [animação](http://127.0.0.1:3000/labs/animation-preview.html?inspect=death) e [áudio](http://127.0.0.1:3000/labs/audio-preview.html) fazem parte do código-fonte. No laboratório de áudio, use **Abates na mesma vida** para escolher um nível ou **Reproduzir de 1 a 10** para ouvir a sequência completa.

Consulte os [testes](tests/README.md), a [publicação por tag](docs/guides/distribution.md), a [licença](LICENSE) e os [avisos de terceiros](THIRD_PARTY_NOTICES.md).
