# Arena Afterglow 1.4.1 — Tactical Navigation

Base: 1.4.0 AI Foundation. Protocol 1, 120 Hz fixed physics, 30 Hz server. This release addresses navigation only; aiming, weapon behavior, difficulty balance and squad strategy are scheduled for later releases.

## Audit

- Both engines used an immutable connected multi-elevation graph, with edge costs equal to physical distance. All nine shipped graph JSONs remain unchanged.
- Solo sampled 42 arbitrary global nodes for cover and could fall back to a random patrol. LAN sampled 25 nodes, with no retreat destination when none were covered. The old stuck test measured displacement between decision calls, not progress towards the current waypoint.
- LAN combat steering previously issued movement inputs without checking whether the proposed movement was blocked. Also found a residual direct last-known-coordinate update in `Match.combat`, bypassing the 1.4.0 acoustic observation; removed it, retaining legitimate hearing events.

## Design

`public/js/world/tactical-navigation.js` and `server/tactical_navigation.py` use the existing graphs, bucketed in 4 m cells. A* uses the physical edge cost multiplied by `1 + penalty(destination)`, with a Euclidean admissible heuristic, deterministic ID tie-break, bounded to 6000 node expansions per request. Penalties are nonnegative, localized, temporary, never stored on the graph. Proximity penalties use nearby physical traffic (1.25 m) or same-team actors, rather than distant hidden opponents. The known threat penalty is applied to cover/retreat paths only. Per-route weights are centralized in `server/data/ai-foundation.json`; `tools/generate-ai-config.mjs` generates the JS copy.

- Traffic radius 2.4 m, risk radius 8 m, recovery penalty radius 2 m. Route weights respectively 1.6, 2.1 and 4, linearly attenuated with distance; different levels more than 1.1 m apart are excluded. A bottleneck remains passable instead of becoming impassable.
- Cover: connected positions 2–14 m away, ranked by distance, elevation, separation from observed threat, crowding and failed-point avoidance. At most 16 line-of-sight checks across distinct 2 m sectors. A verified point obstructs the standing-height ray from the last observed threat. If none is verified, choose a point farther from that threat, or hold if no retreat candidate. This is not a proof of cover from all adversaries or from all body hitboxes.
- Patrol: sample 12 positions, prefer 7–22 m distance and disfavor the last three patrol destinations. A fallback chooses a connected position. Not a new team coordinator.
- Investigation: arrival only after reaching the projected navigable destination, not simply because a route failed or emptied. Searches use the recorded region, not hidden live coordinates.
- Following: 0.35 m horizontal / 0.35 m vertical arrival tolerance. Optional shortcut only in patrol/investigation/search, same level, up to 3.2 m and validated by the existing traversability function. Probe interval 180 ms. Ramps and height changes cannot be skipped by shortcuts.
- Recovery: progress towards current waypoint (3D) must improve at least 0.18 m per 1.4 s of commanded, grounded movement. Intentional stops do not count. Invalidate route and add a four-second penalty near the failed waypoint. No changes to position or physics state. When the conservative connector fails from a physically valid location near a wall, a local <=3 m egress samples actual collision and support in 0.12 m increments, rejects solid intersections and unsupported elevation changes. This only connects to existing graph nodes, never modifies edges.
- LAN checks proposed combat movement roughly 8 Hz and follows a graph path if blocked, with relative movement commands; the existing aim and firing policy remain. Solo retains existing combat strafe/fallback and verifies separation adjustments. Decision budget remains one per fixed step in Solo (plus one combat fallback request) and two per server tick in LAN; retry interval 750 ms for newly planned routes (Solo combat also keeps its prior 450 ms repath timer). JS typed-array workspace reused; route requests still allocate result arrays, heap entries and bounded cover candidates. No new per-frame renderer resources.
- The AI lab displays selected destination, last A* expansions, verified cover/fallback and recovery count/point. The counter is per current bot life; the lab remains a Solo diagnostic, not a live LAN inspector.

## Benchmark

Run `node tools/benchmark-ai-141.mjs /path/to/1.4.0/arena-afterglow`. Baseline AI modules byte-matched to the 1.4.0 complete ZIP. Four alternating measured rounds after a warmup trial, each uses 8 bots on Metro FFA and 2400 fixed simulation steps in Node v22.16.0 / Linux. Median 336.4276185 ms (1.4.0) vs 339.2027265 ms (1.4.1), about +0.825%. Raw samples: `ai-benchmark-141.json`. Different routes alter shots/kills and work performed; this is not a statistical equivalence claim, GPU measurement or Windows FPS benchmark. An earlier development run was concurrent with other tests and not used as final performance evidence.

## Validation

See final test totals below. New tests cover weighted alternate paths and immutable graph, parity of one identical weighted fixture, bounded cover/fallback, progress and floor-aware arrival, physically simulated Foundry mezzanine ascent in both engines, egress at wall margin, and removal of the LAN direct-shot information leak. Python validates route connectors and graph edges across nine maps. Existing deterministic Solo/FFA/TDM and server tests exercise fighting and scoring. Exact trajectories and all tactical outcomes are not asserted to be identical across JS/Python.

Manual validation: extract patch over 1.4.0 (preserve installed vendor and node_modules); run `diagnostico.bat`, `iniciar.bat`, open `/ai-preview.html`, select Foundry, Metro and Maze; observe selected bot, route/cover and recovery; place a target beyond obstacles and trigger test sound. Then play FFA with eight bots and TDM 3v3 in Solo and LAN; watch elevated routes, congestion near doorways and recues. Capture 60 seconds in Metro with the same settings/Bloom mode as the 1.4.0 reference. Windows x64, real WebGL, Electron packaging, physical LAN and human visual/gameplay assessment remain pending. No Three.js vendor or license in this environment; diagnose correctly reports those missing resources. Do not modify firewall or Windows policies.

### Final automated results

- `npm test` (runs `node --test tests/*.test.js`): 591 passed, 0 failed, 0 skipped. Final run includes 8 new tactical navigation tests. Earlier full run: 590 passed before local egress fixture.
- `PORT=3014 python -B -m unittest discover -s tests -v`, actual local server: 92 passed, 0 failed (5 new navigation tests). Earlier full run: 91 passed before local egress fixture.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/check-menu-layout.py`: 9/9; `check-desktop-layout.py`: passed (DOM/IPC stubs); `check-ai-preview.py`: passed (real simulation modules in isolated Chromium, mocked local map fetch).
- `python tools/check_install.py`: expected nonzero because local Three.js and its license are missing; 193/193 WAVs, all nine maps and new resources present.
- The egress fixture was initially using a first sample already outside the clearance margin; adjusted the fixture to demonstrate a physically valid tangential exit with the conservative connector rejected, then re-ran successfully. No functional test was removed.
