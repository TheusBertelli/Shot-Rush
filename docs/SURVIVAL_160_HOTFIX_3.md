# 1.6.0-hotfix.3 — Survival Mechanics

Base: 1.6.0-hotfix.2. Protocolo LAN 1, física 120 Hz, servidor 30 Hz.

## Diagnóstico e decisões

A regra anterior recuperava todos os carregadores e reservas a cada eliminação, inclusive slots não equipados. A recuperação de vida e armadura começava após cinco segundos e era interrompida pelo dano causado ou recebido, mas não por um disparo sem acerto. A calibração procura reduzir sequências de combate sustentadas por reabastecimento completo sem eliminar a recompensa por eliminação. Não há dados de partidas humanas suficientes para afirmar que o equilíbrio final foi atingido.

## Implementação

- Parâmetros compartilhados em `server/data/rules.json` (`physics.survival`), exportados ao cliente em `movement-rules.js`.
- Espera de seis segundos sem dano recebido, dano causado ou disparo efetivo; 4 HP/s e 4% da capacidade do colete por segundo (1 ponto/s leve, 2 pesado). Cliques sem munição não reiniciam a espera. Recuperação limitada aos máximos, nunca revive um ator morto. A faixa verde do HUD acompanha a nova espera.
- FFA/TDM: por eliminação, a arma equipada em uso recebe até metade da capacidade do carregador, arredondada para cima; as reservas de cada arma do kit recebem até uma capacidade de carregador, limitadas à reserva nominal. A arma secundária não recebe munição no carregador. Com faca em uso, apenas reservas são recompostas. Não recupera vida/armadura, não altera cooldown. Caso uma reposição altere o carregador em uso durante uma recarga, esta é encerrada, inclusive por cartucho. Não há recompensa de munição para autor já morto ou por suicídio; dano protegido/amigo não concede recompensa.
- No Campo de treinamento, a instância do Arsenal mantém reabastecimento completo após eliminação; respawns continuam com recursos completos em todos os modos.
- `arsenal.js` e `server/match.py` usam regras correspondentes; LAN continua autoritativo e exibe estado confirmado. O escalonamento temporal de Solo/LAN foi preservado; a comparação de funções não é prova de sincronização sob latência real.

## Preservação

As regras de dano, arma, preço, cadência, recarga nominal, penetração, recuo, movimento e economia não mudaram. A comparação estrutural de rules.json confirma que somente a chave survival foi adicionada. 253 arquivos selecionados (193 WAVs, arquivos de mapas/navegação, física, agendador e módulos de combate protegidos) são idênticos à base. O kit permanece de até duas armas mais faca, 8 créditos. Sem novas dependências ou alterações de firewall.

## Validação

- Node: primeira suíte completa 732/733; único erro em `match-flow.test.js`, que esperava recuperação fracionária após 5,5 s. Atualizada a expectativa para 6,5 s (2 HP, 0,5 de colete leve); reexecução focal final 35/35. A suíte integral JS não foi repetida após a alteração do teste.
- Python: primeira suíte 107/110; três erros de conexão porque o servidor não estava pronto. Reexecução desses três com servidor ativo: 3/3. Reexecução integral com servidor ativo: 110/110 em 48,1 s.
- Comparação direta de estados JS/Python: 120 amostras de regeneração e 336 de recompensa, todos iguais (tolerância numérica 1e-9 na regeneração). Combinações sintéticas, inclusive kits que não necessariamente seriam compras válidas.
- Layout: nove cenários de menus aprovados; validadores de desktop aprovados em DOM, não executável Windows.
- Não foram executadas partidas humanas, renderização WebGL real ou benchmark em Intel UHD. A calibração precisa de avaliação prática, especialmente em partidas longas e com armas de carregadores pequenos.

## Instalação

Aplicar PATCH sobre 1.6.0-hotfix.2. Todos os clientes LAN devem utilizar a mesma versão. Não é necessário excluir arquivos. Commit: `balance(combat): tune regeneration and limit elimination ammo rewards`.
