# 1.5.2 — Lighting & Atmosphere

Base: 1.5.1 Material & Texture System. Direção artística: Ember Tactical. Escopo exclusivo de renderização, com versionamento de interface/servidor sem alterações de protocolo.

## Implementação
- `atmosphere.js`: nove perfis de paleta sRGB, cor de preenchimento ambiente e sombreamento estático. Reutiliza `NIGHT` e `DAY_PROFILES`, preservando intensidades, exposição, quantidade e limites das luzes locais (2/4/6). O perfil noturno do Metro mantém a compensação existente para qualidade baixa.
- Céu procedural equiretangular de 1024 × 512: brilho alinhado à direção da luz, com continuidade na emenda horizontal. Uma textura e PMREM existentes, sem dependência externa.
- Neblina começa após a diagonal 3D da arena mais margem de 2 m (altura máxima mais 2 m), termina 36 m depois. Não pretende ocultar personagens nem alterar visibilidade da IA. A câmera mantém o plano distante anterior de 105 m. Em alguns mapas a neblina ficará inteiramente ou quase fora do alcance da câmera; escolha deliberada de legibilidade.
- `build.js`: sombreamento de piso calculado na construção, por proximidade de paredes e área de cobertura; fator de cor limitado a 0,80–1,00 (não representa brilho final). Mantém UVs, posições e topologia. Mantém as sombras de contato instanciadas existentes, reduz opacidade de 0,30/0,20 para 0,24/0,14 e exclui objetos suspensos. Não introduz SSAO, lightmaps, volumetria, sombras dinâmicas extras nem novos passes.
- `graphics-preview.js`: nome do perfil, início da neblina e parâmetros de atmosfera na captura JSON. Sem alterações nas preferências de jogo. Controles de sombra, Bloom e qualidade existentes.

## Verificação reproduzível
`node tools/benchmark-lighting-152.mjs /caminho/para/1.5.1` compara os construtores reais com substituto de Three.js/Canvas, não WebGL. Dados em `lighting-resource-counts-152.json`: posições e UVs idênticos em nove mapas; cores de vértices intencionalmente diferentes; número de objetos filhos do mundo idêntico. Oasis: 19 → 15 instâncias de sombras de contato, quatro planos elevados removidos. Nos outros mapas a contagem permaneceu igual. Nenhum resultado de FPS pode ser inferido dessa comparação.

`CHROMIUM_PATH=/usr/bin/chromium python tools/check-atmosphere-152.py`: nove céus 1024 × 512 distintos e determinísticos em Canvas 2D real. `SKY_SCREENSHOT` opcional para exportação de galeria. Não testa iluminação final ou PMREM em WebGL.

## Validação e limites
- Cinco novos testes unitários de atmosfera. Testes focados de atmosfera, nove mapas e nightfall: 26/26.
- Regressão Python com servidor HTTP local: 102/102. Layout de menus: 9/9; layout desktop e laboratório gráfico com renderer substituto: aprovados.
- Primeira suíte JavaScript: 619/624, cinco falhas por regex de versão antiga. Corrigidas apenas as referências de versão; 21/21 testes focados subsequentes aprovados. Reexecução integral final: 624/624, sem falhas (63,33 s).
- Three.js e licença ausentes neste ambiente, conforme `tools/check_install.py`; não foi possível certificar WebGL, iluminação visual final, FPS, GPU, Windows ou LAN física. Nenhum ganho de FPS alegado.
- Comparar Foundry e Metro com Bloom off/leve, sombras off/low, escala 100%, superfícies iguais, VSync ligado. Capturar 60 s no laboratório e em partida com 8 bots separadamente. A evolução geométrica/decorativa fica para 1.5.3.
