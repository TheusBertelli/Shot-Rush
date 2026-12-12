# 0.5.13 — Centered Interface

- Início/Solo: conteúdo centralizado no espaço entre a navegação e o rodapé. Título e configuração Solo pertencem à mesma coluna; miniatura do mapa conserva a geometria e os controles existentes.
- Multiplayer: agrupamento da introdução, lista/criação de salas e lobby em `.lan-workspace`; mantém os IDs e os handlers atuais. No lobby a introdução redundante é substituída pela faixa de conexão/links, com listas dinâmicas roláveis.
- Configurações, Arsenal e Controles: painéis centralizados e densidade adaptada a janelas de notebook. Campos personalizados ocupam a linha completa do grid de preferências. Rodapé permanece abaixo do conteúdo.
- Keycaps CSS e quatro ícones SVG de mouse no HTML inicial, sem downloads ou montagem tardia. Mesma classe visual em controles, dicas de combate, chat LAN, slots, placar, loja e pausa. Nenhum atalho foi alterado.
- Media queries para altura até 760 px; margens automáticas não negativas. Rolagem de segurança permanece disponível em janelas pequenas/zoom elevado ou conteúdo excepcional, em vez de cortar ações.
- Sem alterações na física, balanceamento, mapas, servidor de partidas ou protocolo. O número de versão e o cache busting foram atualizados.

## Validação

- Node: 250 testes aprovados.
- Python: 4 testes HTTP/WebSocket/chat aprovados em servidor local na porta 38513.
- Chromium isolado: 412 verificações (1366×650, 1366×768, 1280×700, 1920×1080), incluindo seletores, preferências, modais, ações, rolagem geral e menus com dados simulados.
- 88 verificações adicionais de HUD e resultado com nove participantes simulados, em Solo/LAN nas mesmas resoluções.
- A renderização WebGL completa não foi testada: Three.js é fornecido localmente pelo jogador. As verificações do navegador e do servidor foram separadas. Testar navegação real e partida LAN após instalar.

Atualização: fechar o servidor, aplicar o patch na raiz da v0.5.12, executar `iniciar_lan.bat`, atualizar os navegadores. O patch não altera fontes instaladas, Three.js ou amostras de áudio.
