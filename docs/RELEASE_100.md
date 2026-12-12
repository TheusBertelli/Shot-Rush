# Validação de release — 1.0.0

Preparação em 11/12/2026, a partir de `0.5.21-hotfix.2`.

## Validação automatizada

| Comando | Resultado |
|---|---|
| `npm test` | 415/415 aprovados, 0 falhas, 0 skips |
| `PORT=3017 python -S -m unittest discover -s tests -p 'test*.py'` | 64/64 aprovados, servidor local em porta 3017 |
| `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py` | 9/9 cenários aprovados (390×844, 1366×768, 1920×1080; home, Solo e LAN) |

Ambiente: Node.js 22.16.0, Python 3.13.5, Chromium headless. A primeira execução JS apontou quatro asserções que exigiam a versão anterior no HTML; apenas as expectativas de versão foram atualizadas. A execução integral seguinte passou.

A API `/api/status` retornou `version: 1.0.0`, `protocol: 1`, `phase: 5`, `threeReady: false`. A porta alternativa foi usada porque a porta 3000 estava ocupada neste ambiente de teste; a porta padrão de distribuição continua 3000.

## Integridade e escopo

- Os 178 WAVs do manifesto estão presentes e são idênticos aos da hotfix.2.
- As nove arenas ativas e os dados correspondentes do servidor estão presentes e inalterados, incluindo as regras físicas e de armas.
- A comparação byte a byte do código de execução com a hotfix.2 confirmou que só foram alteradas strings de versão (incluindo URLs de cache e identificação de setup/telemetria). Nenhum CSS foi modificado.
- Em repositório Git temporário, `git add --all` incluiu todos os arquivos das três áreas de assets (`public/audio`, `public/js/world`, `server/data`), além do WebSockets vendorizado. Logs, caches e importações locais não são rastreados. Three.js e sua licença não são mais ignorados.
- O ZIP de origem não contém metadados Git; o rastreamento no repositório remoto real não foi verificado nem alterado.

## Antes de publicar

- [ ] Incluir `public/vendor/three.module.js` (Three.js 0.160.1) e `public/vendor/THREE-LICENSE.txt` se a release for anunciada como portátil e completamente offline. Esses arquivos estavam ausentes e a tentativa de download falhou por DNS. O instalador e a documentação orientam a obtenção inicial.
- [ ] Se usar as fontes WOFF2 opcionais, incluir as licenças OFL originais.
- [ ] Conferir `diagnostico.bat` na instalação final, incluindo Three.js.
- [ ] Testar uma partida Solo/Treino e uma LAN entre dois computadores físicos, incluindo áudio, Pointer Lock e renderização WebGL.
- [ ] Adicionar capturas reais a `docs/screenshots/` e descomentar os links no README.
- [ ] Confirmar a titularidade do código e os avisos de terceiros antes da publicação sob MIT.

O validador DOM/CSS não executa o jogo 3D completo. Os testes locais de WebSocket não certificam desempenho entre máquinas físicas. Não há confirmação de FPS mínimo nem garantia de conectividade através de firewalls. A versão foi preparada, mas nenhum push, tag ou release remota foi efetuado.
