# Apex Oval v26c: graphics upgrade and pit lift

Open `apex-oval-daytona-pocono-v26c.html` in a browser. It holds both tracks and replaces v25c. The track, handling and race rules are the same as v25c.

## Fixed in v26c
- Lamps stand in two places only: one even row behind the outside wall, about 44 m apart, and one row behind the pits. The ones in the lake, on pavement and around the infield are gone, in both views, day and night. `daytona-lamp-map.jpg` shows every lamp.
- The infield road course has no lamps. On the road course layout the overhead view gets some moonlight so the road can still be seen.
- `DAY.poles` in the track data is no longer used: those points came from the laser survey and were unreliable. `source/test-lamp-places.cjs` draws the lamp map and counts what each lamp stands on.
- Pocono's towers are only drawn at sunset and night.

## Fixed in v26b
- Night lights: every pool of light is now centred on a lamp you can see, in both views. Overlapping lights no longer add up to white. The lamps are smaller, with a soft halo.
- Lamps that stood on the racing surface or its apron are gone from the overhead view.
- One list of lamps feeds both views: `buildLights()` in `source/shading.js`. `lightPool()` sets the shape of the light. `source/test-night-light.cjs` measures how evenly the track is lit.

## New in v26
- **In-car view:** real shadows from the sun, light towers, stands, fence posts and cars. The roll cage, roof and hands throw shadows across the cockpit. At night the floodlights sweep over the dash as you pass them.
- **Night:** bright pools of light on the track, dark areas between, halos and faint beams at the lamps, thin mist near the ground.
- **Overhead view:** buildings, trees, vehicles, stands, banked turns and cars have a light and a dark side. Haze drifts around the light poles at night.
- **Smoke:** larger, lumpy puffs that grow and thin out. White from tires, tan from dirt, dark from a damaged engine, steam from an overheated one. The rear tires smoke when leaving the pit stall.
- **Pit stops:** the right side goes up while the crew works on the right, then the left side goes up. Two tires: right side only. Fuel only: no lift.
- **Settings > Shadows (in-car view):** High, Low, Off. If the game cannot keep up on High it uses Low by itself.
- Pocono has no track lights in real life, so all of its towers are game art.

## For the coder
Build order: finished game, then `add_pocono.py`, then `python3 source/add_shading.py in.html out.html`. It needs `shading.js` beside it and stops with the missing text if the code it hooks into changed.
- All drawing code is in `source/shading.js` (section 8F of the HTML).
- `SUN2`: sun direction of the overhead view. `TOD3` in the game: sun of the in-car view. `SHADE`: size and reach of the in-car shadows. `mistK` in `shadeTod`: amount of mist. `0.95 * k` in `buildNightLights`: beam strength (`* 0.8` sets the overall level). `SMOKE_RGB`: smoke colours. `0.105` in `jackTilt`: how far the car tips.
- `spawnSmoke(x, y, vx, vy, count, kind)`: kind is tire, dust, dark or steam.
- Head and taillights are still flat stickers, and the helmet camera still ignores steering.

## Checked
Headless Chromium with a software renderer, not a real graphics card. One minute of racing with 36 cars on all four layouts, all three kinds of pit stop on both tracks, switching tracks, and each Shadows setting. The in-car view draws roughly 1.5 to 2 times as many triangles as v25c. New overhead scenery takes about half again as long to paint.

## Credit (keep this)
three.js r170, MIT License, (c) 2010-2024 three.js authors.
USGS 3DEP lidar (public domain). Overture Maps Foundation. (c) OpenStreetMap contributors, ODbL.
