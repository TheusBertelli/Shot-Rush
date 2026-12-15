# Arena Afterglow 1.6.0 — Combat Evolution (primeira etapa)

Base: 1.5.5. Protocolo LAN 1. Esta atualização inicia a evolução do combate; não é uma aprovação definitiva do gunplay nem um rebalanceamento global.

## Diagnóstico e implementação

1. A mira dinâmica calculava a dispersão genérica para o lançador, embora a regra do disparo use exclusivamente a penalidade de movimento. `shotSpread()` em `weapons/config.js` centraliza a seleção da regra existente e é usada pelo Arsenal, mira em Solo/LAN e previsão visual dos pellets LAN. A regra balística anterior é preservada. A mira é um indicador visual limitado, não uma projeção geométrica exata do cone. A abertura reage mais rapidamente que o fechamento (taxas exponenciais 42 e 18 s⁻¹), preserva limites 3–25 px e respeita movimento reduzido. Escritas CSS são evitadas quando o valor arredondado não muda.
2. Solo mantinha `held` congelado quando o gatilho estava pressionado durante recarga ou equipagem. LAN já reduzia esse estado. Solo agora aplica a mesma ordem e taxa de decaimento e o mesmo critério de disparo permitido. Isso corrige a diferença de comportamento da estabilidade/cadência dinâmica já existente da metralhadora. O estado cosmético `recoil` é zerado ao trocar de arma no servidor e na previsão LAN, assim como no Solo. O recuo efetivo de câmera, a cadência nominal e os parâmetros de estabilidade não foram reescritos.
3. Helios possui perfil de impulso visual próprio, em vez de herdar a apresentação genérica de rifle: kick 0,36, recuperação 29, flash 30 ms. O impulso adicional da primeira pessoa é atenuado progressivamente no ADS e na opção de movimento reduzido. Os componentes cinemáticos de disparo também recebem atenuação para movimento reduzido antes da interpolação; recarga, IK e manipulação permanecem. A alteração não move o raio balístico nem muda o dano. Os valores são ajustes cosméticos a validar visualmente.
4. Feedback de dano recebido usa quantidades confirmadas: âmbar/vermelho para perda de vida, ciano para perda exclusiva de armadura. A intensidade possui teto e decai exponencialmente, com menor intensidade em movimento reduzido. No LAN os eventos `hurt` são prioritários; a diferença de snapshot é fallback quando não há evento novo correspondente. O efeito é periférico, não intercepta entrada e é limpo ao renascer. Nenhuma informação oculta de adversários foi adicionada.

## Validação

- `npm test`: 711/711 na reexecução integral. Cinco referências de versão escapadas foram corrigidas após a primeira execução (706/711); 21 testes de release/interface passaram na reexecução focada.
- `PORT=3096 python -B -m unittest discover -s tests -v`: 104/104 na reexecução integral, com servidor local da versão. A primeira execução (102/103) encontrou uma fixture antiga de escopeta dependente da orientação aleatória do alvo. A auditoria observou resultados distintos para orientações 0, π/4 e π/2. A fixture agora fixa a orientação frontal para testar a eliminação agrupada sem mudar o dano ou reduzir o critério de aprovação. Também foi adicionado um teste de troca de arma autoritativa.
- Sete testes JS específicos: equivalência da regra de dispersão, estabilidade em recarga, troca de arma, perfil da Helios, abertura da mira e dois testes de dano/armadura.
- `tools/check-menu-layout.py`: 9/9 (390×844, 1366×768, 1920×1080, três páginas); `tools/check-desktop-layout.py`: aprovado em Chromium isolado.
- Teste isolado em Chromium com CSS e módulo de feedback reais: perda de 25 de armadura produziu opacidade 0,331 e cor RGB(97,155,170); perda de 40 de vida produziu 0,542 e RGB(197,76,49); movimento reduzido 0,244; reset 0; pointer-events none. Não é uma partida renderizada.
- Nenhuma validação visual 3D em WebGL, benchmark de GPU, partida humana ou teste no Electron Windows foi realizado nesta etapa. Não há evidência de ganho de FPS ou aprovação artística. Testes de cenas de animação usam double de Three.js, não renderização real.

## Proteções

Os 193 WAVs, 22 JSONs do diretório world, regras de física, frame pacing, política desktop, parâmetros de dano/economia/cadência, hitboxes, penetração, mapas, bots e sistema de descoberta LAN foram preservados. O decaimento `held` corrigido pode alterar a cadência efetiva da metralhadora imediatamente após uma recarga, tornando Solo coerente com o servidor; não se trata de alteração da cadência nominal.

## Instalação e próximos passos

Aplicar PATCH sobre 1.5.5 com jogo/servidor fechados. Nenhuma exclusão manual. Alternativa: extrair o ZIP completo. Todos os participantes LAN devem usar a mesma versão. Sem dependências externas novas.

Testar em Campo de treinamento e Solo, comparando rifle convencional, Helios, metralhadora antes/depois de recarregar, escopeta e lançador; alternar ADS, escudo e movimento reduzido. Testar o mesmo em LAN. Próxima subetapa proposta: auditoria de balanceamento por categoria, comportamento efetivo do recuo e recuperação, curvas de precisão, dano por região/distância, regeneração e armadura, com comparações Solo/LAN e aprovação prática. Não avançar para o sistema de treinamento 1.6.1 antes de consolidar a experiência de combate.
