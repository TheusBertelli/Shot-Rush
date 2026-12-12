# 0.5.18 — Clean Mix

Base: 0.5.17 (nove arenas). Não modifica atributos de armas, mapas ou protocolo de partidas. Os 178 WAVs são originais, sintéticos e autocontidos. O ZIP não contém Three.js nem fontes opcionais: preserve a instalação existente.

## Auditoria do banco 0.5.16

O relatório histórico `audio-mastering-0516.json` registra pico máximo 0,96 (-0,35 dBFS), nenhuma amostra acima de 1,0 e 67 arquivos acima de -3 dBFS. Isso não exclui distorção: a saturação `tanh` antes da normalização esmagava transientes, inclusive na própria construção do corpo dos tiros. O master também usava compressão em dois estágios e um waveshaper final. A música era recriada porque Solo e LAN eram documentos independentes; cada módulo instanciava seu próprio AudioManager e pagehide parava os loops.

## Produção

- DSP float64/48 kHz; EQ de sino centrado em 3,9 kHz (Q 0,72; -4,5 dB combate/cues, -3 dB demais), passa-altas 23 Hz e passa-baixa 12 kHz. Removeu-se o tanh pesado dos disparos e da masterização. Curvatura polinomial muito leve após normalização.
- Reverb pré-renderizado reduzido a 60% do envio anterior. Filtragem com prefixo circular nos loops, reamostragem polifásica 147/160, TPDF de ±1 LSB e exportação estéreo PCM16/44,1 kHz. O escritor rejeita violações de pico (não usa clipping corretivo).
- Tetos: -3 dBFS efeitos, -6 dBFS loops/música. Tetos adicionais de RMS por categoria preservam dinâmica e evitam normalização excessiva. Música continua com 48 s.
- `audio-mastering-0518.json`: métricas por arquivo calculadas após quantização. `audio-summary-0518.json`: agregação por categoria. O RMS integral inclui caudas e silêncio; não equivale a LUFS ou percepção auditiva. O relatório de 0.5.16 permanece histórico.
- Regeneração opcional: `python tools/generate_audio_assets.py` com NumPy/SciPy de produção. Jogadores NÃO executam o gerador.

## Mixagem Web Audio

Barramentos armas .66, ambiente .58, vocais .65 e UI .78; volumes independentes preservados. Master .80 × preferência; saída .82 após limiter (-3 dB, knee 2 dB, ratio 16:1, ataque 1 ms, release 120 ms). Não há waveshaper na saída. Atenuação automática do grupo de combate: min(1,sqrt(2.5/vozes)), ataque 8 ms e retorno 140 ms; até seis fontes UI, prioridades mantidas. Reverb compartilhado de 680 ms, energia total estéreo normalizada a 2 (energia média 1/canal), envios .025/.030/.045 com multiplicador de distância até 2.6, retorno .24 e volume/ducking independentes do UI. Decodificação nativa PCM16 com fallback manual PCM16 e compatibilidade de fallback Float32 legado.

## Música persistente e navegação

O servidor serve `player-shell.html` para /, /index.html e /lan.html; as URLs internas com `frame=1` servem os documentos originais. O shell mantém um iframe same-origin sem sandbox, com permissão autoplay/fullscreen, e um AudioManager compartilhado. Solo/LAN usam `sessionAudio()`; o documento do jogo ainda é substituído, mas o documento pai, AudioContext, buffers e fonte musical não são. A URL pública é mantida no topo, sem o parâmetro interno. O fluxo de confirmação de saída de sala precede a navegação. Links para outro endereço/origem abrem no documento principal e iniciam uma nova sessão. Keyboard Lock tenta usar o navigator do host principal quando suportado.

A música cria uma única fonte `loop=true`; alternar abas, reconectar, zerar volume ou iniciar/encerrar partida não agenda `stop()` nessa fonte. O ganho da trilha muda com automação cancelável; o loop continua silencioso em partida e retoma o ponto atual. A vinheta de resultado mantém a música silenciada, e um contador de geração invalida callbacks antigos. `stopAll()` limpa combate sem matar música; somente o encerramento real da sessão chama `shutdown()`. Restrições de autoplay, suspensão pelo navegador/sistema e recarregamento manual do documento pai ainda podem interromper áudio.

## Validação

- Cabeçalhos, picos reais, manifesto e bytes HTTP de todos os WAVs; continuidade numérica dos loops; testes de protocolo LAN e rotas HTTP. Testes JS da identidade da instância e fonte, inversão rápida de fades, mute, resultado, rotas e energia de IR.
- Chromium isolado: 178/178 decodificações nativas; interação em iframe same-origin desbloqueia o contexto do pai; oito substituições de documento srcdoc mantêm a mesma fonte e o mesmo contexto; 12 inversões rápidas de fade, volume zero e resultado preservam a fonte. OfflineAudioContext: 34 vozes ativas num cenário de estresse (tiros, explosões e confirmações), pico 0,44034 (~-7,12 dBFS), zero amostras clipadas. Isso é um cenário medido, não prova para qualquer combinação possível ou saída analógica.
- Limitação: navegador deste ambiente bloqueia navegação HTTP direta (ERR_BLOCKED_BY_ADMINISTRATOR). HTTP e WebSocket testados separadamente; os documentos srcdoc simulam a troca de views usando os módulos reais de áudio/sessão, não a navegação completa do jogo. Não foi possível validar Pointer Lock/Keyboard Lock, WebGL, qualidade auditiva ou Firefox/Edge em hardware real. Testar navegação Solo/LAN, entrada/saída de sala, tela cheia e retorno do resultado no computador do jogador antes da v1.0.
