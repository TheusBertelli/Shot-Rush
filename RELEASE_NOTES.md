# Shot Rush 2.4.0

**Estagiario da Silva**

## Arsenal, operadores e céu das arenas

Abra o arsenal com **B**. Passe o ponteiro sobre uma arma ou selecione o cartão com o teclado para conferir dano, alcance e recarga. A indicação de troca mostra qual espaço será substituído. A compra continua no botão esquerdo e a remoção no direito. Também é possível remover pelo **×** ou com **Delete** no cartão.

Use **F** durante a partida para ver a nova inspeção. Cada uma das oito armas e a faca tem uma silhueta própria nas duas perspectivas. A Helios L-1 mantém o desenho de arma de energia. As luvas acompanham o gatilho, o apoio dianteiro e o cabo da faca.

Os operadores receberam ajustes no volume das roupas e das botas. Os mapas ganharam nuvens e iluminação celeste orientada pela luz de cada arena. As regras, os preços, o dano e as áreas de acerto foram preservados.

## Atualização do código-fonte

Feche o jogo e pare o servidor. Extraia o conteúdo de `Shot-Rush-2.4.0-PATCH.zip` na raiz do projeto 2.3.2, ao lado de `package.json`, substituindo os arquivos. Nenhuma exclusão manual é necessária. Reinicie o servidor e recarregue todos os clientes. O patch atualiza o código-fonte. Para jogar no aplicativo Windows, gere uma nova compilação. Consulte o [relatório de validação](docs/releases/2.4.0.md).

## Downloads

Escolha **setup** para instalar no Windows x64 ou **portable** para abrir sem instalar. Ambos trazem o Python necessário. O ZIP **Player Browser** requer Python 3.10+ no computador que hospeda o jogo. Confira o arquivo baixado em **SHA256SUMS.txt**. O hash permite conferir os bytes. A assinatura digital do Windows depende de um certificado configurado na compilação.

Para usar controle, conecte-o por USB ou Bluetooth e pressione um botão com o jogo em foco. O navegador precisa reconhecer o mapeamento padrão. Em endereços LAN por HTTP a API pode estar indisponível.
