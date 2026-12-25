# Changelog — Panda-Racing

## [0.7.0] - 2026-12-25
### Merged
- One game from the two separate versions: **0.6.3** (Gen 4 and Classic 70s cars, Porsche Cup, GT4, Touring Car, All-Series Time Trial, new menus) and the **pit chief 0.6.0**. Both had been built on 0.5.2.
- The Pit Chief job works with all eight series, the new ones included. Time Trial is always driven by you.
### Fixed
- Picking a road series after a Time Trial on an oval layout no longer starts the race on the oval.
### Unchanged
- Driving the car yourself: same speeds, grip, damage and drivers as 0.6.3.

## [0.6.3] - 2026-12-25
### Added
- **Late 90s cars (`engine/Gen4Cars.js`):** Monte Carlo, Taurus, Grand Prix and Thunderbird in every view. Own nose, lights, cabin shape and tail for each, front air dam, low flat spoiler, roof flaps, steel wheels, aluminium dash with round gauges and a telltale, 16 paint schemes of the period.
- **Classic 70s cars (`engine/Classic70sCars.js`):** Chevelle Laguna S-3, Gran Torino, Montego and Charger. Each has its own 3D body, grille and tail; chrome bumpers, louvred quarter windows on the Laguna, sail panels on the Charger, small spoiler, no windshield banner. Interior in the car's colour, drilled three-spoke wheel, white-faced rev counter, drum speed counter. 16 paint schemes.
- **`engine/StockCarKit.js`:** shared parts, and seven new paint patterns (swoosh, splash, checks, twotone, racer, spear, plain).
- `tests/test-older-cars.cjs`.
### Changed
- Late 90s grid: No. 90 and No. 98 drive the Thunderbird, which was still allowed on superspeedways after 1997.
- A driver in a grid may carry a fixed `livery`.
### Unchanged
- Speeds, grip, damage and pit times of every series. Modern, Gen 5, MX-5 and GT4 were replayed against 0.6.2 with the same inputs: identical.

## [0.6.2] - 2026-12-24
### Added
- **Full 2025/2026 GT4 Grid (10 Homologated Cars) with the new Porsche 911 GT4 R (`engine/SeriesConfig.js`):**
  - Aston Martin Vantage AMR GT4 Evo, Audi R8 LMS GT4, BMW M4 GT4 (G82) EVO, Ford Mustang GT4 (S650), McLaren Artura GT4, Mercedes-AMG GT4, **Porsche 911 GT4 R (992.2)** (replacing the 718 Cayman), Toyota GR Supra GT4 EVO2, Alpine A110 GT4+, and Nissan Z NISMO GT4.
  - Per-car chassis physics (`carPhysics`) modeling front-engine, mid-engine, and the 911 GT4 R's 40/60 rear-engine balance.
  - `carPrefix: 'gt4_'` art hook ready for Claude's bespoke GT4 shells (with safe 2D/3D fallbacks).
- **Dynamic Multi-Car Grid (`engine/MenuUI.js`):** Both Race Setup and All-Series Time Trial now render any number of cars per series automatically (4-col for 4 cars, 5×2 for 10 GT4 cars, responsive 2-col on mobile).

## [0.6.1] - 2026-12-24
### Added
- **Unlocked Final Two NASCAR / Oval Eras (`engine/SeriesConfig.js`):**
  - **Late 90s (Gen 4 — `gen4`):** 820 HP unrestricted V8, ~216 mph oval speed, low-drag aero, 5-lug pit stops (`6.6s` / `4.1s`), durable tube chassis, 39-car `GRID_1998`, and `carPrefix: 'gen4_'` hook ready for Claude's bespoke Gen 4 car art.
  - **Classic 70s (Gen 2 — `classic70s`):** Heavy steel muscle cars & bias-ply tires (`mechGripMult: 0.88`, `weightTurnMult: 0.82`, `brakeG: 19`), ~198 mph, slower 70s pit stops (`7.8s` / `4.9s`), tank durability (`damageScale: 0.50`), 39-car `GRID_1975`, and `carPrefix: 'c70_'` hook ready for Claude's bespoke 70s car art.
- Both new eras automatically appear in the **Oval Series** menu and **All-Series Time Trial** (upgraded to a 2×4 grid for all 8 active series).

## [0.6.0, menu and time trial version] - 2026-12-24
### Added
- **Modular Data-Driven Menu System (`engine/MenuUI.js` + `DISCIPLINES` & `TRACK_CATALOG` in `engine/SeriesConfig.js`):** Disciplines, Series cards, Tracks, Layouts, and Car/Paint buttons now render dynamically from data—adding future series or tracks requires zero HTML boilerplate.
- **Three New Road Series (`engine/SeriesConfig.js`):**
  - **Porsche Cup (`porsche_cup`):** 510 HP 4.0L Flat-6, rear-engine 40/60 weight bias, high grip (`mu: 1.72`), 8,750 RPM redline, center-lock wheels, ~178 mph top speed.
  - **GT4 (`gt4`):** 450 HP balanced 4-manufacturer GT4 grid (Camaro GT4.R, Mustang GT4, GR Supra GT4 EVO, 718 Cayman GT4 RS), ~168 mph top speed.
  - **Touring Car (`touring`):** 340 HP 2.0L Turbo TCR grid (Civic Type R TCR, Elantra N TCR, RS3 LMS TCR, Cupra Leon VZ TCR), front-heavy 60/40 balance, tough door-to-door durability, ~155 mph top speed.
- **Separate All-Series Time Trial Mode (`engine/TimeTrial.js`):** Dedicated home-screen section completely separate from Racing Series select — drive any Oval or Road car solo on any track & layout (Oval or Road Course) with live lap timer, last/best/delta HUD, unlimited laps, and `localStorage` Personal Bests.
### Unchanged
- 100% of Claude's `v0.5.2` code preserved untouched (`Gen5Cars.js`, `MX5Cup.js`, `Cockpit3D.js`, `Shading.js`, `RoadRacing.js` handling, and all Playwright tests).

## [0.6.0, pit chief version] - 2026-12-24
### Added
- **Pit Chief job.** Race setup → *Your Job* → Pit Chief. A computer driver races your car, and you run the race from a booth above the frontstretch, on every track, layout and series.
- **The booth:** a window on the live race, five camera screens (every turn, start/finish, pit road, our stall, our car, the leader, roof camera), the running order (place, gap, last lap, stops, lap of the last stop), a screen with the car's real numbers and a track map. Click a screen to lean in, drag to look around.
- **What only the chief sees:** wear of each tire, fuel to a tenth of a percent and in laps, damage, water, the lap you must stop by, and where the car would come back out.
- **Calls:** box this lap or stay out. The driver answers on the radio, tells you what they feel, and comes in alone only for a flat or an empty tank.
- **Crew orders:** any mix of the four tires, full / half / no fuel, repairs or not. The stop takes as long as the work does, and the crew only does what was ordered.
- In pit chief races the other cars also use fuel and tires, pick up damage and make their own stops.
- `tests/test-pit-chief.cjs`.
### Changed
- `GameLoop.js`: the oval drivers and the lap counter are now functions (`ovalDriver`, `countLaps`), used by both jobs. `Cockpit3D.js`: `placeCars3D` is split out of `renderCockpit` for the same reason.
### Unchanged
- Driving the car yourself: same physics, same drivers, same pit stops as 0.5.2.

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
