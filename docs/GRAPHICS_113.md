# 1.1.3 — Graphics Update

## Diagnóstico do relatório real 1.1.2

Foundry, FFA Solo, 3 bots, Competitive, 1366 × 768, 100%, 357 frames em 5,99 s. FPS médio 60, P95 16,9 ms, CPU P95 3,7 ms, GPU média 8,705 ms, P95 11,238 ms, máximo 14,029 ms (43 amostras); 1% low 33,98 FPS, um frame de 66,6 ms. A GPU é Intel UHD via ANGLE/D3D11, WebGL2 acelerado. O limite escolhido era 240, mas `desktop.unlockedRequested` era false e a tela era de 60 Hz. Não houve teste do modo desbloqueado nessa captura. Não há garantia de 120/144 FPS.

## Uso

1. Atualize a pasta fonte com o patch e recompile o executável. Abra a 1.1.3.
2. Configurações → Gráficos → desmarque **VSync (Electron)**, confirme e reabra. A opção é uma preferência do processo, não do servidor. A interface usa preload isolado e confirmação nativa, inclusive em uma conexão remota; nessa conexão somente o estado de VSync é compartilhado com a página, sem dados locais de hardware. No navegador a opção não pode modificar VSync. O menu nativo Alt → Desempenho continua disponível. Não altera firewall, driver ou sistema.
3. Escolha **Livre** para benchmark ou 120 FPS para reduzir consumo. O relatório `desktop.unlockedRequested` e `desktop.frameSwitches` confirmam a solicitação e presença dos switches de inicialização, não a eficácia do driver/compositor. VSync desligado pode aumentar temperatura e tearing; reative se necessário.
4. **Ajuste automático** detecta GPU por WebGL, RAM e núcleos lógicos (Electron local ou estimativas do navegador), aplica perfil heurístico conservador. Não é benchmark; não altera sensibilidade, som, FOV, limite de FPS ou política VSync. Para Intel UHD com 12 GB e >=4 núcleos lógicos: escala 100%, sombras baixas, superfícies médias, partículas baixas, AA e bloom desligados, resolução adaptativa ligada. O antigo Competitive migra a Personalizado, preservando ajustes salvos.
5. **Bloom** é opcional, desligado por padrão e pelo ajuste automático. Mundo e viewmodel são desenhados em um target; extração de brilho, blur separável em 1/4 da largura/altura, composição aditiva em espaço linear e conversão/tone mapping na saída. Usa HalfFloat se suportado, senão 8 bits; o MSAA do target só é habilitado nos níveis de amostragem suportados pelo formato e depth. Não altera o DOM do HUD, hitboxes, iluminação física, mapas ou gameplay. O custo de GPU e memória precisa ser medido. Desativar libera os targets e materiais.
6. Jogue 60 s no mesmo mapa e com mesma configuração, depois exporte. Compare VSync ligado/desligado e bloom ligado/desligado separadamente, com a mesma escala. A janela da captura continua em HUD. O relatório anterior de 5,99 s é curto demais para avaliar estabilidade de longa duração.

## Validação

As suítes JS/Python e os verificadores de layout cobrem comportamento e configuração; o código-fonte fornecido não contém Three.js nem Electron instalados. Não certificam o visual do bloom em partida real nem o desbloqueio no Windows. Use `preparar_desktop.bat` para instalar recursos locais. Não foi alterado o protocolo LAN 1 nem o identificador de compatibilidade da API 1.0.0.
