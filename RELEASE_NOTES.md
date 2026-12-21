# Shot Rush 2.1.0

**Estagiario da Silva**

## Da contagem ao primeiro disparo

A partida prepara o cenário e os materiais antes de iniciar a contagem. O novo indicador acompanha as chamadas em inglês de três até a largada. Para suavizar as transições, ative a opção de movimento reduzido em **Configurações → Jogabilidade**. Nessa mesma aba, escolha **Português (Brasil)**, **English** ou **Español** em **Idioma da interface**.

### Na rede local

- Atualize o servidor e todos os clientes juntos. Depois da contagem, clique em **Entrar na arena**. Enquanto você espera, fica fora do combate e protegido.
- Em **Todos contra todos**, use **B** para alterar as armas e o colete até o primeiro ataque válido. Depois disso, a loja reabre ao morrer. As teclas de troca entre as armas que já carrega continuam funcionando.
- Em **Mata-mata em equipe**, use a loja na base antes do primeiro ataque. Ao morrer, você pode preparar o próximo equipamento. Você reaparece na base com proteção de até cinco segundos. Atacar encerra a proteção imediatamente.

### No combate

O golpe final determina para onde o personagem cai. Um tiro frontal o derruba de costas. As pernas cedem, a mão de apoio se solta e o tronco acompanha a direção do impacto. Também ajustamos o corte do uniforme, a textura do tecido e os sons de movimento e contato da faca.

Os bots de Solo e LAN estimam o deslocamento de alvos visíveis e encurtam as rajadas a distância. Perder o contato visual interrompe a previsão.

### Distribuição

A verificação do pacote Windows usa o formato de caminho da plataforma para ler os ícones de `app.asar`. Uma etapa antecipada confere a leitura e o conteúdo dos dois ícones antes da compilação completa.

## Downloads

Escolha **setup** para instalar no Windows x64 ou **portable** para abrir sem instalar. Ambos trazem o Python necessário. O ZIP **Player Browser** requer Python 3.10+ no computador que hospeda o jogo. Confira o arquivo baixado em **SHA256SUMS.txt**. O hash permite conferir os bytes. A assinatura digital do Windows depende de um certificado configurado na compilação.

Para usar controle, conecte-o por USB ou Bluetooth e pressione um botão com o jogo em foco. O navegador precisa reconhecer o mapeamento padrão. Em endereços LAN por HTTP a API pode estar indisponível.
