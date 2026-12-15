# Arena Afterglow 1.6.0-hotfix.2 — Damage & Weapon Balance

Base: ZIP completo 1.6.0-hotfix.1. Etapa 3 da Combat Evolution. Todos os atributos são valores de um FPS fictício, não dados de armas reais.

## Diagnóstico e escopo

A auditoria de `public/js/weapons/config.js`, `ballistics.js`, `arsenal.js`, `survival.js`, `server/data/rules.json` e `server/match.py` identificou diferenças de utilidade entre as categorias. A escolha foi uma calibração inicial conservadora, não um rebalanceamento radical. Não há telemetria de partidas humanas para determinar taxa de vitória ou escolha por arma.

- MP5: menor queda de dano no limite de alcance virtual (`falloff` 0,30 → 0,40). Dano base preservado.
- AK: redução gradual de eficiência à distância (`falloffStart` 22 → 16; `falloff` 0,70 → 0,60). Dano base preservado. A transição mantém a fórmula existente.
- Helios: dano base virtual de 32 → 38. Preço, cadência, ausência de penetração e perfil de manipulação preservados.
- USP, M249, AWP, M870, RPG e faca: atributos preservados. Na faca, `damageFor` do cliente retorna o dano fixo, como já ocorria no servidor e no caminho de combate do cliente. A mudança unifica o helper, não altera o dano efetivamente aplicado.
- A revisão de penetração não justificou modificação sem dados de partidas. Todos os materiais, classes, limites e cobertura rígida existentes permanecem intactos. O padrão fixo de nove projéteis da escopeta, a explosão e o autodano do lançador foram mantidos.
- Economia: orçamento 8, dois slots pagos e faca, preços e armaduras inalterados. Todas as combinações ordenadas de dois equipamentos com os três níveis de armadura foram verificadas. Nenhuma mudança de equipamento na IA foi necessária.

## Métricas reproduzíveis

`node tools/benchmark-damage-balance-160.mjs` compara o snapshot original dos atributos com os atuais. A matriz contém 222 amostras sintéticas de dano, das quais 53 diferem, e 36 cenários de tempo nominal para os três equipamentos calibrados. Os tempos supõem acertos idênticos, vida/escudo iniciais completos, sem erros, recarga, regeneração, proteção ou latência e sem quantização dos ticks. Não equivalem a desempenho real ou equilíbrio comprovado. O lançador é excluído da matriz genérica porque possui uma lógica própria de área e deslocamento de projétil, protegida nesta versão. O benchmark de tempos não inclui a escopeta ou a metralhadora de cadência variável. As regras da faca na base são avaliadas segundo o dano fixo já aplicado pelo jogo.

## Verificação

- Primeira suíte JS: 722/728 aprovados. Seis falhas: expectativa antiga de dano da Helios e cinco verificações de versão em regex. As expectativas foram atualizadas sem remover as verificações; reexecução de todos os arquivos afetados e dos testes novos: 33/33 aprovados. Não houve uma segunda execução integral.
- Testes focados anteriores: 41/41 aprovados.
- Seis novos testes JS: identidade dos atributos, economia, curvas de dano, preservação da faca e absorção de escudo. Dois testes Python novos: 222 amostras JS/Python e economia. Suíte Python completa com servidor local na porta 19473: 107/107 aprovados.
- Layout Chromium: 9/9 cenários. Validador desktop DOM/IPC: aprovado.
- Comparação com ZIP base: 258 arquivos protegidos selecionados idênticos byte a byte, inclusive 193 WAVs, arquivos de mapas e navegação, física, regras de manipulação, câmera, sobrevivência, implementação do servidor de combate, outbox e agendadores de FPS. Os campos não relacionados às armas de `rules.json` são semanticamente idênticos.
- Sem dependências novas, sem mudança de protocolo (LAN 1). Todos os clientes devem atualizar juntos.

## Limitações e instalação

A calibração é inicial; não prova equilíbrio em partidas humanas. Não foi executado WebGL, benchmark de FPS na Intel UHD, build Electron Windows ou LAN físico. Os testes HTTP/WebSocket foram locais em Linux. Aplique o PATCH na raiz do projeto fonte 1.6.0-hotfix.1 após backup; não é atualização de um executável instalado. Nenhuma exclusão de arquivo necessária. A verificação de reconstrução byte a byte é realizada no empacotamento.

Próxima etapa: Survival Mechanics — vida, escudo, regeneração e recompensas por eliminação; sem antecipar mudanças nesta versão.

Commit: `balance(combat): refine fictional weapon damage curves and preserve loadout economy`
