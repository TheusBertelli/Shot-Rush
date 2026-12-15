# Arena Afterglow 1.2.0 — descoberta LAN

Esta é a primeira etapa de Multiplayer Experience. O foco é conectar computadores na mesma rede autorizada sem digitar o IP manualmente. O cliente web permanece 1.1.5, a API conserva `version: 1.0.0` e informa `buildVersion: 1.2.0`, e o protocolo de jogo permanece 1. Não há alterações na simulação, frame pacing, balanceamento ou renderização. A investigação de FPS desbloqueado fica suspensa; recomenda-se usar a apresentação sincronizada previamente disponível.

## Como usar

1. No PC anfitrião, abra F10 e escolha **Hospedar LAN**. Crie sua sala normalmente.
2. No PC convidado, abra F10 e clique em **Buscar** na seção Anfitriões na rede.
3. Selecione o IP e porta do anfitrião conhecido. Confirme a troca de servidor. A validação HTTP precede o encerramento do servidor local.
4. Entre na sala pelo lobby existente. O anfitrião pode escolher FFA/TDM e bots como antes.

A busca dura aproximadamente 1,1 segundo e não ocorre automaticamente durante a partida. É possível repetir ou cancelar. Ela encontra anfitriões, não salas individuais; a lista de salas é obtida depois de conectar ao servidor. O próprio servidor não aparece entre os resultados. A porta TCP de jogo continua preferencialmente 3000, com fallback 3001–3005 no Electron.

## Protocolo de descoberta (independente do WebSocket)

- UDP porta 3006, IPv4, somente em modo de hospedagem (bind 0.0.0.0).
- Consulta ASCII `AFTERGLOW_DISCOVER/1 <nonce>` com nonce aleatório de 24 caracteres hexadecimais.
- Resposta unicast ASCII `AFTERGLOW_HOST/1 <nonce> <porta TCP>`. O cliente usa o IP de origem do datagrama, não um endereço informado na mensagem.
- O aplicativo envia uma consulta por broadcast de interface privada IPv4 distinta (até 16), sem varredura de endereços. Resultados limitados a 32, validados por nonce, formato e porta. O servidor responde apenas a endereços RFC1918 e limita a taxa de respostas a 32 por segundo.
- A descoberta é uma indicação de disponibilidade, não autenticação. Só conecte a anfitriões conhecidos. A validação HTTP existente é repetida antes da troca de servidor. O IPC de descoberta é limitado ao painel local confiável.
- Não há dados pessoais, nomes de jogadores ou telemetria na mensagem; não há serviços externos.

## Limitações e fallback

A rede pode bloquear broadcasts, UDP 3006 ou a conexão TCP de jogo. Em redes corporativas, Wi-Fi com isolamento, VLANs e VPNs, a descoberta pode não retornar resultados. Use o IP e porta exibidos no menu LAN do anfitrião. Nenhuma alteração automática de firewall, Windows ou certificados é feita. Se a porta UDP estiver ocupada ou indisponível, a hospedagem HTTP/WebSocket continua ativa e o diagnóstico é registrado. Versões antigas continuam acessíveis via IP, mas não anunciam a descoberta. Apenas redes privadas RFC1918 são suportadas, conforme a política já existente do cliente Electron.

## Validação local e teste físico pendente

Os testes adicionados verificam destinos privados, deduplicação, nonce, porta, filtragem do próprio servidor, tempo limite, cancelamento, troca de datagramas reais e limite de respostas. O teste DOM simula a resposta IPC e verifica seleção do anfitrião e enquadramento. Isso não substitui testar broadcasts entre dois PCs Windows, conexão TCP, firewall e execução do EXE. O ZIP não inclui Electron/Three.js instalados; o patch preserva as dependências existentes. Compile com os scripts desktop habituais.

Nesta entrega, a regressão local passou com 466/466 JavaScript, 68/68 Python, 9/9 cenários do layout e o verificador desktop. Uma verificação adicional, com Node e Python reais na mesma máquina Linux, confirmou resposta UDP com IP privado e porta TCP alternativa, ausência de resposta no modo local, exclusão do próprio endereço, liberação da descoberta ao encerrar o servidor e conexão HTTP/WebSocket mesmo com a porta UDP 3006 ocupada. Não houve testes de broadcast entre computadores físicos nem compilação Windows.
