# 0.5.12 — Native Interface

- Seletores visuais personalizados mantêm os selects originais como fonte de verdade; input/change são emitidos para as regras de partida, prévias e preferências. Setas, Home/End, Enter, Espaço, Escape e clique fora funcionam; os controles desativados continuam desativados.
- Modal assíncrono para saída da sala e encerramento pelo anfitrião. Há confirmação, alerta e prompt reutilizáveis, foco restrito e retorno de foco. As ações verificam se a sala ainda é a mesma após a confirmação.
- Paleta/hexadecimal próprio para a mira, checkbox, slider, foco e barras de rolagem temáticos.
- Layout compacto sem rolagem geral em desktop >=1000×650 CSS pixels, com rolagem para listas dinâmicas. Janelas menores/zoom alto mantêm rolagem de segurança para não esconder controles.
- Fontes: integração com Rajdhani Bold e Barlow Regular/Semibold via @font-face local e font-display swap; não foram incluídos os binários nesta entrega (download indisponível). Veja public/fonts/README.md. O fallback é Bahnschrift/Segoe UI no Windows; não há requisições externas em execução. Números tabulares no HUD.
- Nenhuma mudança de gameplay, geometria ou protocolo.
