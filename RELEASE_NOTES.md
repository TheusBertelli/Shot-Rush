# Shot Rush 2.3.0

**Estagiario da Silva**

## Arsenal tático, configurações, Duelo e áudio

- O arsenal ganhou organização tática em três colunas nos modos em equipe (duas colunas no Todos contra todos): estado dos aliados com avatares coloridos, coletes e armas à esquerda; catálogo central com escudos vetoriais dedicados (botão esquerdo compra/equipa, botão direito remove); e inspetor à direita com manequim de dano na cabeça, tronco, braços e pernas por distância.
- A tela de configurações passou a usar navegação horizontal superior com marcadores angulares e controles alinhados por linha, incluindo seletores segmentados nos três idiomas.
- As telas de vitória, empate e derrota receberam nova composição cinemática menos artificial, acompanhadas de trilhas em domínio público (CC0 1.0), dez confirmações táticas de abate estilo CS2 e novas locuções humanas para a contagem de início de partida (`3, 2, 1, Go`) e desfechos de rodada.
- O modo Duelo permite escolher quantas rodadas definem a vitória e quantos minutos dura cada rodada no Solo e na LAN.
- Salas multiplayer LAN agora trocam entre Todos contra todos, Equipes 3v3, Duelo 1v1 e Duelo 2v2 sem travar novas entradas, vazar códigos de dupla ou corromper vagas e equipamentos.

## Atualização do código-fonte

Feche o jogo e pare o servidor. Extraia o conteúdo de `Shot-Rush-2.3.0-PATCH.zip` na raiz da versão 2.2.1, ao lado de `package.json`, substituindo os arquivos. Reinicie o servidor e recarregue todos os clientes. O patch atualiza o código-fonte. Para jogar no aplicativo Windows, gere uma nova compilação. Consulte o [relatório de validação](docs/releases/2.3.0.md).

## Downloads

Escolha **setup** para instalar no Windows x64 ou **portable** para abrir sem instalar. Ambos trazem o Python necessário. O ZIP **Player Browser** requer Python 3.10+ no computador que hospeda o jogo. Confira o arquivo baixado em **SHA256SUMS.txt**. O hash permite conferir os bytes. A assinatura digital do Windows depende de um certificado configurado na compilação.

Para usar controle, conecte-o por USB ou Bluetooth e pressione um botão com o jogo em foco. O navegador precisa reconhecer o mapeamento padrão. Em endereços LAN por HTTP a API pode estar indisponível.
