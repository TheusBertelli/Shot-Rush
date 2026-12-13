# 1.1.5 — Frame Pacing hotfix

O usuário relata stuttering severo acima de 60 FPS e frame time irregular mesmo a 60 FPS com VSync desligado na 1.1.4. Não há relatório da 1.1.4 anexado. Os relatórios anteriores são curtos e não comprovam a causa dos travamentos.

## Evidências no código

O caminho ativo desbloqueado da 1.1.4 encadeia timer e rAF, agenda antes do trabalho e usa um deadline acumulado que pode encurtar o intervalo seguinte quando um callback chega tarde. O caminho sincronizado também pode descartar callbacks do compositor quando o limite coincide com a frequência do monitor. São riscos de pacing, não uma causa comprovada de todo o stuttering no Windows.

## Alterações

- Modo sincronizado: rAF como relógio único; no Electron, quando o limite é pelo menos a frequência informada do monitor (tolerância de 1 Hz), não aplicar um segundo gate. Limites inferiores continuam disponíveis.
- Modo experimental: timer monotônico direto, agendado ao final do trabalho, atraso arredondado para cima, mínimo de 1 ms; o próximo deadline é calculado do início efetivo do frame aceito, não de uma série de deadlines atrasados. Não garante periodicidade exata: timers podem atrasar e o compositor Windows pode apresentar quadros de forma diferente. Teto de 120 FPS preservado.
- Preferência antiga `frame-policy.json` sem revisão é interpretada como sincronizada; nova escolha explícita grava revisão 2. Não apaga sensibilidades, gráficos ou outras preferências.
- A captura registra histograma de intervalos e estatísticas da diferença absoluta entre intervalos consecutivos. As métricas são dos frames submetidos pelo loop JS, não dos quadros exibidos pelo monitor.
- Mantém interpolação visual Solo anterior, física 120 Hz, LAN 30 Hz, renderer, Bloom, áudio, mapas e regras de combate.

## Teste controlado

Use a mesma resolução, mapa Foundry, três bots, escala 100%, sombras baixas, superfícies médias, partículas baixas, Bloom e antisserrilhamento desligados; desative resolução adaptativa durante a comparação para manter a carga igual. Depois de aquecer a partida, registre pelo menos 60 s de gameplay contínuo e exporte cada relatório antes de trocar a configuração.

1. VSync ligado, limite 60; confirme após reiniciar.
2. VSync desligado, limite 60; confirme e reabra. Se injogável, interrompa.
3. Apenas se o segundo cenário for aceitável, VSync desligado, limite 90; não teste 120 até estabilizar.

Compare P95/P99, 1% Low, máximos, histogramas, variação entre frames consecutivos, GPU e CPU. O relatório não mede apresentação física, temperatura ou filas do driver. Caso o modo sincronizado continue ruim, compare com a última versão efetivamente fluida e investigue em Windows real antes de introduzir outras alterações.

A validação de lógica em Linux não certifica o comportamento do Electron Windows nem o frame time físico. O ZIP-base não inclui Electron/Three.js instalados.
