# 1.3.7 — Official Audio Integration

Integração das dez faixas do ZIP `Arena_Afterglow_v1.3.6_Pacote_Audio_Original.zip`, declaradas pelo autor como síntese própria e redistribuíveis sob MIT. Não foi usado o pacote pessoal anterior. Os hashes SHA-256 foram conferidos com o relatório fornecido. Nenhum WAV recebido foi reprocessado. O banco oficial continua com 183 slots: seis confirmações (headshot e cinco kills) e quatro passos de concreto substituídos, 173 intactos. As outras superfícies, hit corporal, tiros e demais sons não mudam.

## Execução

O perfil oficial é padrão e carrega `public/audio/ag-*.wav`, incluído nas extraResources do Electron. A seleção anterior do pack não é migrada de propósito, para evitar substituir as novas faixas por arquivos antigos. `public/audio/custom/` continua opcional e excluído do build; o PATCH não apaga packs pessoais preexistentes. Para usar um pack, selecione Personalizado no laboratório, aplique e reabra o jogo. Para retornar, escolha Oficial.

Acesse `http://127.0.0.1:3000/audio-preview.html` após iniciar o servidor (ou use a porta efetiva). Teste headshot, kills 1–6, reset após morte, quatro passos de concreto e partidas Solo/Treino/LAN. Não é necessário executar scripts de importação. O motor e os tempos de gameplay não mudam.

## Auditoria

`audio-mastering-137.json` contém as métricas atualizadas; `audio-mastering-0518.json` é o relatório de compatibilidade corrente. `audio-mastering-135.json` permanece histórico. `audio-author-tracks-137.json` registra a origem declarada e hashes. Os dez WAVs são PCM16 48 kHz, mono para passos, estéreo para confirmações. A autoria/licença não foi verificada de forma independente. Não se presume qualidade auditiva em partida, build Windows ou desempenho sem validação real.

## Validação executada

- Node: 44/44 na suíte focada `node --test tests/*audio*.test.js tests/native-interface.test.js`.
- Python: 10/10 em `test_audio*.py`, incluindo HTTP de todos os 183 WAVs; 4/4 em `test_server.py` (HTTP/WebSocket).
- Layout desktop Chromium: todos os cenários do validador passaram. Menus: cinco cenários aprovados na tentativa isolada antes do timeout.
- Suítes gerais `npm test`, `node --test tests/*.test.js` e `python -B -m unittest discover -s tests -v`: iniciadas antes dos últimos ajustes, interrompidas/inconclusivas. Uma falha de detecção do Python em teste desktop passou isoladamente. Uma expectativa de zero PCM exato no primeiro/último sample falhou no Python; foi ajustada para tolerância de uma unidade de quantização (1/32768), sem modificar o WAV; passou na reexecução focada. A expressão de versão do teste de interface também foi atualizada e passou.
- Pico PCM máximo nas dez faixas: -4,006 dBFS; true peak estimado com oversampling 4x: -4,000 dBFS; zero amostras clipadas. Total: 25.421.996 bytes no banco de 183 WAVs.
- Sem execução WebGL real (Three.js ausente), audição humana, benchmark, build Windows ou teste físico entre computadores.
