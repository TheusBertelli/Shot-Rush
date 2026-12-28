# Shot Rush 2.5.0

FPS tático de **Estagiario da Silva**. Jogue sozinho contra bots, treine na Foundry ou reúna a turma em uma rede local. Há nove mapas de mata-mata, duas arenas exclusivas de Duelo, dez armas à distância e uma faca.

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
4. Abra **Modo de jogo** e escolha o formato. Na **Seleção de mapas**, as setas trocam a arena e os pontos indicam os locais de surgimento. Ative os bots para definir quantidade e dificuldade. Na LAN, humanos têm prioridade nas vagas.
5. Na LAN, aguarde a contagem e clique em **Entrar na arena**. Nos mata-matas, use **B** antes do primeiro ataque para editar o kit. No arsenal tático, clique com o **botão esquerdo** para comprar ou equipar armas e escudos e com o **botão direito** para removê-los. Selecione um cartão para conferir os atributos. Nos modos em equipe, a faixa superior mostra os aliados. A faca ocupa o terceiro espaço e é gratuita. Em equipe, edite o kit na base. Ao morrer, você pode escolher o kit do próximo retorno.

Para experimentar as duas armas novas, equipe a M4A1 (5 CR) e o R-357 (2 CR). Com o escudo leve, o conjunto usa os 8 créditos disponíveis. Use **F** para inspecionar a arma em mãos.

Nos mata-matas, você volta em 1,5 s. No todos contra todos, a imunidade dura até 8 s e termina ao se mover ou atacar. Em equipe, a sua base protege por até 15 s. Saia da faixa marcada antes de começar a perder vida. O brilho azul-claro indica proteção.

### Duelo

Escolha **Duelo 1v1** ou **Duelo 2v2** e defina a meta de rodadas (`1–30`, padrão `10`) e a duração de cada rodada (`1–10` minutos, padrão `2` min). No Solo, o jogo completa as vagas com bots. Para jogar em dupla na LAN, use **Buscar Duelo 2v2** no mesmo servidor. Informe o mesmo código que seu parceiro ou deixe o campo vazio para o pareamento automático. O anfitrião inicia a partida quando as equipes estão completas.

Use **B** nos oito segundos de preparação para montar até duas armas e um escudo dentro do limite de **8 créditos** (a faca é gratuita). Durante o combate ativo da rodada a loja fica bloqueada e abates não restauram munição automaticamente. Quando a barreira cair, elimine o outro lado para marcar um ponto antes do fim do relógio da rodada. Quem morrer aguarda a próxima rodada. As equipes trocam de lado a cada ponto. Em eliminação simultânea ou empate exato ao estourar o tempo, a rodada se repete.

No alto da tela, o aviso de compra mostra a tecla configurada e o tempo restante. A vitória ou derrota da equipe recebe as locuções **"Victory"** e **"Defeat"** em inglês. Nos dois mata-matas, a ação desacelera antes do placar. A opção de reduzir movimento mantém a câmera fixa.

### Sequências

A sequência conta os abates na mesma vida. Cada um dos dez primeiros tem um emblema, uma animação e um impacto sonoro tático progressivo próprios. A partir do 11º, o número continua subindo com o emblema e o som do décimo. Medalhas e assistências aparecem abaixo do nome da vítima.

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

Use `python -B -m server.app` na raiz e acesse [o servidor local](http://127.0.0.1:3000/). Os laboratórios de [animação](http://127.0.0.1:3000/labs/animation-preview.html?inspect=death), [inspeção de armas](http://127.0.0.1:3000/labs/animation-preview.html?inspect=armory) e [áudio](http://127.0.0.1:3000/labs/audio-preview.html) fazem parte do código-fonte. No laboratório de áudio, use **Abates na mesma vida** para escolher um nível ou **Reproduzir de 1 a 10** para ouvir a sequência completa.

Consulte os [testes](tests/README.md), a [publicação por tag](docs/guides/distribution.md), a [licença](LICENSE) e os [avisos de terceiros](THIRD_PARTY_NOTICES.md).
