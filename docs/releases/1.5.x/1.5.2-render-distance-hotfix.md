# 1.5.2-hotfix.1 — Render Distance & Light Stability

Base: 1.5.2 Lighting & Atmosphere. Hotfix intermediário antes da 1.5.3; sufixo compatível com SemVer/npm. Sem alterações nos mapas físicos, IA, regras, frame pacing ou áudio.

## Causa encontrada

`ArenaRenderer.prepareCamera` reordenava a seleção das luminárias mais próximas após deslocamento de 2 m, reposicionando slots e aplicando potência integral imediatamente. Metro possui 15 fontes de luz local (lâmpadas dos blocos e seis fontes de perímetro); o orçamento anterior era 2/4/6 conforme `surfaceDetail`. A sensação de luz aparecendo à frente é compatível com essa troca abrupta. A confirmação perceptual em WebGL/Windows ainda depende de teste do autor.

## Configurações independentes

- Distância das decorações: curta 48 m, média 70 m, longa 95 m, máxima sem corte adicional (a câmera e o frustum existentes continuam válidos). Histerese de retorno de 85% da distância. Aplica-se somente a objetos marcados `decorativeLOD`; atualmente as duas placas de setor, não paredes, cobertura, jogadores, armas ou luzes. Novas decorações da 1.5.3 poderão aderir ao mesmo mecanismo.
- Iluminação local: desligada; leve até 2, equilibrada até 4, alta até 6; fixa com todas as fontes da arena. No modo fixo as posições e intensidades independem da câmera. Metro pode passar de 4 para 15 luzes por material; pode custar significativamente mais GPU. Sem sombras de luzes pontuais e sem novos passes. Em Off, iluminação direcional/ambiente, emissivos e Bloom continuam independentes; a compensação ambiente noturna permanece limitada.
- Nos perfis adaptativos, ranking com bônus de retenção equivalente a 15% da distância, reavaliado a cada 150 ms, sem reordenar slots retidos. Fade-out nominal de 300 ms até zero, só então reposicionamento e fade-in nominal de 300 ms. Limite temporal por quadro de 100 ms para não saltar após suspensão. Não há garantia de transição imperceptível em movimentos rápidos; modo fixo elimina a seleção móvel. A configuração manual pode mudar o número de luzes de uma vez (recompilação de shader possível).
- Preferências antigas migram do detalhe das superfícies, sem perder valores explícitos. Presets controlam as novas opções, ajustes individuais criam perfil personalizado, ajuste automático em iGPU seleciona distância longa e luzes leves. Ultra mantém seis luzes por padrão; Fixo é escolha explícita. Os controles do laboratório são independentes das preferências do jogo.
- Telemetria registra `decorationDistance` e `localLighting`; mudança de configuração invalida captura. Inventário do laboratório informa orçamento e quantidade total de fontes. Nenhuma mudança no scheduler, VSync ou projeção da câmera.

## Validação

`tests/light-stability-hotfix.test.js` verifica migração, orçamento em nove arenas, estabilidade do modo fixo, retenção, transições a intensidade zero, troca de modos e histerese. Testes Chromium de menu e laboratório exercitam os controles usando DOM real e renderer simulado; não equivalem a WebGL real. `public/vendor/three.module.js` ausente na distribuição fonte deste ambiente, portanto não foram medidos FPS/GPU, nem foi executado Electron Windows.

## Teste prático sugerido

Metro, mesmas configurações: caminho de ida e volta com iluminação equilibrada e com iluminação fixa. Comparar percepção de luzes e captura de 60 s. Na Intel UHD, iniciar com distância longa e iluminação leve/equilibrada; usar fixa caso o custo seja aceitável. Não modificar VSync/FPS/Bloom durante a comparação.

### Resultados executados (Linux)

- `npm test`: 631/631 (segunda execução completa; a primeira teve uma falha de regex de favicon com versão antiga, corrigida).
- `PORT=3052 python -B -m unittest discover -s tests -v` com servidor local: 102/102.
- Novos testes de iluminação: 7/7.
- Chromium: menu 9/9, desktop (DOM/IPC simulado) aprovado; laboratório com renderer substituto aprovado. O menu inicial excedeu a altura em 1366×768 e o laboratório excedeu largura em tela pequena; layout corrigido e revalidado. Os novos controles foram acionados nos testes.
- Sem WebGL real, GPU/Windows/Electron real. Sem promessa de FPS ou avaliação visual definitiva.
