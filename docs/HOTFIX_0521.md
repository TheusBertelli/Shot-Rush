# 0.5.21-hotfix.1 — Tactical Movement / Stability

Manutenção da 0.5.21 anterior à 0.5.22. Não altera os valores de dano, mobilidade, cadência das armas, regras físicas, mapas ou protocolo WebSocket. A identificação de build nas telas mantém a série 0.5.21; a versão do pacote, API e URLs de entrada identifica o hotfix.

## Correções

- Controles: `native-controls.js` usa registro global por documento, com marcação dos elementos originais, reutilização do trigger e descarte de órfãos. As URLs de importação do módulo foram alinhadas; o seletor original permanece disponível ao código e é retirado do fluxo visual após a conversão. Os estilos de enquadramento acomodam a prévia de mapa e o rodapé de gráficos.
- HUD: o chat LAN, dica/entrada de texto e barras de colete/vida integram uma coluna com espaçamento. A dica é ocultada durante a digitação. Solo mantém seu HUD original sem chat.
- Mira: `camera-recoil.js` separa yaw/pitch do mouse dos offsets transitórios, com decaimento exponencial e zeragem explícita. O movimento de mouse em sentido contrário consome o offset antes de alterar o ângulo base. Solo e LAN usam o ângulo efetivo para câmera, movimento e direção dos disparos; a LAN evita aplicar o kick duas vezes na confirmação do disparo. Foram preservados os parâmetros de kick de cada arma.
- Áudio: passos por distância horizontal real percorrida no chão, com rejeição de deslocamentos descontínuos, reset em silêncio/repouso, cadência mínima de 220 ms correndo e 420 ms agachado e janela de 180 ms após pouso. A lógica local/IA e o servidor aplicam a mesma política; a LAN prediz os passos do jogador local e recebe os eventos dos outros. Shift silencioso por padrão, mantendo a opção de inversão. Alternância de quatro amostras por ator e superfície, pequenas variações de pitch, atenuação espacial para remotos, ganho local reduzido e barramento world sem envio de reverberação.
- Os 20 `ag-step-*.wav` foram sintetizados novamente, com ataques suaves, cauda curta, diferenciação de superfície e leve variação de timbre. Os 158 WAVs restantes são idênticos aos da distribuição recebida. `python tools/generate_audio_assets.py --steps-only` permite regenerar apenas os passos (dependências de produção opcionais, não requeridas para jogar).

## Medições do banco de passos

| Métrica | Original | Hotfix |
|---|---:|---:|
| Arquivos | 20 | 20 |
| Duração mínima | 426,87 ms | 146,17 ms |
| Duração máxima | 613,97 ms | 182,09 ms |
| Bytes totais | 1.786.040 | 583.716 |
| Pico máximo | -5,51 dBFS | -8,40 dBFS |

Redução de 67,3% em bytes. PCM16 estéreo, 44,1 kHz. A análise objetiva não substitui a escuta em partida.

## Validação e limitações

- JavaScript: `node --test tests/*.test.js` — 413 aprovados, sem falhas.
- Python: executar `python -m server.app` e, em outro terminal, `python -m unittest discover -s tests -p 'test_*.py'`. 58 aprovados, sem falhas.
- Browser: `CHROMIUM_PATH=/caminho/chromium python tools/check-menu-layout.py` — 9 cenários aprovados, incluindo 1366×768, 1920×1080 e 390×844. O teste utiliza HTML, CSS e módulos reais de interface, isolando a navegação do jogo e a rede; simula duas URLs do módulo, re-renderização, seleção por teclado, abas, menus, layout e abertura/fechamento de chat. Requer Playwright apenas para desenvolvimento.
- O arquivo recebido não inclui `public/vendor/three.module.js` nem fontes WOFF2. A navegação HTTP no Chromium deste ambiente estava bloqueada. Portanto não houve partida 3D completa, avaliação subjetiva dos sons, teste com jogadores em PCs físicos ou validação visual da luneta/viewmodel. O código compartilhado de recuo foi exercitado por testes com todas as sete armas de fogo com/sem ADS, troca, recarga, compensação manual e confirmação LAN.
- O patch não inclui bibliotecas e fontes ausentes nem adiciona dependências obrigatórias.

## Instalação

1. Encerre o servidor e faça backup da pasta atual.
2. Extraia o patch diretamente na raiz `arena-afterglow`, substituindo os arquivos correspondentes. Preserve recursos locais que já existam, em especial o Three.js e as fontes.
3. Execute `iniciar.bat` como antes. Atualize todos os clientes LAN para a mesma versão e recarregue as páginas (Ctrl+F5 se necessário).
4. Alternativamente, extraia o ZIP completo em outra pasta. Ele reproduz o conteúdo do ZIP original com o hotfix; caso o Three.js não esteja instalado, siga `INSTALACAO.md` e copie a biblioteca local de sua instalação anterior.

A 0.5.22 continua fora do escopo deste hotfix.
