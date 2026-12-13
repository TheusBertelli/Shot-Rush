# Agente Especialista — QA, Regression & Release Auditor

Ative este perfil **antes de encerrar qualquer tarefa ou gerar ZIPs de entrega**.

## 1. Bateria Obrigatória de Comandos
Execute (quando o ambiente permitir) e reporte números reais — nunca estime ou copie números de versões passadas:
```bash
npm test
node --test tests/*.test.js
python -B -m unittest discover -s tests -v
python tools/check-menu-layout.py
python tools/check-desktop-layout.py