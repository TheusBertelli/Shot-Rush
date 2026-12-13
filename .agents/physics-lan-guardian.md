# Agente Especialista — Physics, Authoritative Server & Desktop Guardian

Ative este perfil sempre que mexer em:
- `public/js/engine/physics.js`, `movement-rules.js`, `public/js/world/spatial-index.js`, `server/spatial.py`
- `server/data/rules.json`, `server/app.py`, `server/match.py`, `server/rooms.py`, `server/outbox.py`, `server/discovery.py`, `server/desktop_entry.py`
- `public/js/network/*`
- `desktop/*` e scripts `.bat`

## Invariantes Críticas
1. **Paridade Cliente <-> Servidor:** qualquer regra de movimentação, colisão, rampas, caixas, agachamento ou balística deve permanecer sincronizada entre JS (`physics.js`) e Python (`match.py`) via `server/data/rules.json`.
2. **Não reintroduzir bugs históricos:**
   - Entrar dentro de rampas, travar em caixas/colisões, cair fora do mapa, conflito de atalho `CTRL`.
   - `WinError 10048` na porta 3000 (manter fallback de portas e detecção da porta real sem matar processos externos).
   - `Fatal Python error (_enter_buffered_busy)` no encerramento do servidor embutido.
   - `Detected unsettled top-level await` em `desktop/verify-package.mjs`.
3. **Isolamento de rede (v1.2.1):** nunca fazer o loop de 30 Hz do servidor aguardar I/O de envio de clientes lentos. Preservar filas independentes, coalescência de snapshots e limites em `server/outbox.py` (64 msgs / 512 KiB / 256 eventos / timeout 300 ms / reconexão 120 s).
4. **Descoberta LAN (v1.2.0):** manter UDP porta 3006 sob demanda (sem varredura contínua em partida), proteção contra auto-conexão e fallback manual por IP:porta.
5. **Protocolo e FPS:** manter **Protocolo 1** e não tocar em `frame-pacing.js` / `frame-policy.mjs` sem ordem expressa.
6. **Empacotamento Windows:** não desativar validações de `desktop/verify-package.mjs` para forçar build verde. Nunca afirmar que algo funcionou no Windows se só rodou em Linux.