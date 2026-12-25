# Panda-Racing — Architecture & Team Contract (`v0.7.0`)

Shared technical contract for all contributors and AI assistants (**Gemini** = Engine / Driving / Damage / Gameplay; **Claude** = Polish / Art / Lighting / 3D & 2.5D Visuals).

## Golden Rules
1. **Keep Everything Claude Adds — No Exceptions:** Every visual, lighting, shading, smoke, pit-lift, 3D In-Car, and 3rd-Person feature is preserved across builds.
2. **Modular Source Only (Zero Monoliths / Zero Zips on `main`):** Every subsystem lives in its own file under `engine/`, `tracks/`, `styles/`, and `lib/` so both AIs can work in parallel without merge conflicts.
3. **True-Scale Units:** `1 m = 19.6 world px` everywhere (`+x` right, `+y` down in 2D; `x = x, z = y, y = height` in Three.js 3D).
4. **Never Guess Measured Track Geometry:** Circuit outlines live in `tracks/*.scene.js` built from USGS 3DEP lidar, Overture Maps, and OpenStreetMap via `tools/track-pipeline/`.

## Module Ownership Lanes
- **Engine / Driving / Damage / Gameplay (Gemini):**
  - `engine/SeriesConfig.js` (Modern Next Gen, 2010s Gen 5 COT, future eras)
  - `engine/Simulation.js` (grid, pack aero, OBB collisions, pit stop state machine)
  - `engine/DrivingFeel.js` (steering, water temp, pit stall paths, settings)
  - `engine/DamageSystem.js` (tire wear, blowouts, crash damage, durability scaling)
  - `engine/AudioEngine.js` (procedural V8, scrub, bumps, blowouts, crashes, wheel guns)
  - `engine/GameLoop.js` (60 FPS simulation & camera orchestration)
- **Polish / Art / Lighting / Views (Claude):**
  - `engine/Shading.js` (v26c shadows, night lamps, halos, mist, typed smoke, pit lift)
  - `engine/Cockpit3D.js` (Three.js In-Car + 3rd-Person 3D chase views)
  - `engine/WorldRenderer.js` & `engine/PoconoTrack.js` (Multi-LOD 512px tiles & track art)
  - `engine/CarRenderer.js` & `engine/AssetAtlas.js` (Tung/comic car art, pit crew, patterns)
  - `engine/Gen5Cars.js` (Gen 5 overhead art, 3D bodies, wheels, wrap, gauges; reached through `carModel()` and `carSpec()`)
  - `engine/StockCarKit.js` (shared parts of the older stock cars: cabin outlines, paint patterns, 3D wrap, wheels, bumpers, gauges. A series joins with `SERIES_CONFIG.<id>.body3d = SPEC`; the file header lists what a spec holds)
  - `engine/Gen4Cars.js` (late 90s: Monte Carlo, Taurus, Grand Prix, Thunderbird)
  - `engine/Classic70sCars.js` (70s: Chevelle Laguna, Gran Torino, Montego, Charger, own interior and steering wheel)
  - `engine/MX5Cup.js` (MX-5 Cup overhead art, open 3D body, cage and driver, cockpit, dash, paint schemes, 30-car grid)
  - `engine/RoadRacing.js` (road racing: car and tire model, wear, contact, damage, racing line and drivers. A series joins with `road: {}` in `SeriesConfig.js`, where it can override any number in `ROAD`. Oval series never run this file)
  - `engine/PitChief.js` (pit chief job: corner-by-corner wear, fuel, crew orders, pit road route, rivals' strategy, radio. `chiefCommand()` and `chiefView()` are the only links between the booth and the race, ready for a second player on another computer. Off while `job === 'driver'`)
  - `engine/ChiefBooth.js` (the booth: room, camera screens, running order, car and map screens, the desk)
  - `engine/SurfaceHistory.js` (persistent rubber & future weather visuals)
  - `styles/hud.css` & `index.html` visual polish
