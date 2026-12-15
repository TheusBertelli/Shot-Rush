# Convenções de código — Arena Afterglow

Aplica-se a código autoral novo ou alterado. A etapa 5.1 não altera regras, nomes públicos, formatos de mensagens ou comportamento de partida. `.editorconfig` estabelece a base comum de edição, sem instalar ferramentas ou alterar a inicialização offline.

## Legibilidade

- JavaScript: quatro espaços; nomes `camelCase` para funções e variáveis, `PascalCase` para classes, `UPPER_SNAKE_CASE` para constantes reais. Módulos por responsabilidade e arquivos `kebab-case`. Preferir uma instrução por linha e blocos explícitos em código novo.
- Python: quatro espaços; `snake_case` para funções, módulos e variáveis; `PascalCase` para classes. Usar espaços em atribuições e operadores, sem espaços em argumentos nomeados simples em código novo. Preferir imports explícitos e tipos quando aumentarem a clareza.
- CSS: dois espaços; uma declaração por linha; manter a ordem da cascata, especificidade, valores e semântica de propriedades customizadas. Não reorganizar propriedades automaticamente.
- HTML: dois espaços em novos blocos; preservar atributos, acessibilidade e espaços significativos entre elementos inline. Formatação geral do markup existente depende de validação específica de layout.
- Alvo orientativo: 100–120 caracteres por linha. Não quebrar literais, shaders, strings, URLs ou tabelas automaticamente. Expressões longas devem ser extraídas após teste de regressão, em mudanças pequenas e verificáveis.
- Não renomear campos de mensagens LAN, chaves JSON, IDs do DOM, nomes de assets ou símbolos exportados sem mapear consumidores e manter compatibilidade.

## Responsabilidades e refatoração

- Separar apresentação, simulação, rede e efeitos. O cliente Solo mantém sua simulação; no LAN, Python continua autoritativo. Não compartilhar estado mutável só para reduzir linhas.
- Extrair funções puras e testáveis primeiro, depois controladores com dependências explícitas. Evitar singletons adicionais, importações circulares e dependências diretas entre UI e transporte.
- Respeitar o orçamento de CPU e evitar novas alocações em loops quentes. Não modificar `frame-pacing.js`, `frame-policy.mjs`, parâmetros físicos ou protocolo em limpeza de estilo.
- Comentários devem explicar invariantes e razões, não repetir instruções óbvias. Em código gerado, modificar apenas a fonte e o gerador em uma etapa autorizada.
- Nunca apagar uma função apenas porque não aparece em um grep: HTML, eventos, IPC, imports dinâmicos, callbacks, testes e ferramentas também são consumidores. Remoção de código morto exige prova de ausência de uso e testes próprios.

## Validação

1. Comparar árvores sintáticas/estrutura quando a mudança for apenas de formatação.
2. Executar testes focados, depois `npm test` e a bateria Python completa conforme `tests/README.md`.
3. Testes que inspecionam código-fonte devem aceitar diferenças de espaços e quebras de linha sem abandonar o contrato funcional; mocks de imports devem aceitar indentação.
4. Validar interface e caminhos de recursos. Não tratar DOM simulado como WebGL real, nem Linux como prova de execução em Windows/Electron.
5. Separar commits de estilo, movimentação de arquivos, mudança de lógica e otimização. Documentar limitações e não alterar testes esperados para mascarar regressões.

## Exclusões

`public/vendor/`, `server/_vendor/`, baselines históricos, dados gerados, arquivos binários, runtime empacotado e módulos protegidos não são alvo de formatação em massa.
