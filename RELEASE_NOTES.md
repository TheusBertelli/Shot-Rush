# Shot Rush 2.2.0

**Estagiario da Silva**

## Duelo em Relay e Kiln

Escolha 1v1 ou 2v2. Use **B** durante os oito segundos de preparação para montar seu kit gratuitamente. A barreira cai e o último lado em pé ganha a rodada. Ao marcar um ponto, as equipes trocam de lado. Vence quem chegar a dez pontos.

Na LAN, use **Buscar Duelo 2v2**. Deixe o código em branco para entrar sozinho. Para reservar a vaga do parceiro, combinem o mesmo código e entrem no mesmo servidor. No Solo, os bots completam as equipes.

## Salas e mapas

Abra **Modo de jogo** para escolher entre quatro formatos. Os pontos na prévia mostram onde os jogadores nascem. Ajuste os valores com as setas ou digite diretamente. Ligue **Ativar bots** para ajustar o limite e a dificuldade. Na LAN, cada pessoa ocupa uma vaga antes dos bots.

## Retorno ao combate

Os dois mata-matas têm retorno em 1,5 segundo. O brilho ao redor do personagem marca o período de imunidade.

- **Todos contra todos** procura posições protegidas afastadas do último abate e próximas da ação. Você tem até oito segundos de imunidade. Mover-se ou atacar encerra a proteção.
- **Equipes** leva você de volta à sua base. A proteção termina ao sair ou após 15 segundos. Se continuar lá, sofrerá 10 de dano a cada meio segundo até sair.

## Arsenal

As oito armas de fogo ganharam sons próprios para as etapas de recarga. As armas e a faca receberam ajustes de proporção, materiais e detalhes em primeira e terceira pessoa.

## Atualização do código-fonte

Extraia o patch sobre a raiz da 2.1.2, na pasta de `package.json`. Substitua os arquivos. A extração do ZIP mantém os arquivos obsoletos. Na raiz do projeto, execute `python -B tools/maintenance/cleanup_legacy_audio.py --apply` para retirar as cópias antigas verificadas. Reinicie o servidor e recarregue todos os clientes. O patch não atualiza executáveis já compilados. Consulte o [relatório de validação](docs/releases/2.2.0.md).

## Downloads

Escolha **setup** para instalar no Windows x64 ou **portable** para abrir sem instalar. Ambos trazem o Python necessário. O ZIP **Player Browser** requer Python 3.10+ no computador que hospeda o jogo. Confira o arquivo baixado em **SHA256SUMS.txt**. O hash permite conferir os bytes. A assinatura digital do Windows depende de um certificado configurado na compilação.

Para usar controle, conecte-o por USB ou Bluetooth e pressione um botão com o jogo em foco. O navegador precisa reconhecer o mapeamento padrão. Em endereços LAN por HTTP a API pode estar indisponível.
