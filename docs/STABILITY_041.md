# 0.4.1 — Signal / estabilidade LAN

## Colisão
Cliente e servidor usam a mesma área de apoio de rampas, com o ponto mais alto sob o raio de colisão. Isso impede que o personagem seja aceito lateralmente numa posição sem apoio. O limite horizontal inclui o raio do jogador. Estados inválidos são corrigidos: pequenos erros podem ser ajustados verticalmente; se não houver correção local segura, um spawn válido é escolhido, sem alterar vida, pontuação ou equipamento. Quedas normais de plataformas continuam funcionando. A margem conservadora de apoio pode manter os pés ligeiramente acima da rampa (até cerca de 9 cm nos mapas atuais).

## Reconexão
A vaga fica reservada por 120 segundos após a desconexão detectada. O token privado da sessão pode substituir uma conexão antiga ainda ativa; a conexão anterior é fechada e não pode enviar comandos para o jogador reassumido. O cliente descarta comandos pendentes e sincroniza a sequência com o ACK do servidor, limpa o buffer de interpolação e reconstrói o estado recebido. O botão Tentar reconectar não apaga o token. Se o servidor for encerrado ou a vaga expirar, o token não recupera a sala. Após uma queda real, o participante retorna pelo respawn; a pontuação permanece.

## Controles
Na v0.4.1, C era o único atalho de agachar. A v0.4.2 restaura Ctrl esquerdo/direito e mantém C; WASD funciona com Ctrl pressionado, e a previsão LAN usa o mesmo estado de entrada. Atalhos bloqueados com Ctrl não limpam as teclas de movimento. Enquanto o mouse estiver capturado, teclas de jogo e atalhos canceláveis são tratados no evento de captura. Escape continua liberando o mouse. Fora da partida, digitação, navegação e atalhos do navegador continuam normais. Alt+Tab, Ctrl+W e outros atalhos reservados ao navegador/SO não podem ser garantidamente bloqueados por uma página web.

## Interface
Identidade Signal: grafite, aço azulado e âmbar, marca original, menu de operações com Solo e LAN separados, navegação de arsenal/configurações/controles e central LAN com abas Encontrar sala/Criar sala. Preserva HUD e cores de equipe/participantes, loja, regras de partida e modo Solo. Nenhum asset ou dependência externa foi acrescentado.

## Validação
135 testes JS + 15 Python, incluindo 36.000 passos de simulação aleatória (12.000 por arena), bordas das quatro rampas, recuperação de estado, comandos de teclado, 13 casos de paridade Python/JS e conexões reais WebSocket. Menu testado isoladamente no Chromium com HTML/CSS e módulo de navegação reais; acesso HTTP do navegador bloqueado por política do ambiente, sem execução WebGL ou teste de duas abas renderizadas. Teste manual recomendado: caminhar e pular nas laterais de cada rampa, desconectar/reconectar durante partida, testar C+W, B, Tab e Esc, alternar Solo/LAN e criar/entrar em salas.
