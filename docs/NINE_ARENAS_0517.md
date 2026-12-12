# 0.5.17 — Nine Arenas

Five reconstructed arenas and four new arenas, all created from the native modular geometry system; no imported meshes, assets or dependencies at runtime.

| ID | Map | Dimensions | Design |
|---|---|---|---|
| foundry | Foundry | 54 × 66 m | Two walkable levels (0 and 3.5 m), crossed mezzanine, four ramp approaches, containers and a high supported hall. |
| oasis | Oasis | 70 × 56 m | Wide outer lines, stepped cover, sandy courtyard, two arcades, lintels and actual window openings. |
| metro | Metro | 40 × 54 m | Central track at y=0, side platforms at 0.72 m, covered station, short corners, cyan fixtures. |
| outpost | Outpost | 62 × 64 m | Through-route enclosed hangar, outdoor snowy yard, low banks forming a channel, supported utility duct, raised storage. |
| courtyard | Courtyard | 54 × 58 m | Raised monument, planters, circular flanks and supported wood/stone galleries. |
| industrial-zone | Industrial Zone | 58 × 56 m | Four low industrial buildings with shutters, through passages, loading dock, wooden crates and perimeter planters. |
| maze | Maze TDM | 44 × 46 m | Staggered short walls and central pocket; multiple cross connections. |
| compound | Compound | 56 × 60 m | Brick, concrete, color-coded bases and a central elevated hold. |
| resoforge | Resoforge | 46 × 66 m | Rotationally symmetric orange modular arena, raised center and flank ramps, vehicle-like modular cover. |

## Geometry, acoustics and navigation

- `tools/generate-arenas.py` is the deterministic layout source. `tools/architecture.py` validates positive face contacts to ground, roof support, lamp attachment, box intersections and ramp/box overlap. It no longer modifies existing maps when invoked by itself.
- Both server and browser consume the same `public/js/world/*.json` definitions. `tools/generate-lan-data.mjs` derives navigation graphs from them; graphs include multiple heights at the same x/z and support-aware ramp heights. Do not copy only client map files to a LAN server: use the entire patch.
- The ground remains at y=0; the Metro track is lower relative to raised platforms, and Outpost channels are between raised snow banks. No negative-height terrain or arbitrary polygon collision was introduced. Ramps, rather than individual stairs, provide navigable access. All new shapes remain axis-aligned blocks and native slopes; vegetation and vehicles use simplified modular solid geometry.
- Exact positions, materials and ramps feed collision, raycasts and previews. Floor zones include Outpost's indoor concrete / outdoor snow and Compound's red/blue painted concrete. Audio uses the matching acoustic material, including nonmetal ramps.
- 16 distributed FFA points, eight fixed TDM points (four per base), front cover screens and roofs at each base. Spawn safety is selected dynamically by the existing respawn system, not a guarantee against every player tactic.
- Mezzanine graph nodes can coexist with ground nodes. Existing bots select nearby movement surfaces relative to their current elevation rather than always the highest floor. LAN AI checks waypoint elevation before advancing the route.
- Cutaway preview intentionally omits non-walkable roofs to reveal the arena's layout; dashed footprints indicate roof coverage. HUD radar includes floor zones and distinguishes walkable elevated blocks. Eight daylight profiles and Metro night profile use procedural skies; local fixtures use a maximum of six reusable non-shadow-casting lights.
- Prior versions' legacy arena, switchyard and cistern data remain for compatibility tests, but only nine current arenas are selectable.

## Regeneration (developer only)

From repository root:
```
python tools/generate-arenas.py
node tools/generate-lan-data.mjs
node tools/generate-initial-preview.mjs
python tools/architecture.py
npm test
```

The generator uses only Python's standard library. The generated JSON and preview are included. Players do not need to regenerate anything. Audio bank and gameplay balance are unchanged.

## Validation scope

Tests cover structural contacts and interpenetration, all nine spawn pools, navigation paths and client/server graph parity, traversal of the four Foundry ramps, floor materials, HTTP map data, and WebSocket room start on each new arena. Simulations check both game modes and combat over 75 seconds with a stationary human; scores are not a balance benchmark. A previous 45-second deterministic TDM trial on Resoforge had a score of 0–4; the 75-second run with the same seed had kills on both sides. Separate menu checks use Chromium and real canvas previews with simulated room data, not a live WebGL game.

No native WebGL render or FPS benchmark was possible in the development environment because the Three.js module is not present. Final player-facing map appearance, pacing, visibility, audio and multiplayer performance require practical playtests. The reference images were used for layout inspiration, not copied or imported.
