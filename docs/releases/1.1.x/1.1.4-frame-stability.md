# 1.1.4 — Frame Stability hotfix

## Motivação

Relatório 1.1.3, Foundry FFA Solo com três bots, escala 100%, Bloom desligado: 1402 frames em 8,52 s, média 165 FPS, 1% low 36,14 FPS, P99 21,1 ms, máximo 55,1 ms, GPU P95 6,17 ms. O usuário relata travamentos severos no modo desbloqueado. A captura curta não comprova a causa de todos os travamentos. A soma dos working sets dos processos Electron subiu de aproximadamente 941 para 1362 MiB em capturas diferentes; não comprova vazamento. A versão 1.1.2 sincronizada estava a 60 FPS.

## Correção

- Em modo desbloqueado nativo, o agendamento espera o próximo deadline via timer antes de solicitar outro rAF, evitando callbacks descartados em alta frequência. O relógio monotônico real é usado nesse modo.
- Teto provisório de 120 FPS em modo desbloqueado, mesmo se o limite selecionado for Livre ou superior a 120. Os demais limites são respeitados. A UI informa o teto e o relatório registra `effectiveFPSLimit`. Não alteramos a preferência VSync gravada; a apresentação sincronizada e o navegador mantêm suas regras anteriores.
- Interpolação de posição e altura na câmera Solo desbloqueada entre estados físicos; mira e recuo usam os ângulos atuais. A interpolação não altera o estado físico, e a troca de objeto no respawn ou a pausa invalidam o histórico. LAN preserva sua previsão existente.
- Frequências físicas e de rede mantidas. Sem novos efeitos nem alterações no Bloom, nos mapas, na loja ou nas regras de combate. Não se atribui a falha comprovadamente à GPU ou ao GC.

## Uso e verificação Windows

1. Aplique o patch sobre o código-fonte 1.1.3, preserve Three.js e node_modules, recompile. Não extraia sobre a pasta do executável instalado.
2. Primeiro VSync ligado e 60 FPS, reabra o aplicativo, Bloom desligado. Jogue no mesmo mapa por 60 segundos. Se continuar travando, registre em relatório separado.
3. Depois VSync desligado, limite de 90 FPS, confirme e reabra. Repita o cenário. Se necessário volte a 60 sincronizado. Teste 120 somente após confirmar estabilidade.
4. Compare tempo de frame, 1% low e memória. O teto de proteção é temporário até validação no Windows.

Os testes de lógica e layout não certificam o desempenho da GPU ou do compositor Windows. Não foram executadas partidas WebGL reais neste ambiente; a instalação fonte não inclui Three.js ou Electron. O limite e a interpolação são intervenções conservadoras, não uma garantia de eliminação dos travamentos.
