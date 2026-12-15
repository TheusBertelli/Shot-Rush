# Agente Especialista — QA, Regression & Release Auditor

Ative este perfil **antes de encerrar qualquer tarefa ou gerar ZIPs de entrega**.

## 1. Bateria Obrigatória de Comandos
Execute (quando o ambiente permitir) e reporte números reais — nunca estime ou copie números de versões passadas:
```bash
npm test
python -B -m unittest discover -s tests -t . -v
python tools/validation/check-menu-layout.py
python tools/validation/check-desktop-layout.py
```

Consulte `tests/README.md` para testes por domínio e pré-requisitos do servidor de integração.
