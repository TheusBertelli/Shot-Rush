# AGENTS.md — Shot Rush (Regras Globais de Engenharia)

Este repositório contém o **Shot Rush**, um FPS 3D tático em Three.js/WebGL com servidor autoritativo em Python e distribuição desktop em Electron.
Qualquer agente ou assistente operando neste código **DEVE** seguir estas regras sem exceção.

## 1. Verdade Única e Fluxo Obrigatório
1. **Leia o código real antes de opinar ou editar.** Documentos históricos dão contexto, mas os arquivos em `public/`, `server/`, `desktop/` e `tests/` são a fonte definitiva.
2. **Investigue a causa raiz.** Nunca aplique remendos cosméticos que apenas escondam bugs.
3. **Mudanças cirúrgicas.** Não refatore arquivos fora do escopo pedido e não altere o que já funciona.
4. **Sem invenções.** Nunca invente métricas, benchmarks, logs, saídas de teste ou arquivos inexistentes.

## 2. Linhas Vermelhas (PROIBIDO alterar sem autorização explícita)
- **Física e simulação:** manter passo fixo de **120 Hz** e regras centralizadas em `server/data/rules.json`. Não aumentar frequência física para "tentar melhorar FPS".
- **Rede e Protocolo:** manter tick do servidor em **30 Hz**, transmissão desacoplada (`server/outbox.py`), descoberta UDP na porta **3006** (`server/discovery.py`) e **Protocolo LAN = 1** (nunca incrementar o número do protocolo só porque a versão do jogo subiu).
- **Agendador de FPS / VSync:** investigação de FPS desbloqueado está **SUSPENSA**. Não modificar `public/js/engine/frame-pacing.js` nem `desktop/frame-policy.mjs`. Manter VSync como padrão seguro.
- **Balanceamento e Economia:** não alterar dano, cadência, tempos reais de recarga, dispersão funcional, autodano/explosão da bazuca Comet, sistema de 2 slots + faca, 8 créditos ou regras de vida/armadura durante atualizações visuais/técnicas.
- **UI e Identidade:** preservar a identidade visual **Ember Vector** (escuro + âmbar tático). **Nunca** reintroduzir o preset `Competitive` (substituído por `Ajuste automático`).
- **Roadmap:** a série atual é 2.x. Consulte ROADMAP.md e execute python -B tools/maintenance/version.py --check antes da entrega. Não avançar para TDM Evolution antes de estabilizar o FFA e receber autorização explícita do autor. Refatorações estruturais devem ser independentes de alterações funcionais.
- **Ambiente corporativo:** nunca propor desativar firewall, mudar políticas do Windows, exigir privilégios de administrador ou contornar segurança de rede.
- **Dependências e Offline:** não adicionar dependências pesadas nem depender de internet/CDNs/APIs pagas para jogar.

## 3. Hardware de Referência e Desempenho
- Referência mínima de desenvolvimento: **Intel Core i3-1215U, Intel UHD Graphics (64 EUs), 12 GB RAM, 60 Hz, Windows**.
- **Zero alocações por frame** em loops quentes (`update`, animação, IK, física, render): reutilizar `Vector3`, `Quaternion`, `Euler` e `Matrix4` pré-alocados.
- Preservar compatibilidade simultânea entre **Solo**, **Treino** e **Multiplayer LAN**.

## 4. Honestidade Técnica na Validação
Separe sempre os níveis de verificação no relatório final:
1. Teste unitário / geométrico / matemático.
2. Teste de integração / layout / pacote desktop.
3. Validação visual real em WebGL no navegador/Electron.
4. Teste real em partida no Windows e em rede LAN real.

**Regra crítica:** passar em teste matemático ou cena simulada **NÃO** prova que uma animação ou efeito está visualmente bom. Se não executou WebGL real ou Windows real, declare isso explicitamente.

## 5. Roteamento de Agentes Especialistas
Antes de atuar em um subsistema, leia o perfil correspondente em `.agents/`:
- Animações, Viewmodel, 3ª pessoa, materiais de braço ou preview -> `.agents/animation-engineer.md`
- Física, servidor Python, LAN, portas ou Electron -> `.agents/physics-lan-guardian.md`
- Bots, navegação ou evolução da IA -> `.agents/ai-tactical-architect.md`
- Testes, versionamento, documentação e entrega de ZIPs -> `.agents/qa-release-auditor.md`
- Áudio, DSP, mixagem, importação ou laboratório sonoro -> `.agents/audio-director.md`

- Pacotes de áudio personalizados são opcionais e separados do banco original; não os publicar sem licença de redistribuição.

- Renderer, materiais, iluminação, LOD e laboratório gráfico -> `.agents/graphics-engineer.md`

## 6. Convenções de código
- Consulte `docs/architecture/code-style.md` e `.editorconfig`. Separe alterações de formatação de alterações funcionais.
- Não remova código sem auditoria de consumidores, incluindo HTML, IPC, imports dinâmicos e ferramentas. Preserve os módulos protegidos e execute as baterias de regressão.
