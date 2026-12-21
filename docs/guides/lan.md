# Multiplayer LAN — Shot Rush 2.0.0

O host escolhe bots em FFA e TDM. Humanos têm prioridade nas vagas e o lobby mostra o total efetivo. FECHAR SALA encerra a sala para todos; SAIR DA SALA preserva a migração de host.

O teclado e o controle usam o mesmo protocolo. O navegador pode restringir a Gamepad API em IP remoto por HTTP. O chat textual usa o teclado.

## Iniciar e jogar
1. Prepare a versão 2.0.0 conforme [INSTALACAO.md](../../INSTALACAO.md). Preserve `public/vendor/three.module.js` e `THREE-LICENSE.txt`.
2. Em um único computador, execute `iniciar_lan.bat`. Abra `http://127.0.0.1:3000/`.
3. Clique em Multiplayer LAN. Escolha apelido, nome da sala, arena, modo, vagas, bots, dificuldade, duração e meta. Crie a sala.
4. Copie o endereço LAN mostrado na tela e envie aos participantes na mesma rede autorizada. Os amigos só precisam de navegador; não iniciam outro servidor.
5. Eles entram pelo mesmo endereço, informam o apelido e clicam Entrar na sala. No TDM, escolhem azul/vermelho (máximo 3 humanos por equipe). O host pode alterar as configurações e todos podem montar o equipamento no lobby.
6. O host inicia. Cada navegador clica Continuar para capturar o mouse. No fim, há uma contagem de 12 segundos para outra partida, ou o host pode reiniciar imediatamente ou voltar ao lobby. Por exigência do navegador, clique Continuar novamente para recapturar o mouse.

## Regras
- FFA: 2–9 participantes, com bots opcionais conforme vagas configuradas. TDM: até 3v3, com bots opcionais distribuídos para reduzir a diferença entre equipes. Sem fogo amigo.
- Loja: oito créditos, duas armas + faca. B abre a loja; confirmação em jogo vale no próximo respawn, evitando repor munição ou trocar equipamento instantaneamente. Esc abre menu, mas não pausa a sala.
- Vida inicial de 100. O tempo de reaparecimento e a proteção seguem a configuração da sala. Pontuação e dano pertencem ao servidor. Todos veem as mesmas eliminações.
- Tab: placar com equipe e ping; HUD FFA usa cartões por jogador e TDM usa a faixa azul/vermelha.
- Reconexão: uma queda reserva a vaga por 120 s; o navegador tenta recuperar a sessão automaticamente. O host migra a outro participante conectado. Após expiração, é preciso aguardar o lobby para entrar novamente.
- Não há entrada de novos participantes no meio de uma rodada. A lista de salas mostra quando estão em partida.

## Validação e limitações
`npm test` (Node apenas para desenvolvimento). Com servidor em execução, `python -m unittest discover -s tests -t . -p 'test*.py'`. Os testes usam o Python e o WebSockets fornecido. Cobrem simulações em FFA/TDM, comparação da física Python/JS, combate, permissões e conexões reais de dois clientes WebSocket, incluindo reconexão. A biblioteca Three.js deve estar instalada localmente; o patch reutiliza a instalação existente. A renderização WebGL, o Pointer Lock, o áudio e a fluidez em dois PCs ainda precisam de validação manual. A IA LAN foi portada para Python; seu comportamento pode diferir da IA Solo. A previsão local não prevê dano, munição ou acertos, e não há rewind de hitboxes, colisão rígida entre personagens ou certificação anticheat. Não há benchmark de carga com vários computadores.

## Teste manual recomendado
- Criar FFA com 2 vagas e 0 bots; dois humanos entram; mover e pular, mirar, disparar, recarregar, morrer e renascer. Conferir o placar em ambos.
- Criar TDM 3v3 com dois humanos na equipe azul e quatro bots completando os lugares; confirmar fogo amigo bloqueado.
- Abrir B e Esc em um cliente e observar que a partida continua no outro. Verificar aplicação de equipamento no respawn.
- Fechar/reabrir temporariamente uma conexão e verificar retorno à mesma sala. Encerrar a partida pelo host e testar o retorno ao lobby.
- Verificar ping/FPS. Se o acesso de outro computador falhar, confirme que todos usam o mesmo host e uma rede permitida; não desative certificados/firewall ou altere políticas corporativas.

## Descoberta de anfitriões no desktop 1.2.0

Em F10 → BUSCAR, o aplicativo lista servidores que responderem à descoberta UDP 3006 em interfaces IPv4 privadas. Selecione um anfitrião e, após confirmação e validação HTTP do servidor, entre em uma sala. O servidor Python responde somente quando iniciado em modo de hospedagem LAN; a porta UDP é opcional e a conexão manual por IP/porta continua funcional se estiver indisponível. Não há descoberta automática de versões antigas, redes públicas ou garantia de travessia de VPN/VLAN. Veja [LAN_DISCOVERY_120.md](../releases/1.2.x/1.2.0-lan-discovery.md).

## Estabilidade de rede — 1.2.1

Clientes lentos não bloqueiam mais o envio aos demais ou a simulação das salas. O servidor mantém filas limitadas, combina snapshots pendentes e encerra conexões que excedam os limites. A reserva de reconexão de 120 segundos permanece. Consulte [NETWORK_STABILITY_121.md](../releases/1.2.x/1.2.1-network-stability.md) para métricas e testes.
