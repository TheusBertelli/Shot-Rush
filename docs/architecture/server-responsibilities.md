# Responsabilidades do servidor autoritativo — etapa 5.4

A versão funcional é 1.6.2-hotfix.1a. O servidor mantém o protocolo LAN 1, a física de 120 Hz e o tick de 30 Hz. O cliente Solo não foi modificado.

## Organização

`server/match.py` continua sendo o ponto de entrada público da simulação. `Match` possui o estado de partida e coordena `step()`, `combat()`, `projectiles()`, `ai()`, `emit()` e o restante do fluxo. Os módulos internos não importam `server.match`.

| Módulo em `server/gameplay/` | Responsabilidade |
|---|---|
| `config.py` | Instância única das regras lidas de `server/data/rules.json`, constantes e identificadores |
| `common.py` | Funções numéricas compartilhadas |
| `inventory.py` | Validação dos equipamentos e tempo de troca |
| `survival.py` | Armadura, regeneração, recompensa de munição e impulso |
| `weapon_handling.py` | Cálculos de manuseio e dispersão da simulação |
| `movement.py` | Movimento de passo fixo, colisão, recuperação e estado físico |
| `geometry.py` | Geometria convexa, pose de partes e consulta de visibilidade da IA |
| `arena.py` | Carregamento dos mapas e grafos, caches e navegabilidade |
| `damage.py` | Transições de dano, eliminações, assistências e pontuação |
| `respawn.py` | Seleção de respawn e restauração do estado de um ator |
| `snapshot.py` | Construção do snapshot compartilhado do protocolo LAN |

O módulo de regras (`config.py`) apenas carrega os dados originais; não cria uma segunda configuração. A API de `server.match` reexporta os nomes anteriores, mantendo a identidade das funções e dos caches. `Match.spawn()`, `Match.hurt()` e `Match.snapshot_shared()` continuam sendo métodos públicos, delegando aos componentes internos. `spawn_actor()` recebe a função de visibilidade do coordenador explicitamente. `apply_damage()` continua usando `Match.emit()` para manter geração, ordem e identificação dos eventos. `Match.snapshot()` continua separando os dados privados de cada jogador dos dados compartilhados.

## Limites desta extração

- O encadeamento de `cast`, `cast_shot`, `visible`, `splash`, `combat` e `projectiles` permanece no coordenador, inclusive o ponto de interceptação `server.match.cast` usado pelos testes.
- Não foram extraídos o loop `step()`, a lógica de IA da partida nem os métodos de transporte. `rooms.py`, `app.py`, `outbox.py`, `discovery.py` e `desktop_entry.py` permanecem intactos. A emissão de eventos não aguarda I/O.
- Não foram alteradas as regras de jogo, o formato do protocolo, o agendador gráfico ou os recursos. Não se trata de uma otimização medida de CPU.
- O novo pacote depende dos módulos de IA, navegação, FFA e indexação existentes; esses módulos não dependem de volta do coordenador. Novas dependências internas devem seguir essa direção.

## Manutenção e regressão

Use `python -B -m unittest tests.python.gameplay.test_server_components -v` para o contrato dos componentes extraídos. Execute os demais testes conforme [tests/README.md](../../tests/README.md). A compatibilidade pública cobre os símbolos anteriores e os pontos de interceptação efetivamente utilizados pelo projeto; alterações arbitrárias de globais de módulos internos não constituem uma API de extensão.

Para comparar a simulação de duas cópias do projeto, use `tools/validation/trace-server.py --project-root CAMINHO` em processos separados, com `PYTHONHASHSEED=0` (mesma versão Python). O utilitário registra SHA-256 dos snapshots, eventos, inventário privado e estado do gerador aleatório a cada tick. Os resultados da comparação 5.3/5.4 estão em [organization-stage5.4-server-traces.json](../audits/organization-stage5.4-server-traces.json). É uma comparação de cenários finitos, não prova de equivalência em todas as partidas possíveis.
