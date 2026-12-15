# Precision Input — 0.5.19

Preferências locais: Configurações → Mouse / Controles (menu ou pausa). O valor antigo de `sensitivity` é preservado na migração para `afterglow.settings`; os novos campos têm valores padrão e limites validados. O reset exclusivo não altera áudio, gráficos, FOV, mira visual ou teclas de movimentação.

| Campo | Padrão | Intervalo |
|---|---:|---:|
| Sensibilidade geral | 1,10 | 0,05–3,00 |
| ADS | 0,75× | 0,20–2,00 |
| Luneta | 0,55× | 0,20–2,00 |
| Ajustar por FOV | ligado | sim/não |
| Separar eixos | desligado | sim/não |
| Y relativo a X | 1,00× | 0,50–1,50 |
| Inverter Y | desligado | sim/não |
| Raw Input | ligado | sim/não |
| Suavização | 0% | 0–100% |

`mouse-look.js` é compartilhado pelos dois clientes. O ganho original sem zoom (0,0017 rad por unidade de movimento × sensibilidade) é preservado. ADS e luneta usam fatores independentes apenas quando a arma pode mirar, e opcionalmente `tan(FOV_renderizado/2)/tan(FOV_base/2)`. A escala de FOV acompanha a transição de zoom; a faca, recarga e saque não ativam o multiplicador ADS. O cliente LAN continua enviando ângulos de câmera, não preferências de mouse; nenhuma regra autoritativa foi alterada.

A entrada acumula deslocamentos por evento. Com suavização zero, o deslocamento é consumido integralmente no próximo frame, sem filtro temporal adicional. A suavização opcional distribui o deslocamento restante exponencialmente no tempo (constante de 4 a 80 ms, dependente do ajuste); portanto introduz atraso intencional. O primeiro evento não nulo recebido até 80 ms após a captura, caso seu módulo exceda 900 unidades, é descartado como provável salto de cursor. Movimentos posteriores não são limitados por velocidade; entradas não finitas são rejeitadas. Trata-se de uma heurística, não uma detecção perfeita de movimentos físicos. Limpeza de estado em pausa, perda de foco, chat e respawn descarta deslocamentos pendentes.

Raw Input solicita `requestPointerLock({unadjustedMovement:true})`, com fallback para a captura normal caso a opção falhe. A opção entra em vigor na próxima captura; suporte real depende de navegador, sistema e políticas. A captura normal pode manter aceleração do sistema. Os campos de valor aceitam ponto ou vírgula e confirmam/clampam ao sair; sliders sincronizam em tempo real.

Validação: `node --test tests/*.test.js` (370 testes), `python -m unittest discover -s tests -p 'test_*.py'` com servidor local (51 testes). Interface isolada em Chromium; Three.js não está no ZIP, portanto a validação do movimento real em WebGL e de dispositivos físicos é pendente. Não há novas dependências de execução, nem alterações de áudio, mapas, armas ou protocolo LAN.
