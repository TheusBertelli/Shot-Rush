# Arena Afterglow 1.6.2 — Game Modes Foundation

Base: 1.6.1. Primeira etapa de Game Modes Evolution. Escopo: FFA/TDM, Solo e LAN; treino preservado.

## Alterações

- Configuração da duração (até 30 min), meta (até 200), respawn (1/2/3/5 s), proteção opcional (1,5 s) e prorrogação opcional. Nos menus novos: 10 min, 50 eliminações FFA/75 TDM, 2 s de respawn, proteção e prorrogação ligadas. O limite permanece 9 participantes FFA e 6 TDM. O anfitrião configura a sala; o servidor valida os campos. Chamadas legadas sem as novas opções conservam proteção de 2 s e não habilitam prorrogação automaticamente.
- `match-rules.js` e `server/match_rules.py`: políticas equivalentes de encerramento e configuração. Empate em eliminações na meta ou no tempo abre até 60 s de morte súbita, quando habilitada. Liderança isolada encerra; persistência do empate encerra em empate. FFA com prorrogação ligada ordena o ranking por eliminações (empate de posição), sem usar mortes para decidir vencedor. Quando desligada, permanece o desempate anterior do FFA por menos mortes. No TDM vale a pontuação coletiva.
- Respawn: políticas existentes de distância/ocupação, mortes recentes e histórico preservadas; nova penalidade por adversário com visibilidade (até 40 m) e concentração a menos de 12 m. O spawn inicial do jogador Solo usa o seletor do esquadrão, respeitando o modo. Pontos TDM continuam restritos à equipe; alternativas fora da base serão estudadas na etapa TDM.
- O HUD indica prorrogação; feed Solo usa tempo decorrido monotônico para não prolongar as notificações quando o relógio volta a 60 s. Câmera de morte usa o atraso selecionado. A configuração é aplicada aos bots e jogadores; treino mantém seu atraso original.

## Limites de escopo

Não foram implementados novos modos, rivalidades, nova pontuação de desempenho, comunicação rápida, reformulação de HUD/resultados ou fogo amigo configurável. Já há assistências TDM na base; sua expansão será tratada posteriormente. Sem alteração de mapas, dano, economia, física, cadência, protocolos, shaders ou áudio. Protocolo LAN 1; atualizar todos os participantes juntos para terem as mesmas regras.

## Validação

Ver relatório de entrega. Não há medição real de FPS, validação WebGL de partidas, Electron Windows ou rede física nesta entrega. Testes automatizados não comprovam ausência de spawn camping ou equilíbrio humano.
