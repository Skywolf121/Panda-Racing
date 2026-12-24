# Panda-Racing — True-Scale Track Generation Pipeline

These Python scripts generate true-scale measured track geometry (`tracks/<id>.scene.js`) from public **USGS 3DEP lidar**, **Overture Maps**, and **OpenStreetMap** data.

## Script Roles
- `ept.py` — Downloads USGS 3DEP lidar point-cloud elevation/intensity tiles for banking & height measurements.
- `ov.py` — Fetches Overture Maps building footprints & road vector shapes.
- `frame.py` — Projects lat/lon coordinates into local track-centred metres (`+x` right, `+y` down).
- `classify.py` / `ras2.py` / `extract.py` — Builds the 1-metre RLE drivable surface mask (`0` solid, `1` pavement, `2` grass) and extracts track boundaries.
- `unroll.py` / `oval.py` / `road.py` — Fits smooth centreline splines with measured widths and banking angles.
- `scene.py` / `scene2.py` — Emits the compact delta-encoded vector JSON consumed by `tracks/<id>.scene.js`.

## Output Format (`tracks/<id>.scene.js`)
Wrap the exported JSON as:
```js
(function (global) {
  'use strict';
  const scenes = (global.TRACK_SCENES = global.TRACK_SCENES || {});
  scenes.<id> = JSON.parse('...');
})(window);
```
Then pair it with a lightweight `tracks/<id>.track.js` config (pit road, decals, gantries, map labels) and register `<id>` in `tracks/TrackRegistry.js`.
