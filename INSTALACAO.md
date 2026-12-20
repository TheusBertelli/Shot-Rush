# Instalação — Arena Afterglow — Desktop 1.6.2-hotfix.1p / Motor 1.6.2-hotfix.1p

> Para a versão desktop 1.6.2-hotfix.1p Electron no Windows x64, consulte [docs/guides/desktop.md](docs/guides/desktop.md). Este guia continua sendo o procedimento da versão de navegador.

## 1. Preparação

Extraia o ZIP em uma pasta com acesso de leitura e escrita. O computador que hospeda o jogo precisa de Python 3.10+ e os jogadores precisam de um navegador desktop com WebGL, Web Audio e Pointer Lock. WebSockets 16.0 já está incluído. Não é necessário instalar pacotes via pip ou npm para jogar.

### Three.js local (obrigatório)

O cliente usa o módulo Three.js da família r160. A ferramenta `instalar.bat` verifica o arquivo local e, se necessário, tenta obter a versão 0.160.1 do registro npm por HTTPS com verificação de certificados. Ela não depende do executável npm.

A distribuição completa desta release inclui a biblioteca e a licença. Se a sua instalação anterior já possui os arquivos, copie ambos para `public/vendor/`:

- `three.module.js`
- `THREE-LICENSE.txt`

Alternativamente, em um computador com acesso autorizado, execute `python -m server.setup_assets` na raiz do projeto ou obtenha os arquivos do pacote oficial [three 0.160.1](https://www.npmjs.com/package/three/v/0.160.1) (arquivo `package/build/three.module.js` e `package/LICENSE`, renomeado para `THREE-LICENSE.txt`). O download inicial não é necessário quando esses arquivos já existem. Não ignore erros de TLS nem modifique políticas de segurança.

A biblioteca deve ser incluída com a licença no pacote portátil totalmente offline. As fontes Rajdhani e Barlow são opcionais; consulte `public/fonts/README.md` para nomes e licenças. O jogo possui fontes de fallback e não carrega CDN em runtime.

### Áudio

O banco original de 193 WAVs e seu manifesto já estão em `public/audio/`. Não execute ferramentas de importação ou síntese para jogar. Os utilitários de áudio são opcionais e destinados ao desenvolvimento.

## 2. Executar

| Arquivo | Função |
|---|---|
| `instalar.bat` | Preparar Three.js quando ausente |
| `iniciar.bat` | Servidor local (`127.0.0.1:3000`) |
| `iniciar_lan.bat` | Servidor na rede autorizada (`0.0.0.0:3000`) |
| `diagnostico.bat` | Conferência offline dos arquivos |

Abra http://127.0.0.1:3000/ depois de iniciar. Mantenha a janela do servidor aberta. Não abra o HTML diretamente.

Linux/macOS: `python3 -m server.app` para Solo/Treino ou `HOST=0.0.0.0 python3 -m server.app` para LAN autorizada. Os scripts `.bat` são específicos para Windows.

## 3. Conectar amigos

Somente o host inicia `iniciar_lan.bat`. Compartilhe o endereço de rede exibido no terminal ou na interface (por exemplo, `http://192.168.1.10:3000`, usando o IP real). Cada amigo abre o endereço no navegador e usa Multiplayer LAN → Encontrar sala. Não é preciso instalar Python nos computadores que apenas se conectam.

A rede precisa permitir comunicação entre os PCs e acesso TCP à porta 3000. Se a conexão falhar, confira o IP e a rede; em ambiente corporativo, consulte o responsável autorizado. Não desative firewall ou contorne bloqueios de rede. O servidor é destinado ao uso local, não à exposição pública na internet.

## 4. Atualizar uma instalação existente

Para o **patch 1p**, feche o jogo e o servidor. Faça uma cópia da edição Developer **1.6.2-hotfix.1o**. Extraia o patch na raiz dessa edição, junto de `iniciar.bat`, e substitua os arquivos. Inclua a pasta `.github` para instalar o [workflow do Windows](docs/guides/desktop.md#github-actions). Reinicie o servidor e confira `buildVersion` em `/api/status`. Confirme a versão `1.6.2-hotfix.1p`. O protocolo LAN continua em 1. Use a mesma versão no host e nos clientes. Se jogar pelo navegador, recarregue com Ctrl+F5.

As instruções a seguir tratam de migrações estruturais antigas. Para migrar de uma versão anterior à reorganização, extraia a Developer Edition completa em uma pasta nova; não sobrescreva arquivos antigos que foram realocados. O patch estrutural da etapa 6 é apenas para a etapa 5.5. Para jogar por navegador, use a Player Edition e suas instruções próprias. Não aplique patches diretamente sobre um EXE instalado. Consulte [distribuição](docs/guides/distribution.md).

- Navegador: `diagnostico.bat` → `instalar.bat` se faltar Three.js → `iniciar.bat` (ou `iniciar_lan.bat` em rede autorizada).
- Electron: `preparar_desktop.bat` → `iniciar_desktop.bat` → `gerar_executaveis.bat` depois dos testes.
- Os scripts selecionam Python 3.10+ e ativam UTF-8; arquivos de texto são lidos com codificação explícita. Se houver erro `charmap`, confira se aplicou todos os arquivos do patch. Alternativa manual: `python -X utf8 -m server.app`.
- O Electron não baixa novamente o executável se ele já estiver presente. A primeira preparação e o build podem exigir downloads autorizados.
- Execute os validadores e confira os resultados. A ausência de Three.js local é uma pendência de preparação, não erro de Python.

Consulte [Desktop](docs/guides/desktop.md) e [Auditoria pré-1.4.0](docs/audits/1.3.13-pre-1.4-audit-and-electron.md). Os relatórios históricos permanecem em `docs/` e não descrevem necessariamente o procedimento atual.

**LAN:** todos os jogadores devem usar a mesma versão de mapas; o protocolo continua 1, mas versões anteriores possuem colisões incompatíveis.
