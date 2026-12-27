# Shot Rush 2.3.2

**Estagiario da Silva**

## Anatomia 3P, empunhaduras, arsenal em tempo real, regras de Duelo e locuções literais

- Operadores em terceira pessoa com proporções atléticas revisadas e novas poses de empunhadura sem torção para todas as nove armas (incluindo bazuca apoiada sobre o ombro e faca em guarda tática unilateral), além de animação completa de morte no modo Duelo.
- Transições suaves na seleção de mapas, proporções corrigidas no menu de arsenal (2 e 3 colunas), arsenal em tempo real sem pausar a partida e fechamento direto sem acionar o menu de pausa.
- Duelo competitivo no Solo e na LAN com economia balanceada de `8 créditos`, compra restrita aos 8 segundos de preparação, sem restauração de munição por abate e locuções humanas `CC0 1.0` que pronunciam literalmente **"Victory"** e **"Defeat"**.

## Atualização do código-fonte

Feche o jogo e pare o servidor. Extraia o conteúdo de `Shot-Rush-2.3.2-PATCH.zip` na raiz atual do projeto, ao lado de `package.json`, substituindo os arquivos. Reinicie o servidor e recarregue todos os clientes. O patch atualiza o código-fonte. Para jogar no aplicativo Windows, gere uma nova compilação. Consulte o [relatório de validação](docs/releases/2.3.2.md).

## Downloads

Escolha **setup** para instalar no Windows x64 ou **portable** para abrir sem instalar. Ambos trazem o Python necessário. O ZIP **Player Browser** requer Python 3.10+ no computador que hospeda o jogo. Confira o arquivo baixado em **SHA256SUMS.txt**. O hash permite conferir os bytes. A assinatura digital do Windows depende de um certificado configurado na compilação.

Para usar controle, conecte-o por USB ou Bluetooth e pressione um botão com o jogo em foco. O navegador precisa reconhecer o mapeamento padrão. Em endereços LAN por HTTP a API pode estar indisponível.
