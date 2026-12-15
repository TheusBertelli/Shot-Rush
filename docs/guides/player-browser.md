# Arena Afterglow — Player Edition (navegador)

Motor 1.6.2-hotfix.1a · Structural & Codebase Evolution — etapa 6 · protocolo LAN 1.

Este ZIP é a edição para jogadores por navegador, não um executável Electron. Inclui o servidor Python, Three.js local, os 193 WAVs oficiais e as arenas. Não inclui ferramentas de desenvolvimento, laboratórios, backups ou runtime Python. Não requer npm ou pip para jogar.

## Como jogar no Windows

1. Extraia o ZIP em uma pasta nova e gravável. O host precisa de Python 3.10 ou superior já instalado e de navegador com WebGL, Web Audio e Pointer Lock.
2. Execute `diagnostico.bat`. Se Three.js estiver ausente, restaure o arquivo e licença do pacote original; `instalar.bat` é uma alternativa que pode exigir acesso autorizado à internet.
3. Execute `iniciar.bat` e abra `http://127.0.0.1:3000/` no navegador. Mantenha o terminal aberto. Selecione Solo ou Treino.
4. Para jogar em rede local autorizada, execute `iniciar_lan.bat` no host e compartilhe o endereço LAN exibido. Os amigos precisam apenas de navegador. Crie a sala no menu Multiplayer LAN.
5. Feche o servidor ao terminar. Não execute os HTMLs diretamente nem altere firewall, TLS ou políticas do Windows.

Linux/macOS: na raiz, `python3 -B -m server.app` (local) ou `HOST=0.0.0.0 python3 -B -m server.app` (LAN autorizada). Diagnóstico: `python3 -B tools/maintenance/check_install.py`.

## O que foi preservado

Os modos, regras, mapas, banco oficial de áudio e protocolo LAN permanecem os da base reorganizada. Laboratórios e scripts de compilação ficam na Developer Edition. Os EXEs Windows devem ser gerados separadamente a partir dela. O manifesto `SHA256SUMS.txt` registra os hashes de todos os demais arquivos deste ZIP.

O banner de eliminações ainda tem uma correção funcional pendente. A compilação e a validação em partidas reais no Windows são etapas de verificação distintas dos testes automatizados.
