# Arena Afterglow 1.6.2-hotfix.1 — FFA Evolution

Base: 1.6.2 (Game Modes Foundation). Segunda etapa de Game Modes Evolution.

## Implementação

- Estado por participante, isolado por partida, em `public/js/entities/ffa-performance.js` e `server/ffa_performance.py`. Pontos de desempenho: 100 por eliminação, 50 por assistência, 25 extras ao interromper adversário com sequência de pelo menos cinco. Autoeliminação não pontua. Assistência: pelo menos 20 de dano efetivo (vida + armadura) acumulado segundo o registro existente da vítima, com último acerto em até oito segundos; não inclui o finalizador. A assistência é concedida uma vez por vítima eliminada a cada colaborador elegível.
- Rivalidade: terceira eliminação contra o mesmo adversário sem sofrer eliminação dele; o contador é interrompido quando a vítima elimina seu rival. Vingança: eliminação do responsável pela última morte. Interrupção: terminar sequência de três ou mais do adversário. Liderança isolada por eliminações, com pelo menos um abate; recuperação da metade inferior para a superior do ranking por abates. As notificações não revelam posições nem alteram atributos.
- Marcos de sequência sem morrer: 3, 5, 7, 10, 15. Estado independente das confirmações antigas; eliminações póstumas contam pontos, mas não iniciam uma sequência enquanto o jogador está morto. Estado e melhor sequência são preservados ao renascer e resetados na próxima partida.
- Notificações locais no HUD, com animação breve e respeito ao movimento reduzido. Os cinco marcos usam perfis de reprodução distintos de cinco amostras de confirmação já existentes, em volume reduzido, sem substituir os WAVs oficiais. Sem novos arquivos de áudio. Sons agendados permanecem no sistema de cancelamento de confirmações existente.
- Placar TAB e tabela final do FFA: assistências, pontos de desempenho e melhor sequência; contexto TAB indica distância para o líder. Colunas extras são ocultadas no TDM. Dano/precisão, redesign geral da tela de resultados e MVP ficam para a etapa Match Experience. As condições de vitória, desempate e prorrogação continuam as da 1.6.2; os pontos não são um novo critério de vitória.
- LAN: cálculo autoritativo, somente resumo de estatísticas (pontos, sequência atual e melhor) no snapshot; eventos confirmados carregam os identificadores das medalhas. Feedback local filtrado pela geração de renascimento. O protocolo permanece 1. Todos os participantes devem atualizar juntos.
- Solo: integra ao registro de dano existente; bots participam da pontuação. Treino e TDM não recebem os novos estados. Nenhuma alteração de dano, economia, recuperação, mapas, FPS ou algoritmos de IA.

## Validação realizada

- JavaScript: primeira suíte integral 753/754; a falha era a expectativa de cache de áudio da versão anterior. Após ajuste de versionamento e polimento da medalha (incluindo uma correção de compatibilidade com o DOM simulado), os 31 testes focados finais passaram; a suíte integral não foi repetida depois disso.
- Python: 120/120, suíte completa com servidor local na porta 39163.
- Novos testes: 7 JS e 4 Python, aprovados. Cobrem sequência/rivalidade, assistência, expiração, autoeliminação, liderança, recuperação, estado pós-morte, snapshot, isolamento do TDM e perfil sonoro. Os dois lados foram testados com cenários equivalentes; não é um benchmark de latência.
- Chromium: 9/9 casos do menu; desktop em DOM aprovado. Novo validador de HUD em `tools/check-ffa-hud.py`: 6/6, usando renderizadores de tabela reais com dados simulados, três resoluções em Solo/LAN, mudança FFA/TDM, notificação e solicitação de cue.
- Sem teste de partida WebGL real, audição humana, Electron no Windows, benchmark Intel UHD ou rede física nesta entrega. As assinaturas sonoras reaproveitam o banco anterior e precisam de avaliação em jogo. Nenhum teste automatizado garante equilíbrio ou ritmo competitivo.

Commit: `feat(ffa): add match-local rivalries, assists and performance scoring`

## Integridade

- Arquivos protegidos comparados: 253/253, incluindo 193 WAVs.
- Arquivos originais intactos: 757. Nenhuma exclusão.
