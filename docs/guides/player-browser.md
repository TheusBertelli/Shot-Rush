# Shot Rush 2.0.0 para navegador

**Estagiario da Silva** · Solo, Treino e Multiplayer LAN

1. Extraia o ZIP em uma pasta nova e gravável. O anfitrião precisa de Python 3.10 ou superior e de navegador com WebGL e Web Audio.
2. No Windows execute `diagnostico.bat`. O banco oficial contém 193 amostras e o placar tem três músicas adicionais. O arquivo `SHA256SUMS.txt` registra a integridade dos arquivos.
3. Para uso local, abra `iniciar.bat` e acesse [o jogo](http://127.0.0.1:3000/). Mantenha o terminal aberto durante a partida.
4. Para jogar em rede autorizada, abra apenas `iniciar_lan.bat` no anfitrião. Compartilhe o endereço LAN exibido com os participantes. Apenas o anfitrião precisa executar o servidor.
5. No Linux ou macOS, use `python3 -B -m server.app` para jogar localmente ou `HOST=0.0.0.0 python3 -B -m server.app` para hospedar na LAN autorizada.

## Comandos

WASD move, o mouse gira e mira. Espaço pula, C agacha, Shift alterna o ritmo, R recarrega, F inspeciona, B abre a loja e Tab exibe o placar. Esc pausa. F3 abre opções do treino. Configure as teclas em **Configurações → Controles**.

Conecte o controle e pressione um botão com a página em foco. Abra **Gamepad** na mesma aba para remapear botões, ajustar zona morta e sensibilidade ou inverter o eixo vertical. O navegador deve expor o controle com mapeamento padrão. A API pode ficar indisponível em endereço IP remoto por HTTP. O modo local em 127.0.0.1 permite testar a conexão.

Feche o servidor ao terminar. Não abra os HTMLs como arquivos locais. Preserve as políticas de segurança da sua rede.
