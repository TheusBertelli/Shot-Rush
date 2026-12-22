# Multiplayer LAN — Shot Rush 2.1.2

O host escolhe bots em FFA e TDM. Humanos têm prioridade nas vagas e o lobby mostra o total efetivo. FECHAR SALA encerra a sala para todos; SAIR DA SALA preserva a migração de host.

O teclado e o controle usam o mesmo protocolo. O navegador pode restringir a Gamepad API em IP remoto por HTTP. O chat textual usa o teclado.

## Iniciar e jogar
1. Prepare a versão 2.1.2 conforme [INSTALACAO.md](../../INSTALACAO.md). Preserve `public/vendor/three.module.js` e `THREE-LICENSE.txt`.
2. Em um único computador, execute `iniciar_lan.bat`. Abra `http://127.0.0.1:3000/`.
3. Clique em Multiplayer LAN. Escolha apelido, nome da sala, arena, modo, vagas, bots, dificuldade, duração e meta. Crie a sala.
4. Copie o endereço LAN mostrado na tela e envie aos participantes na mesma rede autorizada. Os amigos só precisam de navegador; não iniciam outro servidor.
5. Eles entram pelo mesmo endereço, informam o apelido e clicam Entrar na sala. No TDM, escolhem azul/vermelho (máximo 3 humanos por equipe). O host pode alterar as configurações e todos podem montar o equipamento no lobby.
6. O host inicia a contagem. Ao terminar, clique em **Entrar na arena** para capturar o mouse. Até confirmar, cada pessoa fica protegida e fora da disputa. O relógio e os bots aguardam a primeira entrada. Ao fim, uma contagem de 12 segundos precede a próxima partida. O host pode reiniciar ou voltar ao lobby.

## Regras
- FFA: 2–9 participantes, com bots opcionais conforme vagas configuradas. TDM: até 3v3, com bots opcionais distribuídos para reduzir a diferença entre equipes. Sem fogo amigo.
- A loja (**B**) mantém oito créditos, duas armas e a faca. Em FFA, edite o kit até o primeiro ataque válido de cada vida. Com ambas as vagas ocupadas, o cartão mostra o espaço a substituir. Clique e confirme para sacar a arma escolhida. Para trocar outro espaço, use **Remover** primeiro. A opção respeita os créditos livres e o custo do colete. No TDM, faça isso na faixa da base, até 5 m da linha de nascimento. A troca preserva dano à armadura, vida e munição já gasta. Um disparo ou golpe de faca bloqueia novas compras até a morte. A troca entre armas equipadas permanece livre. Depois de morrer, você pode escolher o kit do próximo retorno.
- Cada vida começa com 100 HP. No TDM, o retorno à base concede cinco segundos de proteção ou até atacar, o que ocorrer primeiro. A proteção no retorno em FFA segue a sala. O servidor controla dano e pontuação. Esc abre o menu e a sala segue ativa.
- Tab: placar com equipe e ping; HUD FFA usa cartões por jogador e TDM usa a faixa azul/vermelha.
- Reconexão: uma queda reserva a vaga por 120 s; o navegador tenta recuperar a sessão automaticamente. O host migra a outro participante conectado. Após expiração, é preciso aguardar o lobby para entrar novamente.
- Não há entrada de novos participantes no meio de uma rodada. A lista de salas mostra quando estão em partida.

## Validação e limitações
`npm test` (Node apenas para desenvolvimento). Com servidor em execução, `python -m unittest discover -s tests -t . -p 'test*.py'`. Os testes usam o Python e o WebSockets fornecido. Cobrem simulações em FFA/TDM, comparação da física Python/JS, combate, permissões e conexões reais de dois clientes WebSocket, incluindo reconexão. A biblioteca Three.js deve estar instalada localmente; o patch reutiliza a instalação existente. A renderização WebGL, o Pointer Lock, o áudio e a fluidez em dois PCs ainda precisam de validação manual. A IA LAN foi portada para Python; seu comportamento pode diferir da IA Solo. A previsão local não prevê dano, munição ou acertos, e não há rewind de hitboxes, colisão rígida entre personagens ou certificação anticheat. Não há benchmark de carga com vários computadores.

## Teste manual recomendado
- Criar FFA com 2 vagas e 0 bots; dois humanos entram; mover e pular, mirar, disparar, recarregar, morrer e renascer. Conferir o placar em ambos.
- Criar TDM 3v3 com dois humanos na equipe azul e quatro bots completando os lugares; confirmar fogo amigo bloqueado.
- Confirme uma troca antes de atirar. Ataque, tente editar novamente e confira o bloqueio. Após morrer, confirme o kit da próxima vida. Em equipe, teste dentro e fora da base e valide o término da proteção por tempo e por ataque.
- Fechar/reabrir temporariamente uma conexão e verificar retorno à mesma sala. Encerrar a partida pelo host e testar o retorno ao lobby.
- Verificar ping/FPS. Se o acesso de outro computador falhar, confirme que todos usam o mesmo host e uma rede permitida; não desative certificados/firewall ou altere políticas corporativas.

## Descoberta de anfitriões no desktop 1.2.0

Em F10 → BUSCAR, o aplicativo lista servidores que responderem à descoberta UDP 3006 em interfaces IPv4 privadas. Selecione um anfitrião e, após confirmação e validação HTTP do servidor, entre em uma sala. O servidor Python responde somente quando iniciado em modo de hospedagem LAN; a porta UDP é opcional e a conexão manual por IP/porta continua funcional se estiver indisponível. Não há descoberta automática de versões antigas, redes públicas ou garantia de travessia de VPN/VLAN. Veja [LAN_DISCOVERY_120.md](../releases/1.2.x/1.2.0-lan-discovery.md).

## Estabilidade de rede — 1.2.1

Clientes lentos não bloqueiam mais o envio aos demais ou a simulação das salas. O servidor mantém filas limitadas, combina snapshots pendentes e encerra conexões que excedam os limites. A reserva de reconexão de 120 segundos permanece. Consulte [NETWORK_STABILITY_121.md](../releases/1.2.x/1.2.1-network-stability.md) para métricas e testes.
