# Panda-Racing

Mobile-first, true-scale 2.5D browser motorsport engine built on upgraded HTML5 Canvas, inspired by the clean, painterly Tung GT3 visual style.

**Current Version:** `v0.3.0`  
**Architecture & Contributor Rules:** See [`ARCHITECTURE.md`](ARCHITECTURE.md)

---

## Key Features (`v0.3.0`)
- **Zero-Flash, Zero-Stutter Multi-LOD Tile Pyramid (`engine/TrackTileCache.js`):**
  - `512×512` tiles across 6 LOD levels (`[2, 4, 8, 12, 16, 22]` px/m) with exact rotated-viewport frustum culling, overview fallback underneath pending tiles, 6.5 ms/frame baking budget, and velocity look-ahead pre-baking.
- **True-Scale Measured Daytona (`tracks/daytona.scene.js` + `tracks/daytona.track.js`):**
  - `1 m = 19.6 world px` measured from USGS 3DEP lidar, Overture Maps, and OpenStreetMap — 1 m solid collision mask, 44-stall pit road, curved multicolored Daytona Rising grandstands, 63 buildings, 4,965 vehicles/RVs/haulers, 1,454 trees, and visually built-in Rolex 24 infield road course & Bus-Stop chicane.
- **Tire Wear, Blowouts, Crash Damage & Live Spotter (`engine/DamageSystem.js`):**
  - Progressive grip fade & outward slide below 35% tires; blowout risk at 0% (3x higher in corners) causing 67 mph limp mode, pull to the right, sparks, rubber-flap audio, and screen shake.
  - Hard wall/car impact damage (up to 45% speed loss) with crumpled nose & scrape visuals; automatic pit repairs and flat-tire replacement on any stop.
  - Live overhead Spotter (`CAR INSIDE`, `CAR OUTSIDE`, `THREE WIDE`, `CLEAR`) + red Crew Chief radio alerts.
- **Persistent Tire Rubber & Weather-Ready Surface Layer (`engine/SurfaceHistory.js`):**
  - Permanent twin tire rubber from braking, over-grip cornering, spinouts, and progressive pack grooves + off-track dirt drags, with a `setWeatherState({ wetness })` hook ready for future rain.
- **Standalone External Assets (`assets/`):**
  - Real PNG textures, decals, and prop sprites indexed in `assets/manifest.json`.
- **Dual Camera Controls (Menu + Live HUD + Keys):**
  - **Style (`TUNG` / `V16` or `V`):** Tighter Tung GT3 framing with look-ahead vs. Classic Wide superspeedway framing.
  - **Follow (`ROTATE` / `FIXED` or `C`):** Follow with heading rotation or North-Up fixed orientation.
  - **Map (`M`):** Full-complex overview with landmark labels.
  - **3D Toggle:** 2.5D overhead Start/Finish gantry & floodlight masts.
  - **Reset (`R`):** Return car cleanly to the racing line.
- **Track Generation Pipeline (`tools/track-pipeline/`):**
  - Included Python lidar/OSM scripts for building future true-scale circuits (Talladega, Pocono, road courses).

---

## Running Locally or on GitHub Pages
- **Locally:** Double-click `index.html` or run any static server (`python -m http.server`).
- **GitHub Pages:** Enable **Settings → Pages → Deploy from a branch → `main` / `(root)`** for live mobile & desktop HTTPS testing on every push.

---

*Track survey data: USGS 3DEP lidar • Overture Maps • © OpenStreetMap contributors.*
