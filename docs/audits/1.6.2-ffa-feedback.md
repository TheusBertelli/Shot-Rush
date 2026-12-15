# Auditoria da hotfix.1 — visibilidade do FFA

Base: 1.6.2-hotfix.1 completa. Revisão complementar, sem alteração de versão ou regras de partida. Não é a etapa TDM.

## Diagnóstico
- Solo: `SoloMatch.reset` e `BotSquad.reset` criam o estado FFA; `Arsenal.hurt` registra dano, assistências e eliminações; `recordDamage` em `main.js` chama `ffaStanding` e `presentFFAMedal` para o jogador vivo. `standings` fornece os pontos ao HUD.
- LAN: `Match.hurt` calcula os mesmos eventos; `snapshot_shared` envia os dados FFA e `onEvent` apresenta a medalha local. O HUD compartilhado `topScore` recebe esses dados.
- A interface anterior mostrava os pontos e assistências somente no TAB/final. A mensagem de rivalidade durava 1,5 s. Os marcos de sequência reaproveitavam amostras de confirmação antigas, em volume .26. A apresentação nova era muito discreta; não há evidência de ausência das regras no Solo da distribuição auditada.

## Alterações
- HUD permanente com pontos, assistências, sequência atual e melhor sequência, apenas FFA. Mesmos dados em Solo e LAN.
- Medalha destacada, identificada como destaque FFA, acima da mira, com 2,8 s de duração. Sons dos marcos em volume .40 e atraso .65 s (antes .26 e .45 s). Nenhum WAV novo. Não se afirma que a mixagem já foi aprovada por audição humana.
- Regras, servidor, mapas, economia, física, IA, treino e demais modos inalterados.

## Validação nesta revisão
- 18/18 testes JS focados (FFA, HUD, combat polish); 4/4 testes Python FFA.
- 6/6 cenários Chromium do validador FFA ampliado (Solo e LAN, 390x844, 1366x768 e 1920x1080). Dados produzidos pelo Arsenal/SoloMatch/BotSquad e pelo Match Python: 0, 300 pontos após três eliminações, 350 após uma assistência; sequência 3, assistência 1; eventos domination e streak-3. Renderização real de DOM do HUD compartilhado, isolamento TDM, tabelas e medalha sem sobreposição com confirmação de abate.
- Validador geral de menus: seis cenários aprovados antes do timeout; não concluído. Interface desktop não foi executada nessa chamada. Suítes integrais não foram reexecutadas. Não foi realizada partida WebGL, audição real, teste no Windows ou em rede física. Não é possível verificar a pasta instalada no computador do autor.

## Instalação
Extrair o patch complementar na raiz da hotfix.1. Fechar jogo/servidor antes. Reabrir e testar Solo > Todos contra todos. Se estiver usando o executável empacotado, é necessário reconstruí-lo com o código atualizado ou testar pelo servidor local. Nenhum arquivo deve ser excluído.
