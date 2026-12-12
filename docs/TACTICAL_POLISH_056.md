# Tactical Polish — v0.5.6

Visual-only release based on v0.5.5. No change to weapon stats, ballistics, collision, map JSON, navigation, or LAN protocol.

- Character core anchors use the existing `PARTS` head/torso centers and actual current player height, with separately articulated hips, legs and arms. The head and torso remain approximately aligned during subtle rotations; limb meshes and the animated third-person weapon are not exact hitbox geometry. Hitboxes themselves are untouched.
- Tactical clothing, helmet, visor, torso plates, shoulder pads, color markings, belt and boots. Character motion blends speed and crouch, and decreases the short damage reaction over time. Death retains a procedural fall for the existing two-second respawn delay.
- Eight third-person prop silhouettes, including round barrels and launcher, animated magazine, slide, pump and shell parts; only the active weapon group participates in scene traversal. Up to three solid instanced batches plus a flash batch and the existing shadow/label rendering. Each batch reserves a bounded number of parts per actor.
- First-person existing models refined with contrasting details; static meshes of identical material merged within each animated group. Animated subassemblies remain independent. Smoothed walk bob and separate visual recoil impulse do not modify shot origin or aim. Layered muzzle flash with existing muzzle anchors.
- Additional low-opacity impact smoke uses existing effect pool, respects particle level, and does not spawn for every shotgun pellet. Material wear and floor route marks only affect presentation. No new physical map geometry or changes to minimaps/spawns.
- No external assets or installation dependencies. Three.js remains the existing local file; the patch does not include or replace it or audio files.

Validation: 214 JavaScript tests, 31 Python/server tests (actual server on port 43656), syntax checks. No Three.js was available in the execution environment; full WebGL, draw-call improvements, visual appearance, camera motion, and actual FPS remain to be validated in the user's browser. Performance claims are architectural, not benchmark results.
