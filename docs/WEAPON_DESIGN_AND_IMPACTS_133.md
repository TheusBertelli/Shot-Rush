# Arena Afterglow 1.3.3 — Weapon Design & Impacts

**Candidata à validação humana.** Base: ZIP completo 1.3.2 fornecido na conversa. Não é release visualmente aprovada. O objetivo é corrigir a trajetória final da Precision e enquadramento da Comet, refinar o arsenal e trocar marcas sólidas por decals com aparência de perfuração. A arquitetura e as regras dos agentes foram preservadas; a física, protocolo, IA, balanceamento e frame pacing não foram reformulados.

## 1. Diagnóstico reproduzido da 1.3.2

### Precision

Em `choreography.js` a recarga acionava `actionHand` após a fase de devolução do pente (aproximadamente 80–100%). Em `viewmodel.js` esse canal levava **a mão esquerda** do guarda-mão ao mecanismo na lateral direita por interpolação direta. A pose intermediária cruzava o receptor; o solver IK corretamente seguia um alvo mal definido, o que não demonstra singularidade intrínseca do solver. Em amostragem de 0,001 do progresso, o centro da mão de apoio entrou no volume aproximado do receptor (`x ±.0425`, `y -.035 a .055`, `z -.265 a .035`, em unidades locais) em 77 amostras da referência no intervalo 0,65–1. A 0,85 a posição era aproximadamente `[.006,-.007,-.178]`, dentro desse volume. Isso reproduz a causa geométrica do clipping observado; não mede a interseção de cada triângulo nem prova a causa de todo estalo percebido.

Na 1.3.3 a mão esquerda regressa por baixo para o guarda-mão; a direita assume o mecanismo de 72% até 100%, com arco externo lateral e descendente na aproximação/saída e abertura/fechamento separados. A mesma lógica lateral é aplicada à terceira pessoa e às classes rifle/metralhadora, cujos mecanismos também estão à direita. A nova amostragem não teve centro de palma dentro dos proxies do receptor ou luneta, e o maior deslocamento local entre amostras da mão direita foi .004993 unidade de modelo (~5 mm, passo de .00255 s). O comprimento do IK e o alcance permanecem verificados. A visibilidade da arma em ADS da Precision e o ponto local de muzzle são os mesmos da referência; `camera-recoil.js`, `config.js`, balística e controle funcional da mira não foram modificados. Lentes externas sombreadas e anéis são apenas cosméticos; o modo de luneta continua ocultando o viewmodel.

### Comet

O tubo de raio visual .082 e a maior anilha de raio .108 ocupavam grande parte da projeção; o visor alto era centralizado e a raiz da recarga se deslocava para cima. A seção visual principal passa a .063 e a anilha máxima a .082. O visor fica compacto e lateral; repouso sem ADS desloca +.035 em x, -.065 em y e -.02 em z. Coreografias de recarga e equipagem têm elevação/rotação menores. A primeira tentativa de afastar mais a arma provocou erro de alcance no IK e foi reduzida. O tip do muzzle local permanece `[0,.045,-.71]`.

| Medida geométrica aproximada (16:9, FOV vertical 63°, movimento reduzido, só arma) | 1.3.2 | 1.3.3 |
|---|---:|---:|
| Área do retângulo projetado, repouso | 21,42% | 16,02% |
| Maior área durante recarga, 251 amostras | 35,60% | 20,14% |
| Maior área durante equipagem, 251 amostras | 25,34% | 16,65% |

O centro da mira está fora do retângulo em repouso na 1.3.3. Profundidade mínima na recarga .06363 e equipagem aproximadamente .274, contra plano próximo .025. Os limites foram calculados pelos cantos dos volumes das primitivas de cada arma usando a transformação real de `ViewModel` em scene double, sem compaction, iluminação ou rasterização. Excluem mãos, braços e flash. Não são percentuais de pixels efetivamente cobertos; não garantem o mesmo em outros aspectos/FOVs, todos os estados ou em Windows.

### Design e recargas

O arsenal já possuía perfis extrudados, armações distintas e componentes móveis. Os gargalos são a leitura superficial de algumas peças, contrastes reduzidos, excesso de amplitudes em algumas poses e easing com reinício de velocidade e final abrupto (ease-out seguido de outra fase). A revisão usa Hermite monotônico por componente com tangentes limitadas, zero nos extremos e nas pausas marcadas. A saída do pente começa após o evento de 28%; o encaixe termina em 68% nas seis recargas não-escopeta. Os mecanismos recebem fases relacionadas ao evento de 88%, com trajetórias distintas; a escopeta preserva três gestos cosméticos existentes. Essa sincronização usa os marcos normalizados já existentes em `arsenal.js`/servidor, sem modificar o relógio ou arquivos de áudio. A correspondência perceptiva de cada som exige teste em jogo. A lógica de inspeção/IK, molas, materiais de braço e transferência de hierarquia do pente da 1.3.2 permanece.

A revisão de modelos é incremental, não substitui todas as malhas por um novo arsenal do zero. Alterações em 1ª pessoa: Sidekick (janela de ejeção estilizada, trilho inferior, base do carregador); Pulse (nervuras no pente e apoio da coronha); AK-47 (tubo superior de gás, detalhes do perfil curvo do carregador); Atlas (fecho, apoio dobrado, alça superior); Precision (anéis e lentes sombreadas, detalhes da boca); Breach (janela inferior e contorno); Comet (seção, reforços e visor compacto); faca (novo contorno facetado da lâmina e pomo). As malhas móveis mantêm sua hierarquia. `sockets` no viewmodel expõe os grupos reais de empunhadura, apoio, pente, mecanismo e muzzle (quando aplicáveis); as poses de origem são as existentes `userData.home`/`angle`, sem criar um segundo sistema de sockets conflitante. Os modelos de terceira pessoa mantêm a estratégia instanciada, com peças correspondentes simplificadas. Não se afirma precisão milimétrica de todas as superfícies de contato.

| Arma | Primitivas de arma 1ª pessoa, antes → depois | Peças 3ª pessoa, antes → depois |
|---|---:|---:|
| Sidekick | 28 → 35 | 6 → 7 |
| Pulse | 39 → 44 | 10 → 11 |
| AK-47 | 43 → 47 | 11 → 12 |
| Atlas | 39 → 43 | 11 → 12 |
| Precision | 22 → 28 | 11 → 13 |
| Breach | 20 → 23 | 9 → 10 |
| Comet | 20 → 20 | 10 → 10 |
| Faca | 10 → 11 | 4 → 5 |

Contagens obtidas pelo teste `weapon-design-133.test.js`: objetos Mesh antes da compactação (exclui braços/mãos/flash e peças ocultas em repouso), e descritores reais em `WORLD_WEAPONS`. O scene double não reproduz a tesselação real do Three.js nem a compactação por material; não foi possível medir triângulos/draw calls reais nesta máquina. O laboratório calcula as contagens reais de meshes/triângulos da arma visível, após compactação, quando a biblioteca local está disponível. O render de bots continua em batches por acabamento, sem novos tipos de batch. Não foi executado perfil de GPU/heap.

## 2. Perfurações procedurais

A 1.3.2 usava `SphereGeometry(.025,5,4)` achatada e `MeshBasicMaterial` de cor única, não `CircleGeometry`. Todas as superfícies compartilhavam a mesma marca. A 1.3.3 usa `impact-decals.js` para gerar 12 tiles RGBA 128×128 com semente determinística (dois por concreto/pedra, metal, madeira, areia, neve e alvo), em um atlas 512×384. Contornos lobulados, cavidade escura, borda com iluminação direcional, rachaduras ou fibras e crateras granulares dão ilusão de profundidade; não são buracos físicos nem modificam raycasts.

![Amostras reais do gerador RGBA, compostas em fundos de referência; não é render WebGL](IMPACT_DECALS_133_PREVIEW.png)

O raster é cacheado uma vez por módulo; cada instância de Effects cria um CanvasTexture e um material de propriedade do grupo da partida (o descarte normal não invalida a fonte cacheada). `PlaneGeometry` e `InstancedMesh` preservam o pool de 48 objetos. Por impacto são atualizadas apenas transformação, índice de tile e vida; normal local +Z é orientada à superfície, com rotação aleatória, variação de escala por arma e bias de .0015 mais polygonOffset. O atlas tem bordas transparentes e filtragem linear. A fase final de .9 s (vida total 10 s) usa um atributo de fade por instância, não opacidade compartilhada. O shader básico existente recebe somente ajuste de UV e multiplicador de alpha; não há passe de pós-processamento. O batch comporta um draw call de marcas por passagem de render (teórico pela arquitetura, não medição GPU). Treino usa tile alvo somente em objetos de treino, com deslocamento relativo para alvos móveis e invalidação quando morrem; não deixa marcas flutuando nos jogadores/bots. O tratamento de explosões continua o anterior. Escala por arma é somente visual.

Limites: planos podem extravasar em quinas estreitas e a projeção sobre a geometria chanfrada não é um recorte exato; a ausência absoluta de z-fighting e a compilação do shader no hardware de referência estão pendentes. Os loops novos de flush não criam arrays de pares, texturas ou materiais por impacto; não houve perfil de GC e não se garante zero alocações do jogo inteiro. A geração raster é de inicialização; o preview gera amostras separadamente para a galeria, fora da partida.

## 3. Validação e roteiro

1. Extraia o PATCH sobre a 1.3.2 ou use o projeto completo. Não é necessário excluir arquivo antigo. Se a biblioteca estiver ausente, prepare o runtime pelo procedimento existente; não altere firewall nem política de Windows.
2. Abra `http://127.0.0.1:3000/animation-preview.html` com o servidor iniciado. A coluna esquerda usa módulos preservados de 1.3.2 em `tools/baseline132`; a direita 1.3.3. As opções de perspectiva, câmera, pausa, 10% e scrubber permanecem; o botão Precision posiciona em 70% da duração real da recarga. Em 1ª pessoa, o status calcula retângulo projetado da arma no enquadramento do jogador, profundidade mínima e contagem de meshes/triângulos. A galeria mostra os 12 tiles da mesma função geradora. Câmera livre/3/4/lateral e debug ajudam a inspecionar articulações.
3. Precision: inspecione 65–100% da recarga, mãos, antebraços, ferrolho, cancelamento, ADS e disparo subsequente. Comet: repouso, corrida, recarga, equipagem e inspeção; confira centro de mira e clipping na parte inferior/lateral. Repita para as outras armas; compare som e ação no modo Treino.
4. Teste impactos em metal, caixas, concreto, areia/neve e alvos estáticos/móveis, em curto e longo alcance e em cantos, e observe expiração, troca de mapa e nova partida. Inspecione grupos de pellets e wallbang. Em Solo e LAN, valide animações remotas e efeitos. Mantenha VSync e 60 FPS como referência segura.

### Comandos realmente executados (Linux)

- `node --test tests/{animation-overhaul,animation-refinement,animation-scene,animation-world-scene,leg-pose,camera-recoil,gameplay-polish,impact-architecture,weapon-design-133,impact-decals-133,native-interface,compact-arsenal,combat,wallbang,fire-feedback,frame-pacing,performance-update,graphics-update}.test.js`: **142/142**, nenhuma falha na implementação final. Inclui amostragem de IK/contato, regressão de projeção, continuidade de poses, 12 tiles determinísticos, teste CPU do pool de 48 com 150 impactos, normal e fade, materiais e regressões de combate. Não comprova interseção de todas as malhas nem ausência de clipping real.
- `npm test`: 97 casos OK, nenhum `not ok` emitido antes do timeout de 60 s. `node --test tests/*.test.js`: 97 casos OK, nenhum `not ok` emitido antes do timeout de 60 s. Ambas as execuções gerais começaram antes dos últimos ajustes/testes; não se consideram suítes completas.
- `PORT=38437 PYTHONPATH=server/_vendor:. python -B -m unittest discover -s tests -v` com servidor local: 34 OK antes do timeout de 70 s em `test_all_maps_bot_teams_score`; sem falhas emitidas. `PORT=38438 PYTHONPATH=server/_vendor:. python -B -m unittest discover -s tests -p test_server.py -v` com servidor local em nova porta: **4/4**, inclusive status 1.3.3, protocolo 1 e WebSocket.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: primeira execução 6 casos OK e timeout; reexecução **9/9**. `CHROMIUM_PATH=/usr/bin/chromium python tools/check-desktop-layout.py`: aprovado (splash, painel, guardas DOM, IPC de VSync simulado e seis casos de sidebar).
- WebGL real não executado: `public/vendor/three.module.js` ausente na base, `npm pack three@0.160.1 --fetch-retries=0` falhou com EAI_AGAIN. Tentativa adicional de obter o módulo oficial r160 também falhou. Não houve execução do shader pelo driver, renderização real das novas armas, medição de triângulos pós-compactação ou benchmark. Windows/Electron e LAN entre computadores reais permanecem pendentes.

## 4. Invariantes de entrega

Os arquivos físicos, `rules.json`, `server/match.py`, protocolo, outbox, descoberta, `bot-ai.js`, navegação, `config.js`, `arsenal.js`, `ballistics.js`, `camera-recoil.js`, `visual-ik.js`, `frame-pacing.js`, `desktop/frame-policy.mjs` e `tracer-origin.js` foram preservados byte a byte. Os únicos ajustes em `server/app.py`, `network/lan.js`, `engine/profile.js` e arquivos desktop são identificadores de build/cache. Não foram iniciadas as versões 1.4.0 ou 1.5.0. A distribuição permanece código-fonte sem node_modules, binários de build ou caches. Não há exclusões no PATCH.
