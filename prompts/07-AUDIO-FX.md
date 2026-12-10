# STAGE 07 — ORGANIC AUDIO AND JUICY FEEDBACK

Before starting, read `prompts/00-GLOBAL-RULES.md` and all project docs. Follow its ZIP, test, and progress-log protocol.

Implement an audio abstraction layer with procedural organic placeholder sounds using Web Audio API: seed taps, leaf rustle, soft thumps, earthy impacts, wind, UI ticks, plant activation, zombie cues, wave warning and victory/defeat stingers. These must be original and not imitate recognizable sounds from other games. Add optional ambience and simple original procedural music motif if practical.

Create `public/audio/manifest.json` as the only asset mapping. Each semantic audio event resolves through the manifest, then procedural fallback. Owner must be able to replace a placeholder by dropping an MP3/OGG/WAV file and changing a manifest path, without editing game logic. Support master/music/SFX volume, mute, missing-file fallback, audio unlock after user gesture, and browser autoplay policy. Add subtle particles, impact flashes, leaf motion, hit-stop used sparingly, screen shake toggle and reduced-motion fallback.

Acceptance: no unhandled audio promise errors; mute and volume work; missing audio never breaks gameplay; replacement instructions tested with a sample MP3; reduced motion disables disruptive effects. ZIP `LvE-Stage-07.zip`.
