# v0.5.14 — Sonic Identity

## Conteúdo
- 159 arquivos mono PCM WAV, 48 kHz, 16 bits, gerados por `tools/generate_audio_assets.py` exclusivamente com a biblioteca padrão do Python. Não há gravações, samples ou músicas de terceiros no banco original. O script usa sementes estáveis, camadas de ruído filtrado, osciladores, reflexões curtas, envelopes e filtros ressonantes de formantes. É possível reconstruir o banco sem rede. Os sons são sintetizados/estilizados; não são gravações de armas ou atores.
- 3 variantes por arma, saque, recarga em três etapas, conclusão e clique seco (armas com munição); faca com corte, contato seco e contato em superfície.
- 5 famílias acústicas de superfícies, cada uma com 4 passos, 4 impactos e 2 aterrissagens. O material vem do mapa físico (rampas, blocos, solo temático). Os passos usam distância percorrida, estado de agachamento/corrida e contato com o chão. A força de aterrissagem usa a velocidade de queda. No LAN, os passos próprios são previstos localmente; o servidor informa passos remotos e aterrissagens de todos.
- Reações de dano: 5 vocalizações formantes, 4 reações de eliminação, 4 impactos de corpo, 4 de colete e quebra de colete. O evento de dano contém vida/armadura separadas e só é emitido após dano aceito. Cooldown de 300 ms por personagem e pitch estável por ID. A quebra é imediata; uma morte não dispara também o grunhido de dano.
- Explosão com 3 variantes, loop espacial de voo reconciliado com projéteis existentes, whiz ocasional em segmentos próximos e ricochete metálico. Na escopeta, limite de dois materiais de impacto por disparo evita multiplicar o som por nove pellets.
- Música ambiente original de menu, com controle de volume independente; nunca é tocada durante o combate.

## Integração
`audio.js` usa `decodeAudioData` em até seis carregamentos concorrentes, a partir de `./audio/manifest.json` e caminhos locais versionados. O AudioContext é criado/retomado durante interação do usuário. Sons ausentes usam o sintetizador de segurança em `fallback.js` (a música ambiente não é sintetizada em tempo real). O mix usa ganho por categoria, atenuação por distância, PannerNode equalpower, variação de pitch, compressor mestre, limite de 30 vozes espaciais/44 vozes totais para amostras e até 12 loops. Não há reverberação espacial dinâmica nem oclusão acústica por parede; os ecos fazem parte das amostras. Os eventos de disparo local previstos não são repetidos quando confirmados pelo servidor. Recarga e outros eventos LAN são confirmados pelo servidor.

`server/app.py` fornece MIME explícito para WAV/OGG/MP3, cache de 24 horas para áudio, revalidação para manifest e recursos de código. A versão da URL evita usar amostras antigas quando o banco for atualizado. O gerador, o jogo e os scripts de preparação não exigem rede externa. O importador histórico permanece para compatibilidade de desenvolvimento e preserva entradas do novo banco; as BAT antigas não fazem downloads.

## Instalação
Encerre o servidor, extraia o patch na raiz da v0.5.13, substitua os arquivos e reinicie. Todos os jogadores acessando o host carregam automaticamente os mesmos sons. Nenhum novo pip/npm, pack externo ou ajuste de firewall. O patch não inclui nem substitui o Three.js ou fontes locais previamente instalados.

## Testes
- JavaScript: banco e cabeçalhos PCM, materiais, movimentação, cooldown, deduplicação dos impactos de pellets, limpeza de loops e migração de volume, além das regressões de combate/UI.
- Python: áudio HTTP/MIME/cache, evento autoritativo de dano e quebra, etapas de recarga, clique seco, impactos e regressões de rede e física.
- Chromium isolado: decodificação real de todos os buffers, desbloqueio por clique, início e retorno da música, início e encerramento do loop de foguete; transporte HTTP testado separadamente.
- A aparência sonora subjetiva, a separação estéreo em fones reais e o desempenho de áudio simultâneo durante uma partida WebGL precisam de validação prática. Three.js não acompanha o ZIP completo (copie da instalação anterior conforme instruções existentes).
