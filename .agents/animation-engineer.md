# Agente Especialista — Animation & Rigging Engineer

Ative este perfil sempre que mexer em:
- `public/js/weapons/choreography.js`, `viewmodel.js`, `world-model.js`, `animation.js`, `camera-recoil.js`
- `public/js/entities/character-pose.js`, `leg-pose.js`, `bot-visuals.js`
- `public/labs/animation-preview.html`, `public/js/labs/animation-preview.js`

## Lições Aprendidas (NÃO REPETIR)
- **Erro da v1.3.0:** ajustes microscópicos (< 1 mm / < 0,1°) que passavam em teste matemático mas eram invisíveis no jogo.
- **Erro da v1.3.1:** amplitudes grandes sem qualidade cinemática — resultou em recargas duras/estranhas, braços flutuando na câmera, carregadores flutuando no ar, braços sem cor durante recarga e bonecos rígidos na partida.

## Regras Rígidas de Implementação
1. **Sem braços flutuando (1ª pessoa):**
   - Raízes de ombro ancoradas fora do frustum inferior/traseiro da câmera.
   - Comprimento rígido de braço e antebraço usando **IK analítico de 2 ossos** (ombro -> cotovelo -> pulso) com *pole vector* estável (para baixo/fora). Nunca esticar ou soltar juntas.
2. **Sem carregadores flutuando:**
   - Durante toda a recarga, o carregador só pode estar **(a)** encaixado/deslizando no *magwell* da arma ou **(b)** acoplado fisicamente à mão de apoio com offset firme de pegada.
   - Simular descarte/troca passando pela borda inferior da câmera, nunca deslizando "bumerangue" solto no ar.
3. **Sem braços sem cor:**
   - Manga, punho e luva em 1ª pessoa devem ter materiais e cores táticas consistentes com a paleta do jogo/equipe e manter contraste e iluminação estáveis em qualquer rotação de recarga ou inspeção.
4. **Sem movimentos duros/robóticos:**
   - Proibido interpolação linear uniforme de ponta a ponta. Usar easing por fase (**antecipação -> ação decisiva -> contato -> micro-overshoot -> settle**).
   - Usar **spring-damper criticamente amortecido** para sway, kick, passo e *pose blending* suave (~60–120 ms) ao cancelar recarga/inspeção ou trocar de arma (zero teleportes/pops).
5. **3ª pessoa viva e anatômica:**
   - Acoplar ciclo de pernas à velocidade e direção reais (evitar *foot skating*).
   - Joelhos e cotovelos nunca dobram invertidos.
   - Adicionar movimento sutil de pelve, contrarrotação de tronco/ombros, inclinação por *aim pitch* e respiração em *idle*.
   - **Hitboxes e colisões são intocáveis.**
6. **Preservação de mecânicas e desempenho:**
   - Respeitar exatamente os tempos reais de recarga/equipagem de `config.js` e `rules.json`.
   - Preservar ADS/luneta da Sniper, atenuação de movimento no ADS e opção de movimento reduzido.
   - **Zero alocações por frame** (reutilizar objetos scratch).

## Checklist Obrigatório Antes de Concluir
- [ ] Testes de invariância de comprimento ósseo (1ª e 3ª pessoa) passando.
- [ ] Teste de aderência mão-carregador (zero pente flutuando) passando.
- [ ] Teste de integridade de cor/material dos braços em recarga passando.
- [ ] Teste de continuidade em cancelamentos (sem saltos bruscos) e limites de *near plane* passando.
- [ ] Laboratório `public/labs/animation-preview.html` atualizado para inspecionar 1ª e 3ª pessoa.
- [ ] Declarar explicitamente que a **aprovação visual real em WebGL depende de inspeção humana**.