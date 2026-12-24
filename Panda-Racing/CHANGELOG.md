# Changelog — Panda-Racing

All notable changes to **Panda-Racing** follow Semantic Versioning (`MAJOR.MINOR.PATCH`).

## [0.3.0] - 2026-12-24
### Added
- **Modular Tire Wear, Blowouts & Crash Damage (`engine/DamageSystem.js`):** Ported cleanly from the `v19` damage model — progressive grip loss & slide under 35% tires, blowout chance at 0% (67 mph limp mode, right pull, sparks, rubber flap SFX, camera shake), hard wall/car impact damage up to 45% speed loss, crumpled nose/scrape decals on the car, and automatic pit repairs + flat replacement.
- **Live Spotter & Crew Chief Radio HUD:** Overhead `CAR INSIDE` / `CAR OUTSIDE` / `THREE WIDE` / `CLEAR` indicator bar, red crew alerts, and `#tire-pill` / `#dmg-pill` / `REPAIR` status badges.
- **Audio Engine Upgrades (`engine/AudioEngine.js`):** Added procedural `burst()`, `playPop()`, `playCrash()`, and `playFlap()` SFX.
- **Track Pipeline (`tools/track-pipeline/`):** Included the 11 Python USGS lidar / Overture Maps / OSM scripts for building future true-scale circuits.
- **Team Engineering Contract (`ARCHITECTURE.md`):** Shared architecture, invariants, module ownership lanes, and Git/SemVer rules for multi-dev + multi-AI (Gemini + Claude) collaboration.

## [0.2.0] - 2026-12-24
### Added
- Rebranded cleanly to **Panda-Racing** (`PandaEngine` namespace) with unpacked GitHub repo structure.
- **Track Framework v2:** 100% track-agnostic `TrackRuntime`, `TrackRenderer`, `TrackTileCache` (zero-flash Multi-LOD 512px tile pyramid), `SurfaceHistory` (persistent tire rubber & dirt drags), external PNG `assets/`, and dual camera toggles (`TUNG`/`V16` + `ROTATE`/`FIXED`).

## [0.1.0] - Earlier Prototypes
- Initial single-file & modular prototypes (`v1`–`v17`) establishing 2026 pack drafting, OBB SAT collisions, V8 Web Audio synth, hand-illustrated stock cars, and choreographed pit stops.
