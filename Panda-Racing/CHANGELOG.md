# Changelog — Panda-Racing

## [0.5.2] - 2026-12-24
### Fixed
- **Road racing: the car slid in every turn.** A key held all the way asked for more grip than the front tires have, and automatic braking went into corners right at the limit with the rear already light. Now a held key stops just short of the limit at a sensible speed, automatic pedals leave grip in reserve and ease off the brake as the rear gets light.
### Changed
- W in automatic mode still brakes for corners, only later and faster, instead of holding full throttle.
### Unchanged
- Other drivers, tire wear numbers, damage, stock cars.

## [0.5.1] - 2026-12-24
### Changed
- **MX-5 Cup cockpit rebuilt after the real car:** white arched race display with a rev sweep, shift lights, lap timer and front/rear tires; black suede wheel with orange mark and rim lettering, hands at nine and three; round chrome-ringed vents, carbon switch panel with toggles and fire pull, climate knobs, padded cage bar, rounded mirror, grained dash, wipers. The display is dimmer at night.
### Unchanged
- Driving, and the stock car cockpits.

## [0.5.0] - 2026-12-24
### Added
- **Road discipline with the Mazda MX-5 Cup car (`engine/MX5Cup.js`):** true size (3.92 m), open cockpit with cage and driver, own cabin and digital dash with gears, shift lights and front/rear tires, four paint schemes, a 30-car field.
- **Road racing driving (`engine/RoadRacing.js`):** front and rear tires that each slide, load up and wear by themselves. Understeer when you ask for too much, oversteer when you lift or brake mid-corner. Hard driving wears tires faster.
- **Road racing drivers:** they follow a computed racing line, look for a way past, and leave room for cars beside them, a little more for yours. They use the same car and tires as you.
- **Crash damage for road racing:** small bumps are free, hard hits hurt far more than in the stock cars.
- Setting *Road racing pedals* (Automatic / Manual). `tests/test-mx5-road.cjs`.
### Changed
- Oval and road racing each remember their own grid size, laps and lighting. The path at the top of the menu names the right series.
### Unchanged
- Stock car driving, on all four layouts: checked frame by frame against 0.4.3 with the same inputs, identical.

## [0.4.3] - 2026-12-24
### Added
- **Gen 5 cars (`engine/Gen5Cars.js`):** Impala, Fusion, Camry and Charger in 2011-2012 form for the 2010s era, in every view. True size (5.23 m long, 31 cm longer than Next Gen), taller roof, rear spoiler, moulded nose with splitter, shark fin, 15-inch steel wheels with five lugs, side exhaust, own nose, grille, hood and tail for each model. Lights are flat stickers.
- **Round-gauge dashboard** and a 4-speed gearbox reading for Gen 5 in the in-car view.
- **2012 grid (`GRID_2012` in `engine/SeriesConfig.js`):** 39 car numbers and makes from the 2012 season, including the two Dodges.
- `tests/test-gen5-cars.cjs`.
### Changed
- Menu car pictures and model names follow the chosen era. Contact length (`OBB_HALF_L`) follows the car's real length. The menu says Impala, not Impala SS (that name ended in 2009).
### Unchanged
- Next Gen cars, Gen 5 physics numbers, tracks, lighting.

## [0.4.2] - 2026-12-24
### Fixed
- Fixed duplicate `let BASE_TOP_SPEED` syntax error in `engine/Simulation.js` that prevented menu listeners from initializing.

## [0.4.1] - 2026-12-24
### Added
- **Full Modular Unpack of Claude's `v26c`:** Split `apex-oval-daytona-pocono-v26c.html` cleanly into `index.html`, `styles/hud.css`, `lib/three-r170.min.js`, `tracks/daytona.scene.js`, `tracks/pocono.scene.js`, and 13 modular `engine/*.js` files — preserving 100% of Claude's `v26c` lighting, shadows, night lamps, typed smoke, pit lift, water temperature, driving feel, settings panel, Pocono, and 3D cockpit with zero removals.
- **3rd-Person 3D Camera (`chase3d`):** Added behind-the-car 3D chase view selectable from both the Race Setup menu and the live HUD/`C` cycle (`In-Car` → `3rd Person` → `Chase` → `North Up`).
- **2010s Oval Era — Gen 5 (COT) (`engine/SeriesConfig.js`):** Unlocked 2010s as Gen 5 with mostly mechanical grip (`+14%`), heavier chassis turn-in (`0.90x`), faster oval top speed (`~213 mph`), 5-lug pit stop times (`6.3s` 4-tire / `3.9s` 2-tire), and high chassis durability (`+35–38%` impact thresholds, `42%` less damage).
- **Persistent Tire Rubber (`engine/SurfaceHistory.js`):** Permanent tire rubber, braking/spinout marks, and off-track dirt drags layered cleanly onto the 2.5D overhead view.
- **Tests & Track Pipeline:** Included Claude's 5 Playwright `.cjs` tests under `tests/` and the 11 Python lidar/OSM track scripts under `tools/track-pipeline/`.
