# Arena Afterglow — Structural & Codebase Evolution / Etapa 1

Base: 1.6.2-hotfix.1a. Versão executável e protocolo preservados; identificação do pacote apenas organizacional.

## Alterações
- 91 documentos Markdown, uma imagem de referência e um arquivo ZIP histórico realocados (93 arquivos).
- Documentos separados em guides, architecture, design, audits e releases. Índice em docs/INDEX.md.
- Referências internas e instruções de AGENTS.md atualizadas. O guia de instalação permanece na raiz.
- public/audio.zip transferido integralmente para workspace/archive/audio/audio.zip. O filtro de recursos do Electron inclui public, não workspace; a retirada reduz em 18.905.168 bytes os recursos públicos descompactados, mas não o tamanho do ZIP completo de desenvolvimento, que preserva o backup.
- Nenhum arquivo original descartado. Os 193 WAVs ativos, código JavaScript/Python, mapas, regras, scripts e testes continuam byte a byte iguais. Dos 803 originais, 791 mantêm conteúdo idêntico, 12 são Markdown com referências/instruções revisadas.
- JSON/JSONL de diagnóstico mantidos nos caminhos existentes: alguns são dependências de testes e ferramentas. Duplicatas mantidas até auditoria de referências e licenças.

## Validação
- Base original: 759/759 JS e 120/120 Python aprovados, com servidor local para integração.
- Cópia organizada: 17/17 JS focados em FFA, feedback e regras; 8/8 Python focados em FFA e regras.
- Bateria JS da cópia: 587 aprovações, 0 falhas observadas; interrompida antes do resultado final.
- Bateria Python da cópia: 62 aprovações, 0 falhas observadas; interrompida antes do resultado final.
- Desktop DOM Chromium: splash, painel de conexão, controles, VSync simulado e 6 casos de sidebar aprovados. Menu: teste parcial, duas visualizações móveis aprovadas antes do limite de execução.
- Não foram validados partida WebGL real, Windows/Electron compilado ou LAN entre máquinas físicas. O banner de eliminação não foi corrigido.
- Links relativos da documentação conferidos; os dois links comentados para screenshots ausentes já existiam.

## Próximas etapas
1. Organizar scripts e ferramentas, consolidar caminhos e dados de diagnóstico.
2. Reorganizar testes e fixtures, preservando descoberta e cobertura.
3. Separar dados dos mapas dos módulos JS; atualizar carregadores e geradores.
4. Refatorar por domínio com testes de caracterização: entrada Solo e LAN, HUD/feedback, gameplay, servidor. Não alterar as regras de física, balanceamento, frame pacing ou protocolo. Auditar o banner separadamente antes de extrair suas responsabilidades.
5. Validar distribuição e execução real.

## Instalação
Extraia o ZIP em uma pasta nova. Não sobreponha à antiga: arquivos realocados permaneceriam duplicados. Preserve configurações pessoais e pacotes opcionais. Use os mesmos scripts de execução. O manifesto de movimentações está em docs/audits/structural-moves-stage-1.json.

Commit sugerido: `chore(repo): organize documentation and archive legacy audio assets`
