# Auditoria pré-1.4.0 — 1.3.13 (revisão Windows/UTF-8)

Base: 1.3.13 Helios/Bloom/Menu, não a 1.3.12 mencionada no pedido. O PATCH final é cumulativo desde 1.3.12 e pode ser aplicado também sobre 1.3.13 Helios. Não há remoções. O número da versão foi mantido por solicitação expressa. Protocolo 1, física 120 Hz, servidor 30 Hz; não se iniciou a 1.4.0.

## Causa raiz da instalação

Em Windows com Python 3.13, `Path.read_text()` sem encoding pode adotar CP1252. O byte UTF-8 0x81 em rules.json não tem representação válida nessa tabela, o que impede importar `server.match`, `rooms` e `app`. Foram adicionados encodings explícitos em todos os usos próprios de `Path.read_text`/`write_text` no servidor, ferramentas e testes (dependências vendorizadas intocadas). O novo `tools/run-python.bat` seleciona Python >=3.10 e ativa `-X utf8`, `PYTHONUTF8=1` e `PYTHONIOENCODING=utf-8`. Scripts de diagnóstico e execução propagam o código de retorno. Teste em subprocesso impõe CP1252 às leituras sem encoding, com UTF-8 mode desativado; importação do servidor e leitura das nove armas passam. Não foi necessário alterar rules.json nem o Windows.

## Matriz de auditoria

| Requisito acumulado | Verificação executada | Estado |
|---|---|---|
| 1.3.1 coreografia por arma e inspeção | animation-overhaul, animation-scene | Testes aprovados |
| 1.3.2 IK, comprimentos, contato, materiais, locomoção | animation-refinement, animation-world-scene, leg-pose | Testes aprovados |
| 1.3.3 modelos, Precision/AWP, Comet/RPG-7, decals | weapon-design-133, impact-decals-133, tactical-polish | Testes aprovados |
| 1.3.4 resultados e sequência sonora | audio-match-result-134, match-flow, fire-feedback | Testes aprovados |
| 1.3.5 mixagem, HRTF, oclusão, banco PCM | audio-overhaul-135, audio-bank, audio-phase | Testes aprovados |
| 1.3.6 pacote personalizado e fallback | custom-audio-136 | Testes aprovados |
| 1.3.7 faixas oficiais | official-audio-137, comparação do banco | Aprovado nos testes |
| 1.3.8 passos e emblemas | kill-feedback-138, audio-bank | Testes aprovados |
| 1.3.9 música/menus | menu-experience-139, audio-session, layout | Testes aprovados |
| 1.3.10 operador, paletas, ícone | character-remodel-1310, desktop, animation-world-scene | Testes aprovados |
| 1.3.11 muzzle/tracer, Bloom, M870, Helios | arsenal-1311, bloom-pipeline, testes Python/LAN | Testes aprovados |
| 1.3.12 shell fullscreen, modais, metal/rampas | ux-fullscreen-1312, test_ux_1312, check-ux-1312 | Testes e DOM aprovados |
| 1.3.13 Helios remodelada, Bloom 1/6, UI de sample | testes de geometria, bloom-pipeline, audio-bank e relatório de áudio existente | Testes aprovados, áudio preservado |
| Revisão: barra única | menu-stability, check-menu-layout, check-ux-1312 (getComputedStyle: normal/hover/focus) | Aprovado |
| Revisão: fullscreen enter/exit/toggle | audio-session, check-ux-1312 | Testes e shell Chromium aprovados |
| Revisão: UTF-8 Windows | test_utf8_install | 2/2 |
| Revisão: instalação/build/CI | menu-stability, desktop, check_install | Lógica testada; Windows não executado; assets Three.js ausentes |

A aprovação nesta matriz é de testes, não de aspecto visual/auditivo real. A bateria não certifica qualidade visual de cada arma, zero clipping em todos os estados, desempenho GPU ou LAN física.

## Empacotamento

Inicialização do Electron não executa install.js quando o binário já existe; preparação valida versões locais e utiliza npm se dependências faltarem. Build também evita reinstalar Electron. Verificador pós-build confere todos os WAVs do manifesto, HTMLs/CSS essenciais e ícones em app.asar. Preserva os testes de WebSocket e porta ocupada. O CI calcula nome de artifact pelo package.json, prepara assets e executa Python com servidor ativo antes do build. As duas baselines históricas são mantidas: baseline132 é importada pelo laboratório e baseline131 preserva referências históricas. Não há mudanças de segurança Electron, política de frame ou regras de LAN. Diálogo nativo de erro é fallback quando não há janela; os modais interativos usam HTML. Não foi possível executar o pipeline de Windows neste Linux.

## Áudio

Os 11 WAVs de UI da 1.3.13 anterior já foram derivados do MP3 fornecido. `tools/import_menu_audio_1313.py` e `docs/audio-mastering-1313.json` documentam a origem e as métricas. Nenhum dos 193 WAVs foi regenerado nesta revisão. O fallback de UI já utiliza ruído curto e discreto; ele só é utilizado se a reprodução do sample falhar. O cooldown de hover permanece em 55 ms. O diagnóstico verifica todos os 193 WAVs, PCM16 48 kHz, e ausência de órfãos na raiz do banco.

## Resultados efetivamente obtidos

- JavaScript: 55/55 arquivos executados em blocos com `node --test tests/<arquivo>.test.js`. Contagem final 558 testes aprovados, zero falhas após reexecuções. Os arquivos FFA e Solo excederam o limite inicial de 35 s; reexecutados até o fim (17 e 34 aprovados). Corrigidas expectativas antigas de versão, blur 1/4, quantidade/finish das peças e simulação DOM incompleta. Não foram suprimidos testes. Não foi executado `npm test` como comando único nesta revisão: cobertura por arquivos substitui a execução monolítica.
- Python: `PORT=31987 HOST=127.0.0.1 python -B -m server.app` com `python -B -m unittest discover -s tests -v`: 81/81 originais. Servidor encerrado ao final. `python -B -m unittest discover -s tests -p test_utf8_install.py -v`: 2/2 adicionais, total 83.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9, inclusive estilo computado do item ativo; `check-desktop-layout.py`: aprovado; `check-ux-1312.py`: 10 cenários de modal, 6 estados do indicador e fullscreen persistente aprovados. Usam DOM/CSS real em cena isolada e IPC simulado.
- `python tools/check_install.py`: saída 1 por Three.js e licença ausentes; demais verificações incluindo nove mapas e 193 WAVs aprovadas. A preparação local é necessária para jogo 3D.
- WebGL, audição, instaladores/portáteis Windows e dois PCs físicos: não certificados. Não liberar fase 1.4.0 até validação manual.

## Checklist Windows

Aplicar o PATCH de auditoria com o jogo fechado; preservar `public/vendor/`, node_modules e preferências. Rodar diagnostico.bat, instalar.bat se necessário, iniciar.bat e iniciar_lan.bat (em rede autorizada). Rodar preparar_desktop.bat, iniciar_desktop.bat e gerar_executaveis.bat. Conferir os dois EXEs e ícones, iniciar sem Python externo, menu sem duplo indicador, áudio/UI, F11, F10 e modais. Testar Helios, AWP, M870, RPG-7, Bloom ON/OFF, passos de metal e duas máquinas. Encerrar e conferir porta livre. Registrar logs completos de qualquer falha distinta do erro CP1252.
