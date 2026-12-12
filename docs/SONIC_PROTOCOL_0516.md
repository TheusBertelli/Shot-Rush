# v0.5.16 — Sonic Protocol

## Assets
The bank contains 178 original generated IEEE Float32 stereo WAVs at 48 kHz. No third-party recordings or downloads. `tools/audio_cues.py` defines countdown (three, two, one, go), result (win, loss, tie), eleven UI sounds and revised kill/head/kill-head cues. The generator also adds physical/breath layers to four death vocalizations and regenerates the 48-second 16-bar 80 BPM lobby music with new harmonic progression and syncopated industrial percussion. `audio-mastering-0516.json` contains sample metrics. The production dependencies are unchanged; players never need them.

## Lifecycle
`PhaseCues` deduplicates countdown and results per match. The authoritative server includes `prepareSecond` (3/2/1/0); the client calls the audio event from the same phase view as the displayed number. No replay of missed cues after delayed loading or reconnect. The result uses local player/team identity; a tie is only for tied leaders, not all players. Lobby music fades away in preparation and returns after leaving the result screen, waiting for its cue to finish if still playing. Browser autoplay rules require the first user gesture in each document.

## Combat
JS and Python shot events carry `headKill`, `multi` and `streak` for confirmed damage. Grouped pellet kills count as headshot kills when a head pellet contributed to damage on an eliminated target. Projectile splash uses the regular kill cue. Pitch progression is capped at 14%. Local predicted shots remain cosmetic; only authoritative confirmation is used in LAN; snapshots' event IDs deduplicate all effects. Existing spatial weapon, material, rocket, hurt, footsteps and landing paths remain intact.

## Mix and UI
Master, effects (weapons/world/vocals and wet send), music and UI (including countdown and results) have separate saved gains; old settings migrate with effects/UI at 100%. UI/FX slider previews are throttled. Kill briefly ducks combat to 64% (240 ms); result ducks to 16% during the cue. Ordinary one-shots are limited to 40, priority one-shots to 44, spatial to 30; priority cues can replace lower-priority sources. Loop cap 12. Two compressor stages plus a final soft peak guard (<0.964 digital sample amplitude) protect output; perceived distortion under all mixes is not guaranteed. UI sounds are delegated to real controls, custom dropdowns/dialogs emit semantic events, blocked shop cards are aria-disabled and reject actions with a denial sound. Lobby chat notifies only fresh live messages, not history.

## LAN and validation
All samples fetched via `./audio/`; versioned WAV URLs, MIME audio/wav, 24h cache, manifest no-cache. Existing HTTP worker reads retained. The authoritative state carries phase numbers and results; network latency can still vary between clients, and no sound is possible before autoplay unlock. Tests cover two-client countdown, headshot metadata, sound files, HTTP and UI. Native Chromium decoding and isolated UI tested; no full WebGL or acoustic listening/Edge/Firefox validation. No balance change.
