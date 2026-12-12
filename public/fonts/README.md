# Tipografia opcional — uso offline

A interface procura estas três fontes WOFF2 neste diretório:
- `rajdhani-latin-700-normal.woff2` (Rajdhani Bold)
- `barlow-latin-400-normal.woff2` (Barlow Regular)
- `barlow-latin-600-normal.woff2` (Barlow Semibold)

Os arquivos não estão presentes nesta distribuição. Obtenha-os de uma fonte oficial/autorizada (Fontsource, pacotes `@fontsource/rajdhani` e `@fontsource/barlow`, subdiretório `files/`), e copie também os respectivos arquivos de licença OFL para esta pasta. Consulte https://fontsource.org/fonts/rajdhani e https://fontsource.org/fonts/barlow. Ambas as famílias são publicadas sob SIL Open Font License. Não desative validação de certificados. Após a cópia, recarregue o jogo. O jogo não consulta CDN nem precisa de internet para funcionar. Sem esses arquivos, a interface usa fontes locais de fallback.

Links para obtenção manual em navegador autorizado (renomeie o arquivo salvo para o nome acima):

- https://cdn.jsdelivr.net/fontsource/fonts/rajdhani@5/latin-700-normal.woff2
- https://cdn.jsdelivr.net/fontsource/fonts/barlow@5/latin-400-normal.woff2
- https://cdn.jsdelivr.net/fontsource/fonts/barlow@5/latin-600-normal.woff2
- Licenças: https://fontsource.org/fonts/rajdhani/about e https://fontsource.org/fonts/barlow/about

Antes de publicar no GitHub, inclua os arquivos OFL originais junto com as fontes, se for redistribuí-las. Os links seguem o padrão documentado em https://fontsource.org/docs/getting-started/cdn.
