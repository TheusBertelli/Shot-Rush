# Arena Afterglow 1.4.0 — AI Foundation

Base: 1.3.15 Bloom Architecture Overhaul. O escopo foi autorizado pelo autor. Regras lidas: AGENTS.md e perfis Tactical AI, Physics/LAN, QA, Animation e Audio. A especialização existente `.agents/ai-tactical-architect.md` foi atualizada, evitando dois perfis concorrentes para o mesmo sistema.

## Auditoria e arquitetura

Na 1.3.15, o Solo já possuía FSM PATROL/INVESTIGATE/COVER/ENGAGE, navegação A*, consultas de visibilidade otimizadas e orçamento de avaliações; entretanto copiava as coordenadas do agressor quando recebia dano. Sua seleção permitia alvos anteriores fora do cone. A implementação LAN buscava em 360 graus, consultava a posição viva do alvo e atribuía ângulos diretamente. A audição Solo tinha raio fixo de 24 m para disparos; o LAN não tinha audição equivalente. A física, a balística e a renderização não foram redesenhadas.

- `server/data/ai-foundation.json`: parâmetros únicos, com cópia JS gerada por `node tools/generate-ai-config.mjs`.
- `public/js/entities/ai-foundation.js` e `server/ai_foundation.py`: política de utilidade equivalente. `ENGAGE`, `COVER`, `RETREAT`, `RELOAD`, `INVESTIGATE`, `SEARCH`, `PATROL`. Pesos usam vida, armadura, munição, reserva, recarga, ameaças observadas, memória e estado. Histerese: 450 ms, margem 12 pontos; emergência pode interromper a ação.
- `bot-ai.js` e `server/match.py`: executores integrados à simulação real. Visão por distância, cone e oclusão, duas avaliações consecutivas para adquirir um alvo novo, tempo de reação existente. Ao ver o inimigo, guarda uma observação, não acompanha coordenadas ocultas continuamente. Confirma linha de visão ao tentar disparar. A mira LAN passa a girar progressivamente; a reformulação completa de mira/combate está reservada para 1.4.2.
- Memória visual linear: 3,5/5/6,5/8 s para fácil/normal/difícil/especialista. A memória sonora dura 72% desse intervalo. Busca na região conhecida, expiração e retorno à patrulha. Dano força reavaliação, sem transmitir coordenadas ao cérebro. O campo legado `lastThreat` permanece no arsenal para compatibilidade; o bot o descarta.
- Audição via eventos da simulação (não análise de WAV, não volume do usuário): tiro 29 m, lançamento 33 m, explosão 38 m, passo 12 m, agachado 5 m, aterrissagem 15 m, recarga 7 m, faca 3 m, multiplicados pelo nível, força do evento e oclusão (48% do alcance). A informação horizontal é quantizada em regiões de 3 m. Eventos de caminhada silenciosa não são gerados pelo sistema existente. Ignora fonte aliada e o próprio bot; não substitui observação visual vigente. Trata-se de aproximação, não acústica física.
- Orçamento: visão nominal 10 Hz, decisões nominalmente 5 Hz (com escalonamento), uma avaliação pesada de cada tipo por passo físico Solo; LAN até três scans e duas decisões por tick. Repetições de rotas de cobertura/busca/investigação sujeitas a espera de 750 ms, exceto transição de estado. Contagem de ameaças confirmadas limitada a três. Não se garante zero alocações em todo o motor; buffers de pontuação/observação são reutilizados, e A* ainda aloca.
- Os dois executores usam a mesma política e configuração, mas conservam diferenças de navegação, mira e escolha de equipamento. Não se afirma identidade de trajetórias, nem que já há personalidades, flanqueamento coordenado ou adaptação ao jogador. A escala de dano dos bots por dificuldade pré-existente permanece (não foi criado novo buff); será tratada na 1.4.4.

## Laboratório

Execute `iniciar.bat`; abra `http://127.0.0.1:3000/ai-preview.html` (porta efetiva do servidor). Ferramenta em Canvas 2D com o `BotSquad` real, mapa, seleção de dificuldade e bot, visão, rotas, memória, estado, pontuação, tempo médio de CPU por tick, pausa, avanço de 0,1 s, clique para posicionar alvo e injeção de passo/disparo. A simulação usa alvo de teste que recupera vida automaticamente. Não é um visualizador de partidas LAN reais. O empacotamento inclui a página, módulos e configuração; a compilação Windows continua pendente.

## Benchmark CPU

`node tools/benchmark-ai-140.mjs /caminho/para/1.3.15/arena-afterglow`: Metro, FFA, oito bots, quatro rodadas alternadas medidas de 2.400 ticks depois do aquecimento; Node 22.16 Linux. Dados brutos: `docs/ai-benchmark-140.json`. Medianas 344,21 ms (1.3.15) e 337,46 ms (1.4.0), diferença -1,96%. Uma primeira variante teve aumento de 24%, que motivou limitar replanejamentos e filtrar candidatos por cone antes da ordenação. A quantidade de disparos/eliminações varia entre versões; não se trata de carga idêntica nem de medição de frametime/FPS Windows. Sem garantia de ganho estatístico ou de zero regressão de desempenho em GPU/Windows.

## Teste manual

1. Use a 1.4.0 em todos os PCs, preserve vendor/Three.js da instalação anterior. Comece pelo laboratório e observe a memória expirar depois de esconder o alvo.
2. Em Solo, use FFA e TDM; compare os quatro níveis, passe por trás de um obstáculo, caminhe silenciosamente, corra e dispare; observe aquisição/reação, investigação e recuo. Teste respawn e trocas de armas.
3. No LAN, compare duas máquinas na mesma rede e confira que a decisão é do servidor. Nenhum campo foi acrescentado ao protocolo de snapshots.
4. Capture 60 s de Metro FFA com 8 bots, Bloom Leve, mesmas configurações gráficas da versão anterior. Compare CPU/GPU P95, 1% low, frametime, não apenas média FPS.
5. A aprovação comportamental humana, WebGL real, Electron Windows e rede entre PCs permanecem pendentes. Próxima versão planejada: 1.4.1 (navegação tática), mediante aprovação.

## Resultados de QA desta entrega

- `npm test` (equivalente a `node --test tests/*.test.js`): 582/582 sobre a implementação final. Depois foi incluído mais um teste de integração de aquisição/perda de alvo; `node --test tests/ai-foundation-140.test.js` resultou 12/12, total de 583 casos distintos cobertos (sem somar testes repetidos).
- `PORT=31847 python -B -m unittest discover -s tests -v`: 85/86 na execução final; a falha era leitura de texto sem encoding explícito no novo validador de laboratório, não na simulação. Corrigida e reexecutada a suíte de instalação/UTF-8 (2/2). Mais um teste de integração de IA foi incluído e o arquivo específico passou 4/4. Assim, 87 casos distintos cobertos e aprovados por execução geral + reexecuções focadas, não uma execução monolítica final de 87 casos. A execução geral anterior à última otimização foi 86/86.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9. `check-desktop-layout.py`: aprovado (splash, painel, controles/IPC simulado e seis casos de barra lateral). `check-ai-preview.py`: página isolada com módulos reais e fetch de mapas simulado, pausa, passo de simulação, evento sonoro e 7 utilidades; sem erros JS. A navegação HTTP real do Chromium foi bloqueada pelo ambiente; via curl a página respondeu HTTP 200.
- `python tools/check_install.py`: mapas, 193 WAVs e recursos da IA presentes; Three.js e sua licença ausentes, portanto diagnóstico não passa integralmente. `node --check desktop/verify-package.mjs`: sintaxe aprovada; pacote Windows não construído.
- As cinco falhas iniciais de JS eram referências antigas a 1.3.15 nos testes de cache. Foram atualizadas e a suíte geral posterior passou.
