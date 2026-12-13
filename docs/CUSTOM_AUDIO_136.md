# 1.3.6 — Custom Audio Packs

A revisão anterior sintetizava todos os efeitos. Esta versão permite substituir exatamente os slots do manifesto por gravações fornecidas pelo autor, sem sobrescrever o banco original. O motor continua a usar os mesmos buses, compressor, HRTF, oclusão, volume, polifonia e confirmações autoritativas. O banco distribuível contém os 183 WAVs originais da 1.3.5, inalterados.

## Instalação e seleção

1. Extraia o projeto completo ou aplique o PATCH sobre 1.3.5. Extraia o pacote pessoal opcional **na raiz do projeto**; ele contém `public/audio/custom/pack.json` e os WAVs correspondentes.
2. Execute `iniciar.bat` ou `iniciar_desktop.bat`. Acesse `http://127.0.0.1:3000/audio-preview.html` (use a porta real). Selecione Personalizado e aplique. Por padrão, o perfil personalizado é tentado, mas se não houver manifesto, o banco original é usado.
3. Clique em Ativar e carregar banco; a quantidade de faixas personalizadas carregadas é exibida. Cada amostra informa sua origem. Reinicie a página inteira do jogo para carregar a seleção (a sessão de áudio persiste entre Solo e LAN). Preferências são por origem HTTP/porta.
4. Para reverter, selecione Original ou remova `public/audio/custom/`.

O pacote pessoal entregue separadamente é derivado exclusivamente das sete gravações enviadas pelo usuário: cinco kills estéreo, um headshot estéreo e quatro recortes mono de passos associados ao slot stone (classificação de superfície aproximada, pendente de audição). Não se incluem novos sons de tiros, impactos, recargas, hit corporal ou outras superfícies; esses permanecem originais. Conversão PCM16 48 kHz, fades de borda, remoção de DC e normalização de pico estimado por oversampling. O relatório `source-report.json` está no pacote pessoal. Nenhuma licença de terceiros foi verificada.

## Outros sons

Coloque WAVs que você tenha autorização de utilizar em `public/audio/custom/`, com o nome exato de um arquivo do manifesto original, PCM16 48 kHz, mono para fontes espaciais e estéreo para UI/música/feedback. Rode `python tools/register_custom_audio.py` para validar os nomes e o formato e atualizar o manifesto. Reinicie. O importador anterior continua disponível para substituição direta do banco original, mas o pacote é preferível por permitir retorno sem backup.

O carregador aceita somente nomes presentes no manifesto original, sem URLs externas ou caminhos arbitrários; tenta o arquivo personalizado e, se falhar a leitura/decodificação/duração, tenta o original. Não carrega duas cópias de cada slot. Usa a fila de decodificação existente. Sons muito longos podem se sobrepor em sequências rápidas; limites de voz e mixagem da 1.3.5 continuam em vigor.

## Distribuição

O pacote pessoal não é licenciado pela licença MIT do projeto. Não publique nem disponibilize arquivos de terceiros em LAN sem autorização de redistribuição. O diretório custom é excluído do Git e do empacotamento padrão Electron. O modo desenvolvimento local aceita o pacote. Para uma instalação unpacked/instalador Windows, somente com autorização, coloque a pasta custom em `resources/game/public/audio/` após instalar; o executável portátil não é alvo de instalação persistente do pacote. A validação Windows, o empacotamento e a audição humana permanecem pendentes.
