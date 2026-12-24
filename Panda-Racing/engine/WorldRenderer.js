// =========================================================================
    // 2B. TRUE-SCALE DAYTONA WORLD (drawn entirely in code from measured outlines)
    // World axes: metres, x right toward Turn 1, y down toward the frontstretch.
    // 1 m = 19.6 world px everywhere, so a 96 px car is its real 4.9 m (16.1 ft).
    // =========================================================================
    const PX_M = 19.6;
    // DAY is the scene of the track being raced (Daytona or Pocono). Everything built from it is registered with onTrack() and rebuilt by loadTrack().
    let DAY = JSON.parse(DAYTONA_SCENE_JSON); DAY.id = 'daytona';
    const SCENES = { daytona: DAY }, TRACK_INIT = [], onTrack = (f) => { TRACK_INIT.push(f); f(); };
    function loadTrack(id) {
      if (DAY.id === id) return;
      DAY = SCENES[id] = SCENES[id] || JSON.parse(POCONO_SCENE_JSON);
      for (const f of TRACK_INIT) f();
      for (const t of tiles.values()) t.c.width = 0;
      tiles.clear(); overview = null; _off.clear(); _band.clear(); for (const k in _nodeCache) delete _nodeCache[k];
      if (C3.ready) { // 3D scenery
        C3.scene.remove(C3.world); C3.world.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
        C3.scene.add(C3.world = new THREE.Group()); buildWorld3D(C3.world); shadeWorld3D(C3.world); C3.tod = null;
      }
    }
    let daytonaReady = 3;                        // everything is drawn by code, nothing to load
    let MASK_W, MASK_H; onTrack(() => { MASK_W = DAY.hx * 2, MASK_H = DAY.hy * 2; });
    // 1 m driving grid, run-length coded: x = solid, y = pavement, z = grass
    let surfMask; onTrack(() => { surfMask = new Uint8Array(MASK_W * MASK_H); });
    onTrack(() => { let at = 0; for (const run of DAY.mask.split(',')) { const n = parseInt(run.slice(0, -1), 36); surfMask.fill('xyz'.indexOf(run[run.length - 1]), at, at + n); at += n; } });

    /** Surface under a world-px point: 0 solid (wall, water, building), 1 pavement, 2 grass */
    function surfaceAt(x, y) {
      if (!surfMask) return 1;
      const ix = Math.floor(x / PX_M + DAY.hx), iy = Math.floor(y / PX_M + DAY.hy);
      if (ix < 0 || iy < 0 || ix >= MASK_W || iy >= MASK_H) return 0;
      return surfMask[iy * MASK_W + ix];
    }

    function decodeRing(a, from) {
      let X = a[from], Y = a[from + 1];
      let x0 = X / 100, x1 = x0, y0 = Y / 100, y1 = y0;
      const pts = [[x0, y0]];
      for (let i = from + 2; i < a.length; i += 2) {
        X += a[i]; Y += a[i + 1]; const x = X / 100, y = Y / 100;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        pts.push([x, y]);
      }
      return { pts, x0, x1, y0, y1 };
    }
    const ringsOf = (k) => DAY[k].map((r) => decodeRing(r, 0));
    let W_HWY, W_HWYC, W_LIGHT, W_DARK, W_RUN; onTrack(() => { W_HWY = ringsOf('hwy'), W_HWYC = ringsOf('hwyc'), W_LIGHT = ringsOf('light'), W_DARK = ringsOf('dark'), W_RUN = ringsOf('run'); });
    let W_TRACK, W_BEDS, W_WATER; onTrack(() => { W_TRACK = ringsOf('track'), W_BEDS = ringsOf('beds'), W_WATER = ringsOf('water'); });
    let W_WOOD; onTrack(() => { W_WOOD = (DAY.wood || []).map((r) => decodeRing(r, 0)); });
    let W_WALL; onTrack(() => { W_WALL = DAY.walls.map((r) => { const o = decodeRing(r, 1); o.kind = r[0]; return o; }); });   // 0 fence, 1 concrete, 2 tyres
    let W_BLD; onTrack(() => { W_BLD = DAY.bld.map(([x, y, l, w, a, h, st]) => {
      const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), ex = (Math.abs(l * c) + Math.abs(w * s)) / 2, ey = (Math.abs(l * s) + Math.abs(w * c)) / 2;
      return { x, y, l, w, a, h, st, x0: x - ex, x1: x + ex, y0: y - ey, y1: y + ey };
    }); });

    // Real pit road (from the painted lines in the scan)
    let PIT; onTrack(() => { PIT = DAY.pit || {
      x0: -201, x1: 262,            // speed-limit lines
      boxX0: -144, boxX1: 256,      // concrete stall strip
      wallY: 405.4, boxY0: 406, boxY1: 411.5, laneY: 421.7, edgeY: 424.9,
      stallY: 408.8, boxLen: 400 / 44, stalls: 44,
      timing: [-201, -156, -110, -64.5, -19, 27, 72.5, 118, 164, 209.5, 255, 260, 283],
      sheetY: 396, textIn: [-178, 418], textOut: [272, 416], entryX: -420, entryY: 280, entryLat: 5,
    }; });

    function nodeLine(src, off) {      // offset + = outward (to the driver's right)
      const n = src.length, out = [];
      for (let i = 0; i < n; i++) {
        const a = src[(i - 1 + n) % n], b = src[(i + 1) % n];
        const tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1;
        const o = typeof off === 'function' ? off(src[i], i) : off;
        out.push([src[i][0] - ty / d * o, src[i][1] + tx / d * o]);
      }
      return out;
    }
    let OV_WALL; onTrack(() => { OV_WALL = nodeLine(DAY.oval, (p) => p[2] / 2); });
    let OV_YEL; onTrack(() => { OV_YEL = nodeLine(DAY.oval, (p) => -p[2] / 2); });
    let OV_APR; onTrack(() => { OV_APR = nodeLine(DAY.oval, (p, i) => -p[2] / 2 - DAY.apr[i]); });

    function pathOf(g, pts, close) {
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      if (close) g.closePath();
    }
    const overlaps = (o, r, p) => o.x1 + p > r.x0 && o.x0 - p < r.x1 && o.y1 + p > r.y0 && o.y0 - p < r.y1;

    /** Stroke only the pieces of a long line that cross the tile */
    function strokeNear(g, pts, r, pad, closed) {
      let on = false; const n = pts.length;
      g.beginPath();
      for (let i = 0; i < n + (closed ? 1 : 0); i++) {
        const p = pts[i % n];
        const inside = p[0] > r.x0 - pad && p[0] < r.x1 + pad && p[1] > r.y0 - pad && p[1] < r.y1 + pad;
        if (inside) { if (on) g.lineTo(p[0], p[1]); else { g.moveTo(p[0], p[1]); on = true; } } else on = false;
      }
      g.stroke();
    }

    // Kerbs: inside of each road-course corner, straight from the traced curvature
    let KERBS; onTrack(() => { KERBS = (() => {
      const R = DAY.road, n = R.length, k = new Array(n).fill(0), out = [];
      for (let i = 0; i < n; i++) {
        const a = R[(i - 4 + n) % n], b = R[i], c = R[(i + 4) % n];
        const h0 = Math.atan2(b[1] - a[1], b[0] - a[0]), h1 = Math.atan2(c[1] - b[1], c[0] - b[0]);
        let d = h1 - h0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
        k[i] = R[i][4] ? d / 12 : 0;
      }
      const bend = (i) => Math.abs(k[(i + n) % n]) >= 1 / 85;
      for (let i = 0; i < n; i++) {
        if (!bend(i)) continue;
        let run = 1; for (let j = i - 1; bend(j) && run < 6; j--) run++; for (let j = i + 1; bend(j) && run < 6; j++) run++;
        if (run < 6) continue;           // no stubby kerbs
        const s = Math.sign(k[i]);     // + = turning right
        const a = R[i], b = R[(i + 1) % n];
        const tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1, nx = -ty / d * s, ny = tx / d * s;
        const e0 = a[2] / 2 - 0.9, e1 = a[2] / 2 + 0.25;
        out.push({ i, q: [[a[0] + nx * e0, a[1] + ny * e0], [b[0] + nx * e0, b[1] + ny * e0], [b[0] + nx * e1, b[1] + ny * e1], [a[0] + nx * e1, a[1] + ny * e1]] });
      }
      return out;
    })(); });

    let CANOPY = null, SEATS = null;
    function makeWorldSprites() {
      const rnd = makeRng(4242);
      CANOPY = [];
      for (let v = 0; v < 6; v++) {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d'); g.translate(64, 64);
        for (let ring = 0; ring < 3; ring++) {
          const cols = [['#24451f', '#2c5226'], ['#35602c', '#3f6f33'], ['#4c803b', '#5d9147']][ring];
          const cnt = [15, 12, 8][ring], rr = [38, 26, 13][ring], br = [22, 17, 12][ring];
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * Math.PI * 2 + rnd(), r = rr * (0.75 + rnd() * 0.4);
            g.fillStyle = cols[rnd() > 0.5 ? 1 : 0];
            g.beginPath(); g.arc(Math.cos(a) * r - ring * 3, Math.sin(a) * r - ring * 3, br * (0.7 + rnd() * 0.45), 0, 7); g.fill();
          }
        }
        CANOPY.push(c);
      }
      // One seating section, 6.2 m wide x 25 m deep at 20 px per metre: treads, then rows of Daytona's mixed-colour seats
      const s = document.createElement('canvas'); s.width = 124; s.height = 493;
      const g = s.getContext('2d'); g.fillStyle = '#8b929c'; g.fillRect(0, 0, 124, 493);
      const cols = ['#a83238', '#2c5aa0', '#cda032', '#d8dce1', '#3f7fc0', '#d8dce1', '#2c5aa0', '#5b6675'];
      for (let y = 0; y < 493; y += 17) {
        g.fillStyle = '#6a717c'; g.fillRect(0, y + 13, 124, 4);
        for (let x = 1; x < 122; x += 11) { g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.beginPath(); g.roundRect(x, y + 3, 9, 9, 2); g.fill(); }
      }
      SEATS = s;
    }

    const RV_COL = [['#f4f6f8', '#b91c1c'], ['#e5e9ee', '#1d4ed8'], ['#f1f5f9', '#c2790c'], ['#e9e7e3', '#15803d'], ['#ffffff', '#334155'], ['#eef2f6', '#0369a1']];
    const HAUL_COL = ['#b91c1c', '#1d4ed8', '#eab308', '#15803d', '#6d28d9', '#0284c7', '#ea580c', '#1f2937', '#e11d48', '#0d9488'];
    const CAR_COL = ['#e2e8f0', '#cbd5e1', '#94a3b8', '#475569', '#1f2937', '#1e3a8a', '#991b1b', '#f8fafc', '#6b7280', '#b08d2f'];
    function drawVehicle(g, x, y, l, w, deg, type, id, fine) {
      shadeVehicleShadow(g, x, y, l, w, deg, type, fine);
      g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180);
      const box = (X, Y, L, W, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(X, Y, L, W, r); g.fill(); };
      if (type === 3) {
        const c = CAR_COL[id % CAR_COL.length];
        box(-l / 2, -w / 2, l, w, 0.45, c);
        if (fine) { box(-l * 0.30, -w * 0.41, l * 0.52, w * 0.82, 0.3, '#141a22'); box(-l * 0.20, -w * 0.38, l * 0.28, w * 0.76, 0.2, c); }
      } else if (type === 1) {
        const [b, s] = RV_COL[id % RV_COL.length];
        box(-l / 2, -w / 2, l, w, 0.25, b);
        if (fine) {
          g.fillStyle = s; g.fillRect(-l / 2 + 0.4, -w / 2 + 0.12, l - 1.8, 0.22); g.fillRect(-l / 2 + 0.4, w / 2 - 0.34, l - 1.8, 0.22);
          g.fillStyle = '#18212e'; g.fillRect(l / 2 - 0.8, -w / 2 + 0.25, 0.5, w - 0.5);
          g.fillStyle = '#b8c1cc'; g.fillRect(-l * 0.25, -0.45, 1.1, 0.9); g.fillRect(l * 0.12, -0.45, 1.1, 0.9);
          g.fillStyle = '#23426b'; g.fillRect(-l * 0.44, -0.6, 1.3, 1.2);
        }
      } else {
        const c = HAUL_COL[id % HAUL_COL.length], t = l * 0.74;
        box(-l / 2, -w / 2, t, w, 0.12, c);
        g.fillStyle = 'rgba(248,250,252,0.85)'; g.fillRect(-l / 2 + 0.8, -w * 0.13, t - 1.6, w * 0.26);
        box(-l / 2 + t + 0.6, -w * 0.46, l - t - 0.6, w * 0.92, 0.3, '#eef2f6');
        g.fillStyle = '#111827'; g.fillRect(l / 2 - 1.7, -w * 0.38, 0.7, w * 0.76);
      }
      if (fine) shadeVehicle(g, l, w, deg);
      g.restore();
    }

    const PAL = { grass: '#557f3e', grass2: '#5a8642', out: '#5f8848', light: '#777c82', dark: '#585d64', run: '#4f545b', track: '#3b3f46', hwy: '#4a4e55', edge: '#46642f' };

    /** Flat asphalt with a crisp edge: all shapes of a kind share one path, so junctions have no seams */
    function fillPaved(g, r, set, col, fine, pat, alpha, patFill, edge) {
      g.beginPath(); let any = false;
      for (const o of set) if (overlaps(o, r, 1.5)) { pathOf(g, o.pts, true); any = true; }
      if (!any) return;
      if (edge === true) { g.strokeStyle = 'rgba(14,28,10,0.15)'; for (const w of [3.4, 1.9]) { g.lineWidth = w; g.stroke(); } g.strokeStyle = PAL.edge; g.lineWidth = 0.7; g.stroke(); return; }
      if (edge && fine) { g.strokeStyle = edge; g.lineWidth = 0.7; g.stroke(); }
      g.fillStyle = col; g.fill('evenodd');
      if (pat && fine) { g.save(); g.clip('evenodd'); patFill(pat, alpha, 0.8); g.restore(); }
    }

    /** Draw any rectangle of the world, in metres, onto a canvas already scaled to metres */
    function renderWorld(g, r, res) {
      const fine = res > 3.5, pats = TRACK_ASSETS.patterns;
      const patFill = (p, alpha, k = 1) => { // repaint current clip with a pattern at world-px density
        if (!fine) return;
        g.save(); g.globalAlpha = alpha; g.scale(k / PX_M, k / PX_M); g.fillStyle = p;
        g.fillRect(r.x0 * PX_M / k, r.y0 * PX_M / k, (r.x1 - r.x0) * PX_M / k, (r.y1 - r.y0) * PX_M / k); g.restore();
      };
      g.lineJoin = 'round'; g.lineCap = 'butt'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';

      // Grass, mowed in straight 12 m passes
      const mow = (w, col) => {
        g.fillStyle = col;
        for (let x = Math.floor(r.x0 / (2 * w)) * 2 * w; x < r.x1; x += 2 * w) g.fillRect(x, r.y0, w, r.y1 - r.y0);
      };
      g.fillStyle = PAL.grass; g.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      g.save(); g.beginPath(); pathOf(g, OV_WALL, true); g.clip(); mow(12, PAL.grass2); g.restore();
      patFill(pats.turfDaytona, 0.16);
      shadeGround(g, r, 0.17);

      fillPaved(g, r, W_WOOD, '#3f6535', fine, pats.turfDaytona, 0.2, patFill, null);
      // Roads and lots, then the paved run-off, then the racing asphalt on top
      fillPaved(g, r, W_HWY, PAL.hwy, fine, pats.asphaltTrack, 0.12, patFill, '#c9cdd2');
      if (res > 1.6) {
        W_HWYC.forEach((c, k) => {
          if (!overlaps(c, r, 20)) return;
          if (DAY.id === 'pocono') { // two-lane road
            g.strokeStyle = 'rgba(243,205,80,0.9)'; g.lineWidth = 0.18; for (const s of [-0.2, 0.2]) { g.beginPath(); pathOf(g, offLine(c, s)); g.stroke(); }
            g.strokeStyle = 'rgba(240,243,247,0.8)'; for (const s of [-5.2, 5.2]) { g.beginPath(); pathOf(g, offLine(c, s)); g.stroke(); }
            return;
          }
          const half = k ? 15 : 11.5;
          g.strokeStyle = '#6d9150'; g.lineWidth = 3.6; g.beginPath(); pathOf(g, c.pts); g.stroke();
          g.strokeStyle = 'rgba(243,205,80,0.9)'; g.lineWidth = 0.2;
          for (const s of [-1, 1]) { g.beginPath(); pathOf(g, offLine(c, s * 2.2)); g.stroke(); }
          g.strokeStyle = 'rgba(240,243,247,0.8)'; g.lineWidth = 0.18; g.setLineDash([3, 9]);
          for (const s of [-1, 1]) for (let d = 5.8; d < half - 2; d += 3.6) { g.beginPath(); pathOf(g, offLine(c, s * d)); g.stroke(); }
          g.setLineDash([]);
        });
      }
      if (fine) for (const set of [W_LIGHT, W_DARK, W_RUN, W_TRACK]) fillPaved(g, r, set, '', fine, null, 0, patFill, true);
      fillPaved(g, r, W_LIGHT, PAL.light, fine, pats.asphaltTrack, 0.10, patFill, null);
      fillPaved(g, r, W_DARK, PAL.dark, fine, pats.asphaltTrack, 0.12, patFill, null);
      fillPaved(g, r, W_BEDS, PAL.grass2, fine, null, 0, patFill, '#b9bfc6');
      // Parking stall lines
      if (res > 1.6) {
        g.strokeStyle = 'rgba(236,240,244,0.62)'; g.lineWidth = 0.14; g.beginPath();
        for (let i = 0; i < DAY.st.length; i += 4) {
          const x = DAY.st[i] / 10, y = DAY.st[i + 1] / 10; if (x < r.x0 - 24 || x > r.x1 + 24 || y < r.y0 - 24 || y > r.y1 + 24) continue;
          g.moveTo(x, y); g.lineTo(DAY.st[i + 2] / 10, DAY.st[i + 3] / 10);
        }
        g.stroke();
      }
      fillPaved(g, r, W_RUN, PAL.run, fine, pats.asphaltTrack, 0.22, patFill, null);
      fillPaved(g, r, W_TRACK, PAL.track, fine, pats.asphaltTrack, 0.35, patFill, null);

      shadeGround(g, r, 0.10);
      // Tri-oval logo, painted on the grass
      if (DAY.id === 'pocono') drawPoconoPaint(g, r);
      else if (overlaps({ x0: -40, x1: 84, y0: 425, y1: 482 }, r, 0)) g.drawImage(TRACK_ASSETS.sprites.daytonaEmblem, 21.8 - 46, 434, 92, 34.7);

      // Water: sandy bank, body, lighter shallows
      for (const o of W_WATER) {
        if (!overlaps(o, r, 3)) continue;
        g.beginPath(); pathOf(g, o.pts, true);
        g.strokeStyle = '#a89c72'; g.lineWidth = 3.4; g.stroke();
        g.fillStyle = '#1f6f8c'; g.fill();
        g.save(); g.clip(); if (fine) patFill(pats.waterLake, 0.55, 1.4);
        g.strokeStyle = 'rgba(126,205,214,0.11)'; for (const lw of [16, 12, 8, 4]) { g.lineWidth = lw; g.stroke(); } g.translate(SUN2.x * 1.6, SUN2.y * 1.6); g.strokeStyle = 'rgba(3,18,30,0.16)'; for (const lw of [7, 4]) { g.lineWidth = lw; g.stroke(); } g.restore();
      }

      drawOvalSurface(g, r, fine, pats, patFill);
      drawRoadCourseSurface(g, r, fine);
      drawPitRoad(g, r, fine);

      // Shadows, vehicles, buildings
      for (const o of W_BLD) shadeBuildingShadow(g, o, r);
      for (let i = 0; i < DAY.veh.length; i += 6) {
        const x = DAY.veh[i] / 10, y = DAY.veh[i + 1] / 10;
        if (x < r.x0 - 13 || x > r.x1 + 13 || y < r.y0 - 13 || y > r.y1 + 13) continue;
        drawVehicle(g, x, y, DAY.veh[i + 2] / 10, DAY.veh[i + 3] / 10, DAY.veh[i + 4], DAY.veh[i + 5], (i / 6 * 37 + (i / 6 >> 3)) % 101 | 0, fine);
      }
      for (const o of W_BLD) if (overlaps(o, r, 1)) drawBuilding(g, o, fine);
      drawGrandstand(g, r, fine);

      // Barriers
      for (const o of W_WALL) {
        if (!overlaps(o, r, 2)) continue;
        if (o.kind === 0) { if (!fine) continue; g.strokeStyle = 'rgba(214,221,230,0.7)'; g.lineWidth = 0.14; g.beginPath(); pathOf(g, o.pts); g.stroke(); continue; }
        for (const [k, al] of [[0.55, 0.24], [1.1, 0.15]]) { g.save(); g.translate(SUN2.x * k, SUN2.y * k); g.strokeStyle = `rgba(4,8,18,${al})`; g.lineWidth = o.kind === 2 ? 1.7 : 1.0; g.beginPath(); pathOf(g, o.pts); g.stroke(); g.restore(); }
        if (o.kind === 2) {
          g.strokeStyle = '#1b1f26'; g.lineWidth = 1.5; g.beginPath(); pathOf(g, o.pts); g.stroke();
          g.strokeStyle = '#e8ecf1'; g.lineWidth = 0.55; g.setLineDash([1.6, 1.6]); g.beginPath(); pathOf(g, o.pts); g.stroke(); g.setLineDash([]);
        } else { g.strokeStyle = '#e3e7ec'; g.lineWidth = 0.65; g.beginPath(); pathOf(g, o.pts); g.stroke(); }
      }
      drawOuterWall(g, r, fine);

      // Trees
      for (let i = 0; i < DAY.trees.length; i += 4) {
        const x = DAY.trees[i] / 10, y = DAY.trees[i + 1] / 10, rad = DAY.trees[i + 2] / 10, h = DAY.trees[i + 3];
        if (x < r.x0 - 12 || x > r.x1 + 12 || y < r.y0 - 12 || y > r.y1 + 12) continue;
        shadeTreeShadow(g, x, y, rad, h);
        const palm = rad < 2.7 && h > 4, d = rad * (palm ? 3.1 : 2.35);
        g.drawImage(litTree(palm, i / 4), x - d / 2, y - d / 2, d, d);
      }
      // Light poles
      if (DAY.id !== 'pocono') for (const t of buildLights()) {
        const x = t.poleX / PX_M, y = t.poleY / PX_M;
        if (x < r.x0 - 2 || x > r.x1 + 2 || y < r.y0 - 2 || y > r.y1 + 2) continue;
        g.fillStyle = '#4b5563'; g.beginPath(); g.arc(x, y, 0.55, 0, 7); g.fill();
        g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(x, y, 0.3, 0, 7); g.fill();
      }
    }

    const _off = new Map();
    function offLine(c, d) {
      const k = c.x0 + '|' + c.y0 + '|' + d; if (_off.has(k)) return _off.get(k);
      const P = c.pts, n = P.length, out = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1;
        return [p[0] - ty / L * d, p[1] + tx / L * d];
      });
      _off.set(k, out); return out;
    }

    /** Roof styles: 0 ridged metal, 1 flat with units, 2 glass and steel, 3 garage with bay doors */
    function drawBuilding(g, o, fine) {
      const { l, w, st } = o; g.save(); g.translate(o.x, o.y); g.rotate(o.a * Math.PI / 180);
      if (st === 4) { drawSolarRow(g, o, fine); g.restore(); return; }
      const R = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
      const wide = l >= w, L = wide ? l : w, W = wide ? w : l; if (!wide) g.rotate(Math.PI / 2);
      let turn = o.a * Math.PI / 180 + (wide ? 0 : Math.PI / 2); if (SUN2.y * Math.cos(turn) - SUN2.x * Math.sin(turn) < 0) { turn += Math.PI; g.rotate(Math.PI); }   // bright half of the roof faces the sun
      if (st === 0 || st === 3) {
        R(-L / 2, -W / 2, L, W / 2, st ? '#eef1f4' : '#d9dee3'); R(-L / 2, 0, L, W / 2, st ? '#d3d9df' : '#bcc4cc');
        if (fine) { g.strokeStyle = 'rgba(60,72,88,0.16)'; g.lineWidth = 0.1; g.beginPath(); for (let x = -L / 2 + 1.5; x < L / 2; x += 1.5) { g.moveTo(x, -W / 2); g.lineTo(x, W / 2); } g.stroke(); }
        R(-L / 2, -0.25, L, 0.5, '#f8fafc');
        if (st === 3) {
          R(-L / 2, -W / 2, L, 0.9, '#1d4f9c'); R(-L / 2, W / 2 - 0.9, L, 0.9, '#1d4f9c');
          if (fine) for (let x = -L / 2 + 3; x < L / 2 - 2; x += 6) { R(x, -W * 0.27, 1.6, 1.0, '#a5aeb8'); R(x + 2, W * 0.22, 1.6, 1.0, '#97a1ac'); }
        }
      } else if (st === 1) {
        R(-L / 2, -W / 2, L, W, '#c3c9d0'); R(-L / 2 + 0.7, -W / 2 + 0.7, L - 1.4, W - 1.4, ['#e4e8ec', '#d6d3cb', '#cfd6dd', '#e4e8ec', '#c9b9a6'][Math.abs(Math.round(o.x * 7 + o.y)) % 5]);
        if (fine) for (let x = -L / 2 + 3; x < L / 2 - 3; x += 7.5) { R(x + 0.3, -W * 0.12 + 0.3, 2.2, 1.6, 'rgba(0,0,0,0.2)'); R(x, -W * 0.12, 2.2, 1.6, '#a7b0ba'); R(x + 0.4, -W * 0.12 + 0.35, 1.4, 0.9, '#7f8a96'); }
      } else {
        R(-L / 2, -W / 2, L, W, '#27364a'); R(-L / 2 + 0.8, -W / 2 + 0.8, L - 1.6, W - 1.6, '#e9edf1'); R(-L / 2 + 2, -W / 2 + 2, L - 4, W - 4, '#3f5f86');
        if (fine) { g.strokeStyle = 'rgba(214,230,246,0.55)'; g.lineWidth = 0.18; g.beginPath(); for (let x = -L / 2 + 4; x < L / 2 - 2; x += 2.6) { g.moveTo(x, -W / 2 + 2); g.lineTo(x, W / 2 - 2); } g.stroke(); }
      }
      shadeRoof(g, L, W, turn, st === 1);
      g.strokeStyle = 'rgba(30,38,50,0.55)'; g.lineWidth = 0.22; g.strokeRect(-L / 2, -W / 2, L, W);
      g.restore();
    }

    function drawOvalSurface(g, r, fine, pats, patFill) {
      const n = DAY.oval.length, near = [];
      for (let i = 0; i < n; i++) {
        const p = DAY.oval[i];
        if (p[0] > r.x0 - 14 && p[0] < r.x1 + 14 && p[1] > r.y0 - 14 && p[1] < r.y1 + 14) near.push(i);
      }
      if (!near.length) return;
      // Runs of consecutive nodes -> clean polygons with no joints between quads
      const runs = []; let cur = null;
      for (const i of near) { if (cur && i === cur[cur.length - 1] + 1) cur.push(i); else runs.push(cur = [i]); }
      for (const run of runs) {
        const ids = [run[0] - 1, ...run, run[run.length - 1] + 1].map((i) => (i + n) % n);
        g.save(); g.beginPath();
        g.moveTo(...OV_WALL[ids[0]]); for (const i of ids) g.lineTo(...OV_WALL[i]);
        for (let k = ids.length - 1; k >= 0; k--) g.lineTo(...OV_YEL[ids[k]]);
        g.closePath(); g.clip();
        g.fillStyle = '#34383f'; g.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
        patFill(pats.asphaltTrack, 0.75, 0.8);
        // rubber: bottom, middle and top lanes
        for (const [f, w, a] of [[-0.30, 2.2, 0.20], [0.0, 2.2, 0.15], [0.27, 2.0, 0.11]]) {
          g.strokeStyle = `rgba(8,9,12,${a})`; g.lineWidth = w; g.beginPath();
          ids.forEach((i, k) => {
            const W = OV_WALL[i], Q = OV_YEL[i], u = 0.5 - f, x = W[0] + (Q[0] - W[0]) * u, y = W[1] + (Q[1] - W[1]) * u;
            if (k) g.lineTo(x, y); else g.moveTo(x, y);
          });
          g.stroke();
        }
        shadeBanking(g, ids);
        // banking light: upper lane catches the sky
        for (const i of ids) {
          const b = DAY.oval[i][3]; if (b < 6) continue;
          const j = (i + 1) % n; g.fillStyle = `rgba(255,255,255,${(b / 31 * 0.05).toFixed(3)})`;
          const mA = [(OV_WALL[i][0] + DAY.oval[i][0]) / 2, (OV_WALL[i][1] + DAY.oval[i][1]) / 2], mB = [(OV_WALL[j][0] + DAY.oval[j][0]) / 2, (OV_WALL[j][1] + DAY.oval[j][1]) / 2];
          g.beginPath(); g.moveTo(...OV_WALL[i]); g.lineTo(...OV_WALL[j]); g.lineTo(...mB); g.lineTo(...mA); g.fill();
        }
        g.restore();
      }
      // Double yellow line, open at the pit and bus stop crossovers like the real paint
      const yel = (off) => {
        g.beginPath(); let on = false;
        for (const i0 of near.concat(near.length ? [near[near.length - 1] + 1] : [])) {
          const i = i0 % n, p = DAY.oval[i];
          const gap = DAY.id === 'daytona' && p[1] < -300 && ((p[0] > -135 && p[0] < -78) || (p[0] > -385 && p[0] < -322));
          const a = OV_YEL[i], w = OV_WALL[i], d = Math.hypot(a[0] - w[0], a[1] - w[1]) || 1;
          const x = a[0] + (a[0] - w[0]) / d * off, y = a[1] + (a[1] - w[1]) / d * off;
          if (gap || !on || !near.includes(i0 - 1)) g.moveTo(x, y); else g.lineTo(x, y);
          on = !gap;
        }
        g.stroke();
      };
      g.strokeStyle = DAY.id === 'pocono' ? '#eef1f4' : '#f2c230'; g.lineWidth = fine ? 0.15 : 0.5;
      if (fine) { yel(-0.17); yel(DAY.id === 'pocono' ? -0.05 : 0.17); } else yel(0);
      // Start / finish line, 1 m deep checkers wall to yellow line
      if (Math.abs(DAY.oval[0][0] - (r.x0 + r.x1) / 2) < (r.x1 - r.x0) / 2 + 12 && r.y1 > DAY.oval[0][1] - 17 && r.y0 < DAY.oval[0][1] + 17) {
        const p = DAY.oval[0], q = DAY.oval[1], a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        g.save(); g.translate(p[0], p[1]); g.rotate(a);
        const hw = p[2] / 2, c = 0.5;
        for (let row = 0; row < 2; row++) for (let k = 0; k * c < p[2]; k++) {
          g.fillStyle = (row + k) % 2 ? '#0f141c' : '#f5f7fa'; g.fillRect(-c + row * c, -hw + k * c, c, Math.min(c, p[2] - k * c));
        }
        g.fillStyle = '#1b222d'; g.fillRect(-1.6, hw + 0.9, 3.2, 1.8);           // flag stand
        g.fillStyle = '#f5f7fa'; g.fillRect(-1.3, hw + 1.1, 2.6, 0.3);
        g.restore();
      }
    }

    const _band = new Map();
    /** True when a point lies between the outer wall and the yellow line (road-course paint stops there) */
    function onOvalBand(x, y) {
      const k = Math.round(x * 4) + ',' + Math.round(y * 4);
      if (_band.has(k)) return _band.get(k);
      let d = 1e9, w = 0;
      for (const p of DAY.oval) { const q = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (q < d) { d = q; w = p[2] / 2; } }
      const r = Math.sqrt(d) < w + 0.3; _band.set(k, r); return r;
    }

    function drawRoadCourseSurface(g, r, fine) {
      if (fine) {
        const R = DAY.road, n = R.length;
        g.strokeStyle = 'rgba(240,243,247,0.85)'; g.lineWidth = 0.2;
        for (const side of [-1, 1]) {
          g.beginPath(); let on = false;
          for (let i = 0; i <= n; i++) {
            const p = R[i % n], q = R[(i + 1) % n];
            const vis = p[4] && p[0] > r.x0 - 9 && p[0] < r.x1 + 9 && p[1] > r.y0 - 9 && p[1] < r.y1 + 9;
            if (!vis) { on = false; continue; }
            const tx = q[0] - p[0], ty = q[1] - p[1], d = Math.hypot(tx, ty) || 1, o = side * (p[2] / 2 - 0.45);
            const x = p[0] - ty / d * o, y = p[1] + tx / d * o;
            if (onOvalBand(x, y)) { on = false; continue; }
            if (surfaceAt(x * PX_M, y * PX_M) !== 1 && surfaceAt((x + ty / d * side) * PX_M, (y - tx / d * side) * PX_M) !== 1) { on = false; continue; }
            if (on) g.lineTo(x, y); else g.moveTo(x, y); on = true;
          }
          g.stroke();
        }
      }
      for (const k of KERBS) {
        const q = k.q; if (q[0][0] < r.x0 - 4 || q[0][0] > r.x1 + 4 || q[0][1] < r.y0 - 4 || q[0][1] > r.y1 + 4) continue;
        const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        for (let h = 0; h < 2; h++) {
          g.fillStyle = h ? '#eef1f5' : '#c9242b'; g.beginPath();
          g.moveTo(...L(q[0], q[1], h / 2)); g.lineTo(...L(q[0], q[1], (h + 1) / 2)); g.lineTo(...L(q[3], q[2], (h + 1) / 2)); g.lineTo(...L(q[3], q[2], h / 2)); g.fill();
        }
      }
    }

    function drawPitRoad(g, r, fine) {
      if (!overlaps({ x0: PIT.x0 - 5, x1: PIT.x1 + 25, y0: PIT.sheetY, y1: PIT.edgeY + 2.1 }, r, 0)) return;
      // clean lane surface and crew apron so it stays sharp at pit-stop zoom
      g.fillStyle = '#3b4047'; g.fillRect(PIT.boxX0 - 12, PIT.boxY1, PIT.boxX1 - PIT.boxX0 + 18, PIT.edgeY - PIT.boxY1);
      g.fillStyle = 'rgba(8,9,12,0.16)'; g.fillRect(PIT.boxX0 - 12, PIT.boxY1 + 1.7, PIT.boxX1 - PIT.boxX0 + 18, 2.4); g.fillRect(PIT.boxX0 - 12, PIT.boxY1 + 5.7, PIT.boxX1 - PIT.boxX0 + 18, 2.6);
      g.fillStyle = '#8b8f92'; g.fillRect(PIT.boxX0, PIT.sheetY, PIT.boxX1 - PIT.boxX0, PIT.boxY0 - PIT.sheetY);
      g.fillStyle = '#a9acae'; g.fillRect(PIT.boxX0, PIT.boxY0 - 0.6, PIT.boxX1 - PIT.boxX0, PIT.boxY1 - PIT.boxY0 + 0.6);
      // timing lines
      g.fillStyle = 'rgba(245,247,250,0.85)';
      for (const x of PIT.timing) g.fillRect(x - 0.15, PIT.boxY1, 0.3, PIT.edgeY - PIT.boxY1);
      g.fillRect(PIT.boxX0 - 12, PIT.boxY1 - 0.07, PIT.boxX1 - PIT.boxX0 + 12, 0.14);
      g.fillRect(PIT.x0, PIT.edgeY - 0.1, PIT.x1 - PIT.x0, 0.2);
      for (let x = PIT.x0; x < PIT.boxX1; x += 12.1) g.fillRect(x, PIT.laneY - 0.1, 7.3, 0.2);
      for (let s = 0; s < PIT.stalls; s++) {
        const x1 = PIT.boxX1 - s * PIT.boxLen, x0 = x1 - PIT.boxLen, cx = (x0 + x1) / 2;
        if (x1 < r.x0 - 3 || x0 > r.x1 + 3) continue;
        const rb = RAINBOW_PIT_COLORS[s % 6], mine = s === 0;
        g.fillStyle = mine ? 'rgba(250,204,21,0.35)' : rb.soft; g.fillRect(x0 + 0.15, PIT.boxY0, PIT.boxLen - 0.3, PIT.boxY1 - PIT.boxY0);
        g.strokeStyle = mine ? '#facc15' : rb.line; g.lineWidth = mine ? 0.26 : 0.15; g.strokeRect(x0 + 0.2, PIT.boxY0 + 0.1, PIT.boxLen - 0.4, PIT.boxY1 - PIT.boxY0 - 0.25);
        g.fillStyle = 'rgba(20,24,30,0.22)'; g.fillRect(cx - 2.2, PIT.boxY0 + 1.6, 4.4, 0.5); g.fillRect(cx - 2.2, PIT.boxY0 + 3.3, 4.4, 0.5);
        const spr = TRACK_ASSETS.sprites.pitBoxes && TRACK_ASSETS.sprites.pitBoxes[s % 6];
        if (spr) g.drawImage(spr, cx - 2.9, PIT.boxY0 - 5.4, 5.8, 3.45);
        if (fine) {
          g.fillStyle = '#111827'; g.font = '900 1.3px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(String(s + 1), x0 + 1.3, PIT.boxY1 - 1.1);
          if (mine) { g.fillStyle = '#facc15'; g.font = '900 1.1px system-ui'; g.fillText('YOUR BOX', cx, PIT.boxY1 + 1.2); }
        }
      }
      g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(PIT.boxX0, PIT.wallY + 0.1, PIT.boxX1 - PIT.boxX0, 0.6);
      g.fillStyle = '#e3e8ee'; g.fillRect(PIT.boxX0, PIT.wallY - 0.55, PIT.boxX1 - PIT.boxX0, 0.6);
      if (fine) {
        g.fillStyle = 'rgba(245,247,250,0.85)'; g.font = '900 2.6px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('PIT ROAD 55 MPH', ...PIT.textIn); g.fillText('PIT EXIT', ...PIT.textOut);
      }
    }

    function drawGrandstand(g, r, fine) {
      if (DAY.id === 'pocono') { drawPoconoStand(g, r, fine); return; }
      const S = DAY.stand, n = S.length, at = (p, d) => [p[0] + p[2] * d, p[1] + p[3] * d];
      let a = n, b = -1;
      S.forEach((p, i) => { if (p[0] > r.x0 - 90 && p[0] < r.x1 + 90 && p[1] > r.y0 - 90 && p[1] < r.y1 + 20) { a = Math.min(a, i); b = Math.max(b, i); } });
      if (b < 0) return;
      a = Math.max(0, a - 1); b = Math.min(n - 1, b + 1);
      const band = (d0, d1, i0 = a, i1 = b) => {
        i0 = Math.max(a, i0); i1 = Math.min(b, i1); g.beginPath(); if (i1 <= i0) return;
        for (let i = i0; i <= i1; i++) g.lineTo(...at(S[i], d0));
        for (let i = i1; i >= i0; i--) g.lineTo(...at(S[i], d1)); g.closePath();
      };
      const mid = n / 2, c0 = Math.floor(mid - 9), c1 = Math.ceil(mid + 9);
      // shadow, concrete base, walkway between the decks
      for (const [k, al] of [[1, 0.07], [0.93, 0.08], [0.86, 0.09], [0.79, 0.10]]) { g.save(); g.translate(SUN2.x * 15 * k, SUN2.y * 15 * k); g.fillStyle = `rgba(6,10,20,${al})`; band(30, 74); g.fill(); g.restore(); }
      g.fillStyle = '#aab1ba'; band(6.5, 74.5); g.fill();
      g.fillStyle = '#c6ccd3'; band(6.5, 8.6); g.fill();
      g.fillStyle = '#8d959f'; band(34.6, 39.4); g.fill();
      // seating, one block per section so rows follow the curve
      const block = (i, d0, d1) => {
        const p = at(S[i], d0), q = at(S[i + 1], d0), u = at(S[i], d1), v = at(S[i + 1], d1), gap = 0.09;
        const m = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
        const P = m(p, q, gap), Q = m(p, q, 1 - gap), V = m(u, v, 1 - gap), U = m(u, v, gap);
        g.beginPath(); g.moveTo(...P); g.lineTo(...Q); g.lineTo(...V); g.lineTo(...U); g.closePath();
        g.fillStyle = '#7f8996'; g.fill();
        if (!fine) return;
        g.save(); g.clip();
        const w = Math.max(Math.hypot(Q[0] - P[0], Q[1] - P[1]), Math.hypot(V[0] - U[0], V[1] - U[1])) + 0.1, c = m(P, Q, 0.5), e = m(U, V, 0.5), h = Math.hypot(e[0] - c[0], e[1] - c[1]);
        g.translate(c[0], c[1]); g.rotate(Math.atan2(e[1] - c[1], e[0] - c[0]) - Math.PI / 2); g.drawImage(SEATS, -w / 2, 0, w, h); g.restore();
      };
      for (let i = a; i < b; i++) {
        block(i, 9, 34);
        if (i < c0 || i >= c1) block(i, 40, 69);
      }
      shadeStand(g, band, c0, c1);
      // back wall and roof edge of the concourse
      g.fillStyle = '#e9edf1'; band(70, 74.5, 0, c0); g.fill(); band(70, 74.5, c1, n - 1); g.fill();
      g.fillStyle = '#1d4f9c'; band(73.4, 74.5, 0, c0); g.fill(); band(73.4, 74.5, c1, n - 1); g.fill();
      // start / finish tower between the upper decks
      g.fillStyle = '#27364a'; band(38, 74.5, c0, c1); g.fill(); g.fillStyle = '#e9edf1'; band(39.4, 73, c0, c1); g.fill();
      g.fillStyle = '#3f5f86'; band(43, 69, c0, c1); g.fill();
      if (fine) { g.strokeStyle = 'rgba(214,230,246,0.55)'; g.lineWidth = 0.25; g.beginPath(); for (let i = Math.max(a, c0); i <= Math.min(b, c1); i++) { g.moveTo(...at(S[i], 43)); g.lineTo(...at(S[i], 69)); } g.stroke(); }
    }

    function drawOuterWall(g, r, fine) {
      g.save();
      const L = nodeCache('wallMid', () => nodeLine(DAY.oval, (p) => p[2] / 2 + 0.45));
      const F = nodeCache('fence', () => nodeLine(DAY.oval, (p) => p[2] / 2 + 1.15));
      for (const [k, al, w] of [[0.9, 0.26, 1.5], [1.9, 0.14, 2.2], [3.6, 0.08, 4.4]]) { g.save(); g.translate(SUN2.x * k, SUN2.y * k); g.strokeStyle = `rgba(4,8,18,${al})`; g.lineWidth = w; strokeNear(g, F, r, 14, true); g.restore(); }
      g.strokeStyle = '#e8ecf1'; g.lineWidth = fine ? 0.9 : 1.3; strokeNear(g, L, r, 8, true);
      if (fine) {
        const face = nodeCache('face', () => nodeLine(DAY.oval, (p) => p[2] / 2 + 0.06));
        g.strokeStyle = '#8fa0b5'; g.lineWidth = 0.16; strokeNear(g, face, r, 8, true);
        g.strokeStyle = 'rgba(160,172,188,0.6)'; g.lineWidth = 0.22; strokeNear(g, F, r, 8, true);
        g.fillStyle = '#3c4858';
        for (let i = 0; i < F.length; i += 2) { const p = F[i]; if (p[0] > r.x0 - 1 && p[0] < r.x1 + 1 && p[1] > r.y0 - 1 && p[1] < r.y1 + 1) g.fillRect(p[0] - 0.16, p[1] - 0.16, 0.32, 0.32); }
      }
      g.restore();
    }
    const _nodeCache = {};
    function nodeCache(k, f) { return _nodeCache[k] || (_nodeCache[k] = f()); }

    // ---- Tile cache: static scenery is painted once per tile, then blitted -------------
    const TILE_PX = 512, TILE_LEVELS = [2, 4, 8, 12, 16, 22];     // px per metre
    const tiles = new Map();
    let overview = null, tileClock = 0;
    const OV_RES = 1.25;
    function worldReady() { return daytonaReady >= 3; }
    function buildOverview() {
      if (overview || !worldReady()) return;
      const c = document.createElement('canvas'); c.width = Math.round(DAY.hx * 2 * OV_RES); c.height = Math.round(DAY.hy * 2 * OV_RES);
      const g = c.getContext('2d'); g.scale(OV_RES, OV_RES); g.translate(DAY.hx, DAY.hy);
      renderWorld(g, { x0: -DAY.hx, y0: -DAY.hy, x1: DAY.hx, y1: DAY.hy }, OV_RES);
      overview = c;
    }
    function getTile(res, ix, iy, make) {
      const k = res + '|' + ix + '|' + iy;
      let t = tiles.get(k);
      if (!t && make) {
        const c = document.createElement('canvas'); c.width = c.height = TILE_PX + 2;
        const g = c.getContext('2d', { alpha: false }), m = TILE_PX / res, e = 1 / res;
        const x0 = ix * m, y0 = iy * m;
        g.setTransform(res, 0, 0, res, 1 - x0 * res, 1 - y0 * res);
        renderWorld(g, { x0: x0 - e, y0: y0 - e, x1: x0 + m + e, y1: y0 + m + e }, res);
        t = { c, used: 0 }; tiles.set(k, t);
      }
      if (t) t.used = tileClock;
      return t;
    }
    function drawWorldTiles(w, h) {
      if (!worldReady()) return;
      buildOverview();
      tileClock++;
      ctx.fillStyle = PAL.grass; ctx.fillRect(-DAY.hx * PX_M * 3, -DAY.hy * PX_M * 3, DAY.hx * PX_M * 6, DAY.hy * PX_M * 6);
      const dpr = Math.min(window.devicePixelRatio || 1, 2), need = camZoom * PX_M * dpr;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
      const X = DAY.hx * PX_M, Y = DAY.hy * PX_M;
      if (need < 1.6 || mapViewMode) { ctx.drawImage(overview, -X, -Y, X * 2, Y * 2); return; }
      let res = TILE_LEVELS[TILE_LEVELS.length - 1];
      for (const l of TILE_LEVELS) if (l >= need * 0.72) { res = l; break; }
      const m = TILE_PX / res, cs = Math.cos(camAngle), sn = Math.sin(camAngle);
      const cover = (cx, cy) => {      // tiles under the rotated screen
        const xs = [], ys = [];
        for (const [sx, sy] of [[-w / 2, -h * camScreenY], [w / 2, -h * camScreenY], [w / 2, h * (1 - camScreenY)], [-w / 2, h * (1 - camScreenY)]]) {
          const ux = sx / camZoom, uy = sy / camZoom;
          xs.push((cx + ux * cs - uy * sn) / PX_M); ys.push((cy + ux * sn + uy * cs) / PX_M);
        }
        const out = [], hw = w / 2 / camZoom / PX_M + m * 0.71, top = h * camScreenY / camZoom / PX_M + m * 0.71, bot = h * (1 - camScreenY) / camZoom / PX_M + m * 0.71;
        for (let ix = Math.floor(Math.min(...xs) / m); ix <= Math.floor(Math.max(...xs) / m); ix++) for (let iy = Math.floor(Math.min(...ys) / m); iy <= Math.floor(Math.max(...ys) / m); iy++) {
          const dx = (ix + 0.5) * m - cx / PX_M, dy = (iy + 0.5) * m - cy / PX_M, a = dx * cs + dy * sn, b = -dx * sn + dy * cs;
          if (Math.abs(a) < hw && b > -top && b < bot) out.push([ix, iy]);
        }
        return out;
      };
      const vis = cover(camX, camY), missing = vis.filter(([a, b]) => !tiles.has(res + '|' + a + '|' + b));
      const t0 = performance.now(), budget = 7;
      for (const [a, b] of missing) { if (performance.now() - t0 > budget) break; getTile(res, a, b, true); }
      if (vis.some(([a, b]) => !tiles.has(res + '|' + a + '|' + b))) ctx.drawImage(overview, -X, -Y, X * 2, Y * 2);
      const S = m * PX_M, e = S / TILE_PX;
      for (const [a, b] of vis) { const t = getTile(res, a, b, false); if (t) ctx.drawImage(t.c, a * S - e, b * S - e, S + 2 * e, S + 2 * e); }
      // Paint what the car is about to reach
      if (player && performance.now() - t0 < 3) {
        for (const la of [0.35, 0.8]) {
          for (const [a, b] of cover(camX + (player.vx || 0) * la, camY + (player.vy || 0) * la)) {
            if (performance.now() - t0 > 4.5) break;
            getTile(res, a, b, true);
          }
        }
      }
      const cap = w > 900 ? 220 : 110;
      if (tiles.size > cap) {
        const old = [...tiles.entries()].sort((p, q) => p[1].used - q[1].used);
        for (let i = 0; i < old.length - cap + 20; i++) { if (old[i][1].used === tileClock) break; old[i][1].c.width = 0; tiles.delete(old[i][0]); }
      }
    }

    const MAP_LABELS = [
      ['TURN 1', 640, 325], ['TURN 2', 700, -330], ['TURN 3', -690, -330], ['TURN 4', -640, 345], ['LAKE LLOYD', 0, -140], ['PIT ROAD', 30, 388],
      ['START / FINISH', 22, 520], ['BACKSTRETCH', 180, -335], ['BUS STOP', -190, -235], ['INTL HORSESHOE', 40, 152], ['WEST HORSESHOE', 590, -5], ['GARAGES', 60, 275],
    ];
    function drawMapLabels() {
      if (!mapViewMode || camZoom * PX_M > 1.6) return;
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const big = Math.min(1, camZoom * PX_M / 0.75), fs = Math.max(8, 12 * big) / camZoom;
      for (const [t, x, y] of DAY.labels || MAP_LABELS) {
        ctx.save(); ctx.translate(x * PX_M, y * PX_M); ctx.rotate(camAngle);
        ctx.font = `800 ${fs}px system-ui`; ctx.lineWidth = fs * 0.28; ctx.strokeStyle = 'rgba(8,12,20,0.85)'; ctx.strokeText(t, 0, 0); ctx.fillStyle = '#f8fafc'; ctx.fillText(t, 0, 0); ctx.restore();
      }
      ctx.restore();
    }

    