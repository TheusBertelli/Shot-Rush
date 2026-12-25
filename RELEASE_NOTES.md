# Shot Rush 2.3.1

**Estagiario da Silva**

## Locuções humanas de contagem e rodada

- As chamadas de vitória e derrota de rodada no Duelo (`round-win.wav`, `round-loss.wav`) e as quatro vozes da contagem regressiva de início de partida (`3, 2, 1, Go!`) foram substituídas por gravações humanas de estúdio em domínio público (`CC0 1.0`), mantendo um único locutor tático unificado em estéreo PCM16 a 48 kHz.
- Mantém todas as evoluções da série `2.3.x`: arsenal tático em três colunas com manequim de dano regional (compra com botão esquerdo e remoção com botão direito), configurações horizontais, brasões cinemáticos de resultado, opções de rodadas e minutos no Duelo, estabilidade na troca de modos LAN e trilhas/abates CC0 estilo CS2.

## Atualização do código-fonte

Feche o jogo e pare o servidor. Extraia o conteúdo de `Shot-Rush-2.3.1-PATCH.zip` na raiz atual do projeto, ao lado de `package.json`, substituindo os arquivos. Reinicie o servidor e recarregue todos os clientes. O patch atualiza o código-fonte. Para jogar no aplicativo Windows, gere uma nova compilação. Consulte o [relatório de validação](docs/releases/2.3.1.md).

## Downloads

Escolha **setup** para instalar no Windows x64 ou **portable** para abrir sem instalar. Ambos trazem o Python necessário. O ZIP **Player Browser** requer Python 3.10+ no computador que hospeda o jogo. Confira o arquivo baixado em **SHA256SUMS.txt**. O hash permite conferir os bytes. A assinatura digital do Windows depende de um certificado configurado na compilação.

Para usar controle, conecte-o por USB ou Bluetooth e pressione um botão com o jogo em foco. O navegador precisa reconhecer o mapeamento padrão. Em endereços LAN por HTTP a API pode estar indisponível.
