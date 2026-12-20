# Arena Afterglow — Player Edition (navegador)

Motor 1.6.2-hotfix.1q · Abates no FFA, rosto, AWP e caixas · protocolo LAN 1.

Este ZIP é a edição para jogadores por navegador, não um executável Electron. Inclui o servidor Python, Three.js local, os 193 WAVs do banco principal, três músicas de placar e as arenas. Não inclui ferramentas de desenvolvimento, laboratórios, backups ou runtime Python. Não requer npm ou pip para jogar.

Os operadores em terceira pessoa (1f) e os braços, punhos e luvas em primeira pessoa (1g) seguem a identidade Vanguarda em Solo, Treino e LAN. Os nove equipamentos da câmera local foram remodelados na 1h. A 1i remodela os nove itens vistos nas mãos dos bots e demais jogadores. A 1j diferencia os materiais dos personagens e do equipamento nas duas perspectivas. A 1k ajusta as animações durante o movimento, a recarga e a queda conforme o tempo de respawn. A 1l redesenha as arenas, reposiciona os alvos e ajusta o deslocamento. A 1m ajusta as coberturas e as animações, diferencia os impactos e traz padrões de spray para as três armas automáticas. A 1n suaviza a caminhada, fecha as junções das colunas e permite recuperar parte do recuo entre rajadas. A 1o ajusta o detalhe dos modelos em terceira pessoa à resolução e à ampliação da mira. Use a mesma versão em todos os computadores da sala. O comparador de modelos está na edição Developer.

Em **Configurações → Controles → Configurar teclas**, escolha uma ação e pressione a tecla desejada ou clique de novo no mesmo botão com o mouse. Se o atalho já tiver uma função, as duas ações trocam de tecla. Esc cancela a escolha.

No todos contra todos, o número abaixo do retrato mostra os abates. Segure a tecla do placar (Tab por padrão) para consultar os nomes. No mata-mata em equipe, a faixa conserva os nomes e os dois totais.

## Como jogar no Windows

1. Extraia o ZIP em uma pasta nova e gravável. O host precisa de Python 3.10 ou superior já instalado e de navegador com WebGL, Web Audio e Pointer Lock.
2. Execute `diagnostico.bat`. Se Three.js estiver ausente, restaure o arquivo e licença do pacote original; `instalar.bat` é uma alternativa que pode exigir acesso autorizado à internet.
3. Execute `iniciar.bat` e abra `http://127.0.0.1:3000/` no navegador. Mantenha o terminal aberto. Selecione Solo ou Treino.
4. Para jogar em rede local autorizada, execute `iniciar_lan.bat` no host e compartilhe o endereço LAN exibido. Os amigos precisam apenas de navegador. Crie a sala no menu Multiplayer LAN.
5. Feche o servidor ao terminar. Não execute os HTMLs diretamente nem altere firewall, TLS ou políticas do Windows.

Linux/macOS: na raiz, `python3 -B -m server.app` (local) ou `HOST=0.0.0.0 python3 -B -m server.app` (LAN autorizada). Diagnóstico: `python3 -B tools/maintenance/check_install.py`.

## O que foi preservado

Os modos, regras, mapas, banco oficial de áudio e protocolo LAN permanecem os da base reorganizada. Laboratórios e scripts de compilação ficam na Developer Edition. Os EXEs Windows devem ser gerados separadamente a partir dela. O manifesto `SHA256SUMS.txt` registra os hashes de todos os demais arquivos deste ZIP.

O banner acompanha os abates na mesma vida. As medalhas aparecem abaixo do nome do adversário. A partir do sexto abate, a caveira mantém o nível dourado e o título continua contando.
