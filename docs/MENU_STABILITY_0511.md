# v0.5.11 — Menu Stability

Correção localizada da inicialização visual dos menus, sem mudança no combate, física, mapas, IA ou protocolo LAN.

## Causa
- A barra lateral recebia os SVGs somente em `ui/menu.js`, após a árvore de módulos do jogo carregar.
- O Solo era inicialmente renderizado com o título, cards e formulário do Início. A inicialização movia o título e reconstruía o estado visual.
- A View Transition entre `index.html` e `lan.html` mantinha uma captura da página anterior enquanto a nova era exibida com opacidade crescente. Animações adicionais de entrada também começavam em opacidade zero.

## Correções
- SVGs da navegação e ambos os títulos são estáticos no HTML. A rota `?view=solo` é identificada no cabeçalho, antes das folhas de estilo; CSS mostra somente o conteúdo apropriado. O código de navegação não remonta o cabeçalho nem injeta ícones.
- Início/Solo alternam dentro do mesmo documento e atualizam a URL com `replaceState`. Multiplayer continua usando a página LAN, com as confirmações de saída e as sessões existentes preservadas.
- View Transitions entre documentos e animações de entrada dos painéis principais foram desativadas; microinterações e animações dos painéis auxiliares continuam disponíveis.
- Prévia SVG inicial do Foundry, gerada com `drawArena` e incorporada ao HTML, é substituída pelo canvas assim que a consulta do mapa termina. O botão de início fica desabilitado até o carregamento. Regenere a prévia após mudanças no Foundry com `node tools/generate-initial-preview.mjs`.
- A barra de rolagem é reservada somente no contêiner real do menu; arquivos alterados possuem URLs versionadas no HTML.

## Validação
Testes de regressão verificam a estrutura inicial, os ícones, a rota e as regras CSS. Em Chromium isolado, comparou-se o layout inicial e após a execução do módulo de menu, com callbacks de jogo simulados, em 390×844, 1366×768 e 1920×1080. A navegação real entre documentos não pôde ser reproduzida nesse ambiente (ERR_BLOCKED_BY_ADMINISTRATOR). Não é uma conversão para SPA nem uma garantia de ausência de atraso de rede entre documentos.
