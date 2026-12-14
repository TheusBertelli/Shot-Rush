# Arena Afterglow 1.5.1 — Material & Texture System

Base 1.5.0 Graphics Engine Overhaul. Protocolo LAN 1. Direção oficial [Ember Tactical](EMBER_TACTICAL_ART_DIRECTION.md).

## Implementação e decisões

A base usava sempre albedo e altura a 512 px (caixas com proporção própria), inclusive quando o relevo estava desativado. O novo sistema usa `surface-library.js` (20 tipos/variantes), `surface-art.js` (Canvas 2D procedural determinístico) e `textures.js` (adaptador Three.js). Mantém o mapeamento métrico e as UVs originais, proporções das faces de caixa, materiais de lâmpadas, tintas locais de arena e luzes originais. Não muda as classes de materiais físicos utilizadas por balística/áudio. Todos os materiais não emissivos dos mapas ativos usam a biblioteca. Nenhuma imagem de terceiros foi baixada ou adicionada; as texturas são geradas localmente e integram o código MIT do projeto.

- Aço e metal pintado: chapas, juntas, parafusos, desgaste discreto; vermelho, azul, âmbar e verde militar com paletas mais sóbrias.
- Concreto, piso, pedra, arenito, tijolos claro/escuro e reboco: juntas e porosidade, variação tonal em múltiplas escalas.
- Madeira e três variantes de caixas: fibras, reforços e proporções físicas preexistentes.
- Piso metálico: padrão antiderrapante com relevo; areia, neve e asfalto: granulação discreta sem relevo adicional.
- Ruído de base periódico, semente por tipo e desenho em coordenadas lógicas de 512 unidades. A resolução de saída muda de verdade; o ruído suave de base continua em 128 px para limitar custo, e os detalhes vetoriais são rasterizados no tamanho final. Juntas alinhadas na repetição, caixas usam clamp. Cor sRGB, altura/rugosidade lineares. As propriedades de metalness/roughness são valores físicos estilizados constantes por família, com mapa de rugosidade adicional seletivo no Alto/Ultra. Não há normal map, metalness map ou atlas nesta etapa. Bump representa relevo aproximado; não altera a geometria.

## Qualidades

| Perfil | Albedo (largura) | Altura | Rugosidade | Anisotropia máxima solicitada |
|---|---:|---:|---:|---:|
| Baixo | 256 | não | não | 2 |
| Médio | 512 | 256, metal/deck/caixas | não | 4 |
| Alto | 1024 | 512, seletivo | 256, seletivo | 8 |
| Ultra | 1024 | 512, seletivo | 512, seletivo | 12 |

A anisotropia respeita o máximo suportado pelo renderer. Ultra mantém albedo 1024, deliberadamente não 2048. Altura em Alto/Ultra exclui neve, areia e asfalto. Rugosidade seletiva em metal, deck, pintura, pedra e concreto. O controle existente `surfaceDetail` seleciona o perfil; sem novas preferências salvas ou alterações dos outros controles. Continua também controlando LOD e orçamento de luzes da base. No ajuste automático, Intel UHD continua usando Baixo e Bloom localizado.

`WorldResources` recebe fábrica e perfil inicial, aplica mudanças em cada material único, cria texturas novas somente quando muda sua assinatura (dimensões/mapas), desreferencia e descarta as antigas, preservando referências ainda em uso dentro do grupo. Não retém uma biblioteca global de texturas de qualidades anteriores. A geração é síncrona no carregamento ou alteração de qualidade: pode causar uma pausa momentânea, especialmente Alto/Ultra, e não ocorre por frame. O usuário pode trocar qualidade no menu; não há streaming assíncrono ou promessa de transição sem custo. Sem novas passagens de pós-processamento.

## Contagem de recursos e estimativa de armazenamento

`node tools/benchmark-materials-151.mjs /caminho/para/arena-afterglow-1.5.0` compara a geometria dos construtores reais via double de Three/Canvas. Todos os hashes de atributos position/uv/color e contagem de meshes permanecem iguais nas nove arenas. Calcula, separadamente, armazenamento aproximado RGBA8 + mipmaps (4 bytes/pixel × 4/3) dos mapas de superfície solicitados. A base contabiliza cor e altura geradas, mesmo quando altura estava desativada; isso **não** representa VRAM residente. Exclui céu, ambiente, placas, sombras, efeitos, framebuffers, CPU backing, overhead do driver e caches. Para albedo isolado, 256² tem 75% menos pixels que 512².

| Arena | Base 1.5.0 | Baixo | Médio | Alto | Ultra |
|---|---:|---:|---:|---:|---:|
| Foundry | 13,23 | 1,65 | 7,93 | 34,07 | 37,07 |
| Metro | 16,00 | 2,00 | 8,67 | 40,00 | 44,00 |
| Oasis | 11,29 | 1,41 | 6,39 | 27,22 | 28,22 |
| Outpost | 21,23 | 2,65 | 11,93 | 53,40 | 58,40 |
| Courtyard | 8,00 | 1,00 | 4,00 | 20,67 | 22,67 |
| Industrial Zone | 29,85 | 3,73 | 16,66 | 76,62 | 82,62 |
| Maze | 18,56 | 2,32 | 9,93 | 47,73 | 51,73 |
| Compound | 29,85 | 3,73 | 16,66 | 76,96 | 83,96 |
| Resoforge | 18,56 | 2,32 | 9,93 | 46,40 | 50,40 |

Valores MiB teóricos. Dados brutos `material-resource-counts-151.json`. Alto e Ultra elevam o orçamento; não recomendamos esses perfis para a Intel UHD sem capturas. A memória real do driver pode ser diferente.

## Laboratórios e inspeção

Execute `iniciar.bat` e acesse `http://127.0.0.1:3000/materials-preview.html` (ajuste a porta conforme o servidor) para a galeria de 20 materiais, com os Canvas reais de cor, altura e rugosidade. Não requer Three.js; não modifica as preferências do jogo. A galeria mostra albedo sem luz, e os mapas em cinza são dados, não o relevo final. Gera apenas a qualidade selecionada, com uma superfície por frame na galeria para manter resposta da interface. A renderização 3D é em `/graphics-preview.html`, com novo link e estimativa de armazenamento de superfícies no painel e JSON. O laboratório 3D exige Three.js local. Não mede uma partida.

`CHROMIUM_PATH=/usr/bin/chromium python tools/check-materials-preview.py [captura.png]` usa os módulos reais, Canvas 2D e importmap isolado. Exercitou as quatro qualidades, 20 tipos, 139 canvases no total (20/25/47/47), opacidade, variação de pixels, dimensões, cinza dos mapas de dados, determinismo (metal em duas gerações) e layout desktop/mobile. Tempos exploratórios de geração (130,2/299,6/293,1/483,0 ms no conjunto de 20, não benchmark comparativo de carregamento ou FPS; rodou enquanto regressões também executavam): `material-canvas-check-151.json`. A captura foi inspecionada visualmente em 2D. Nenhuma certificação de aspecto PBR, relevo aparente, costuras em 3D, desempenho GPU ou compatibilidade gráfica Windows é inferida dessa inspeção.

## Validação local e portão Windows

- Regressão Python 102/102 com servidor local em porta 3000 (`python -B -m server.app`, protocolo 1); `python -B -m unittest discover -s tests -v`.
- `npm test`: primeira execução 618/619; uma expectativa estrutural de `graphicsOptions` não incluía os novos campos de qualidade. Atualizada para checar os três novos campos, sem remover as verificações existentes. Testes focados finais: 17/17. Resultado da reexecução integral registrado abaixo.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9; `check-desktop-layout.py`: aprovado, IPC simulado; `check-graphics-preview.py`: aprovado com renderer double.
- `python tools/check_install.py`: novos recursos essenciais presentes, 193/193 WAVs; Three.js local e licença ausentes. `desktop/verify-package.mjs` verifica também os recursos novos, mas não houve build Windows. Não houve WebGL real.
- Comparar Foundry e Metro em 1.5.0 e 1.5.1, câmera 1 do laboratório, 100%, sombras off, AA igual, Bloom Off e Leve, superfícies Baixo/Médio em capturas de 60 s separadas. Repetir em Metro FFA 8 bots com VSync ligado e resolução adaptativa off, usar as mesmas configurações. Inspecionar rampas, juntas, contraste dos adversários, relevos e cintilação. Alternar qualidade e mapas várias vezes, observar contadores e crescimento persistente de memória. Para hardware integrado começar em Baixo; Alto/Ultra opcionais. Verificar Solo, Treino, LAN físico e empacotamento Windows.

A etapa 1.5.2 será iluminação e atmosfera; não iniciada. A remodelagem geométrica e efeitos ambientais continuam fora do escopo.

Resultado final de `npm test`: **619/619** (0 falhas, 0 ignorados), após corrigir a expectativa de configuração. Com Python: 721/721 casos. Os quatro recursos novos da galeria responderam HTTP 200 no servidor real local. Comparação de arquivos protegidos e equivalência PATCH/COMPLETO verificadas na embalagem.
