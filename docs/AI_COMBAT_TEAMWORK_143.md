# 1.4.3 — Humanized Combat & Teamwork

Entrega combinada de 1.4.2 e 1.4.3 sobre 1.4.1. A versão intermediária não precisa ser instalada.

## Auditoria e implementação
- Solo: erro de mira por disparo e janelas de rajada antigas; LAN: erro acumulado nos ângulos de mira e temporização diferente. Agora a política de combate compartilhada separa alinhamento, estabilização, rajada, pausa e recuo transitório; o contador avança apenas com disparos reais. Os executores mantêm suas integrações próprias.
- Perfis para as nove armas e seis personalidades, definidos em `server/data/ai-foundation.json`, regenerado por `node tools/generate-ai-config.mjs`. Política em `ai-combat.js` e `ai_combat.py`. A reação e a dispersão existentes continuam; a frenagem utiliza comandos da física. Nenhuma alteração nas regras de armas/vida, hitboxes ou dano existente por dificuldade. Helios entra na rotação de kits após respawn, dentro do orçamento de 8 créditos.
- TDM: relatos de contato visual confirmado em regiões de 3 m, alcance 24 m, intervalo 650 ms, memória 2,4 s. Sem referências vivas ao inimigo, sem retransmitir relatos ou compartilhar com adversários. Destinos de investigação dependem da personalidade; o planejador 1.4.1 valida rotas. Pontuações de cobertura e combate variam por papel, sem mudar prioridades emergenciais. Distribuição de alvos visíveis e verificação da linha de tiro pretendida por aliado também no servidor. A verificação não prevê toda a dispersão nem trajetórias futuras; regras de dano amigável permanecem intactas.
- Não há formação de esquadrão completa, aprendizado de máquina ou adaptação avançada ao jogador; perfil adaptativo é neutro nesta entrega. Não há garantia de trajetórias idênticas JS/Python. FFA não usa rádio. A evolução das dificuldades continua reservada à 1.4.4.
- Laboratório: `http://127.0.0.1:3000/ai-preview.html`, modo FFA/TDM, personalidade, arma, fase, tiros restantes e relatos de equipe. Simulação real do motor local em Canvas 2D, não WebGL.

## Validação
- `npm test`: 598/598, antes de acrescentar os dois últimos testes; `node --test tests/ai-combat-143.test.js`: 9/9 no arquivo final, incluindo esses dois novos testes. Total de casos JS distintos cobertos: 600. Não foi feita outra execução monolítica depois das adições exclusivamente de testes.
- `PORT=3023 python -B -m unittest discover -s tests -v`: 96/96, incluindo WebSocket com servidor local e simulações FFA/TDM dos nove mapas.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9; `check-desktop-layout.py`: aprovado; `check-ai-preview.py`: aprovado no FFA e no TDM (módulos reais, mapa local, Chromium isolado).
- `python tools/check_install.py`: 193 WAVs e arquivos essenciais presentes; Three.js e sua licença ausentes neste ambiente.
- Benchmark `node tools/benchmark-ai-143.mjs /caminho/1.4.1`: Node 22.16, Metro FFA oito bots, 2400 passos por amostra, duas baterias com quatro rodadas medidas cada. Primeira mediana: 422,57 → 464,27 ms (+9,87%); segunda: 332,93 → 294,95 ms (−11,41%). Mediana agregada das oito amostras: 357,65 → 350,45 ms (−2,01%). Variação alta, quantidade de disparos e trajetórias diferentes; não prova ganho nem ausência de regressão na Intel UHD. Dados brutos: `docs/ai-benchmark-143.json`.

## Validação prática pendente
Comparar confrontos de todas as armas e dificuldades, recuperação entre rajadas, movimentação, bots aliados nos corredores e cobertura em TDM. Verificar rádio e papéis no laboratório; confirmar que inimigos ocultos não recebem mira automática. Capturar 60 s em Metro FFA oito bots nas duas versões, com as mesmas opções gráficas e Bloom leve; repetir no TDM. Testar Electron Windows e dois computadores LAN. Não houve compilação Windows nem benchmark WebGL neste ambiente.

## Instalação
Aplicar PATCH na raiz de 1.4.1 Tactical Navigation, mantendo dependências e `public/vendor`; ou usar ZIP completo. Sem remoções. Protocolo 1, física 120 Hz, servidor 30 Hz, políticas de FPS/VSync, renderer e áudio preservados.
