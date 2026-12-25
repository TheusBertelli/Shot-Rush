# Áudio do Shot Rush

A instalação já inclui o banco oficial em `public/audio/`. O jogo consulta `manifest.json`. O banco contém 198 gravações em PCM16 a 48 kHz. Para conferir a instalação, execute `python -B tools/maintenance/check_install.py`.

## Menu e Duelo

O menu toca o MP3 completo de Silent Extraction em repetição pelo canal de música. O navegador pode aguardar o primeiro clique. Se a reprodução do MP3 falhar, o jogo usa um trecho de 32 segundos da mesma faixa em `ag-menu.wav`. A substituição pessoal desse arquivo continua tendo prioridade.

As locuções humanas em inglês da contagem inicial (`ag-count-three/two/one/go.wav`) e dos desfechos de rodada no Duelo (`public/music/round-win.wav` e `public/music/round-loss.wav`) seguem o volume dos efeitos de interface. A fase de compra e a eliminação simultânea não disparam locução.

## Pacote pessoal opcional

1. Coloque apenas faixas próprias ou licenciadas em `public/audio/custom/`. Use o nome exato do arquivo oficial que deseja substituir e o mesmo número de canais. Mantenha os originais fora dessa pasta.
2. Execute `python -B tools/audio/register_custom_audio.py` na raiz do código-fonte. O registro valida os WAVs e cria o arquivo local `pack.json`.
3. Reinicie o jogo e selecione o banco personalizado nas opções de áudio. Quando faltar uma faixa, o jogo usa a versão original. O pacote pessoal fica fora do Git e das distribuições públicas.

## Limpeza opcional para instalações anteriores à 2.2.0

O ZIP de atualização não consegue excluir arquivos antigos. Após extraí-lo na raiz do projeto, execute `python -B tools/maintenance/cleanup_legacy_audio.py` para visualizar a seleção. Acrescente `--apply` para efetivar a limpeza.

O utilitário verifica 18 arquivos da versão anterior por caminho e SHA-256, incluindo duas cópias idênticas de um arquivo compactado. Ele ignora itens modificados, caminhos redirecionados e arquivos não listados. Só remove as pastas antigas quando vazias. Em uma instalação nova, ele pode não encontrar nenhum arquivo a retirar.

## Produção e fontes CC0

Na 2.3.0, as seis faixas de desfecho e placar (`ag-result-win/loss/tie.wav` e `public/music/board-win/loss/tie.wav`) e as dez confirmações progressivas de abate (`ag-confirm-kill-1..10.wav`, com impacto tático seco estilo CS2) passaram a utilizar gravações e trilhas em domínio público (`CC0 1.0`). Na 2.3.1, as seis locuções humanas de contagem e rodada (`ag-count-three/two/one/go.wav` e `public/music/round-win/loss.wav`) também foram migradas para gravações humanas `CC0 1.0` (atribuídas em `THIRD_PARTY_NOTICES.md`), masterizadas em estéreo PCM16 a 48 kHz.

O gerador `tools/audio/reload_mechanics.py` usa NumPy e SciPy em ambiente de produção. Ele regrava os 40 eventos de recarga e os nove de troca de arma do banco oficial e atualiza os relatórios de medição. Para jogar, basta o banco incluído.
