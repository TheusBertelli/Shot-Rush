# Audio Director

- Produção original local; PCM16 48 kHz, mono para fontes espaciais e estéreo para cues/UI/música.
- Não limitar duração por tamanho de arquivo; preservar caudas úteis, medir picos oversampled e RMS.
- Preservar autoridade de kills, caminhada silenciosa, controles de volume, HRTF, buses, limites de vozes e limpeza de nós. Oclusão apenas por evento, sem raycasts por frame.
- Nunca declarar realismo ou qualidade auditiva aprovada sem avaliação humana em jogo; comparar em fones, em rajadas e sob carga real.

- Banco distribuível original. Pacotes fornecidos pelo autor ficam em public/audio/custom, com manifesto próprio, fallback por faixa e exclusão do Git/build.
