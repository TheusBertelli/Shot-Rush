# Shot Rush

## 2.5.2 — 28 de dezembro de 2026

- Nova pose da faca em primeira pessoa. O dorso da mão direita fica voltado para a câmera, com os dedos ao redor do cabo. A mão esquerda fica em guarda, com os dedos curvados e o polegar separado.
- As luvas acompanham a respiração, o passo e a mudança de pressão da pegada nos dois golpes. A mão livre recua na inspeção. A opção de movimento reduzido desativa os gestos de repouso.
- O laboratório de animação agora mostra a flexão das luvas junto dos ângulos dos punhos. Dano, alcance e tempos de ataque continuam iguais.

## 2.5.1 — 28 de dezembro de 2026

- A mão esquerda em guarda ganhou dedos com comprimentos e curvaturas próprios. O polegar direito envolve o cabo da faca com o punho alinhado ao antebraço. Removidas faces sobrepostas na luva direita que podiam piscar durante o movimento.
- Ajustados os apoios dos pulsos, a orientação dos cotovelos e a junção com os punhos das mangas nas poses de primeira pessoa.
- Revisados os modelos da M4A1 e do R-357 em primeira e terceira pessoa, incluindo as imagens do arsenal. A M4A1 tem coronha vazada e miras mais definidas. O R-357 tem tambor com sulcos, cabo texturizado e acabamento inox acetinado.

## 2.5.0 — 28 de dezembro de 2026

- A faca agora fica na mão direita com a esquerda em guarda. A luva de apoio acompanha o guarda-mão da MP5 e a empunhadura vertical da RPG-7.
- Novas proporções para a RPG-7 e novos modelos da M249, da M870 e da USP-45 em primeira e terceira pessoa.
- Entraram a carabina M4A1 e o revólver R-357, com inspeção, recarga e recuo próprios. As duas armas aparecem no arsenal, no treino e nas partidas Solo e LAN.
- O arsenal exibe dez opções de compra em duas fileiras nas telas com espaço para os atributos ao lado. A faca continua gratuita no terceiro espaço.

## 2.4.1 — 27 de dezembro de 2026

- Os escudos leve e pesado agora têm o mesmo contorno e tamanho. Uma marca azul identifica o leve e duas marcas âmbar identificam o pesado.
- O arsenal, a lista de aliados e o HUD usam o mesmo desenho. O HUD preserva o símbolo do tipo equipado quando o jogador sofre dano.

## 2.4.0 — 27 de dezembro de 2026

- Arsenal com oito cartões de compra, imagens dos modelos 3D, dois escudos e uma faixa para o equipamento atual. A faca fica no terceiro espaço. O painel de aliados omite o próprio jogador.
- Revisão das silhuetas, acabamentos e empunhaduras em primeira e terceira pessoa. Novas luvas para gatilho, apoio e faca. A inspeção tem duas poses por item e respeita a redução de movimento.
- Ajustes de ombros, colete, quadril e botas. A altura e as regiões de dano permanecem iguais.
- Nuvens por ambiente, sol nas arenas diurnas e lua com estrelas nos cenários noturnos. O céu usa a textura panorâmica existente.

## 2.3.2 — 27 de dezembro de 2026

- Revisão anatômica dos operadores em terceira pessoa e recalibração da cinemática inversa e empunhadura das nove armas (`pistol`, `smg`, `rifle`, `laser`, `shotgun`, `sniper`, `lmg`, `launcher` sobre o ombro e `knife` unilateral com guarda tática), eliminando ombros desproporcionais, torções de pulso e braços atravessando o tronco.
- Correção da transição de seleção de mapas nos menus inicial, Solo e LAN (fim do deslocamento vertical e da escala conflitante, com *cross-dissolve* direcional) e restauração das proporções verticais dos cartões, SVGs e manequim do menu do arsenal em 2 e 3 colunas.
- O menu do arsenal não pausa mais a simulação no Solo nem no Treino (equiparado à LAN) e fechá-lo retorna diretamente à ação sem abrir o menu de pausa.
- Regras competitivas do modo Duelo aplicadas no Solo e no servidor autoritativo LAN: economia balanceada de `8 créditos` na fase de compra, bloqueio de abertura da loja durante o combate ativo da rodada, animação direcional completa de morte com permanência no solo até a próxima rodada e remoção da recarga automática de munição ao abater inimigos.
- Substituição das locuções de desfecho de rodada (`public/music/round-win.wav`, `round-loss.wav`) por gravações humanas em domínio público (`CC0 1.0`) que falam literalmente **"Victory"** e **"Defeat"**, masterizadas em PCM16 a 48 kHz estéreo.

## 2.3.1 — 25 de dezembro de 2026

- Substituição das locuções robóticas de vitória e derrota de rodada (`public/music/round-win.wav`, `round-loss.wav`) e das quatro chamadas da contagem inicial (`public/audio/ag-count-three.wav`, `ag-count-two.wav`, `ag-count-one.wav`, `ag-count-go.wav`) por gravações humanas de estúdio em domínio público (`CC0 1.0`, Kenney *Voiceover Pack*) masterizadas em PCM16 a 48 kHz estéreo.
- Sincronização da versão `2.3.1` nos artefatos do cliente, servidor, aplicativo desktop, suítes de teste e documentação.

## 2.3.0 — 24 de dezembro de 2026

- Arsenal remodelado em três colunas táticas: pré-visualização da equipe à esquerda nos modos em equipe (oculta no Todos contra todos), catálogo central categorizado com coluna de escudos vetoriais (compra com botão esquerdo e remoção com botão direito do mouse) e inspetor lateral à direita com manequim de dano regional por faixa de distância.
- Tela de configurações reorganizada com barra horizontal superior de categorias, marcadores táticos e chaves segmentadas responsivas nos três idiomas (`pt-BR`, `en`, `es`).
- Apresentação cinemática de vitória, empate e derrota redesenhada com brasões geométricos multicamada e tipografia tática direta.
- Duelo configurável no Solo e na LAN com meta personalizada de rodadas (`1–30`) e tempo por rodada (`1–10 min`), relógio ativo no HUD e desempate por sobrevivência e integridade vital ao estourar o tempo.
- Correção estrutural da troca de modo em salas LAN com participantes conectados: limpeza de assentos fantasmas desconectados, reconciliação de capacidade, preservação de código de dupla apenas na busca dedicada e restauração do kit regular ao sair do Duelo.
- Substituição das trilhas de desfecho/placar sintetizadas em Python por faixas em domínio público (CC0 1.0) e novos sons secos de confirmação de abate estilo CS2 baseados em foley CC0 masterizados a 48 kHz estéreo.

## 2.2.1 — 22 de dezembro de 2026

- Alinhamento das prévias com as opções de jogo e de sala. Em janelas baixas, a área de desenho mantém uma altura mínima.
- Duelo com aviso de compra, tecla da loja, contagem e resultado por equipe. Vitória e derrota têm locução em inglês.
- Encerramento em câmera lenta nos mata-matas. A opção de reduzir movimento encurta a transição e mantém o campo de visão.
- Relay e Kiln maiores. Reposicionamento de coberturas nas 18 configurações de mata-mata e atualização das rotas dos bots.
- Silent Extraction no menu, novos sons de recarga e troca de arma.

## 2.2.0 — 22 de dezembro de 2026

- Duelo 1v1 e 2v2 em Relay e Kiln. Cada rodada abre com oito segundos para equipar armas gratuitamente e termina quando um lado é eliminado. Ganha quem vencer dez rodadas.
- A seleção de modo ganhou quatro cartões. Os mapas mostram os pontos de surgimento. As salas aceitam digitação e setas nos campos numéricos e separam as opções de bots.
- Os dois mata-matas agora têm retorno fixo em 1,5 s. O FFA prioriza posições fora da visão inimiga. As nove bases por lado do TDM têm limite marcado e penalidade por permanência. Os personagens protegidos ganham um efeito visual.
- O arsenal recebeu ajustes de proporção e acabamento nas duas perspectivas. Foram refeitos os 40 sons de recarga das oito armas de fogo.
- Removidos o importador de áudio antigo e duas cópias do pacote histórico. O banco original e os pacotes pessoais continuam separados.

## 2.1.2 — 21 de dezembro de 2026

- Os dez primeiros abates da mesma vida têm emblemas, movimentos e trilhas diferentes no Solo e na LAN. O contador continua depois do décimo.
- O nome da vítima fica junto ao título. Medalhas e assistências compartilham uma faixa abaixo dele e mantêm seus próprios tempos de exibição.
- Em abates rápidos, o novo tema assume o primeiro plano. Quando várias vítimas caem no mesmo impacto, os primeiros temas tocam como acentos curtos.
- O laboratório de áudio permite testar os dez níveis, com opções para tiro na cabeça e informações extras. O banco local agora contém 198 WAVs.

## 2.1.1 — 21 de dezembro de 2026

- Troca direta pelo cartão da loja, seleção da nova arma e regra de compra por vida no Solo e na LAN.
- Colisão durante salto em rampa corrigida no cliente e no servidor.
- Revisão de coberturas nas nove arenas e suas variantes, encaixe de caixas, fundos e navegação.
- RPG-7 com 150 de dano direto, potência de explosão indireta preservada e 14 efeitos novos.

## 2.1.0 — 21 de dezembro de 2026

- Entrada LAN por confirmação, kit por vida e proteção de cinco segundos no retorno à base do TDM.
- Interface em português, inglês e espanhol. Preparação da cena antes da contagem animada e quatro chamadas de voz locais.
- Quedas direcionais, ajustes de proporção e de tecido dos operadores, dez efeitos da faca e bots com previsão limitada e rajadas por distância.
- Validação dos caminhos de ícones no Windows antes e depois de empacotar o desktop.

## 2.0.0 — 21 de dezembro de 2026

- Nova identidade com ícone do operador, alvo vetorial e crédito de Estagiario da Silva.
- Suporte a gamepads padrão, 16 botões remapeáveis e ajustes dos analógicos.
- Queda em fases com apoio no solo e recuperação no respawn.
- Seis trilhas para desfechos e placar. Doze gravações sintetizadas de passos e aterrissagens em piso duro e metal.
- Correção de integridade do sax no lockfile, validação de versão, artefatos Windows e Player Browser e publicação por tag.
- [Notas](RELEASE_NOTES.md) e [correspondência das revisões anteriores](ROADMAP.md).

---

# 1.6.2-hotfix.1q — Ajustes de partida

- A faixa do FFA mostra os abates por jogador, inclusive em telas estreitas. A tabela completa conserva os nomes.
- A máscara e as laterais do capacete se ajustam ao rosto. As pupilas ficam dentro da abertura dos olhos.
- O corpo metálico e a coronha da AWP têm profundidades distintas na vista em primeira pessoa.
- Quatro novos passos e duas aterrissagens nas caixas de madeira. A caminhada silenciosa continua sem emitir passos.
- [Instalação e testes](docs/releases/1.6.x/1.6.2-ffa-face-awp.md).

# 1.6.2-hotfix.1p — Placar, áudio e controles

- Relógio central e retratos compactos em Solo e LAN. Saem os pontos individuais da faixa, da tabela e do resultado. Permanecem os totais por equipe e os critérios de classificação.
- Vitória, derrota e empate têm animações, vinhetas e músicas de placar distintas. A trilha do menu e os 27 efeitos dos nove equipamentos foram retrabalhados.
- Configurações com 20 ações remapeáveis, troca de atalhos ocupados e restauração de teclas independente da sensibilidade.
- GitHub Actions para gerar e verificar o instalador e o portátil Windows x64 em cada envio à main, em tags v* e por acionamento manual.
- [Prévia local](http://127.0.0.1:3000/labs/session-preview.html) e [relatório de validação](docs/releases/1.6.x/1.6.2-interface-audio.md).

# 1.6.2-hotfix.1o — Vanguarda · Níveis de detalhe

- Ajusta o detalhe dos operadores e dos nove equipamentos em terceira pessoa no Solo e na LAN. Considera a lente e a resolução efetiva, com margens diferentes para afastar e aproximar.
- Preserva a malha completa em primeira pessoa, os contornos de equipe, os pontos de pegada e as regras de combate.
- Inclui comparação ampliada de três níveis no laboratório de animações e medição reproduzível em Foundry e Metro. Veja o [relatório da etapa 8](docs/releases/1.6.x/1.6.2-vanguard-lod.md).

# 1.6.2-hotfix.1n — Caminhada, spray e colunas

- Retira o balanço duplicado da arma e sincroniza o ritmo da passada nas duas perspectivas.
- Fecha os vãos nas junções das 60 colunas das variantes de equipes e livre, preservando os volumes de colisão.
- Suaviza o recuo da câmera, limita a dispersão acumulada da AK e ajusta as sequências da MP5, AK-47 e M249.
- Recupera parte do padrão após uma pausa curta no Solo, no Treino e na LAN. O laboratório tático mostra a posição do próximo tiro. Veja o [relatório](docs/releases/1.6.x/1.6.2-walk-spray-columns.md).

# 1.6.2-hotfix.1m — Arenas, animações e controle de spray

- Revê acessos, coberturas e nascimentos nas nove arenas. Ajusta bases de objetos, sombras de contato e continuidade da paisagem.
- Reenquadra a inspeção dos nove equipamentos e ajusta passos, corrida, deslocamento lateral, frenagem, agachamento e pouso nas duas perspectivas.
- Diferencia impactos por superfície e ajusta a trajetória e a dissipação das partículas ambientais e de combate.
- Introduz padrões de spray da MP5, AK-47 e M249 no Solo, no Treino e na LAN. Adiciona o gráfico por disparo ao laboratório tático.
- Ajusta preços e dispersão de base. Consulte os valores e os limites de validação no [relatório da 1m](docs/releases/1.6.x/1.6.2-arenas-spray.md).

# 1.6.2-hotfix.1l — Arenas competitivas · Etapa 8.5

- Redesenha as nove arenas e suas 18 plantas, com coberturas entre bases, acessos laterais, posições de Treino e grafos de navegação novos.
- Dá a cada horizonte uma identidade própria. Acrescenta fachadas, detalhes de materiais, sinalização dos setores e orientação de rampas.
- Ajusta desaceleração, curvas no chão e contato diagonal com paredes na simulação local e no servidor. Preserva velocidade máxima, armas e economia.
- Atualiza as prévias e separa a visibilidade dos nascimentos da escolha de modo no laboratório tático. Veja o [relatório](docs/releases/1.6.x/1.6.2-competitive-arenas.md).

# 1.6.2-hotfix.1k — Vanguarda · Movimento e poses

- Ajusta a corrida à velocidade da partida e acrescenta transições de agachamento, salto e pouso na câmera local. Suaviza o retorno da mão e das peças móveis ao cancelar a recarga.
- Orienta os apoios dos pés conforme o deslocamento e coordena quadril, tronco, cabeça e arma nos bots e jogadores remotos. Mantém os centros das hitboxes.
- Sincroniza o início da queda com a eliminação. A câmera e o corpo usam o tempo de respawn de cada partida. O servidor continua determinando o retorno na LAN.
- Adiciona cenas de recarga em ângulo, cancelamento e quatro tempos de respawn ao comparador. Veja as medições e os limites no [relatório da etapa 7](docs/releases/1.6.x/1.6.2-vanguard-motion.md).

# 1.6.2-hotfix.1j — Vanguarda · Materiais e superfícies

- Diferencia tecido, borracha, metal, madeira, polímero e lentes nas duas perspectivas. A câmera local compartilha uma textura procedural de 128 × 128 entre os braços e os nove equipamentos.
- Mantém a geometria da 1i, as identificações de equipe e FFA e os efeitos independentes de disparo e energia.
- Adiciona controle de direção da luz ao comparador e seis testes de superfícies. O [relatório da etapa 6](docs/releases/1.6.x/1.6.2-vanguard-surfaces.md) registra custos e limites da validação.

# 1.6.2-hotfix.1i — Vanguarda · Arsenal em terceira pessoa

- Remodela os nove itens dos operadores remotos e bots em um lote com cores por vértice. Mantém as poses, os encaixes, os pontos de emissão e os efeitos originais da Helios.
- Abre o comparador em terceira pessoa. As câmeras **Nas mãos** e **Equipamento isolado · 3ª** permitem comparar a 1h e a 1i por arraste.
- Adiciona testes de geometria, paridade com a 1h, troca de arma, reconexão, orçamento e descarte. Consulte o [relatório](docs/releases/1.6.x/1.6.2-vanguard-world-arsenal.md).

# 1.6.2-hotfix.1h — Vanguarda · Arsenal em primeira pessoa

- Nove formas originais para a câmera local, com acabamento facetado, cores por vértice e materiais por instância. Os modelos remotos e as regras continuam iguais.
- Comparador 1g/1h com órbita do item isolado, mesma escala e iluminação. As referências anteriores continuam disponíveis.
- Identidade do operador LAN atualizada ao receber o estado inicial ou uma mudança de cor/equipe. O loop de renderização não precisa mais processar a cor local.
- Validação de encaixes, animação e visibilidade. Detalhes no [relatório](docs/releases/1.6.x/1.6.2-vanguard-arsenal.md).

# 1.6.2-hotfix.1g — Vanguarda · First-Person Model Evolution

- Remodela mangas, antebraços, punhos e luvas da câmera em primeira pessoa na identidade Vanguarda, eliminando pele exposta e luvas sem dedos.
- Adiciona dorso articulado, volume próprio de palma, polegar articulado de duas falanges, quatro dedos fechados e punho com vedação e marca âmbar discreta.
- Orienta braço e antebraço pelo eixo da articulação do cotovelo, evitando torções espúrias em recargas profundas e inspeções.
- Sincroniza manga e identificação discreta do punho com equipe (TDM) e cor do participante (FFA) em Solo, Treino, LAN e laboratório, compartilhando buffers por `ViewModel`.
- Mantém intactos os modelos das nove armas, os operadores em terceira pessoa da 1f, as hitboxes, a física de 120 Hz, o servidor de 30 Hz e o protocolo LAN 1.

# 1.6.2-hotfix.1f — Vanguarda · Proporções e contornos

- Reduz o volume do capacete e dos braços, aproxima os ombros e eleva a cintura.
- Ajusta a junção entre máscara, rosto e gola e a posição dos ombros em movimento.
- Usa os perfis do corpo para o contorno das 17 articulações e retira os traços independentes do equipamento.
- Acrescenta a comparação com a 1e e a opção de ocultar contornos no laboratório.

# 1.6.2-hotfix.1e — Vanguarda · Character Model Evolution

- Remodela os operadores de Solo e LAN com capacete, máscara, gola, colete e membros articulados.
- Compartilha a forma entre três variações de acabamento com marcações de equipe e FFA.
- Atualiza as cores na LAN quando equipe ou cor do participante mudam.
- Exibe a versão anterior ao lado da atual no laboratório, com giro, salto de teste e três opções de iluminação.
- Mantém os alvos de treinamento, a câmera local, os equipamentos, as regras da partida e o protocolo LAN 1.

# 1.6.2-hotfix.1d — Vanguarda · Art Direction & Modeling Foundation

- Adiciona maquete 3D no laboratório, perfis de geometria facetada e guia visual da direção B.
- Preserva a referência visual 1c e a comparação histórica com 1.3.2.
- Centraliza dados visuais dos braços e identificação de equipamento, com perfis nomeados para a Helios.
- Mantém a aparência em partida e o protocolo LAN 1.

# 1.6.2-hotfix.1c — Sequência de abates

- O título, a animação e o som usam a sequência confirmada na mesma vida em Solo, Treino e LAN.
- Os cinco níveis permanecem distintos. A partir do sexto abate, o título mostra o total e a caveira mantém o quinto nível.
- Medalhas e assistências têm espaço próprio. As barrinhas sob a caveira foram removidas.
- A LAN limpa os contadores da vida ao renascer, preservando o crédito por abates póstumos no placar.

# 1.6.2-hotfix.1b — Combat Notification Stability

- Abates imediatos, medalhas com validade e fila limitada, resumo de conquistas no mesmo banner.
- Interrupção de áudio de medalha no abate, sem repetir som ao retomar.
- Supressão de eventos recuperados no LAN, preservando protocolo 1 e regras.
- Navegação uniforme entre Início, Solo, Campo de treinamento e Multiplayer; troca de documento sem ocultar o menu atual enquanto o próximo carrega.
- Cancelamento de carregamentos obsoletos, recuperação de falhas e liberação do documento anterior. Saída de sala preserva confirmação e trata ausência de conexão.

# Structural & Codebase Evolution — etapa 6 (motor 1.6.2-hotfix.1a)

- Consolida as etapas de organização e refatoração, com distribuições separadas de código-fonte e jogador.
- Exclui laboratórios e backups da distribuição para jogadores, mantendo os recursos de partida; verifica o conteúdo do pacote desktop contra a árvore de origem.
- Adiciona geração offline da Player Edition para navegador, manifesto SHA-256 e instruções atuais. O protocolo e as regras permanecem inalterados.

# 1.6.2-hotfix.1a — FFA Feedback & Notification Unification

- Unifica as medalhas em uma fila visual, distingue abates rápidos de sequências de vida, adiciona confirmação de assistência e sons originais sintetizados.
- Torna visíveis os pontos FFA, proteção restante e morte súbita. Preserva regras de combate e vitória.

# 1.6.2-hotfix.1 — FFA Evolution

- Rivalidades, vingança, interrupção, liderança e recuperação no FFA.
- Assistências, pontuação de desempenho e marcos de sequência, sem alterar vitória.
- Placar FFA mostra assistências, pontos e melhor sequência.

# 1.6.2 — Game Modes Foundation

- Configurações de duração, meta, respawn e proteção; prorrogação opcional de até 60 s.
- Avaliação de exposição por adversário e concentração perto do spawn; ranking consistente com a regra de vitória.
- Mantém limite de nove participantes FFA, TDM 3v3, sem fogo amigo e protocolo LAN 1.

# 1.6.1 — Advanced Training System

- Exercícios livres, tracking, flick, reflexo e controle de recuo; menu F3 com reinício e estatísticas.
- Alvos configuráveis, reserva infinita opcional e contrafogo local no treino livre.
- Preserva mapas, combate competitivo e protocolo LAN 1.

# 1.6.0-hotfix.4 — Combat Polish & Stability

- Isola o feedback local de combate por geração do ator no LAN.
- Limpa indicadores transitórios e sons de confirmação nas transições de vida/partida.
- Apresenta dano de vida/colete no treino; preserva regras de combate e protocolo LAN 1.

# 1.6.0-hotfix.3 — Survival Mechanics

- Regeneração de vida/armadura centralizada e desacelerada; disparos interrompem a recuperação.
- Recompensa parcial de munição limitada ao equipamento carregado, sem recuperar vida/armadura ou cooldown.
- Campo de treinamento mantém reabastecimento integral.

# 1.6.0-hotfix.2 — Damage & Weapon Balance

- Calibração de dano/queda de dano da MP5, AK e Helios.
- Centraliza a regra fixa de dano da faca no helper do cliente.
- Preserva economia, cadência, penetração, sobrevivência e mapas.

# 1.6.0-hotfix.1 — Gunplay & Weapon Handling

- Perfis de manipulação individuais compartilhados via rules.json.
- Recuperação e sequência de disparos por tempo, com recuo individual.
- Preserva dano, economia, cadência, recargas e padrão fixo da escopeta.

# 1.6.0 — Combat Evolution (primeira etapa)

- Unifica a dispersão exibida com a regra do disparo.
- Corrige decaimento de estabilidade durante bloqueios de disparo e limpa recuo visual ao equipar no LAN.
- Helios recebe impulso visual próprio; ADS e movimento reduzido atenuam movimento cosmético.
- Feedback de dano recebido distingue vida e escudo, usando confirmações de combate.
- Nenhuma alteração em dano, preço, física, layouts ou cadência nominal.

# 1.5.5 — Graphics Optimization & Stability

- Compactação exata de vértices estáticos preservando normais, cores, UVs e ordem dos triângulos.
- União de células uniformes do piso; amostragem de iluminação uma vez por vértice da grade.
- Matrizes locais estáticas para malhas da arena e inventário de bytes de geometria no laboratório.
- Física, mapas, IA, LAN, áudio, Bloom e frame pacing preservados.

# 1.5.4 — Visual Effects & Environment

- Partículas ambientais determinísticas e temáticas para as 18 variantes de arena, em um lote de pontos animado na GPU.
- Controle independente Desligado/Leve/Médio/Alto/Ultra; movimento reduzido desativa a camada; ajuste automático conservador.
- Poeira, areia, neve, vapor, pólen e brasas; impactos cosméticos de areia/neve e poeira conforme material.
- Laboratório gráfico e inventário de recursos atualizados. Mapas, física, IA, LAN e frame pacing preservados.

# 1.5.3-hotfix.6 — Mode Layouts & Training

- Nove variantes FFA independentes, sem bases de equipe; 24 spawns neutros por arena. TDM preserva polos e arquitetura.
- Revisão seletiva de coberturas, caixas volumétricas maiores e três estilos novos.
- Aba Campo de treinamento e menu F3 para alvos móveis e coletes.
- Seleção de geometria por modo em Solo/LAN, grafos e fixtures regenerados.

# 1.5.3-hotfix.5 — Deathmatch Identity Rework

- Substituição da planta genérica por nove layouts autorais baseados nas identidades arquitetônicas recuperadas da hotfix.3.
- Mezanino Foundry, trilho Metro, arcadas Oasis, hangar Outpost, praça Courtyard, docas Industrial Zone, labirinto Maze, Compound fortificado e forja Resoforge.
- Spawns FFA revisados, marcos próprios, grafos LAN e fixtures regenerados; laboratórios e prévias atualizados.
- Sem novos modos, armas, dependências ou mudanças de física/IA. Validação humana e FPS Intel UHD pendentes.

# 1.5.3-hotfix.4 — Tactical Layout Rework / etapa 1

- Reconstrução física das nove arenas: três rotas, dois conectores transversais, setores de disputa laterais e Meio.
- Regeneração de spawns FFA e navegação LAN. Bases TDM, envelope, materiais, regras e protocolo preservados.
- Laboratório tático e auditoria de conectividade/tempos teóricos. Sem C4, utilitários novos ou alteração de modo.

# 1.5.3-hotfix.3 — Ember Tactical: Full Arena Prop Rollout

- Expansão da reconstrução volumétrica para Oasis, Outpost, Courtyard, Industrial Zone, Maze, Compound e Resoforge.
- Paletas locais, alvenaria e venezianas de madeira; remoção dos kits planos legados nas sete arenas.
- Foundry e Metro preservados; laboratório com nove perfis de iluminação. Física, LAN, áudio, balanceamento e frame pacing intactos.
- Validação artística das novas arenas e desempenho em Intel UHD ainda pendentes.

# 1.5.3-hotfix.2 — True 3D Environment & Prop Rebuild (piloto)

- Modelos volumétricos em Foundry e Metro; seis famílias, materiais próprios, laboratório de inspeção.
- Demais arenas preservadas até aprovação artística. Protocolo LAN 1, física e balanceamento intactos.

## 1.5.3 — Ember Tactical: Arena Overhaul

- Nove kits arquitetônicos em faces expostas, acabamentos de caixas/luminárias e silhuetas externas.
- LOD de decoração por região e tier, sem alterar o controle de distância ou as fontes de luz.
- Miniaturas táticas atualizadas e métricas dos lotes Ember no laboratório. Física intacta; validação WebGL/Windows pendente.

## 1.5.2-hotfix.1 — Render Distance & Light Stability

- Controles independentes para distância das decorações e orçamento de luzes locais.
- Pool adaptativo com histerese e transições de intensidade; modo fixo mantém todas as luminárias.
- Telemetria e laboratório registram as duas opções.

## 1.5.2 — Lighting & Atmosphere

- Céus e cores de preenchimento próprios por arena; brilho do céu alinhado à luz direcional.
- Neblina além da diagonal jogável; sombreamento estático por vértices e correção de sombras em blocos elevados.
- Diagnóstico de atmosfera no laboratório, sem passes adicionais.

## 1.5.1 — Material & Texture System

- 20 superfícies procedurais Ember Tactical, com resolução real por perfil, desgaste controlado, relevo e rugosidade seletivos.
- Troca de qualidade com descarte de texturas, biblioteca Canvas 2D e estimativas de armazenamento no laboratório gráfico.
- UVs, geometrias estáticas, física, IA, áudio e protocolo preservados. Veja `docs/releases/1.5.x/1.5.1-material-texture-system.md`.

## 1.5.0 — Graphics Engine Overhaul

- Inventário de recursos por arena, descarte explícito, criação de materiais sob demanda, LOD restrito à decoração e laboratório gráfico.
- Direção Ember Tactical documentada. Sem remodelagem física de mapas.

## 1.4.5 — AI Optimization & Stability

- Visibilidade booleana LAN, filtros de percepção e reaproveitamento de estruturas do Solo.
- Corrige aquisição após renascimento, decaimento de adaptação independente do orçamento de decisões e troca de arma LAN em confronto próximo.
- Preserva regras, protocolo LAN 1 e renderer; auditoria em `docs/releases/1.4.x/1.4.5-ai-optimization-stability.md`.

## 1.4.4 — Difficulty & Adaptation

- Parâmetros das quatro dificuldades centralizados em `ai-foundation.json`; dano e velocidade sem multiplicadores por dificuldade.
- Reação, estabilização, erro, rajadas e avaliação de risco ajustados em Solo e LAN.
- Adaptação visual gradual e limitada, com decaimento de confiança, sem leitura de inimigos ocultos; diagnóstico no laboratório de IA.
- Física, regras de armas, rede, gráficos e banco de áudio preservados. Veja `docs/releases/1.4.x/1.4.4-ai-difficulty-adaptation.md`.

## 1.4.3 — Humanized Combat & Teamwork (inclui 1.4.2)

- Política de combate compartilhada JS/Python: estabilização, rajadas, recuperação e erro de mira transitório.
- Perfis para as nove armas e seis personalidades; rádio de equipe aproximado, destinos complementares e prevenção de disparo na linha de aliados.
- Laboratório de IA com FFA/TDM e indicadores de combate; testes de paridade e diagnóstico de desempenho.
- Física, balanceamento, protocolo LAN 1, áudio e renderização preservados. Veja `docs/releases/1.4.x/1.4.3-ai-combat-teamwork.md`.

## 1.4.1 — Tactical Navigation

- Planejador A* ponderado com custos locais de tráfego, risco observado e recuperação de bloqueios, em JS e Python.
- Seleção local de cobertura, patrulha com destinos recentes, chegada confirmada e atalhos conservadores no mesmo nível.
- Corrige caminho residual do LAN que revelava coordenadas exatas ao disparar.
- Laboratório de IA com diagnóstico de navegação; preserva física, armas, Bloom, frame pacing e protocolo 1.

## 1.4.0 — AI Foundation

- Utility AI compartilhada com sete ações, memória de observações e estabilidade de decisão.
- Percepção visual por campo visual/oclusão, confirmação em duas avaliações e audição aproximada por eventos de jogo em Solo e LAN.
- Laboratório de IA 2D, fixtures de paridade e benchmark CPU comparativo.
- Sem alterações na física, regras de armas, frame pacing, renderização ou protocolo.

## 1.3.15 — Bloom Architecture Overhaul

- Novo modo de brilho localizado, sem as quatro passagens globais do Bloom HDR.
- Mantém o modo Completo e a opção Desligado; migra preferências booleanas antigas.
- Halos com teste de profundidade, feixes e contornos existentes reaproveitados.
- Amostragem GPU assíncrona por passagem HDR, separada do tempo total do quadro.

## 1.3.14 — Performance & UX Hotfix

- Resolução adaptativa guiada por pressão de frametime, orçamento de luzes locais, descarte visual por câmera e menos trabalho nos loops.
- Checagem booleana de visibilidade com saída antecipada, decisões de bots escalonadas e reutilização de estruturas de telemetria.
- Tela cheia em Gráficos/F11, contagem sob a pausa e revisão dos textos.

# 1.3.13 — revisão de auditoria pré-1.4.0

- UTF-8 explícito no servidor e ferramentas; scripts Windows validam Python e preservam código de saída.
- Evita instalar Electron a cada inicialização, verifica recursos locais e amplia verificação de pacote.
- Corrige duplicação da barra de navegação e completa a interface de fullscreen.
- Nome do artefato CI dinâmico, testes Python antes do build, documentação atualizada.
- Preserva regras de combate, protocolo 1, frame pacing e 193 WAVs.

# 1.3.13 — Helios, Bloom & Menu Audio (validação pendente)

- Remodelagem compartilhada da Helios e coreografia própria de célula/impulso energético.
- Bloom sem MSAA HDR adicional, suavização espacial opcional e blur em 1/6 de resolução.
- Onze efeitos UI derivados do clique fornecido pelo autor; telemetria com versão correta.

# 1.3.12 — UX, Fullscreen & Audio Fix (validação pendente)

- Central LAN no servidor atual sem abrir automaticamente a seleção de servidor; shell e música persistentes. O documento interno da view ainda é substituído.
- Fullscreen da raiz do shell no navegador e fullscreen nativo via IPC restrito no Electron.
- Confirmações de troca de servidor/VSync e erros em modais HTML; fallback nativo apenas quando não há janela do jogo.
- Seis WAVs de metal refinados, com limiar auditivo de queda e cooldown de aterrissagem em JS/Python, sem mudar a física.
- Os 11 WAVs de UI permanecem intactos porque o novo sample de clique não foi anexado.
- Consulte `docs/releases/1.3.x/1.3.12-ux-fullscreen-audio-fix.md` para resultados e limitações.

# 1.3.11 — Bloom, Laser & Arsenal

- Sockets visuais de cano revisados; tracers usam a pose atual ou fallback de altura.
- Bloom existente recebe núcleos de flash, contornos, explosão e feixe energético; decals refinados.
- M870 com recarga por cartucho, interrupção e previsão/autoridade LAN.
- Nomes de exibição atualizados; Helios L-1 acrescentada sem renumerar a faca ou armas anteriores.
- Dez novos WAVs locais originais. Consulte `docs/releases/1.3.x/1.3.11-bloom-arsenal-and-laser.md` para testes e limites.

# 1.3.10 — Character Remodel & Icon

- Operadores voxel-táticos com rosto texturizado, faixa, headset, colete e luvas sem dedos.
- Geometria instanciada e textura de rosto compartilhada por elenco, com rig e hitboxes preservados.
- Braços em primeira pessoa com manga ardósia, antebraço de pele e dedos visíveis.
- Ícone oficial PNG/ICO, favicon web e painéis desktop; seletor de variantes no laboratório.
- Protocolo LAN 1, áudio, armas, física e frame pacing preservados.

# 1.3.9 — Menu Experience

- Inicialização antecipada de áudio, sincronização no decode/resume, autoplay explícito no Electron e fades sem fontes duplicadas.
- Nova música original 120 BPM, 32 s, 11 sons UI suaves, laboratório expandido e masterização PCM 48 kHz.
- Atmosfera e microinterações Ember Vector, transições leves sem animação ambiental durante gameplay e movimento reduzido.
- Preserva as 171 outras faixas, regras, rede, animações e frame pacing.

# 1.3.8 — Tactical Kill Feedback

- Corrige duplo impacto nas quatro amostras de concreto; ganho de passos reduzido e variação não repetitiva.
- Cinco emblemas animados de sequência de abates com sons oficiais preservados, em Solo/Treino/LAN.
- Mantém física, protocolo, balanço e duração real dos sons de kill.

# 1.3.7 — Official Audio Integration

- Dez WAVs autorais fornecidos passam ao banco oficial, sem reprocessamento; os outros 173 permanecem intactos.
- Perfil oficial padrão, preferências antigas não sobrepõem automaticamente as novas faixas; packs opcionais preservados.
- Relatórios PCM e hashes atualizados; protocolo LAN 1 e mecânicas preservados.

# 1.3.6 — Custom Audio Packs

- Banco alternativo opcional por faixa, fallback original, seletor no laboratório e exclusão de áudio personalizado do build.
- Sem alterações na simulação ou no protocolo.

# 1.3.5 — Audio System Overhaul

- Banco integral regenerado em PCM16 48 kHz, fontes espaciais mono e cues estéreo.
- HRTF, oclusão por blocos estáticos, barramentos de movimento e feedback, laboratório auditivo.
- Física, balanceamento, protocolo e apresentação de resultado preservados.

# Changelog

## 1.3.4 — Audio & Match Result (candidata a validação)

- Apresentação Ember Vector de Vitória/Derrota/Empate com placares, animações CSS e avanço manual.
- 20 passos, 2 confirmações, 5 estágios de eliminação e 3 stingers sintetizados; 183 WAVs locais.
- Progressão a partir das confirmações existentes, com camada adicional de headshot, cooldown e fallback.
- Sem mudanças de física, regras, armas ou protocolo LAN.

## 1.3.3 — Weapon Design & Impacts (candidata experimental)

- Precision: retorno da mão de apoio ao guarda-mão e manipulação final do mecanismo pela mão dominante, com arco lateral.
- Comet: seção transversal menor, visor lateral e pose inferior.
- Detalhes visuais adicionais em todos os modelos e curvas de recarga com continuidade de primeira derivada nas chaves; encaixe de carregadores no estágio de áudio de 68%.
- Decals procedurais em atlas de 12 variantes com 48 instâncias e fade individual.
- Laboratório 1.3.2/1.3.3 com estimativa de cobertura, complexidade e amostras de impacto.
- Sem mudança de física, regras de combate, protocolo ou frame pacing. Validação visual real pendente.

## 1.3.2 — Animation Refinement (candidata a validação visual)

- IK analítico de dois segmentos nos braços de primeira e terceira pessoa e nas pernas em terceira pessoa; âncoras da câmera independentes da arma.
- Transferência do componente de recarga para a hierarquia da mão na primeira pessoa; gestos de cartucho com contato integral.
- Coreografias de recarga/inspeção mais contidas, estágios de ação e retorno, molas amortecidas para sway, bob, ADS e recuperação visual do disparo.
- Paleta dedicada para manga, punho e luva. Passadas em função da velocidade local, inclinação e contrarrotação visual.
- Laboratório comparativo 1.3.1/1.3.2 em duas perspectivas; referência anterior preservada apenas para o laboratório.
- Testes geométricos e documentação. Validação WebGL e em partida real pendentes; não há benchmark de desempenho nem alteração das regras físicas, protocolo ou balanceamento.

## 1.3.1 — Animation Overhaul

- Sequências de equipar, recarregar, disparar e inspecionar por classe, aplicadas aos modelos reais. Mãos seguem pontos de contato dos componentes móveis.
- Coreografia de terceira pessoa compartilhada e passos visuais com maior amplitude, sem alterar hitboxes ou movimento físico.
- Laboratório local lado a lado com o caminho visual anterior; controles de pausa, tempo e velocidade.
- Preservados regras de combate, protocolo LAN 1, outbox, mapas, áudio, FPS e pós-processamento.

## 1.3.0 — Gameplay Polish

- Resposta visual de disparos por classe, com recuperação e flash próprios.
- Curvas de manejo e recarga com gestos distintos, inclusive a escopeta; nenhum tempo de combate alterado.
- Impactos por material e marcas alinhadas à superfície, reaproveitando os mesmos pools.
- Menos alocações temporárias em animações e projéteis visuais; projeção da arma recalculada apenas quando a proporção muda.
- Preservados a física, regras de armas, IA, arquitetura de transmissão, protocolo 1 e agendador de FPS.

## 1.2.1 — Network Stability

- Transmissão WebSocket desacoplada do loop autoritativo, com fila limitada por conexão.
- Coalescência de snapshots pendentes do mesmo match, sem descartar seus eventos discretos enquanto a conexão estiver saudável. Mensagens de controle preservam ordem FIFO.
- Desconexão de clientes congestionados com código 1013 e reconexão existente, sem acumular filas ilimitadas.
- Métricas agregadas de transmissão e simulação em `/api/status`.
- Motor web 1.1.5, protocolo 1, física, layout, gráficos e FPS preservados.

## 1.2.0 — Multiplayer Experience (etapa de descoberta LAN)

- Painel F10 com busca de anfitriões na rede IPv4 privada, seleção de IP e porta efetiva.
- Respondedor UDP opcional na porta 3006, apenas em hospedagem LAN; conexão manual preservada.
- Validação do servidor antes de trocar a sessão, rejeição do próprio endereço e busca cancelável.
- Nenhuma mudança no motor web 1.1.5, frame pacing, física, gráficos ou protocolo LAN 1.
- Diagnóstico do stuttering desbloqueado adiado.

## 1.1.5 — Frame Pacing hotfix

- Um único agendador ativo por modo, sem timer + rAF no caminho experimental, e sem rajadas de compensação após um frame atrasado.
- No Electron sincronizado, evita dupla limitação quando o limite selecionado corresponde ou excede a frequência informada do monitor.
- Migração conservadora da preferência VSync antiga; desbloqueio requer novo opt-in.
- Relatório inclui histograma dos intervalos e variação entre frames consecutivos; não mede a apresentação física do monitor.
- Sem mudanças de mecânicas, mapas, balanceamento, pipeline gráfico ou protocolo LAN.

## 1.1.4 — Frame Stability hotfix

- Agendamento com espera no modo Electron desbloqueado, teto temporário de 120 FPS e relatório do limite efetivo.
- Interpolação visual da posição/altura do jogador Solo no modo desbloqueado, sem alterar mira, colisão ou regras.
- Configurações gráficas, Bloom opcional e compatibilidade LAN preservados.
- Recomenda-se VSync + 60 FPS para recuperação imediata, e 90 FPS no teste desbloqueado.

## 1.1.3 — Graphics Update

- Controle VSync independente na aba Gráficos (Electron, reinício necessário), limite de FPS separado e registro dos switches aplicados.
- Ajuste automático por GPU, memória e núcleos lógicos; migração do antigo Competitive para Personalizado.
- Bloom opcional HDR quando suportado, blur em resolução reduzida e liberação de recursos ao desativar.
- Física, balanceamento, mapas, áudio e protocolo LAN preservados.

## 1.1.2 — Frame Unlocked

- Modo experimental de FPS desbloqueado no Electron, com opção de sincronização padrão e preferência persistente.
- Limites de FPS configuráveis em Solo e LAN, preset Competitive opcional e resolução adaptativa compatível com limite de 30 FPS.
- Captura local de desempenho de 30/60/120 segundos, contexto da arena e GPU, estatísticas de frames lentos, tempo GPU assíncrono quando suportado e diagnóstico desktop.
- Redução de trabalho em menus e de alterações de texto redundantes no HUD Solo.
- Preserva correção de bind/build da 1.1.1, API de compatibilidade 1.0.0, protocolo 1 e regras físicas.
- Não há ganho de FPS certificado em hardware real; a validação Windows e WebGL continua necessária.

## 1.1.1 — Desktop LAN Hotfix

- Corrige falha de bind na troca de servidor (`WinError 10048`): nova tentativa na porta 3000 e fallback 3001–3005 somente em caso de porta ocupada.
- Corrige leitor de stdin do Python integrado para evitar falha fatal de finalização após erro de bind.
- Mensagens curtas; logs locais preservados; cancelamento da tentativa ao fechar.
- Verificação adicional do runtime Python empacotado e diagnóstico local de aceleração GPU.
- Motor web 1.1.0, protocolo LAN 1, mapas e jogabilidade inalterados. Não há ganho de FPS comprovado nesta hotfix.

## 1.1.0 — Performance Update

- Grade espacial de colisores estáticos em JavaScript e Python; mesmos testes de colisão fina e ordem de avaliação.
- Navegação acelerada e cache LRU limitado de mapas, com deduplicação de requisições simultâneas.
- Uma preparação da câmera por frame ativo e reutilização dos dados públicos de snapshots LAN.
- Relatório local de desempenho ampliado com P99, 1% low, tempo de CPU e contagem de recursos gráficos.
- Protocolo LAN 1, física a 120 Hz, rede a 30 Hz e layout preservados.
- Novos testes de equivalência e ferramentas de benchmark. Veja `docs/releases/1.1.x/1.1.0-performance.md`.


## 1.0.1 — Desktop Experience

- Ícone original em SVG, PNG e ICO multirresolução, identidade Windows e splash screen durante a inicialização.
- Painel de conexão desktop com modo Solo, LAN local, anfitrião LAN e entrada por IPv4; acesso pelo menu e F10.
- Janela com tema nativo escuro, preservando o layout do jogo e os controles Windows.
- Integração de IPC limitada ao painel local e validação de remetente; recuperação de falhas de inicialização.
- Mantido o motor 1.0.0 e protocolo LAN 1. Binários Windows 1.0.1 ainda precisam de compilação e validação.


## [1.0.0] — 2026-12-11

Primeira versão estável numerada do Arena Afterglow, baseada na `0.5.21-hotfix.2`.

### Release
- Versão 1.0.0 na interface, API, diagnóstico, telemetria exportada e URLs de cache.
- README e instalação atualizados, espaço para capturas, licença MIT e avisos de terceiros.
- Higiene do repositório: caches, logs e importações locais de áudio ignorados; dependências locais necessárias e licenças aptas a versionamento.
- Nenhuma mudança de mecânica, layout, balanceamento, mapas ou banco de áudio nesta passagem de release.

### Recursos consolidados
- Treino com alvos fixos/móveis, Solo FFA/TDM e LAN autoritativo com salas, chat, reconexão, loja e bots configuráveis.
- Nove arenas, sete armas de fogo e faca, interface Ember Vector e minimapa.
- Física tática compartilhada a 120 Hz, snapshots LAN a 30 Hz, penetração virtual por material e espessura.
- Banco de 178 WAVs originais, passos por superfície, áudio espacial e música de menu persistente.

## [0.5.21-hotfix.2] — LAN Stability
- Bots configuráveis nos dois modos, capacidade efetiva no lobby, sincronização de configurações, reinício e fechamento de salas.
- Veja [HOTFIX_0521_LAN](docs/releases/0.5.x/0.5.21-lan-hotfix.md).

## [0.5.21-hotfix.1] — Stability
- Dropdowns idempotentes, enquadramento e chat/HUD corrigidos, recuperação de recuo compartilhada e novos passos secos.
- Veja [HOTFIX_0521](docs/releases/0.5.x/0.5.21-hotfix.md).

## [0.5.21] — Tactical Movement
- Aceleração, fricção, counter-strafe, caminhada silenciosa, agachamento, salto, tagging e paridade física.
- Veja [TACTICAL_MOVEMENT_0521](docs/releases/0.5.x/0.5.21-tactical-movement.md).

## [0.5.17–0.5.20]
- Nove arenas, mixagem revisada, precisão de mouse e wallbang.
- Veja [NINE_ARENAS_0517](docs/releases/0.5.x/0.5.17-nine-arenas.md), [CLEAN_MIX_0518](docs/releases/0.5.x/0.5.18-clean-mix.md), [PRECISION_INPUT_0519](docs/releases/0.5.x/0.5.19-precision-input.md) e [WALLBANG_0520](docs/releases/0.5.x/0.5.20-wallbang.md).

## Versões anteriores
- Desenvolvimento incremental do motor 3D, arsenal, bots Solo, multiplayer e polimento de interface/áudio. Registros históricos em `docs/`.
