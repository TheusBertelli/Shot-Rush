# Ferramentas de desenvolvimento

Execute os comandos a partir da raiz do repositório. Nenhuma ferramenta é necessária para jogar.

| Pasta | Finalidade |
|---|---|
| audio | Geração, medição e importação sonora |
| maps | Auditoria e manutenção das arenas |
| benchmarks | Comparações de desempenho (algumas exigem versões anteriores) |
| validation | Executor de testes JS, verificações DOM, HUD, treinamento e laboratórios |
| desktop | Preparação do runtime, pré-requisitos e ícones |
| generators | Geração de dados e fixtures compartilhados |
| maintenance | Diagnóstico offline |

## Comandos seguros de verificação

Consulte também o [guia de testes](../tests/README.md).

```sh
python -B tools/maintenance/check_install.py
node tools/desktop/desktop-preflight.mjs
node tools/validation/check-training-161.mjs
python -B tools/validation/check-menu-layout.py
python -B tools/validation/check-desktop-layout.py
```

Os verificadores DOM requerem Playwright/Chromium (CHROMIUM_PATH opcional). Os geradores e ferramentas de áudio podem sobrescrever dados ativos: execute apenas quando autorizado. Os geradores históricos foram preservados, não executados no projeto de entrega.

Os scripts BAT estão em `scripts/windows/`; os atalhos na raiz mantêm compatibilidade.

Etapa 4: com o servidor local ativo, execute `python -B tools/validation/check-resource-paths.py` (PORT deve corresponder à porta do servidor). Valida os novos caminhos HTTP e os aliases históricos.

Etapa 6: `python -B tools/desktop/package-player.py` gera a Player Edition para navegador em `dist/`, sem instalar dependências nem modificar o código-fonte.
