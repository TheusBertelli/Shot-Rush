# Fase 5 — Signal Release Candidate (0.5.0)

## Escopo
Manter o combate e mapas da v0.4.5. Polir HUD, configuração e distribuição local; reduzir trabalho desnecessário de renderização/DOM e tornar mensurável o desempenho. O protocolo de rede permanece 1; servidor e clientes anunciam build 0.5.0. Atualize todos os navegadores para evitar arquivos antigos em cache.

## Mudanças
- Preferências normalizadas e migradas; valores inválidos retornam aos padrões. Configuração compartilhada entre Solo/LAN, com opções de mira dinâmica, fixa e ponto, espessura, abertura fixa, radar grande ou oculto, redução de balanço e transições, tecla C exclusiva e restauração de padrões. A preferência de acessibilidade não muda as regras de combate.
- HUD com barra de proteção e mensagem de cura em separado; foco de teclado visível, configurações responsivas e placar com limitação de altura.
- Radar: renderiza geometria estática uma vez por mapa, desenha somente marcadores a cada 125 ms. Não revela inimigos. Ao trocar/encerrar partida limpa cache e timers de feedback.
- Renderer: somente mudanças de qualidade, resolução adaptativa ou DPR reinicializam o perfil de renderização; alteração de FOV atualiza câmera separadamente. A saída do Solo libera geometrias, materiais e recursos do grupo de combate; o mapa e modelos de primeira pessoa permanecem reutilizáveis.
- LAN: descarta projéteis ausentes do último snapshot, evitando persistência de efeitos antigos; usa tempo de quadro real nas amostras de resolução e desempenho, em vez de dt de simulação limitado. Placar atualiza tabela apenas quando valores mudam.
- Relatório de desempenho: janela móvel até 600 quadros; FPS = 1000 / tempo médio em ms; P95 = percentil 95 do tempo de quadro; slowFrames = porcentagem acima de 33,3334 ms; drawCalls e renderScale correspondem à última amostra. Ignora intervalos maiores que 1s, que podem ser suspensão de aba. Não registra GPU, endereço IP, nome ou token. O relatório descreve o preset atual, não separa amostras antigas por mudança de preset; reinicie a partida antes de comparar.
- Diagnóstico offline em `diagnostico.bat`; verifica Python, biblioteca Three.js e licença, mapas, recursos essenciais e amostras. A presença de Three.js não certifica versão, integridade nem compatibilidade WebGL. Não altera a máquina.

## Roteiro de aceite manual
1. Em um PC, executar diagnóstico; iniciar solo em cada mapa, trocar presets, testar as sete armas, C/Ctrl, mira, radar, proteção, morte, loja e resultado. Sair e iniciar novamente três vezes. Checar se interface e áudio permanecem estáveis.
2. Comparar presets no mesmo mapa, 5 bots, mesma dificuldade, resolução e duração. Deixar rodar ao menos 30 s; abrir configurações e exportar JSON. Anotar FPS e P95. Repetir com resolução adaptativa ligada/desligada. Não comparar partidas diferentes como benchmark controlado.
3. LAN: dois computadores autorizados, mesma versão, FFA sem bots; entrar, disparar, morrer e renascer, sair e reconectar em até 120 s. Repetir com 3v3, loja, coletes e bazuca; conferir pontuação simultânea. Encerrar e voltar ao lobby.
4. Testar controles em janela e tela cheia. C exclusivo evita necessidade de Ctrl. Atalhos do sistema/browser não são todos canceláveis.
5. Verificar o áudio com/sem amostras e a aparência da AK-47, agachamento, morte e explosão.

## Evidência de validação
157 testes JavaScript e 24 testes Python (incluindo servidor real local) aprovados. Sem renderização WebGL completa neste ambiente por ausência do módulo Three.js. Sem benchmark em GPU integrada, teste perceptivo do áudio ou teste físico Windows/LAN. Distribuição é release candidata, não certificação de ausência de bugs.
