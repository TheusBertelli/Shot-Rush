# Arena Afterglow — Structural & Codebase Evolution / Etapa 2

Base: pacote Organization Stage 1, versão funcional 1.6.2-hotfix.1a. Protocolo 1 preservado. Nenhuma atualização de jogabilidade ou correção do banner foi implementada.

## Organização
- 66 arquivos de ferramentas e recursos realocados: 65 em sete categorias de `tools/` (audio 17, benchmarks 15, desktop 4 incluindo arte do ícone, generators 4, maintenance 1, maps 6, validation 18) e um seletor Python em `scripts/windows/run-python.bat`.
- Nove BATs originais passaram a ter implementação em `scripts/windows/`. Nove atalhos compatíveis permanecem na raiz; chamam o BAT interno e propagam o código de saída. Os scripts internos retornam à raiz antes de executar comandos. Nenhum download ou nova dependência foi adicionado.
- Caminhos Python relativos a `__file__`, importações JS relativas, referências de comandos e documentação atualizados. `desktop/build.mjs` usa a nova localização de `prepare-desktop.py`.
- `check-ffa-hud.py` e `benchmark-server.py` incluem explicitamente a raiz em `sys.path` para execução direta. Os testes `menu-stability`, `tactical-layout`, `test_audio_import`, `test_audio_bank` e `test_five_arenas` receberam somente adaptações de caminhos/checagem dos atalhos; não foi removido nenhum cenário.
- Índices e guias de ferramentas e scripts; manifesto completo em `docs/audits/organization-stage2-moves.json`. Os geradores históricos e benchmarks dependentes de versões anteriores continuam preservados. Não execute geradores destrutivos no projeto sem autorização.

## Integridade
- 807 arquivos da Etapa 1 mapeados; 672 byte a byte idênticos e 135 com conteúdo atualizado. Nenhum original perdido. Os 193 WAVs são idênticos por comparação binária.
- `server/` inteiro permanece byte a byte idêntico. Em `public/`, apenas dois comentários de origem em JS gerado (`movement-rules.js` e `ai-config.js`) e `audio/README.txt` tiveram atualização de caminho. Todo o código executável do cliente, mapas, parâmetros, CSS e áudio permanece inalterado. Em `desktop/`, somente o caminho da ferramenta de build mudou. O histórico de áudio arquivado foi preservado.

## Validação executada
Ambiente Linux, Node 22.16.0, Python 3.13.5, Chromium do sistema. Servidor de integração `127.0.0.1:31987`, `PORT=31987`, `HOST=127.0.0.1` e `PYTHONDONTWRITEBYTECODE=1`. Sem falhas nas baterias completas finais.

| Comando / verificação | Resultado |
|---|---|
| `npm test` | 759/759 aprovados, 0 falhas, 148,4 s |
| `python -B -m unittest discover -s tests -v` | 120/120 aprovados, 119,7 s |
| `node --test tests/menu-stability.test.js tests/tactical-layout.test.js` | 26/26 aprovados |
| Diagnóstico `python -B tools/maintenance/check_install.py` | aprovado, 193/193 WAVs |
| `node tools/desktop/desktop-preflight.mjs` | aprovado (pré-requisitos, sem --prepared) |
| Sintaxe das ferramentas | 42 Python via AST e 21 MJS via node --check aprovados |
| `python -B tools/validation/check-menu-layout.py` | 9 cenários DOM/CSS aprovados |
| `python -B tools/validation/check-desktop-layout.py` | splash, conexão, controles, VSync simulado e 6 casos de sidebar aprovados |
| `python -B tools/validation/check-ffa-hud.py` | 6 cenários DOM Solo/LAN aprovados |
| `node tools/validation/check-training-161.mjs` | 9 arenas aprovadas |
| HTTP `/api/status` | servidor local ativo, versão 1.6.2-hotfix.1a, protocolo 1, Three.js pronto |

Uma execução focal isolada de test_audio_bank sem PORT tentou acessar 3000 e falhou por conexão recusada; repetida com PORT=31987, passou 6/6. A bateria completa já foi executada com a porta correta e passou. Os testes Python incluem integração de clientes WebSocket locais, reconexão e permissões de host. Os testes DOM não equivalem a partidas WebGL reais. Os BATs foram verificados estaticamente e por testes JS, não executados no Windows. Não houve compilação do EXE, teste de LAN entre máquinas físicas, avaliação de FPS real nem execução dos geradores que sobrescrevem dados. O banner de eliminação ainda requer auditoria funcional independente.

## Instalação
Extraia o ZIP em pasta nova; não sobreponha à etapa anterior, pois arquivos movimentados permaneceriam duplicados. Os atalhos BAT na raiz funcionam como pontos de entrada compatíveis; preserve suas configurações pessoais e pacotes opcionais. O número de versão funcional e protocolo permanecem inalterados.

## Próxima etapa
Organizar testes e fixtures por domínio e linguagem; manter os mesmos cenários e adaptar descoberta, caminhos, scripts e integração. A refatoração interna de cliente e servidor permanece posterior a essa fundação.

Commit: `chore(repo): organize development tools and Windows launch scripts`
