# Testes — Arena Afterglow

A versão funcional continua 1.6.2-hotfix.1f. Execute os comandos na raiz do projeto.

- `javascript/<domínio>/`: testes Node, incluindo simulações locais e verificações estáticas. Alguns arquivos cobrem mais de um subsistema.
- `python/<domínio>/`: testes unittest de regras, simulação e componentes locais.
- `integration/javascript/`: testes mistos que executam Python para verificar paridade, ou iniciam o servidor desktop e usam sockets locais.
- `integration/python/`: arquivos mistos que usam servidor HTTP/WebSocket real; também incluem os testes de simulação associados. Não foram divididas classes nem alteradas asserções nesta etapa.
- `fixtures/{physics,combat,ai,maps,doubles}/`: dados e substitutos compartilhados pelos testes. Não editar os resultados esperados apenas para aprovar uma regressão.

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

## Manutenção

O manifesto `docs/audits/organization-stage3-moves.json` registra todos os caminhos antigos e novos. Nomes históricos foram mantidos quando identificam contratos de versões anteriores. Geradores de fixtures continuam em `tools/generators/` e não devem ser executados sem intenção explícita de atualizar os dados esperados. Verificações DOM com Chromium permanecem em `tools/validation/`; testes automatizados não substituem partidas reais em WebGL nem testes Windows/LAN físicos.
