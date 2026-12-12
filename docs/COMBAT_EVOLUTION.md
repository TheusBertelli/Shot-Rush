# Combat Evolution — v0.4.3

Aplicação: encerrar o servidor 0.4.2, fazer backup, extrair o patch de modo a mesclar a pasta arena-afterglow com a existente, preservar public/vendor, iniciar iniciar_lan.bat e atualizar todos os navegadores com Ctrl+F5. O projeto completo também necessita do Three.js que já estava instalado. Não há dependências novas. Não misture clientes de builds diferentes.

## Regras
- A eliminação válida restaura carregadores e reservas de todas as armas e o colete atual, não a vida. A recarga desnecessária é cancelada, sem zerar cooldown de disparo. Autoeliminação não concede recompensa.
- Colete leve: 25 HP, 1 CR; pesado: 50 HP, 2 CR, velocidade multiplicada por 0,95. Sem colete: grátis. Dano consome colete antes da vida. Dois slots pagos, faca grátis e orçamento total de 8 CR, incluindo colete. Em partidas, a escolha se aplica no próximo respawn; no treino é imediata, preservando a proteção restante até regenerar. Bots utilizam créditos disponíveis para proteção.
- Regeneração: após seis segundos sem causar ou sofrer dano, 4 HP/s, e 1 ou 2 pontos de colete/s (4% do máximo), sem exceder os limites. Dano em colete também reinicia o intervalo.
- 16 pontos de nascimento por mapa, sorteio entre candidatos próximos da melhor pontuação, penalidade por visibilidade, ocupação, mortes recentes (10 s) e preferência por evitar os últimos três pontos. Proteção 2 s, cancelada ao atacar. Em situações sem alternativas seguras pode haver repetição.
- Bazuca: raio 4,94 m (+30% de raio, +69% de área circular), dano de área base 97,5 antes de distância e arredondamento; dano direto 100, não cumulativo. Dano próprio 65% do dano de área calculado, knockback proporcional, sem dano/impulso em aliados. Projétil visual +10%, não altera raio físico do raycast. Recarga 3,1 s. Efeito com clarão, expansão, partículas e fumaça de vida limitada.
- Atlas: 100/200 munições, 29 dano, recuo base -30%, 10 a 13 tiros/s em 1,2 s; ADS 13/s e zoom 1,15x, mobilidade 76% antes do colete. Estabilização progressiva até 60% da dispersão, padrão de recuo estilizado e agachamento mais estável. Recarga 4,2 s.
- Pulse: 45/180, dano arredondado para 34, recuo -10%, dispersão inicial -15%, queda de dano a partir de 8 m, alcance 40 m, recarga 1,65 s.
- AK-47: 40 dano, 30/90, 600 RPM nominais, 2,2 s, mobilidade 94%, custo 4 CR. Modelo procedural próprio em primeira pessoa. Precision: 125 de dano base; colete pesado resiste a um acerto no torso.

## Recursos complementares
HUD de colete, regeneração, quebra de proteção, direção de dano, medalhas de eliminações duplas/triplas e sequência, minimapa sem inimigos revelados, assistências em equipe (20+ dano nos 8 s anteriores), estatísticas, inspeção visual F, câmera de aliado durante respawn TDM, campo de alvos móveis. Não há vantagens de poder por medalhas. Valores preliminares, ajustar após partidas reais. As interfaces gráficas e áudio precisam de validação prática; Three.js não está presente no ambiente de teste.

## Testes
`npm test` (somente para desenvolvimento, não para jogar), `python -m server.app` em terminal separado e `python -m pytest -q tests/test_server.py tests/test_lan.py tests/test_evolution.py`. O teste de evolução verifica orçamento, recuperação, proteção, cadência, respawns e assistências. O navegador deve ser testado em Solo e em LAN: compra, proteção, morte, bazuca, recarga, controle de mira, minimapa e observação de aliado.
