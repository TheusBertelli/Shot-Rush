# Arena Afterglow — Organização estrutural 5.4: refatoração do servidor

**Base:** 1.6.2-hotfix.1a, Organization Stage 5.3. **Versão funcional preservada:** 1.6.2-hotfix.1a.

## Implementação

`server/match.py` foi reduzido de 1.221 para 745 linhas (476 linhas, 38,98%). Foram extraídas 48 funções de nível de módulo e os corpos de três métodos (`spawn`, `hurt`, `snapshot_shared`) para 11 módulos especializados e um inicializador em `server/gameplay/`. Os outros 17 métodos mantêm a árvore sintática original. A documentação de responsabilidades está em [server-responsibilities.md](../architecture/server-responsibilities.md).

- `config.py`: mesmas constantes e mesmos objetos de regras, com ajuste da profundidade do caminho de `server/data/`.
- `common.py`, `inventory.py`, `survival.py`, `weapon_handling.py`, `movement.py`: funções originais de cada domínio.
- `geometry.py`, `arena.py`: geometria e acesso aos mapas e navegação, preservando os caches existentes.
- `damage.py`, `respawn.py`, `snapshot.py`: transições de dano, renascimento e snapshots compartilhados; `Match` preserva as assinaturas públicas e coordena a execução.
- `server.match` reexporta os símbolos antigos. As chamadas a `cast` permanecem no módulo original, preservando os pontos de interceptação dos testes. A visibilidade utilizada no respawn é passada explicitamente pelo coordenador.

A separação completa de IA, resolução de disparos/projéteis e ciclo de vida não foi realizada para evitar alterar a ordem de execução e os contratos já existentes. Nenhuma dependência externa foi adicionada. Não houve alterações em testes existentes.

## Validação real

Executada em Linux, Node 22.16.0 e Python 3.13.5, servidor local em 127.0.0.1:31994.

| Verificação | Resultado |
|---|---|
| `npm test` | 771 testes, 771 aprovados, 0 falhas (184,06 s) |
| `python -B -m unittest discover -s tests -t . -v` | 125 testes, todos aprovados (178,28 s) |
| `tests.python.gameplay.test_server_components` isolado | 5/5 aprovados; já incluídos nos 125 |
| Menus Chromium simulados | 9/9 |
| HUD FFA Solo/LAN simulado | 6/6 |
| Menu F3 simulado | 3/3 |
| Desktop DOM / IPC simulado | Aprovado |
| Diagnóstico offline | Instalação básica pronta, 193/193 WAV |
| HTTP `/api/status` | Servidor iniciou, protocolo 1, build 1.6.2-hotfix.1a |
| Integrações HTTP/WebSocket no loopback | Aprovadas dentro das baterias completas |
| Auditoria AST | 52 funções originais e corpos dos 20 métodos comparados; 17 métodos não extraídos idênticos, 3 corpos extraídos idênticos |
| Grafo de imports Python autorais (sem inicializadores) | 25 módulos, 55 arestas estáticas, nenhum ciclo detectado |
| Comparação determinística 5.3 vs 5.4 | 36/36 hashes equivalentes, 2.304 ticks por versão |

A comparação determinística usou nove arenas, FFA e TDM, duas sementes (19 e 72), 64 ticks por cenário, dois jogadores controlados por comandos simulados e dois bots. Comparou snapshots, inventários privados, eventos e estado do gerador aleatório a cada tick, com `PYTHONHASHSEED=0`. A execução do utilitário incluído `tools/validation/trace-server.py` na etapa 5.4 reproduziu os hashes observados. Os hashes das duas etapas estão em [organization-stage5.4-server-traces.json](organization-stage5.4-server-traces.json). São cenários finitos, não uma prova de equivalência para todas as partidas.

## Preservação e limitações

Todos os arquivos originais de `public/`, `desktop/` e `server/data/` permanecem binariamente idênticos. Os módulos originais do servidor, exceto `match.py`, estão intactos. As regras de física a 120 Hz, simulação LAN a 30 Hz e protocolo 1 foram mantidas. O sistema de rede e as filas de envio não foram alterados. A refatoração adiciona delegações explícitas, sem alegar ganhos de CPU ou FPS.

Não foi realizada uma partida WebGL real, um teste em dois computadores físicos, uma compilação do Electron Windows nem uma medição de FPS. A interface foi validada em DOM simulado e o servidor em simulações e integração local. A instabilidade do banner de eliminação permanece fora do escopo desta atualização.

## Instalação

Extraia o ZIP completo em uma pasta nova ou sobreponha o patch à raiz da etapa 5.3. Não há arquivos removidos ou movidos em relação à etapa 5.3. O `iniciar.bat`, `iniciar_lan.bat` e `iniciar_desktop.bat` permanecem iguais. Para verificar a integração, hospede uma sala LAN com bots, entre na partida, verifique movimento, eliminações, assistências, respawn e placar; quando possível, teste reconexão em outro computador autorizado. Solo/Treino não tiveram código alterado.

**Commit:** `refactor(server): extract authoritative simulation components and preserve match API`

## Manifesto final

- Base: 862 arquivos; completo: 879 arquivos.
- 860 originais intactos, 2 modificados, 17 adicionados, 0 removidos.
- Patch: 19 arquivos.

**Modificados:**

- `docs/INDEX.md`
- `server/match.py`

**Adicionados:**

- `docs/architecture/server-responsibilities.md`
- `docs/audits/organization-stage5.4-server-traces.json`
- `docs/audits/structural-organization-stage-5.4.md`
- `server/gameplay/__init__.py`
- `server/gameplay/arena.py`
- `server/gameplay/common.py`
- `server/gameplay/config.py`
- `server/gameplay/damage.py`
- `server/gameplay/geometry.py`
- `server/gameplay/inventory.py`
- `server/gameplay/movement.py`
- `server/gameplay/respawn.py`
- `server/gameplay/snapshot.py`
- `server/gameplay/survival.py`
- `server/gameplay/weapon_handling.py`
- `tests/python/gameplay/test_server_components.py`
- `tools/validation/trace-server.py`
