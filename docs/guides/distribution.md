# Publicar Shot Rush 2.2.1

A versão do jogo fica em `package.json`. `python -B tools/maintenance/version.py --check` verifica a consistência dos arquivos do produto. Para iniciar uma versão futura, use `--set X.Y.Z` com os três números reais. O comando atualiza apenas os campos de versão do projeto no lockfile. Revise as notas em `RELEASE_NOTES.md`, o changelog e o roadmap antes de criar a tag. Preserve os nomes das tags anteriores.

## Conferência antes de enviar

Trabalhe na branch main atualizada. Comece com a árvore limpa. Aplique o patch e confira as mudanças, inclusive `.github/workflows/desktop-windows.yml`, os recursos binários, os mapas, os grafos de navegação e os novos efeitos de áudio. O pacote de som pessoal em `public/audio/custom` permanece local. Mantenha credenciais e certificados fora do Git.

```powershell
git status --short
python -B tools/maintenance/version.py --check
python -B tools/maintenance/check_install.py
npm test
```

O workflow executa `node tools/validation/check-asar.cjs` após instalar as dependências de build. O teste cria um ASAR temporário e relê os ícones usando o separador do sistema. O verificador final compara os bytes de `icon.ico` e `icon.png` com os originais no pacote real. A assinatura Authenticode é independente dessa verificação.

Após conferir os resultados e os arquivos, execute cada comando separadamente. Pare em qualquer erro.

```powershell
git add -A
git diff --cached --stat
git commit -m "fix: polish map layouts, round feedback and weapon audio for Shot Rush 2.2.1"
git tag -a v2.2.1 -m "Shot Rush 2.2.1"
git push --atomic origin main refs/tags/v2.2.1
```

Se a tag já existir, confira a publicação existente. Corrija o código em nova versão quando necessário. Se o remoto avançou, integre a atualização com segurança antes de publicar. Evite sobrescrever o histórico.

## Como funciona a entrega

- Um push em main executa os testes e gera artefatos da build por 14 dias. A execução manual permite incluir o pacote de navegador.
- Um push da tag correspondente à versão roda os testes, gera setup, portátil e Player Browser, calcula SHA-256 e publica uma GitHub Release com os três arquivos e a lista de hashes. Somente o job de publicação recebe permissão de escrita. A publicação usa a tag existente.
- O primeiro job usa Node 22.23.5, Python 3.13 e Chromium. O job Windows instala as dependências com `npm ci`, prepara o runtime Python, empacota e testa os recursos e o servidor incluídos.
- Quando uma etapa falha, abra o primeiro passo vermelho do workflow da **tag**. Após um erro transitório, execute novamente a mesma ação. Uma execução manual isolada gera artefatos de teste sem criar release.

## Assinatura do Windows

Para assinar as builds de tag, configure os secrets `WIN_CSC_LINK` com o PFX em base64 e `WIN_CSC_KEY_PASSWORD` com a senha. Restrinja a criação de tags aos mantenedores. A assinatura é validada no aplicativo, instalador e portátil. A variável de repositório `REQUIRE_WINDOWS_SIGNING=true` impede release sem certificado. Sem certificado e com a exigência desativada, a build gera executáveis sem assinatura. O nome do autor no aplicativo é um crédito editorial.

## Diagnóstico do npm

A falha EINTEGRITY da execução 2 estava na entrada de sax 1.6.2. O pacote obtido do registro tinha 16.798 bytes e o SHA-512 coincidiu com o registro e com os bytes recebidos pelo CI. O lockfile tinha um valor diferente. A correção mantém versão, URL e validação criptográfica. Em caso de nova divergência, verifique o artefato e os metadados de origem antes de alterar o lockfile.
