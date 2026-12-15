> **Histórico:** esta planta comum foi rejeitada e substituída na hotfix.5. Consulte [Deathmatch Identity Rework](../releases/1.5.x/1.5.3-hotfix-5-deathmatch-layout.md).

# Arena Afterglow 1.5.3-hotfix.4 — Tactical Layout Rework (etapa 1)

## Escopo e adaptação

Reconstrução dos nove layouts físicos, tomando o modelo de três rotas, controle do Meio, conectores e gargalos do texto enviado como referência de level design. Os modos existentes são mata-mata livre e mata-mata em equipe, não desarme. Portanto A/B são setores de disputa, e não objetivos ativos. Não foram implementados C4, plant, retake, granadas, novos utilitários, compra por rodada ou regras de ataque/defesa. A simetria rotacional da distribuição de obstáculos busca tempos equivalentes para as duas equipes; não foi conferida vantagem inicial de defensor a um lado do TDM.

A primeira etapa usa uma gramática geométrica comum com variações por arena (largura de rotas, gargalos, posições de coberturas, elevação, materiais, arquitetura e extensão dos conectores). Isso evita redesenhar nove sistemas de navegação distintos de uma vez, mas os mapas ainda podem ficar parecidos em planta. A etapa seguinte deve diferenciar a topologia e a personalidade de cada arena, melhorar a composição de ângulos/coberturas e ajustar timings com telemetria de partidas, após aprovação da base. Os conceitos de crossfire e pós-plant são referências de posicionamento, não validações de um modo desarme.

## Implementação

- Duas divisórias físicas segmentadas delimitam as três rotas de cada arena; dois conjuntos de aberturas permitem atravessar o mapa lateralmente sem retornar à base. A auditoria mede travessias independentes dentro dos limites de cada corredor e travessias transversais dentro das bandas dos conectores.
- Setores laterais com coberturas escalonadas e gargalos variáveis; Meio com plataforma baixa e dois acessos inclinados. As peças são blocos reais de colisão, e não cobertura falsa decorativa. Preservação do envelope, limites, coberturas das bases, pontos TDM originais e pisos temáticos. Os 16 spawns FFA por arena foram redistribuídos; seleção procura distância e oclusão de outros spawns, sem prometer eliminar exposição.
- A biblioteca de objetos 3D, materiais e iluminação da versão anterior permanece inalterada no código; sua utilização varia com os novos blocos. Como as geometrias dos mapas mudaram, suas malhas finais não são idênticas às antigas.
- Os nove arquivos de navegação do servidor foram regenerados pelo gerador existente, juntamente com as fixtures de paridade de física e rede. A física, os algoritmos de IA, armas, regras, protocolo LAN 1, frame pacing, áudio e menu não receberam mudanças comportamentais. Atualizações de versão foram feitas nos arquivos de interface e identificação. Clientes LAN precisam estar na mesma versão porque a geometria é incompatível com versões anteriores.
- Laboratório `/tactical-preview.html`: planta com geometria física, setores, conectores, spawns FFA/TDM, coberturas superiores opcionais e estimativas de tempos.

## Métricas da etapa 1

Os tempos são calculados a partir do comprimento de caminhos no grafo de navegação dividido pela velocidade máxima com faca, sem aceleração, combate, bloqueios por jogadores ou reação. São estimativas ideais e não garantem timings competitivos em partidas. A comparação geométrica usa a mesma integração de Three.js e Canvas (CPU), não FPS medido. O desvio compara setores espelhados, não a chegada das equipes ao mesmo setor.

| Arena | Rotas | Chegada ideal aos setores | Rotação A↔B | Desvio espelhado | Triângulos de mundo, anterior → atual |
|---|---|---:|---:|---:|---:|
| foundry | Produção / Meio / Expedição | 5.00–5.27 s | 8.41 s | 0.00 s | 23,938 → 23,604 |
| oasis | Bazar / Meio / Arcada | 4.47–4.93 s | 9.93 s | 0.00 s | 21,770 → 21,974 |
| metro | Plataforma / Meio / Manutenção | 4.14–4.26 s | 6.83 s | 0.00 s | 12,432 → 20,034 |
| outpost | Hangar / Meio / Pátio polar | 5.00–5.54 s | 9.35 s | 0.15 s | 27,552 → 39,802 |
| courtyard | Jardim / Meio / Galeria | 4.40–4.64 s | 8.15 s | 0.00 s | 11,158 → 12,832 |
| industrial-zone | Docas / Meio / Contêineres | 4.41–4.89 s | 9.08 s | 0.00 s | 30,378 → 37,146 |
| maze | Setor A / Meio / Setor B | 3.59–3.96 s | 7.27 s | 0.15 s | 17,046 → 13,970 |
| compound | Armazém / Meio / Guarita | 4.70–5.12 s | 8.56 s | 0.15 s | 17,838 → 28,298 |
| resoforge | Reator / Meio / Forja | 5.10–5.25 s | 7.30 s | 0.15 s | 21,720 → 36,400 |

## Validação

- `npm test`: 647/647 aprovados na execução final. Inclui nove testes novos de estrutura tática, paridade da física, conectividade, geometria, respawns e regressões existentes. Os testes históricos que dependiam de layout foram adaptados aos novos mapas; os hashes dos modelos volumétricos piloto foram mantidos em fixtures históricas independentes.
- `python -B -m unittest discover -s tests -v`: 102/102 aprovados na execução final, incluindo simulação de bots e rede local, fixtures de predição regeneradas, colisões e paridade JS/Python.
- `node tools/maps/audit-tactical-layout.mjs`: 27 rotas longitudinais e 18 bandas de conectores navegáveis; todas as combinações entre spawns adversários de TDM sem linha de visão direta ao nível testado. Spawns FFA podem manter linhas de visão (5–10 pares próximos visíveis por arena); é necessário observar spawn camping em partidas.
- `tools/validation/check-prop-rebuild.py`: integração das nove arenas com Three.js e Canvas real, alteração de qualidade e liberação de recursos, sem renderização WebGL. Nenhuma medição de FPS ou benchmark Intel UHD foi realizada.
- `tools/validation/check-tactical-preview.py`: nove arenas testadas com módulos reais e Canvas no Chromium, usando respostas JSON locais simuladas. Navegação HTTP do Chromium bloqueada por política do ambiente. Os testes de rede Python usam o servidor local real.

## Limitações e critérios para a próxima etapa

O resultado ainda requer inspeção visual no jogo e testes de partidas humanas, inclusive ângulos expostos simultaneamente, vantagens de arma, tempo de contato após respawn, possibilidade de spawn camping, duração das rotações, cobertura cruzada e diferenciação entre os mapas. O aumento de triângulos em Metro, Outpost, Industrial Zone, Compound e Resoforge merece teste de frametime na Intel UHD. A integração CPU não comprova qualidade visual ou custo real de GPU. Não avançar para uma versão final de balanceamento apenas porque os testes passaram.

## Regeneração e instalação

A fonte dos novos layouts é `tools/maps/generate-tactical-arenas.py`. Execute na raiz:

```text
python tools/maps/generate-tactical-arenas.py
node tools/generators/generate-lan-data.mjs
node tools/generators/generate-physics-fixture.mjs
node tools/maps/audit-tactical-layout.mjs
```

Ao alterar a geometria, atualize `public/js/world/tactical-audit.json` com a saída JSON da auditoria. O gerador `tools/maps/generate-arenas.py` é histórico e não deve ser usado para regenerar estes layouts. Para atualizar, feche servidor e jogo, aplique o PATCH na raiz da 1.5.3-hotfix.3 e aceite a substituição dos arquivos. Não aplique diretamente sobre EXE empacotado. Não há exclusões manuais. Todos os clientes LAN devem usar a mesma build.

Commit: `feat(maps): rebuild nine arenas around tactical three-lane layouts`
