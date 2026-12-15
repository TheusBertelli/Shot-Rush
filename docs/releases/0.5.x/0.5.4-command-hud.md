# 0.5.4 — Command HUD

Atualização da 0.5.3. Não modifica física, economia, armas, mapas, IA, protocolo LAN ou regras de combate. Mantém Ember Vector e as dependências existentes.

## Preferências
- Seis categorias: Gráficos, Jogabilidade, Mira, Controles, Áudio e HUD. Disponíveis no menu integrado e na pausa; controles originais e restauração preservados. Preferências antigas são migradas a partir do preset salvo. A prévia da mira acompanha a cor, espessura, tamanho, abertura e estilo.
- Presets são atalhos: escolher um preset repõe apenas os recursos gráficos que ele representa. Alterar um campo individual muda o perfil para Personalizado. Resolução adaptativa permanece independente. O slider de resolução salva imediatamente e aplica com debounce de 150 ms / ao soltar.
- Escala 50–150% em relação às dimensões CSS da janela (100% = resolução da janela, não necessariamente resolução física de monitores HiDPI). A resolução adaptativa pode reduzir a escala até 60%, ou manter o teto escolhido quando inferior.
- Sombras: desligadas / 512 / 1024 / 2048; a capacidade da GPU pode limitar a resolução. Detalhes: anisotropia e relevo. Partículas: 2/4/7/10 por impacto, efeitos explosivos também escalados; os efeitos essenciais continuam visíveis.
- Antisserrilhamento: nativo quando suportado. Ao desligar durante uma sessão com MSAA nativo, o mundo e a arma são renderizados em um alvo de amostra única, seguido de composição na tela. Não é necessário recriar o contexto WebGL. Este modo tem um passe adicional e não garante aumento de FPS. Em hardware sem AA nativo o controle informa a limitação. A composição pode apresentar pequenas diferenças de cor em GPUs sem suporte a alvos de ponto flutuante. Alterações devem ser testadas em WebGL real antes de considerar a versão estável.
- Não reduzimos distância de visão para não ocultar adversários ou dar vantagens competitivas.
- O relatório de desempenho contém agora as opções gráficas individuais. Nada é enviado externamente.

## HUD
Vida e proteção em uma coluna com ícones SVG; proteção zero é explícita. Slots de equipamento com silhuetas originais para os oito itens, tecla e nome; item ativo com borda coral. FFA usa cartões individuais com posição e eliminações; TDM mostra totais e grupos separados. O placar Tab destaca a própria linha, preserva os critérios de classificação e os dados existentes (equipe e ping LAN). Nomes permanecem inseridos como texto. Layout compartilhado entre Solo e LAN.

## Validação
- 172 testes Node e 29 testes Python aprovados, incluindo testes de rede reais e testes de migração e configuração.
- 72 verificações isoladas de interface no Chromium (seis categorias em cinco larguras, nos dois modos; persistência em armazenamento simulado e restauração; cartões FFA/TDM e slots em cinco larguras). As capturas usam a interface real com dados simulados e sem WebGL.
- O acesso direto ao servidor no Chromium foi bloqueado pelo ambiente; Three.js não está presente no pacote de distribuição. A composição gráfica e a troca de configurações durante uma partida real não foram verificadas com uma GPU. Teste local antes de jogar partidas competitivas.

## Instalação
Feche o servidor, faça backup da 0.5.3, extraia o patch diretamente na pasta de `iniciar_lan.bat`, substituindo os arquivos. Preserve `public/vendor/` e `public/audio/`. Execute o servidor e recarregue todos os navegadores fora das partidas.
