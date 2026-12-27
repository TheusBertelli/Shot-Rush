# Testes — Shot Rush

Versão atual 2.4.0. Use Node 22.23.5 para reproduzir os testes geométricos. Execute os comandos na raiz do projeto.

- `javascript/<domínio>/`: testes Node, incluindo simulações locais e verificações estáticas. Alguns arquivos cobrem mais de um subsistema.
- `python/<domínio>/`: testes unittest de regras, simulação e componentes locais.
- `integration/javascript/`: testes mistos que executam Python para verificar paridade, ou iniciam o servidor desktop e usam sockets locais.
- `integration/python/`: arquivos mistos que usam servidor HTTP/WebSocket real; também incluem os testes de simulação associados. Não foram divididas classes nem alteradas asserções nesta etapa.
- `fixtures/{physics,combat,ai,maps,doubles}/`: dados e substitutos compartilhados pelos testes. Não editar os resultados esperados apenas para aprovar uma regressão.

## Verificações da série 2.x

- `node --test tests/javascript/gameplay/duel.test.js` cobre as rodadas locais e a saída da base.
- `python -B -m unittest tests.python.gameplay.test_duel` cobre a autoridade do servidor, a interrupção de conexão, o pareamento e o retorno nos nove mapas.
- Confira o [roteiro manual da versão 2.4.0](../docs/releases/2.4.0.md) no Windows e em LAN.

- `python -B tools/validation/check-kill-feedback-138.py` exercita os dez níveis e o 11º abate, movimento reduzido e limpeza em três tamanhos de tela no Solo e na LAN.
- `python -B tools/validation/check-ffa-hud.py` confere as posições do banner, das medalhas e das assistências no HUD.
- `node --test tests/javascript/ui/combat-notification-stability.test.js tests/javascript/audio/audio-match-result-134.test.js` testa substituições rápidas, agrupamento e interrupção de sons pendentes.

- `node --test tests/javascript/maps/field-fixes.test.js` verifica trocas, dano direto, contatos e saltos nos dois sentidos de subida.
- `python -B -m unittest tests.python.physics.test_ramp_launch tests.python.network.test_arena_entry` testa inclinação, entrada, compra e impactos no servidor.
- `node tools/maps/check-long-lanes.mjs ../base` compara a árvore atual com uma cópia da versão anterior informada pelo caminho. A medição usa as mesmas origens e direções nos dois lados.

- `python -B -m unittest tests.python.network.test_arena_entry -v` cobre entrada, compra, retorno e reconexão.
- `node --test tests/javascript/animation/vanguard-motion.test.js tests/javascript/ui/arena-locale.test.js` cobre quedas, localização e combate.
- `node tools/validation/check-asar.cjs` verifica a leitura dos ícones na plataforma de build após instalar as dependências desktop.

Execute `python -B tools/maintenance/version.py --check`, `npm test` e `node tools/validation/check-vanguard-budget.mjs`. Com o servidor no endereço local, rode também `python -B tools/validation/check-gamepad.py`. O script usa Chromium via Playwright e dispositivos simulados. Para validar a experiência, confira Xbox, DualShock 4 e DualSense em equipamento físico, incluindo reconexão, pausa e remapeamento. No laboratório de áudio, ouça os três finais e seus loops até a segunda passagem. Confira os passos da Foundry com fones e caixas.

## Revisão 1q

Execute `node --test tests/javascript/animation/vanguard-operators.test.js tests/javascript/animation/vanguard-arsenal.test.js tests/javascript/audio/audio-bank.test.js tests/javascript/ui/arena-session.test.js`. Os testes verificam a visibilidade dos olhos e das têmporas, a profundidade das peças da AWP em 24 poses, os seis sons de madeira e os números do HUD sem mudança de classificação. Veja o [roteiro de conferência](../docs/releases/1.6.x/1.6.2-ffa-face-awp.md).

## Revisão 1p

Execute `node --test tests/javascript/ui/arena-session.test.js`. Os casos usam um DOM simulado para os atalhos, a montagem dos dois modos, a sequência de resultado e o cancelamento do áudio. Com Playwright e Chromium disponíveis, rode também `python -B tools/validation/check-ffa-hud.py`, `python -B tools/validation/check-menu-layout.py` e `python -B tools/validation/check-match-result-134.py`. Verifique os sons e a interface no [laboratório local](http://127.0.0.1:3000/labs/session-preview.html) e depois em jogo. A homologação dos EXEs exige uma execução real do [workflow](../docs/guides/desktop.md#github-actions).

## Revisão 1o

Execute `node --test tests/javascript/animation/vanguard-detail.test.js` para verificar as transições, o reaparecimento, a troca de equipamento e a recarga da M870. Rode `node tools/validation/check-vanguard-budget.mjs` para contar a geometria em primeira pessoa e repetir a amostragem de Foundry e Metro. As somas das vistas são contagens de cena. Para medir o tempo por quadro, siga o [roteiro da etapa 8](../docs/releases/1.6.x/1.6.2-vanguard-lod.md).

## Revisão 1n

Execute `node --test tests/integration/javascript/spray-control-1n.test.js tests/javascript/graphics/column-walk-1n.test.js` com Python disponível. As duas cópias de `weapon-handling-trace.json` refletem a dispersão acumulada da AK. A verificação exige os mesmos valores no servidor, na previsão e no Solo. No laboratório tático, confira o disparo 10 da AK a 100, 215 e 300 ms. No laboratório de animações, compare a caminhada em primeira pessoa e de perfil.

## Revisão 1m

Execute `node --test tests/integration/javascript/spray-1m.test.js tests/javascript/graphics/contact-response-1m.test.js` com Python disponível. Verifique também a inspeção em primeira pessoa nos dois lados do comparador. No laboratório tático, alterne entre as três automáticas e confira a retomada do padrão da M249 no disparo 33. O gráfico isola os deslocamentos angulares antes da dispersão e do movimento da câmera.

## Etapa 8.5

Após editar as plantas em `public/data/maps` ou a física em `server/data/rules.json`, rode `node tools/maps/sync-competition.mjs` na raiz. Confira as diferenças nos dados gerados e execute `node --test tests/javascript/maps/competitive-85.test.js`. A auditoria usa o grafo de movimento, raios contra sólidos e posições iniciais. Valide o ritmo dos confrontos em partida separadamente.

## JavaScript (Node 22)

```sh
npm test
npm run test:js -- --list
npm run test:js -- combat weapons
npm run test:js -- ui gameplay
npm run test:integration
```

O executor descobre arquivos `*.test.js` nos diretórios de cada categoria, aceita uma ou várias categorias, rejeita categorias desconhecidas e propaga o status de falha. Os testes de integração JS iniciam seus próprios processos quando necessário. Para AI completa: `npm run test:js -- ai integration`.

## Python

```sh
python -B -m unittest discover -s tests/python -t . -v
python -B -m unittest discover -s tests/python/combat -t . -v
python -B -m unittest tests.python.gameplay.test_ffa_performance -v
```

Para a bateria completa e a integração, inicie o servidor local em outro terminal (`python -B -m server.app`) e aguarde `/api/status`. A porta padrão é 3000; se usar outra, defina `PORT` igualmente nos dois terminais. Use `HOST=127.0.0.1` se quiser restringir a execução à máquina local. Não é necessário alterar firewall. A integração Python inclui conexões WebSocket reais no loopback.

```sh
python -B -m unittest discover -s tests -t . -v
python -B -m unittest discover -s tests/integration/python -t . -v
```

No PowerShell, por exemplo, `$env:PORT = '31987'`. No cmd, `set PORT=31987`. Em Bash, `export PORT=31987`. Use a mesma porta ao iniciar o servidor.

## Arsenal e apresentação

Com o servidor ativo, execute `python -B tools/validation/check-armory-layout.py` para verificar menu, compra, remoção, idioma e foco em seis resoluções. O teste usa Playwright e Chromium. A variável `CHROMIUM_PATH` permite selecionar um executável existente.

Depois de alterar as malhas em primeira pessoa, regenere as nove miniaturas com `python -B tools/generators/armory-previews.py` usando o servidor local na porta 3000. O gerador usa o renderizador WebGL do jogo. O cliente lê os WebP prontos e funciona offline.

## Manutenção

O manifesto `docs/audits/organization-stage3-moves.json` registra todos os caminhos antigos e novos. Nomes históricos foram mantidos quando identificam contratos de versões anteriores. Geradores de fixtures continuam em `tools/generators/` e não devem ser executados sem intenção explícita de atualizar os dados esperados. Verificações DOM com Chromium permanecem em `tools/validation/`; testes automatizados não substituem partidas reais em WebGL nem testes Windows/LAN físicos.
