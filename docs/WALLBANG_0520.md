# 0.5.20 — Wallbang / coberturas modulares

Atualização exclusivamente do jogo fictício. Os custos de penetração são abstrações de balanceamento, não dados de armas ou materiais reais.

## Mapas e geometria

- Nove mapas ativos regenerados por `tools/generate-arenas.py`. São 48 caixas: 38 baixas (1,25 × 1,25 × 1,20 m) e 10 altas (1,50 × 1,50 × 1,85 m). Metro e Courtyard não possuíam caixas de cobertura de madeira e mantêm seu estilo; as arenas legadas não entram no catálogo jogável.
- A cobertura maior é composta de módulos com centros distribuídos dentro da área original. Alguns obstáculos ficaram mais estreitos; a altura alta foi usada em pontos selecionados de Oasis, Industrial Zone e Compound. A simetria rotacional de Resoforge é preservada.
- Caixas têm texturas por proporção da face (`crateLow`, `crateTall`, tampo quadrado `crate`). As faces internas não são desenhadas, a faixa de rodapé não divide as caixas, e os mesmos blocos físicos alimentam preview, radar, navegação e servidor. Paredes perimetrais e barreiras de respawn possuem `penetrationBlocked`.
- `generate-lan-data.mjs` regenera os grafos e regras. Grafos de Metro e Courtyard permanecem idênticos, pois não mudaram seus obstáculos. O SVG inicial de Foundry foi regenerado.

## Penetração de hitscan

Classes: alta = Precision e Atlas, média = AK, baixa = Pulse, Sidekick e Breach, nenhuma = Comet e faca. `config.js` e `surfaces.js` fornecem parâmetros de jogo, exportados para `server/data/rules.json`; `castShot` e `cast_shot` calculam o intervalo de interseção com as superfícies convexas. O dano residual é multiplicado pelo saldo proporcional da reserva de penetração; queda por distância, zona corporal e colete continuam válidos. Menos de 15% da reserva original ou terceira superfície bloqueia o disparo. O chão, perímetro e telas de proteção do respawn nunca são penetrados. Não altera visibilidade, colisões de movimento, dano explosivo ou simulação de foguetes. Tiros em pellet são calculados separadamente e somados por alvo antes da aplicação de dano. Uma eliminação recebe o indicador wallbang quando algum pellet que causou dano atravessou cobertura. O cliente não declara dano ou penetração ao servidor; a predição de rastros da escopeta é somente visual.

## Feedback

Entradas e saídas registradas por material, partículas de saída maiores e direcionadas à face externa, marca de impacto, rastros com continuidade após a cobertura. Áudio usa as amostras locais já remasterizadas com ganho e pitch menores, limitando a dois grupos de penetração por disparo. Kill feed com SVG da arma e SVG adicional de wallbang; confirmação local identifica o abate. Loja apresenta classe sem aumentar o número de células de atributos; Comet indica ausência de penetração no cabeçalho e mantém o raio exato. Faca permanece sem penetração.

## Testes

- 378 testes JavaScript, 54 testes Python (servidor HTTP/WebSocket em execução), 53 casos no fixture de paridade JS/Python, 132 verificações isoladas Chromium em 1366×650, 1366×768 e 1920×1080, 9 arenas aprovadas pelo validador de arquitetura.
- O teste anterior de bloqueio da Breach foi ajustado para uma cobertura de concreto mais espessa; novos testes cobrem materiais, quinas, limites e agregação de pellets.
- Limitações: a biblioteca Three.js não está no pacote e não foi possível renderizar WebGL ou executar partidas reais nesta máquina. Os testes de interface são isolados e a validação de LAN é automatizada localmente. A percepção dos efeitos, desempenho e balanceamento com jogadores humanos requerem teste prático. Não há alteração de preço, cadência, dano base, vida, colete, configurações de mouse ou banco WAV.
