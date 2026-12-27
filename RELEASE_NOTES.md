# Shot Rush 2.4.1

**Estagiario da Silva**

## Escudos

Os dois escudos usam o mesmo contorno. O leve tem uma marca azul e concede 25 pontos de proteção. O pesado tem duas marcas âmbar e concede 50. Os símbolos aparecem no arsenal, na lista de aliados e no HUD. Os preços e a proteção permanecem iguais.

## Atualização do código-fonte

Feche o jogo e pare o servidor. Extraia o conteúdo de `Shot-Rush-2.4.1-PATCH.zip` na raiz do projeto 2.4.0, ao lado de `package.json`, substituindo os arquivos. Nenhuma exclusão manual é necessária. Reinicie o servidor e recarregue todos os clientes. O patch atualiza o código-fonte. Para jogar no aplicativo Windows, gere uma nova compilação. Consulte o [relatório de validação](docs/releases/2.4.1.md).

## Downloads

Escolha **setup** para instalar no Windows x64 ou **portable** para abrir sem instalar. Ambos trazem o Python necessário. O ZIP **Player Browser** requer Python 3.10+ no computador que hospeda o jogo. Confira o arquivo baixado em **SHA256SUMS.txt**. O hash permite conferir os bytes. A assinatura digital do Windows depende de um certificado configurado na compilação.

Para usar controle, conecte-o por USB ou Bluetooth e pressione um botão com o jogo em foco. O navegador precisa reconhecer o mapeamento padrão. Em endereços LAN por HTTP a API pode estar indisponível.
