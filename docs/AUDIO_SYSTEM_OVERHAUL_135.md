# Arena Afterglow 1.3.5 — Audio System Overhaul

## Auditoria
A v1.3.4 já tinha um AudioContext persistente, barramentos armas/mundo/vocais/UI/música, compressor, convolução, filtros por distância, limite de vozes e decodificação concorrente. `generate_tactical_audio_134.py` usava contatos curtos, ondas e ruído filtrado com envelopes exponenciais e exportava os dois canais idênticos; os tiros anteriores já tinham síntese modal e reflexão convolucional, mas durações menores e exportação a 44,1 kHz. O tamanho por si só não mede realismo. As lacunas concretas eram HRTF ausente (equalpower), ausência de oclusão geométrica e feedback compartilhando o bus UI. Não há comprovação auditiva de causa única.

## Motor
- `audio.js` mantém o contexto e o cache de buffers persistentes, compressor (-3 dB, ratio 16:1, ataque 1 ms, release 120 ms), headroom de saída e limites existentes (30 vozes espaciais, 40 locais ou 44 prioritárias; seis vozes por grupo UI/feedback). Nós são desconectados no fim da reprodução.
- Buses: armas, mundo, vocais, movimento, feedback, UI/resultado, música. Os novos buses de movimento e feedback não passam pelo ducking de armas/mundo; sliders antigos continuam válidos (feedback segue volume UI como antes). Explosão próxima aplica ducking temporário. HRTF com inverse distance, low-pass e ganho de oclusão .58 / teto 1700 Hz. `acoustics.js` faz uma consulta por evento ao longo do segmento usando candidatos do índice estático e interseção AABB. Apenas blocos estáticos; não simula difração, rampas ou paredes móveis. Rocket loops não recalculam oclusão por frame. Reverb de 680 ms compartilhado com retorno dependente do mapa. A distância/ganho não alteram gameplay.
- Carregamento em 3 workers e um de música, com pausa de event loop entre decodes; prioridade UI/feedback e disparos. Fallback PCM16 mono/estéreo em diversas taxas e Float32 legado mantido. Sem promessa de latência zero. Variações aleatórias sem repetição imediata e pitch ±3% (exceto cues tonais), round robin por ator nos passos. Kill streak recebido da autoridade existente, sem alterar `server/match.py` ou `rules.json`.

## Produção sonora
`tools/generate_audio_135.py` reutiliza a base modal/mecânica original e a expande, com novas sementes, perfis de disparo mais longos, contatos mecânicos e convolução; `audio_overhaul_135.py` redesenha passos, hits, kills, resultados e masterização. Todas as 183 faixas foram regeneradas, inclusive música/UI, sem amostras de terceiros. Exportação 48 kHz PCM16: 155 mono e 28 estéreo. Pico estimado por interpolação 4x, não medidor certificado ITU BS.1770; ganho conservador em vez de maximização de volume. Dados quantizados medidos em `audio-mastering-135.json`; relatório 0518 atualizado para compatibilidade de testes. Duração total do banco não limitada por bytes. Os sons de menu preservam a composição própria existente; modelos de síntese de voz e mecânica reutilizam a arquitetura anterior. Não são gravações físicas.

## Uso
1. Execute `iniciar.bat` e abra `http://127.0.0.1:3000/audio-preview.html`. Ative o banco. Inspecione todos os arquivos pela lista ou use os controles de sequência, hits, corrida, arsenal, recarga, oclusão e resultados. A caminhada continua silenciosa conforme as regras existentes. Métricas exibidas são do AudioBuffer decodificado (taxa do contexto pode diferir do WAV).
2. Compare Solo/Treino/LAN com fones, primeiro em volume baixo. Teste cinco superfícies, fontes atrás de paredes e em diferentes distâncias, rajadas de Atlas/Pulse, Precision, Comet, Breach, kill 1–6+, mortes e resultados. Verifique o uso de CPU/memória e frame time com telemetria real antes de aprovar.
3. Para gravações próprias/licenciadas consulte `importar_audio.html`. `registrar_audio.bat` valida os WAVs em `audio_inbox/`, solicita confirmação, guarda originais e substitui somente nomes já existentes. Os relatórios do banco original não descrevem substituições personalizadas. Reinicie e, se necessário, recarregue sem cache.

## Limitações
Sem avaliação auditiva humana, sem benchmark real, sem garantia de ausência de stuttering, sem aprovação em WebGL/Electron Windows. A oclusão é aproximação por AABB e o fallback sintético não implementa toda a acústica do caminho principal. O browser de teste bloqueou navegação para o laboratório; testes JS usam fixtures de nós e arquivos PCM reais. O Three.js não acompanha o ZIP-fonte. A suíte geral não está integralmente aprovada; testes de versão antigos com strings históricas foram atualizados e reexecutados isoladamente. Não foi efetuada medição do pico da mixagem combinada em rajadas reais. Os sons são candidatos à validação; gravações foley próprias podem melhorar o realismo.

## Métricas medidas

- 183 WAVs, 23,892,296 bytes, pico máximo -3.36 dBFS; pico 4x máximo -3.35 dBFS; DC absoluto máximo 0.001752; 0 amostras clipadas.

| Família | Arquivos | Duração mínima–máxima (s) |
|---|---:|---:|
| shot | 24 | 0.383–2.432 |
| explosion | 3 | 3.162–3.261 |
| step | 20 | 0.207–0.272 |
| land | 10 | 0.329–0.407 |
| impact | 20 | 0.590–0.794 |
| confirm | 9 | 0.185–2.880 |
| result | 3 | 3.750–4.200 |
| menu | 1 | 48.000–48.000 |
| ui | 11 | 0.085–0.300 |

## Testes executados
- JS focado final: 61/61; teste de versão/menu/release: 15/15 (há sobreposição). Python áudio/HTTP/autoridade: 10/10. Desktop layout: aprovado; menu layout: 6 casos antes de timeout.
- `npm test`: 384 aprovados, 5 falhas de identificadores históricos antes do timeout; as verificações de versão falhas passaram na reexecução isolada. `node --test tests/*.test.js` e Python geral: execução parcial; consultar relatório de entrega.
