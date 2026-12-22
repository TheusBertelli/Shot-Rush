# Áudio do Shot Rush

A instalação já inclui o banco oficial em `public/audio/`. O jogo consulta `manifest.json`. A versão 2.2.0 contém 198 gravações em PCM16 a 48 kHz. Para conferir a instalação, execute `python -B tools/maintenance/check_install.py`.

## Pacote pessoal opcional

1. Coloque apenas faixas próprias ou licenciadas em `public/audio/custom/`. Use o nome exato do arquivo oficial que deseja substituir e o mesmo número de canais. Mantenha os originais fora dessa pasta.
2. Execute `python -B tools/audio/register_custom_audio.py` na raiz do código-fonte. O registro valida os WAVs e cria o arquivo local `pack.json`.
3. Reinicie o jogo e selecione o banco personalizado nas opções de áudio. Quando faltar uma faixa, o jogo usa a versão original. O pacote pessoal fica fora do Git e das distribuições públicas.

## Limpeza da versão anterior

O ZIP de atualização não consegue excluir arquivos antigos. Após extraí-lo na raiz do projeto, execute `python -B tools/maintenance/cleanup_legacy_audio.py` para visualizar a seleção. Acrescente `--apply` para efetivar a limpeza.

O utilitário verifica 18 arquivos da versão anterior por caminho e SHA-256, incluindo duas cópias idênticas de um arquivo compactado. Ele ignora itens modificados, caminhos redirecionados e arquivos não listados. Só remove as pastas antigas quando vazias. Em uma instalação nova, ele pode não encontrar nenhum arquivo a retirar.

## Produção

O gerador `tools/audio/reload_mechanics.py` usa NumPy e SciPy em ambiente de produção. Ele regrava os 40 eventos de recarga do banco oficial e atualiza os relatórios de medição. Para jogar, basta o banco incluído.
