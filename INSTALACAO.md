# Instalação — Arena Afterglow — Desktop 1.3.11 / Motor 1.3.11

> Para a versão desktop 1.2.0 Electron no Windows x64, consulte [docs/DESKTOP.md](docs/DESKTOP.md). Este guia continua sendo o procedimento da versão de navegador.

## 1. Preparação

Extraia o ZIP em uma pasta com acesso de leitura e escrita. O computador que hospeda o jogo precisa de Python 3.10+ e os jogadores precisam de um navegador desktop com WebGL, Web Audio e Pointer Lock. WebSockets 16.0 já está incluído. Não é necessário instalar pacotes via pip ou npm para jogar.

### Three.js local (obrigatório)

O cliente usa o módulo Three.js da família r160. A ferramenta `instalar.bat` verifica o arquivo local e, se necessário, tenta obter a versão 0.160.1 do registro npm por HTTPS com verificação de certificados. Ela não depende do executável npm.

A distribuição de código recebida para esta release não inclui a biblioteca. Se a sua instalação anterior já possui os arquivos, copie ambos para `public/vendor/`:

- `three.module.js`
- `THREE-LICENSE.txt`

Alternativamente, em um computador com acesso autorizado, execute `python -m server.setup_assets` na raiz do projeto ou obtenha os arquivos do pacote oficial [three 0.160.1](https://www.npmjs.com/package/three/v/0.160.1) (arquivo `package/build/three.module.js` e `package/LICENSE`, renomeado para `THREE-LICENSE.txt`). O download inicial não é necessário quando esses arquivos já existem. Não ignore erros de TLS nem modifique políticas de segurança.

A biblioteca deve ser incluída com a licença no pacote portátil totalmente offline. As fontes Rajdhani e Barlow são opcionais; consulte `public/fonts/README.md` para nomes e licenças. O jogo possui fontes de fallback e não carrega CDN em runtime.

### Áudio

O banco original de 178 WAVs e seu manifesto já estão em `public/audio/`. Não execute ferramentas de importação ou síntese para jogar. Os utilitários de áudio são opcionais e destinados ao desenvolvimento.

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

Feche o servidor, faça backup e extraia o patch da 1.1.0 na raiz da instalação **1.0.1 Desktop Experience**, substituindo os arquivos correspondentes. Preserve a biblioteca Three.js e sua licença, as fontes locais e os arquivos de áudio próprios. Execute o servidor e recarregue com `Ctrl + F5`. As preferências do navegador não são apagadas pelo patch.

## 5. Verificações

- `diagnostico.bat` deve indicar Three.js, WebSockets, nove mapas e arquivos essenciais presentes.
- Se o diagnóstico mostrar Three.js ausente, conclua a etapa de preparação antes de iniciar uma partida 3D.
- Para testes de desenvolvimento, veja o [README](README.md). A validação automatizada não substitui testes de renderização, áudio e rede física.

## Atualizar da 1.1.1 (correção de build)

Aplique o patch 1.1.5 na raiz do projeto-fonte, preservando `public/vendor/` e as dependências locais. Encerre o aplicativo antes de compilar novamente. Consulte [docs/FRAME_PACING_115.md](docs/FRAME_PACING_115.md).

## Atualização desktop 1.2.0

Aplique o patch sobre a 1.1.5 e execute `preparar_desktop.bat`, `iniciar_desktop.bat` e `gerar_executaveis.bat`. Consulte [LAN_DISCOVERY_120.md](docs/LAN_DISCOVERY_120.md) para testar a descoberta local de anfitriões. O motor web e as opções de FPS da 1.1.5 foram preservados.

## Atualização 1.3.0

Aplique o patch na raiz da 1.2.1, preservando `public/vendor/` e dependências locais, feche o aplicativo e execute `gerar_executaveis.bat`. Confira [Gameplay Polish](docs/GAMEPLAY_POLISH_130.md).

## Atualização 1.3.1

Aplique o patch sobre a 1.3.0 e gere os executáveis. Para comparar as animações com os modelos reais, execute `preparar_desktop.bat` (se necessário), `iniciar.bat` e abra `http://127.0.0.1:3000/animation-preview.html`. Consulte [Animation Overhaul](docs/ANIMATION_OVERHAUL_131.md).

## Atualização 1.3.2

Aplique o PATCH sobre a raiz da 1.3.1 (nenhum arquivo precisa ser excluído). Preserve `public/vendor/`, runtimes e dependências preparados. Feche o desktop antes de substituir os arquivos. Execute `iniciar.bat` e acesse `http://127.0.0.1:3000/animation-preview.html` para validar as animações. Depois de aprovar, execute `gerar_executaveis.bat`. Consulte [Animation Refinement](docs/ANIMATION_REFINEMENT_132.md).

## Atualização 1.3.3

Aplique o PATCH sobre a 1.3.2 (nenhuma exclusão), ou extraia o ZIP completo. Prepare o Three.js local se necessário. Teste `animation-preview.html` antes de gerar os executáveis.

## Atualização 1.3.4
Aplique o PATCH sobre a 1.3.3; preserve as dependências preparadas. Os novos WAVs já vêm no ZIP e não precisam ser gerados no Windows.
