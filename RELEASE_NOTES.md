# Shot Rush 2.2.1

**Estagiario da Silva**

## Rodadas, arenas e áudio

- O painel do mapa acompanha a altura das opções de partida. As prévias mostram as novas posições das coberturas.
- Em Duelo, a faixa de compra mostra quanto tempo resta e qual tecla abre a loja. O resultado de cada rodada aparece abaixo do placar com locução de vitória ou derrota.
- Relay e Kiln ganharam espaço para flanquear. Os nove mapas de mata-mata receberam ajustes nas duas modalidades.
- No todos contra todos e no mata-mata em equipe, os instantes finais passam em câmera lenta. A opção de reduzir movimento encurta essa transição.
- O menu toca Silent Extraction. A recarga ganhou sons diferentes para cada etapa e a troca de arma ficou mais discreta.

## Atualização do código-fonte

Feche o jogo e pare o servidor. Extraia o conteúdo de `Shot-Rush-2.2.1-PATCH.zip` na raiz da versão 2.2.0, ao lado de `package.json`, substituindo os arquivos. Reinicie o servidor e recarregue todos os clientes. O patch atualiza o código-fonte. Para jogar no aplicativo Windows, gere uma nova compilação. Consulte o [relatório de validação](docs/releases/2.2.1.md).

## Downloads

Escolha **setup** para instalar no Windows x64 ou **portable** para abrir sem instalar. Ambos trazem o Python necessário. O ZIP **Player Browser** requer Python 3.10+ no computador que hospeda o jogo. Confira o arquivo baixado em **SHA256SUMS.txt**. O hash permite conferir os bytes. A assinatura digital do Windows depende de um certificado configurado na compilação.

Para usar controle, conecte-o por USB ou Bluetooth e pressione um botão com o jogo em foco. O navegador precisa reconhecer o mapeamento padrão. Em endereços LAN por HTTP a API pode estar indisponível.
