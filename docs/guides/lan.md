# Multiplayer LAN — Shot Rush 2.4.1

O host escolhe bots em FFA e TDM. Humanos têm prioridade nas vagas e o lobby mostra o total efetivo. FECHAR SALA encerra a sala para todos; SAIR DA SALA preserva a migração de host.

O teclado e o controle usam o mesmo protocolo. O navegador pode restringir a Gamepad API em IP remoto por HTTP. O chat textual usa o teclado.

## Iniciar e jogar
1. Prepare a versão 2.4.1 conforme [INSTALACAO.md](../../INSTALACAO.md). Preserve `public/vendor/three.module.js` e `THREE-LICENSE.txt`.
2. Em um único computador, execute `iniciar_lan.bat`. Abra `http://127.0.0.1:3000/`.
3. Clique em Multiplayer LAN. Defina o apelido e o nome da sala. Abra **Modo de jogo** e escolha o formato. Use as setas da prévia para escolher o mapa. Os campos numéricos aceitam digitação. Ative os bots para preencher vagas disponíveis até o limite escolhido. Crie a sala.
4. Copie o endereço LAN mostrado na tela e envie aos participantes na mesma rede autorizada. Os amigos só precisam de navegador; não iniciam outro servidor.
5. Eles entram pelo mesmo endereço, informam o apelido e clicam Entrar na sala. No TDM, escolhem azul/vermelho (máximo 3 humanos por equipe). O host pode alterar as configurações e todos podem montar o equipamento no lobby.
6. O host inicia a contagem. Ao terminar, clique em **Entrar na arena** para capturar o mouse. Até confirmar, cada pessoa fica protegida e fora da disputa. Nos mata-matas, o relógio e os bots aguardam a primeira entrada. No Duelo, a preparação aguarda todos os participantes. Ao fim, uma contagem de 12 segundos precede a próxima partida. O host pode reiniciar ou voltar ao lobby.

## Duelo na rede local

Abra **Buscar Duelo 2v2** no mesmo servidor. Jogadores avulsos deixam o código vazio. Dois parceiros usam o mesmo código para formar uma dupla. A primeira entrada reserva a segunda vaga e o código fica fora da lista pública. Se não houver uma sala compatível, a busca abre uma nova. O anfitrião inicia o jogo depois que todos entrarem. Em sala personalizada, ative bots se precisar completar as vagas.

Em Relay ou Kiln, a barreira segura cada lado por oito segundos. Pressione **B** durante a fase de compra e escolha até duas armas e o escudo dentro do orçamento de **8 créditos** (botão esquerdo compra/equipa, botão direito remove; a faca acompanha o kit gratuitamente). Ao cair a barreira, a loja fecha e não pode ser aberta durante o combate da rodada, e abates não restauram munição. O anfitrião pode definir a meta de rodadas (`1–30`, padrão `10`) e a duração de cada rodada (`1–10 min`, padrão `2 min`). Eliminação simultânea ou empate ao estourar o relógio repete a rodada. Durante a reconexão o jogo aguarda o participante. Se alguém abandonar a partida ou perder a reserva, a sala volta ao lobby.

## Regras dos mata-matas

- FFA: 2–9 participantes, com bots opcionais conforme vagas configuradas. TDM: até 3v3, com bots opcionais distribuídos para reduzir a diferença entre equipes. Sem fogo amigo.
- A loja (**B**) mantém oito créditos, duas armas e a faca. Em FFA (duas colunas, sem painel de aliados), edite o kit até o primeiro ataque válido de cada vida. Clique com o **botão esquerdo** para comprar ou equipar armas e escudos e com o **botão direito** para removê-los; o painel direito mostra o manequim de dano por parte do corpo e, nos modos em equipe, o painel esquerdo exibe os aliados. No TDM, faça isso na faixa da base, até 5 m da linha de nascimento. A troca preserva dano à armadura, vida e munição já gasta. Um disparo ou golpe de faca bloqueia novas compras até a morte. A troca entre armas equipadas permanece livre. Depois de morrer, você pode escolher o kit do próximo retorno.
- Cada vida começa com 100 HP. O retorno demora 1,5 s. No TDM, a proteção da base dura até 15 s e cessa ao sair. Depois do prazo, o jogador sofre 10 de dano a cada 0,5 s até sair. No FFA, a proteção dura até 8 s e cessa ao mover ou atacar. As durações são fixas. O servidor controla dano e pontuação. Esc abre o menu e a sala segue ativa.
- Tab: placar com equipe e ping; HUD FFA usa cartões por jogador e TDM usa a faixa azul/vermelha.
- Reconexão: uma queda reserva a vaga por 120 s; o navegador tenta recuperar a sessão automaticamente. O host migra a outro participante conectado. Após expiração, é preciso aguardar o lobby para entrar novamente.
- Não há entrada de novos participantes no meio de uma rodada. A lista de salas mostra quando estão em partida.

## Validação e limitações
`npm test` (Node apenas para desenvolvimento). Com servidor em execução, `python -m unittest discover -s tests -t . -p 'test*.py'`. Os testes usam o Python e o WebSockets fornecido. Cobrem simulações em FFA/TDM, comparação da física Python/JS, combate, permissões e conexões reais de dois clientes WebSocket, incluindo reconexão. A biblioteca Three.js deve estar instalada localmente; o patch reutiliza a instalação existente. A renderização WebGL, o Pointer Lock, o áudio e a fluidez em dois PCs ainda precisam de validação manual. A IA LAN foi portada para Python; seu comportamento pode diferir da IA Solo. A previsão local não prevê dano, munição ou acertos, e não há rewind de hitboxes, colisão rígida entre personagens ou certificação anticheat. Não há benchmark de carga com vários computadores.

## Teste manual recomendado
- Criar FFA com 2 vagas e 0 bots; dois humanos entram; mover e pular, mirar, disparar, recarregar, morrer e renascer. Conferir o placar em ambos.
- Criar TDM 3v3 com dois humanos na equipe azul e quatro bots completando os lugares; confirmar fogo amigo bloqueado.
- Confirme uma troca antes de atirar. Ataque, tente editar novamente e confira o bloqueio. Após morrer, confirme o kit da próxima vida. Em equipe, teste a saída e a permanência na base, inclusive após atacar. No FFA, confira a perda da proteção ao se deslocar ou disparar.
- Fechar/reabrir temporariamente uma conexão e verificar retorno à mesma sala. Encerrar a partida pelo host e testar o retorno ao lobby.
- Verificar ping/FPS. Se o acesso de outro computador falhar, confirme que todos usam o mesmo host e uma rede permitida; não desative certificados/firewall ou altere políticas corporativas.

## Descoberta de anfitriões no desktop 1.2.0

Em F10 → BUSCAR, o aplicativo lista servidores que responderem à descoberta UDP 3006 em interfaces IPv4 privadas. Selecione um anfitrião e, após confirmação e validação HTTP do servidor, entre em uma sala. O servidor Python responde somente quando iniciado em modo de hospedagem LAN; a porta UDP é opcional e a conexão manual por IP/porta continua funcional se estiver indisponível. Não há descoberta automática de versões antigas, redes públicas ou garantia de travessia de VPN/VLAN. Veja [LAN_DISCOVERY_120.md](../releases/1.2.x/1.2.0-lan-discovery.md).

## Estabilidade de rede — 1.2.1

Clientes lentos não bloqueiam mais o envio aos demais ou a simulação das salas. O servidor mantém filas limitadas, combina snapshots pendentes e encerra conexões que excedam os limites. A reserva de reconexão de 120 segundos permanece. Consulte [NETWORK_STABILITY_121.md](../releases/1.2.x/1.2.1-network-stability.md) para métricas e testes.
