# Arena Afterglow — 1.6.0-hotfix.4: Combat Polish & Stability

Base: 1.6.0-hotfix.3. Última etapa de Combat Evolution. Física 120 Hz, servidor 30 Hz, protocolo LAN 1. Sem mudanças na jogabilidade nominal.

## Diagnóstico e implementação

- A apresentação local de eventos LAN dependia apenas do identificador do evento e da vida atual. Snapshots coalescidos podem conter eventos de antes de um renascimento. `server/match.py` acrescenta `actorGen` e `targetGen` quando aplicáveis, preservando tags explícitas e as regras autoritativas. O módulo `network/combat-feedback.js` separa gerações e evita que um evento de dano antigo impeça a apresentação de uma diferença de vida/armadura confirmada no snapshot atual. Tags ausentes mantêm compatibilidade de leitura; recomenda-se atualizar os participantes juntos.
- `network/lan.js`: confirmações de disparo/impacto, dano, indicador direcional, morte local e sons locais de recarga/equipagem não devem ser apresentados como pertencentes a uma vida nova quando as tags indicam outra geração. O histórico de eliminações e efeitos no mundo continuam sendo tratados; nenhuma eliminação, ponto ou evento autoritativo é descartado. Impactos de projéteis continuam associados ao estado autoritativo na emissão; esta etapa não redefine propriedade ou recompensas de projéteis.
- `ui/combat-hud.js`: helper de limpeza dos indicadores transitórios (hitmarker, medalha e dano direcional), inclusive cancelamento dos timers e estágios de animação. Integrado a morte, renascimento e fim da partida; LAN também limpa indicadores e vinheta na desconexão. O dano fatal pode continuar com seu efeito periférico até o renascimento, como antes.
- `audio/audio.js`: cancela apenas amostras de confirmação ativas/agendadas e zera o limitador temporal de confirmações nas transições de renascimento e fim da partida. Sons do ambiente, música, resultado e banco original ficam intactos. A alteração não redesenha o fallback procedural nem altera a mixagem, volumes ou o conteúdo dos WAVs.
- `main.js`: treino apresenta a vinheta de vida/colete ao receber dano, e a limpa ao renascer. Mantém os alvos passivos e o menu F3. Não altera auto-dano, vida, munição ou escudos.
- Versionamento, instruções de instalação, changelog e referências de cache atualizados. Sem dependências novas ou exclusões manuais.

## Preservação

`server/data/rules.json` idêntico à base. Os 193 WAVs, arquivos de mapas e navegação, física, regras de arma, balística, animações/IK, inteligência artificial, frame pacing e política desktop não foram modificados. O escopo foi limitado a problemas concretos de apresentação/sincronização; não houve redesign dos modelos ou das animações das armas. Os atributos, economia e recompensas da hotfix.3 continuam intactos.

## Validação

- JavaScript: primeira execução 731/736; cinco expectativas de cache/versionamento antigas. Após atualizar as referências, reexecução focal 25/25; segunda suíte integral 737/737 (50,8 s). Durante a segunda execução foi incluída uma última guarda para o som de morte local de outra geração; `node --check` e 21 testes focados foram executados depois dessa guarda (21/21), sem nova repetição integral.
- Python: suíte completa com servidor oficial em porta livre 112/112 (64,6 s), incluindo dois novos testes de tags de geração, testes de conexão, reconexão e simulações de partida.
- Novos testes específicos: 4 JS e 2 Python, aprovados. Verificam geração, fallback do snapshot, limpeza dos indicadores e cancelamento seletivo de confirmações sonoras.
- Chromium: 9 cenários de menus, validadores de desktop e os dois HUDs (Solo e LAN) aprovados em DOM. Novo `tools/check-combat-polish.py` executa código de feedback sobre o HTML/CSS real com movimento reduzido; verificou dano no escudo/vida, limpeza dos indicadores e cancelamento de estágios de medalha atrasados. Não carrega a partida nem o renderizador.
- Não houve execução real em Windows/Electron, validação WebGL em partida ou benchmark Intel UHD; não se afirma que as animações ou áudio tiveram aprovação artística. Testes LAN em loopback não equivalem a uma rede física com latência.

## Instalação

Aplicar PATCH sobre 1.6.0-hotfix.3 na raiz do projeto. Todos os participantes LAN devem atualizar juntos. Nenhum arquivo precisa ser excluído. O ZIP completo é alternativa independente. Commit: `fix(combat): isolate life-cycle feedback and stabilize local combat presentation`.

Próxima etapa proposta: 1.6.1 — Advanced Training System, após uma verificação prática de Combat Evolution.
