// =========================================================================
    // 8F. SHADING: sun shadows, contact shade and light direction, overhead and in the car
    // Overhead: the sun sits up and to the left of the map, shadows fall along SUN2. Painted once into the scenery tiles, so it costs nothing per frame.
    // In-car: real shadow maps that follow the player. Settings > Shadows picks High, Low or Off.
    // =========================================================================
    var SUN2 = { x: 0.62, y: 0.78 };          // var: the scenery painter may run before this line

    // ---- Overhead scenery (g is scaled to metres) ----
    /** Outline of a turned rectangle together with its shadow, s metres long */
    function shadowHull(x, y, l, w, deg, s) {
      const a = deg * Math.PI / 180, c = Math.cos(a), k = Math.sin(a), P = [];
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + u * l / 2 * c - v * w / 2 * k, Y = y + u * l / 2 * k + v * w / 2 * c; P.push([X, Y], [X + SUN2.x * s, Y + SUN2.y * s]); }
      P.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      const half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
      return half(P).concat(half(P.reverse()));
    }
    function shadeBuildingShadow(g, o, r) {
      const s = Math.min(13, o.h * 0.75), far = Math.max(o.l, o.w) / 2 + s + 3;
      if (o.x + far < r.x0 || o.x - far > r.x1 || o.y + far < r.y0 || o.y - far > r.y1) return;
      g.save(); g.lineJoin = 'round';
      for (const [k, al, lw] of [[1.0, 0.13, 1.1], [0.9, 0.15, 0]]) { g.beginPath(); pathOf(g, shadowHull(o.x, o.y, o.l, o.w, o.a, s * k), true); g.fillStyle = `rgba(6,10,20,${al})`; g.fill(); if (lw) { g.strokeStyle = 'rgba(6,10,20,0.07)'; g.lineWidth = lw; g.stroke(); } }
      g.beginPath(); pathOf(g, shadowHull(o.x, o.y, o.l, o.w, o.a, 0.01), true); g.strokeStyle = 'rgba(6,10,20,0.09)'; for (const w of [3.4, 1.8]) { g.lineWidth = w; g.stroke(); }   // shade where the walls meet the ground
      g.restore();
    }
    /** Light falling across a roof. Called in the roof's own frame, a = its turn in radians */
    function shadeRoof(g, L, W, a, flat) {
      const lx = -(SUN2.x * Math.cos(a) + SUN2.y * Math.sin(a)), ly = -(-SUN2.x * Math.sin(a) + SUN2.y * Math.cos(a)), R = Math.abs(lx) * L / 2 + Math.abs(ly) * W / 2;
      const q = g.createLinearGradient(lx * R, ly * R, -lx * R, -ly * R); q.addColorStop(0, 'rgba(255,250,235,0.16)'); q.addColorStop(0.45, 'rgba(255,250,235,0)'); q.addColorStop(1, 'rgba(10,18,38,0.24)');
      g.fillStyle = q; g.fillRect(-L / 2, -W / 2, L, W);
      const e = 0.7, bar = (side, lit) => { const t = flat ? 1.1 : 0.45, k = flat ? e : 0; g.fillStyle = lit; if (side === 'x-') g.fillRect(-L / 2 + k, -W / 2 + k, t, W - 2 * k); if (side === 'x+') g.fillRect(L / 2 - k - t, -W / 2 + k, t, W - 2 * k); if (side === 'y-') g.fillRect(-L / 2 + k, -W / 2 + k, L - 2 * k, t); if (side === 'y+') g.fillRect(-L / 2 + k, W / 2 - k - t, L - 2 * k, t); };
      // flat roofs: the raised rim on the sunny side shades the roof behind it. Others: bright edge, dark edge
      const sunX = lx > 0 ? 'x+' : 'x-', sunY = ly > 0 ? 'y+' : 'y-', offX = lx > 0 ? 'x-' : 'x+', offY = ly > 0 ? 'y-' : 'y+';
      if (flat) { if (Math.abs(lx) > 0.2) bar(sunX, 'rgba(10,18,38,0.20)'); if (Math.abs(ly) > 0.2) bar(sunY, 'rgba(10,18,38,0.20)'); }
      else { if (Math.abs(lx) > 0.2) { bar(sunX, 'rgba(255,255,255,0.35)'); bar(offX, 'rgba(10,18,38,0.28)'); } if (Math.abs(ly) > 0.2) { bar(sunY, 'rgba(255,255,255,0.35)'); bar(offY, 'rgba(10,18,38,0.28)'); } }
    }
    function shadeVehicleShadow(g, x, y, l, w, deg, type, fine) {
      const s = type === 3 ? 0.9 : 2.1; g.beginPath(); pathOf(g, shadowHull(x, y, l, w, deg, s), true);
      g.fillStyle = 'rgba(6,10,20,0.32)'; g.fill(); if (fine) { g.strokeStyle = 'rgba(6,10,20,0.12)'; g.lineWidth = 0.55; g.stroke(); }
    }
    function shadeVehicle(g, l, w, deg) {
      const a = deg * Math.PI / 180, lx = -(SUN2.x * Math.cos(a) + SUN2.y * Math.sin(a)), ly = -(-SUN2.x * Math.sin(a) + SUN2.y * Math.cos(a)), R = Math.abs(lx) * l / 2 + Math.abs(ly) * w / 2;
      const q = g.createLinearGradient(lx * R, ly * R, -lx * R, -ly * R); q.addColorStop(0, 'rgba(255,255,255,0.22)'); q.addColorStop(0.45, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(8,14,30,0.30)');
      g.fillStyle = q; g.beginPath(); g.roundRect(-l / 2, -w / 2, l, w, 0.3); g.fill();
    }
    /** Broad, soft light and dark areas so big lawns and lots are not one flat colour */
    let shadeBlobs = null;
    function shadeGround(g, r, alpha) {
      if (!shadeBlobs) shadeBlobs = ['8,20,10', '255,248,214'].map((c) => { const k = document.createElement('canvas'); k.width = k.height = 128; const q = k.getContext('2d'), z = q.createRadialGradient(64, 64, 0, 64, 64, 64); z.addColorStop(0, `rgba(${c},1)`); z.addColorStop(0.5, `rgba(${c},0.45)`); z.addColorStop(1, `rgba(${c},0)`); q.fillStyle = z; q.fillRect(0, 0, 128, 128); return k; });
      // painted small (4 m per pixel, on a fixed grid so neighbouring tiles match), then enlarged once
      const q = 4, x0 = (Math.floor(r.x0 / q) - 2) * q, y0 = (Math.floor(r.y0 / q) - 2) * q, w = Math.ceil((r.x1 - x0) / q) + 2, h = Math.ceil((r.y1 - y0) / q) + 2, key = [x0, y0, w, h].join();
      if (shadeGround.key !== key) {
        shadeGround.key = key; const c = shadeGround.cv = shadeGround.cv || document.createElement('canvas'); c.width = w; c.height = h; const m = c.getContext('2d'); m.setTransform(1 / q, 0, 0, 1 / q, -x0 / q, -y0 / q);
        const C = 64, X1 = x0 + w * q, Y1 = y0 + h * q, hash = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
        for (let i = Math.floor((x0 - 90) / C); i * C < X1 + 90; i++) for (let j = Math.floor((y0 - 90) / C); j * C < Y1 + 90; j++) {
          const x = (i + hash(i, j, 1)) * C, y = (j + hash(i, j, 2)) * C, R = 45 + hash(i, j, 3) * 45, d = hash(i, j, 4) < 0.55 ? 0 : 1;
          if (x + R < x0 || x - R > X1 || y + R < y0 || y - R > Y1) continue;
          m.globalAlpha = (d ? 0.6 : 1) * (0.5 + hash(i, j, 5) * 0.5); m.drawImage(shadeBlobs[d], x - R, y - R * 0.8, R * 2, R * 1.6);
        }
      }
      g.save(); g.globalAlpha = alpha; g.imageSmoothingQuality = 'low'; g.drawImage(shadeGround.cv, x0, y0, w * q, h * q); g.restore();
    }
    /** Banked turns: the side tilted to the sun is lighter, the side tilted away is darker */
    function shadeBanking(g, ids) {
      const n = DAY.oval.length, E = 0.72; let from = 0;
      const lit = (i) => {
        const b = DAY.oval[i][3] * Math.PI / 180, W = OV_WALL[i], Q = OV_YEL[i], d = Math.hypot(Q[0] - W[0], Q[1] - W[1]) || 1, f = -((Q[0] - W[0]) * SUN2.x + (Q[1] - W[1]) * SUN2.y) / d;
        return Math.round((Math.cos(b) + Math.sin(b) * f * Math.sqrt(1 - E * E) / E - 1) * 50) / 50;
      };
      const put = (a, b, v) => {
        if (!v) return; g.fillStyle = v > 0 ? `rgba(255,247,226,${Math.min(0.13, v * 0.26).toFixed(3)})` : `rgba(4,7,16,${Math.min(0.42, -v * 0.62).toFixed(3)})`;
        g.beginPath(); for (let k = a; k <= b; k++) g.lineTo(...OV_WALL[ids[k]]); for (let k = b; k >= a; k--) g.lineTo(...OV_YEL[ids[k]]); g.fill();
      };
      let v = lit(ids[0]);
      for (let k = 1; k < ids.length; k++) { const u = k === ids.length - 1 ? NaN : lit(ids[k]); if (u !== v) { put(from, k, v); from = k; v = u; } }
      // shade at the foot of the wall
      for (const [o, w, al] of [[0.4, 1.0, 0.20], [0.9, 2.2, 0.12], [1.6, 4.0, 0.07]]) {
        g.strokeStyle = `rgba(4,7,14,${al})`; g.lineWidth = w; g.beginPath();
        for (const i of ids) { const W = OV_WALL[i], Q = OV_YEL[i], d = Math.hypot(Q[0] - W[0], Q[1] - W[1]) || 1; g.lineTo(W[0] + (Q[0] - W[0]) / d * o, W[1] + (Q[1] - W[1]) / d * o); } g.stroke();
      }
    }
    /** Grandstand decks: band(d0, d1, i0, i1) traces a strip of the stand at these distances from the track */
    function shadeStand(g, band, c0, c1) {
      const ink = (al, ...b) => { band(...b); g.fillStyle = `rgba(8,14,30,${al})`; g.fill(); }, sun = (al, ...b) => { band(...b); g.fillStyle = `rgba(255,248,225,${al})`; g.fill(); };
      for (let k = 0; k < 5; k++) { ink(0.20 - k * 0.04, 9 + k * 3, 12 + k * 3); ink(0.22 - k * 0.045, 40 + k * 3.4, 43.4 + k * 3.4); }   // lowest rows are the darkest
      sun(0.10, 30, 34); sun(0.12, 63, 69); ink(0.16, 34.6, 39.8); ink(0.18, 36.6, 39.8); ink(0.24, 38.4, 39.8);                          // walkway tucked under the upper deck
      ink(0.16, 69, 70.6); for (let k = 0; k < 3; k++) ink(0.13, 40, 74.5, c1, c1 + 1 + k);                                                 // the tower shades the sections beside it
    }
    function shadePoconoStand(R, P, s0, s1) {
      const ink = (a) => `rgba(8,14,30,${a})`;
      for (let k = 0; k < 4; k++) { R(P.x0, P.lowY0 + k * 2.4, P.x1, P.lowY0 + (k + 1) * 2.4, ink(0.18 - k * 0.045)); R(P.x0, P.upY0 + k * 4, P.x1, P.upY0 + (k + 1) * 4, ink(0.22 - k * 0.055)); }
      R(P.x0, P.upY1 - 6, P.x1, P.upY1, 'rgba(255,248,225,0.12)'); R(P.x0, P.lowY1, P.x1, P.upY0, ink(0.28)); R(P.x0, P.upY1, P.x1, P.upY1 + 1.4, ink(0.16));
      for (const w of [3, 6, 9]) R(s1, P.suiteY0, Math.min(P.x1, s1 + w), P.backY, ink(0.12)); R(s0 + 0.9, P.suiteY1 - 5, s1 - 0.9, P.suiteY1 - 0.9, ink(0.10)); R(s0 + 0.9, P.suiteY0 + 0.9, s1 - 0.9, P.suiteY0 + 1.7, 'rgba(255,255,255,0.35)');
    }
    /** Trees are lit from the sun's side, so each turned copy is shaded after it is turned */
    const TREE_SPR = new Map();
    function litTree(palm, i) {
      const v = i % 12, k = (palm ? 'p' : 't') + v; let c = TREE_SPR.get(k); if (c) return c;
      const src = palm ? TRACK_ASSETS.sprites.palm : CANOPY[v % 6]; c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.translate(64, 64); g.rotate(v * 1.7); g.drawImage(src, -64, -64, 128, 128); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
      const q = g.createRadialGradient(64 - SUN2.x * 26, 64 - SUN2.y * 26, 4, 64 - SUN2.x * 14, 64 - SUN2.y * 14, 78); q.addColorStop(0, 'rgba(255,246,190,0.34)'); q.addColorStop(0.38, 'rgba(255,246,190,0.04)'); q.addColorStop(0.62, 'rgba(4,14,18,0.18)'); q.addColorStop(1, 'rgba(4,14,18,0.62)');
      g.fillStyle = q; g.fillRect(0, 0, 128, 128); TREE_SPR.set(k, c); return c;
    }
    function shadeTreeShadow(g, x, y, rad, h) {
      const s = Math.min(8, h * 0.42), a = Math.atan2(SUN2.y, SUN2.x);
      g.fillStyle = 'rgba(6,14,14,0.17)'; for (const k of [1, 0.62]) { g.beginPath(); g.ellipse(x + SUN2.x * s * k * 0.75, y + SUN2.y * s * k * 0.75, rad + s * k * 0.45, rad * 0.94, a, 0, 7); g.fill(); }
    }

    // ---- Smoke, dust and haze, overhead ----
    var SMOKE_RGB = { tire: [226, 230, 236], dust: [176, 152, 108], dark: [66, 67, 72], steam: [240, 244, 248] };
    const SMOKE_SPR = new Map();
    /** One lumpy puff, 128 px. dim = 0..1 darkens it for night, plain = white for the 3D view */
    function smokeSprite(kind, v, plain) {
      const dim = plain ? 0 : timeOfDay === 'night' ? 0.42 : timeOfDay === 'sunset' ? 0.12 : 0, key = kind + v + dim + !!plain; let c = SMOKE_SPR.get(key); if (c) return c;
      const rnd = makeRng(77 + v * 13), rgb = plain ? [255, 255, 255] : SMOKE_RGB[kind].map((x) => Math.round(x * (1 - dim))); c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      const blob = (x, y, r, a, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.55, `rgba(${col},${a * 0.5})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      for (let i = 0; i < 30; i++) { const a = rnd() * 6.283, d = rnd() * 44, r = (9 + rnd() * 15) * (1 - d / 90); blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * (0.75 + 0.1 * v), r, 0.26, rgb); }
      if (!plain) { g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 12; i++) { const a = rnd() * 6.283, d = 14 + rnd() * 30, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, lit = (x - 64) * SUN2.x + (y - 64) * SUN2.y < 0; blob(x, y, 20, lit ? 0.22 : 0.30, lit ? '255,255,255' : rgb.map((k) => k * 0.45 | 0)); } }
      SMOKE_SPR.set(key, c); return c;
    }
    function drawSmokeSprite(s) {
      const t = 1 - s.life / s.maxLife, a = 0.85 * Math.min(1, t * 9 + 0.25) * (1 - t) ** 1.3, r = s.radius * 1.75;
      ctx.save(); ctx.translate(s.x, s.y); ctx.globalAlpha = a * 0.20; ctx.fillStyle = '#05070c'; ctx.beginPath(); ctx.arc(SUN2.x * (5 + t * 26), SUN2.y * (5 + t * 26), s.radius * 0.95, 0, 7); ctx.fill();
      ctx.globalAlpha = a; ctx.rotate(s.spin * (0.3 + t * 0.5)); ctx.drawImage(smokeSprite(s.kind, s.v), -r, -r, r * 2, r * 2); ctx.restore();
    }
    // ---- Lights ----
    /** True where a lamp post can stand: r metres clear of water, buildings, parked vehicles and trees, and on grass unless paved is allowed */
    function lampSpot(x, y, r, paved) {
      const inRing = (X, Y, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > Y) !== (q[j][1] > Y) && X < (q[j][0] - q[i][0]) * (Y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
      const inBox = (cx, cy, l, w, deg) => { const a = deg * Math.PI / 180, dx = x - cx, dy = y - cy; return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) < l / 2 + r && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < w / 2 + r; };
      for (const [u, v] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { if (!paved && surfaceAt((x + u) * PX_M, (y + v) * PX_M) !== 2) return false; if (W_WATER.some((o) => inRing(x + u * 2, y + v * 2, o.pts))) return false; }
      if (W_BLD.some((o) => inBox(o.x, o.y, o.l, o.w, o.a))) return false;
      for (let i = 0; i < DAY.veh.length; i += 6) if (inBox(DAY.veh[i] / 10, DAY.veh[i + 1] / 10, DAY.veh[i + 2] / 10, DAY.veh[i + 3] / 10, DAY.veh[i + 4])) return false;
      if (!paved) for (let i = 0; i < DAY.trees.length; i += 4) if (Math.hypot(DAY.trees[i] / 10 - x, DAY.trees[i + 1] / 10 - y) < r + 1) return false;
      return true;
    }
    /** The lamps of the current track, one list for both views: an even row behind the outside wall and one behind the pits, nowhere else. The infield road has none (only the oval is lit, by request).
     *  The poles in the scene data (DAY.poles) are not used: they were guessed from the laser survey and many stood in the lake or on pavement. h = height in metres */
    const LAMPS = {};
    function buildLights() {
      if (LAMPS[DAY.id]) return LAMPS[DAY.id];
      const L = [], M = PX_M, add = (px, py, x, y, r, o) => L.push({ poleX: px * M, poleY: py * M, poolX: x * M, poolY: y * M, radius: r * M, ...o });
      const O = DAY.oval, n = O.length, at = [0]; for (let i = 0; i < n; i++) at.push(at[i] + Math.hypot(O[(i + 1) % n][0] - O[i][0], O[(i + 1) % n][1] - O[i][1]));
      const N = Math.round(at[n] / 44); let i = 0;
      for (let k = 0; k < N; k++) { // outside wall, one every 44 m
        while (at[i + 1] < k * at[n] / N) i++; const p = O[i], q = O[(i + 1) % n], d = at[i + 1] - at[i] || 1, nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d, e = p[2] / 2 + 3.6; add(p[0] + nx * e, p[1] + ny * e, p[0], p[1], 42, { h: 19, outer: true });
      }
      for (let x = PIT.x0 + 1; x <= PIT.x1 + 8; x += 23) for (const o of [0, 3, -3, 6, -6]) if (lampSpot(x + o, PIT.boxY0 - 9, 0.6, true)) { add(x + o, PIT.boxY0 - 9, x + o, PIT.boxY0 + 7, 28, { isPit: true, h: 10 }); break; }
      return LAMPS[DAY.id] = L;
    }
    /** 3D posts for the same list. at = lamp heads for the glow */
    function lampPosts(pole, at, steel) {
      for (const t of buildLights()) {
        const x = t.poleX / PX_M, z = t.poleY / PX_M, h0 = groundHeight(x, z), H = (t.outer ? groundHeight(t.poolX / PX_M, t.poolY / PX_M) * 2 - h0 : 0) + t.h, an = Math.atan2(t.poolY - t.poleY, t.poolX - t.poleX), w = t.outer ? 0.4 : 0.26;
        pole.box(x, h0 - 1, z, w, H + 1, w, an, steel); pole.box(x, h0 + H, z, 0.45, t.outer ? 2.2 : 0.8, t.outer ? 4.4 : 1.8, an, hexLin('#c9d0d8')); at.push(x + Math.cos(an) * 0.9, h0 + H + (t.outer ? 1.1 : 0.4), z + Math.sin(an) * 0.9);
      }
    }
    /** Light on the ground: brightest at the lamp, reaching further on the side it points to. g is in units of 1 / k world pixels */
    function lightPool(g, t, k, rgb, a) {
      const x = (t.poleX + (t.poolX - t.poleX) * 0.6) / k, y = (t.poleY + (t.poolY - t.poleY) * 0.6) / k, r = t.radius / k, q = g.createRadialGradient(t.poleX / k, t.poleY / k, 0, x, y, r);
      for (const [s, v] of [[0, 1], [0.2, 0.92], [0.45, 0.72], [0.72, 0.32], [1, 0]]) q.addColorStop(s, `rgba(${rgb},${(v * a).toFixed(3)})`);
      g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    /** The lamps themselves, seen from above: a small bright core and soft haze that stays centred on the lamp. 'screen' cannot burn out to white the way adding does */
    let hazeSpr = null, lampSpr = null;
    function drawLamps(cull) {
      if (!hazeSpr) {
        const make = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d')); return c; }, rad = (g, x, y, r, st) => { const q = g.createRadialGradient(x, y, 0, x, y, r); st.forEach(([s, c]) => q.addColorStop(s, c)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
        lampSpr = make(128, (g) => rad(g, 64, 64, 64, [[0, 'rgba(255,253,240,1)'], [0.09, 'rgba(255,251,234,0.95)'], [0.2, 'rgba(255,247,222,0.42)'], [0.5, 'rgba(240,240,232,0.12)'], [1, 'rgba(230,236,245,0)']]));
        hazeSpr = make(256, (g) => { const rnd = makeRng(501); rad(g, 128, 128, 126, [[0, 'rgba(206,220,244,0.55)'], [0.35, 'rgba(206,220,244,0.24)'], [1, 'rgba(206,220,244,0)']]); for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, d = 20 + rnd() * 62; rad(g, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 18 + rnd() * 24, [[0, 'rgba(206,220,244,0.05)'], [1, 'rgba(206,220,244,0)']]); } });
      }
      const t = performance.now() / 1000, night = timeOfDay === 'night', near = stadiumLights.filter((l) => Math.hypot(l.poleX - camX, l.poleY - camY) < cull);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      near.forEach((l, i) => {
        const crowd = near.reduce((n, o) => n + (Math.hypot(o.poleX - l.poleX, o.poleY - l.poleY) < 22 * PX_M ? 1 : 0), 0), R = l.isPit ? 230 : 400;   // lamps close together share the haze
        ctx.save(); ctx.translate(l.poleX, l.poleY); ctx.save(); ctx.rotate(i * 2.1 + t * 0.03); ctx.globalAlpha = (night ? 0.42 : 0.14) * (0.9 + 0.1 * Math.sin(t * 0.4 + i * 1.3)) / Math.sqrt(crowd); ctx.drawImage(hazeSpr, -R, -R, R * 2, R * 2); ctx.restore();
        const r = l.isPit ? 46 : 74; ctx.globalAlpha = night ? 1 : 0.6; ctx.drawImage(lampSpr, -r, -r, r * 2, r * 2); ctx.restore();
      });
      ctx.restore();
    }

    // ---- Overhead race cars (world pixels, already turned to the car's heading) ----
    /** Car up on the jack: the raised side comes toward the camera. side +1 = right side up, -1 = left side up */
    function drawJackedCar(spr, W, H, lift, side) {
      const N = 18, sw = spr.width / N, piv = -side * 21;
      for (let i = 0; i < N; i++) { const x0 = -W / 2 + W * i / N, up = Math.max(0, Math.min(1, ((x0 + W / N / 2) * side + 21) / 42)) * lift, X = (x) => piv + (x - piv) * (1 + 0.07 * lift), h = H * (1 + 0.075 * up); ctx.drawImage(spr, i * sw, 0, sw, spr.height, X(x0) - 0.15, -h / 2, X(x0 + W / N) - X(x0) + 0.3, h); }
      const q = ctx.createLinearGradient(-21 * side, 0, 22 * side, 0); q.addColorStop(0, `rgba(4,8,20,${0.34 * lift})`); q.addColorStop(0.5, 'rgba(4,8,20,0)'); q.addColorStop(1, `rgba(255,252,240,${0.26 * lift})`); ctx.fillStyle = q; ctx.fill(carShadow(player.make));
    }
    const _jm = {};
    /** 3D: tips the car over the wheels that stay on the ground, about 18 cm up on the jacked side */
    function jackTilt(M) {
      if (carJackLift < 0.003) return; const T = THREE, m = _jm.a = _jm.a || new T.Matrix4(), r = _jm.b = _jm.b || new T.Matrix4(), a = 0.105 * carJackLift * carJackSide, x = -carJackSide * 0.86;
      r.makeRotationZ(a); m.makeTranslation(x, 0, 0).multiply(r); r.makeTranslation(-x, 0, 0); M.multiply(m.multiply(r));
    }
    function shadeCarGround(car, lift, liftScale) {
      const h = car.heading + car.slipAngle * 0.32, len = (timeOfDay === 'sunset' ? 17 : timeOfDay === 'night' ? 5 : 9) + lift * 1.4, c = Math.cos(h), s = Math.sin(h), x = SUN2.x * c + SUN2.y * s, y = -SUN2.x * s + SUN2.y * c, p = carShadow(car.make), n = timeOfDay === 'night';
      if (lift) { ctx.fillStyle = `rgba(3,6,14,${0.05 * lift})`; for (const k of [4, 8, 11]) { ctx.save(); ctx.translate(carJackSide * k * lift / 5, 0); ctx.fill(p); ctx.restore(); } }
      for (const [k, al, z] of [[1, 0.17, 1.0], [0.66, 0.17, 1.0], [0.2, n ? 0.34 : 0.24, 1.07]]) { ctx.save(); ctx.translate(x * len * k, y * len * k); ctx.scale(liftScale * z, liftScale * (1 + (z - 1) * 0.5)); ctx.fillStyle = `rgba(3,6,14,${al})`; ctx.fill(p); ctx.restore(); }
    }
    function shadeCarBody(car, liftScale) {
      const h = car.heading + car.slipAngle * 0.32, c = Math.cos(h), s = Math.sin(h), x = -(SUN2.x * c + SUN2.y * s), y = -(-SUN2.x * s + SUN2.y * c), R = Math.abs(x) * 21 + Math.abs(y) * Math.min(46, OBB_HALF_L), k = timeOfDay === 'night' ? 0.6 : 1;
      const q = ctx.createLinearGradient(x * R, y * R, -x * R, -y * R); q.addColorStop(0, `rgba(255,252,240,${0.24 * k})`); q.addColorStop(0.42, 'rgba(255,252,240,0)'); q.addColorStop(0.58, 'rgba(6,10,26,0)'); q.addColorStop(1, `rgba(6,10,26,${0.40 * k})`);
      ctx.save(); ctx.scale(liftScale, liftScale); ctx.fillStyle = q; ctx.fill(carShadow(car.make)); ctx.restore();
    }

    // ---- In-car view ----
    var SHADE = { half: 90, ahead: 60, size: { high: 2048, low: 1024 } };      // metres the sun shadows reach from their centre, how far ahead of the car that centre is
    const shadeLevel = () => (settings.shade === 'high' && C3.autoLow ? 'low' : settings.shade);
    const shadeU = () => C3.shadeU = C3.shadeU || { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, refl: { value: 1 }, map: { value: null }, ext: { value: new THREE.Vector2(1, 1) }, night: { value: 0 }, mist: { value: new THREE.Color() }, mistK: { value: 0 }, time: { value: 0 } };

    /** Adds shading to a material. foot: [height, darkness] shades the bottom of things. leaf: tree cards. paint: sky reflected in car paint */
    function shadeMat(mat, o = {}) {
      if (o.cabin) { // dash and doors: darker toward the floor
        mat.onBeforeCompile = (sh) => {
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vShY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShY = position.y;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShY;').replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.62, 1.0, smoothstep(0.35, 0.92, vShY));\n#include <opaque_fragment>');
        };
        mat.customProgramCacheKey = () => 'shadeCabin'; return mat;
      }
      const was = mat.onBeforeCompile, id = 'shade' + was.toString().length + (mat.shadeKey || '') + JSON.stringify(o);
      mat.onBeforeCompile = (sh, gl) => {
        was.call(mat, sh, gl);
        // shadows fade out at the edge of the shadow map instead of ending in a line
        sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          float softShadow(sampler2D m, vec2 s, float i, float b, float r, vec4 c) { vec2 d = abs(c.xy / c.w - 0.5) * 2.0; return mix(getShadow(m, s, i, b, r, c), 1.0, smoothstep(0.78, 0.98, max(d.x, d.y))); }
          #define getShadow softShadow
          #endif`);
        const u = shadeU(); Object.assign(sh.uniforms, { shTop: u.top, shHor: u.hor, shRefl: u.refl, shMap: u.map, shExt: u.ext, shNight: u.night, shMist: u.mist, shMistK: u.mistK });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vShY; varying vec3 vShW;').replace('#include <begin_vertex>', `#include <begin_vertex>
          vShY = position.y; vec4 shw = vec4(position, 1.0);
          #ifdef USE_INSTANCING
          shw = instanceMatrix * shw;
          #endif
          vShW = (modelMatrix * shw).xyz;`);
        // floodlights: brightness from the pools of light painted by paintLightMap(), full strength at night only
        let f = 'float shL = texture2D(shMap, vec2(vShW.x / shExt.x * 0.5 + 0.5, 0.5 - vShW.z / shExt.y * 0.5)).r;\n';
        if (o.foot) f += `outgoingLight *= mix(${(1 - o.foot[1]).toFixed(2)}, 1.0, smoothstep(${(o.foot[2] || 0).toFixed(2)}, ${o.foot[0].toFixed(2)}, vShY));\n`;
        if (o.leaf) f += 'outgoingLight *= mix(0.42, 1.18, smoothstep(0.12, 0.92, vShY));\n';
        if (o.paint) f += `vec3 shN = normalize(normal), shV = normalize(vViewPosition), shR = inverseTransformDirection(reflect(-shV, shN), viewMatrix);
              float shF = 0.02 + 0.26 * pow(1.0 - clamp(dot(shN, shV), 0.0, 1.0), 5.0);
              vec3 shE = mix(shHor * 0.22, mix(shHor, shTop, pow(clamp(shR.y, 0.0, 1.0), 0.55)), smoothstep(-0.05, 0.05, shR.y));
              outgoingLight = mix(outgoingLight, shE, shF * shRefl);\n`;
        f += 'outgoingLight *= mix(1.0, 0.26 + 1.0 * shL, shNight);\n';
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShY; varying vec3 vShW; uniform vec3 shTop, shHor, shMist; uniform float shRefl, shNight, shMistK; uniform vec2 shExt; uniform sampler2D shMap;')
          .replace('#include <opaque_fragment>', f + '#include <opaque_fragment>')
          // thin ground mist: thicker with distance, thinner with height, brighter where the lights hit it
          .replace('#include <fog_fragment>', `#include <fog_fragment>
          float shM = shMistK * (1.0 - exp(-distance(cameraPosition, vShW) * 0.0042)) * exp(-max(vShW.y, 0.0) / 15.0);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, shMist * mix(1.0, 0.30 + 1.0 * shL, shNight), shM);`);
      };
      mat.customProgramCacheKey = () => id; return mat;
    }

    /** Called once for each track's 3D scenery */
    function shadeWorld3D(world) {
      const T = THREE;
      for (const m of world.children) {
        if (!m.isMesh || !m.material.isMeshLambertMaterial) continue;
        const ground = m.renderOrder < 0, net = m.renderOrder === 5;
        m.receiveShadow = !net; m.castShadow = !ground && !net && !m.userData.noCast;
        if (m.castShadow) m.material.shadowSide = T.DoubleSide;
        shadeMat(m.material, m.material.alphaTest ? { leaf: 1 } : m.userData.foot ? { foot: m.userData.foot } : m.isInstancedMesh ? { foot: [1.0, 0.45] } : {});
      }
      // soft dark patch under every parked vehicle, tree and building, at any distance
      const tex = (round) => canvasTex(64, 64, (g) => { if (round) { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(4,8,10,0.62)'); q.addColorStop(0.5, 'rgba(4,8,10,0.34)'); q.addColorStop(1, 'rgba(4,8,10,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } else { g.filter = 'blur(5px)'; g.fillStyle = 'rgba(4,8,14,0.66)'; g.fillRect(11, 11, 42, 42); } }, false);
      const list = [[], []], M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), D = DAY;
      for (let i = 0; i < D.veh.length; i += 6) list[0].push([D.veh[i] / 10, D.veh[i + 1] / 10, D.veh[i + 2] / 10 * 1.5, D.veh[i + 3] / 10 * 1.6, D.veh[i + 4]]);
      for (const o of W_BLD) if (o.st !== 4) list[0].push([o.x, o.y, o.l * 1.12 + 3, o.w * 1.12 + 3, o.a]);
      for (let i = 0; i < D.trees.length; i += 4) { const x = D.trees[i] / 10, y = D.trees[i + 1] / 10, r = D.trees[i + 2] / 10; if (groundHeight(x, y) < 0.05) list[1].push([x, y, r * 2.6, r * 2.6, 0]); }
      list.forEach((L, k) => {
        if (!L.length) return; const mk = new MeshMaker(); mk.quad([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5], [1, 1, 1], null, [0, 1, 0]);
        const mat = new T.MeshBasicMaterial({ map: tex(k), depthTest: false, depthWrite: false, blending: 5, blendSrc: 204, blendDst: 205, blendSrcAlpha: 201, blendDstAlpha: 205 }), im = new T.InstancedMesh(mk.geo(), mat, L.length);
        L.forEach(([x, y, l, w, a], j) => { Q.setFromAxisAngle(UP, -a * Math.PI / 180); im.setMatrixAt(j, M.compose(new T.Vector3(x, 0, y), Q, new T.Vector3(l, 1, w))); });
        im.frustumCulled = false; im.renderOrder = -50; world.add(im);
      });
    }

    /** Pools of floodlight on the ground, seen from above, one texel is about 3 m */
    function paintLightMap() {
      const u = shadeU(), W = 1024, H = 512, c = C3.lightCv = C3.lightCv || document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.setTransform(W / 2 / DAY.hx, 0, 0, H / 2 / DAY.hy, W / 2, H / 2); g.lineJoin = 'round';
      for (const [w, a] of [[230, 0.07], [150, 0.10], [80, 0.14], [30, 0.12]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); pathOf(g, DAY.oval, true); g.stroke(); }   // spill over the stands and the infield edge
      g.globalCompositeOperation = 'screen'; for (const t of stadiumLights) lightPool(g, t, PX_M, '255,255,255', t.isPit ? 0.6 : 0.8);
      if (u.map.value) u.map.value.dispose(); const t = u.map.value = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = 1001; u.ext.value.set(DAY.hx, DAY.hy);
    }
    /** Night lights in the 3D view: a soft halo on every lamp and a faint beam down to the track. */
    function buildNightLights() {
      // blending 5 with 209 / 201 is 'screen': lamps in a long row stay lamps and do not add up to a white streak
      const T = THREE, G = C3.nightLights = new T.Group(), old = C3.lamps.geometry.attributes.position, heads = [];
      buildLights().forEach((t, i) => { const px = t.poolX / PX_M, pz = t.poolY / PX_M; heads.push([old.getX(i), old.getY(i), old.getZ(i), t.outer ? DAY.oval[ovalFrameAt(px, pz).i] : [px, pz, 0, 0]]); });
      C3.heads = heads; const at = (g, k, a, w) => g.setAttribute(k, new T.Float32BufferAttribute(a, w));
      { const g = new T.BufferGeometry(); at(g, 'position', heads.flatMap((h) => h.slice(0, 3)), 3);
        const soft = canvasTex(128, 128, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,252,240,0.85)'); q.addColorStop(0.07, 'rgba(255,248,228,0.42)'); q.addColorStop(0.25, 'rgba(214,226,250,0.15)'); q.addColorStop(0.6, 'rgba(190,210,245,0.045)'); q.addColorStop(1, 'rgba(180,200,240,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }, false);
        C3.halo = new T.Points(g, new T.PointsMaterial({ size: 62, map: soft, transparent: true, depthWrite: false, blending: 5, blendSrc: 209, blendDst: 201, blendSrcAlpha: 200, blendDstAlpha: 201, fog: false })); C3.halo.frustumCulled = false; C3.halo.renderOrder = 6; G.add(C3.halo); }
      { const a = [], b = [], c = [], ix = []; heads.filter((h) => h[3]).forEach((h) => { const o = h[3], k = a.length / 3; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { a.push(h[0], h[1], h[2]); b.push(o[0], o[2] / 2 * Math.tan(o[3] * Math.PI / 180), o[1]); c.push(s, t); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); });
        const g = new T.BufferGeometry(); at(g, 'position', a, 3); at(g, 'to', b, 3); at(g, 'corner', c, 2); g.setIndex(ix); const u = shadeU();
        C3.beams = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: 5, blendSrc: 209, blendDst: 201, blendSrcAlpha: 200, blendDstAlpha: 201, uniforms: { time: u.time, k: C3.beamK = { value: 1 } },
          vertexShader: `attribute vec3 to; attribute vec2 corner; varying vec2 q; varying float vD; varying vec3 vP;
            void main() { vec3 p = mix(position, to, corner.y), ax = normalize(to - position), side = normalize(cross(ax, p - cameraPosition)); p += side * corner.x * mix(1.6, 13.0, corner.y); q = corner; vP = p; vD = distance(p, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
          fragmentShader: `uniform float time, k; varying vec2 q; varying float vD; varying vec3 vP;
            void main() { float e = 1.0 - q.x * q.x; float drift = 0.78 + 0.22 * sin(vP.x * 0.11 + time * 0.35) * sin(vP.y * 0.23 - time * 0.22 + vP.z * 0.09); float a = e * e * pow(1.0 - q.y, 1.35) * drift * smoothstep(8.0, 45.0, vD) * exp(-vD / 420.0) * 0.95 * k; gl_FragColor = vec4(vec3(0.86, 0.92, 1.0) * a * a * 0.8, 1.0); }` }));
        C3.beams.frustumCulled = false; C3.beams.renderOrder = 6; G.add(C3.beams); }
      C3.world.add(G);
    }
    /** Smoke in the 3D view: lumpy puffs that grow, turn and thin out */
    function buildSmoke3D(n) {
      const T = THREE, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('puff', new T.Float32BufferAttribute(new Float32Array(n * 2), 2));
      const u = { map: { value: canvasTex(128, 128, (c) => c.drawImage(smokeSprite('tire', 0, true), 0, 0), false) }, px: { value: 500 } };
      const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
        vertexShader: 'attribute vec4 color; attribute vec2 puff; varying vec4 c; varying float r; uniform float px; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); c = color; r = puff.y; c.a *= smoothstep(0.8, 3.5, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = min(700.0, puff.x * px / max(0.5, -v.z)); }',
        fragmentShader: 'uniform sampler2D map; varying vec4 c; varying float r; void main() { vec2 p = gl_PointCoord - 0.5; p = mat2(cos(r), -sin(r), sin(r), cos(r)) * p; if (dot(p, p) > 0.25) discard; vec4 t = texture2D(map, p + 0.5); float lit = 0.80 + 0.28 * (0.5 - gl_PointCoord.y); gl_FragColor = vec4(c.rgb * lit, c.a * t.a); }' }));
      m.onBeforeRender = (gl, s, cam) => { const rt = gl.getRenderTarget(); u.px.value = (rt ? rt.height : gl.domElement.height) * 0.5 * cam.projectionMatrix.elements[5]; m.material.uniformsNeedUpdate = true; };
      m.frustumCulled = false; m.renderOrder = 7; C3.scene.add(m); return m;
    }
    function putSmoke3D(q, i, p, k) {
      const x = q.x / PX_M, y = q.y / PX_M, t = 1 - q.life / q.maxLife, z = C3.smoke.geometry.attributes.puff, c = SMOKE_RGB[q.kind] || SMOKE_RGB.tire, l = timeOfDay === 'night' ? 0.34 + 0.5 * C3.pool : timeOfDay === 'sunset' ? 0.86 : 1;
      p.setXYZ(i, x, groundHeight(x, y) + 0.35 + t * 2.4, y); k.setXYZW(i, c[0] / 255 * l, c[1] / 255 * l, c[2] / 255 * l * (timeOfDay === 'sunset' ? 0.86 : 1), 0.42 * Math.min(1, t * 9 + 0.25) * (1 - t) ** 1.3); z.setXY(i, q.radius / PX_M * 2.9, q.spin * (1 + t)); z.needsUpdate = true;
    }

    /** Called once, when the 3D view is first built */
    function shadeSetup() {
      const T = THREE, gl = C3.gl; gl.shadowMap.enabled = true; gl.shadowMap.type = 2 /* soft edges */; gl.shadowMap.autoUpdate = false;
      C3.scene.add(C3.sun.target); Object.assign(C3.sun.shadow.camera, { near: 1, far: 1100 }); C3.sun.shadow.normalBias = 0.05; C3.sun.shadow.bias = -0.00006;
      const h = SHADE.half; Object.assign(C3.sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h });
      shadeMat(C3.trim.material, { foot: [0.55, 0.35] }); C3.trim.castShadow = C3.trim.receiveShadow = true;
      // cockpit: the roof, cage and window net throw shadows that slide over the dash as the car turns
      const b = C3.inSun.shadow; Object.assign(b.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 8 }); b.mapSize.set(1024, 1024); b.normalBias = 0.006; b.bias = -0.0006; b.intensity = 0.8;
      C3.inRoot.traverse((o) => { if (!o.isMesh || !o.material.isMeshLambertMaterial) return; o.castShadow = o.receiveShadow = true; o.material.shadowSide = T.DoubleSide; if (o.material.vertexColors && !o.material.shadeKey) { o.material.shadeKey = 'in'; shadeMat(o.material, { cabin: 1 }); } });
      for (const g of C3.crew) g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; shadeMat(o.material); } });
      C3.shadeOn = null;
    }
    function shadeCar3D(m, me) { shadeMat(m.material, { paint: 1, foot: [0.62, 0.5, 0.08] }); m.castShadow = m.receiveShadow = true; m.material.shadowSide = me ? THREE.DoubleSide : null; return m; }
    function shadeTod(k) { const u = shadeU(); u.top.value.set(k.top); u.hor.value.set(k.hor); u.refl.value = timeOfDay === 'night' ? 0.8 : 0.9; u.night.value = timeOfDay === 'night' ? 1 : 0; u.mist.value.set(timeOfDay === 'night' ? '#93a3bd' : timeOfDay === 'sunset' ? '#f0b98c' : '#d3e0ec').convertLinearToSRGB(); u.mistK.value = timeOfDay === 'night' ? 0.60 : timeOfDay === 'sunset' ? 0.42 : 0.16; C3.sun.shadow.intensity = timeOfDay === 'night' ? 0.72 : timeOfDay === 'sunset' ? 0.8 : 0.92; }
    /** Every frame, before drawing: apply the setting and move the sun's shadow box along with the car */
    function shadeFrame(P) {
      const T = THREE, lv = shadeLevel(), S = C3.sun;
      if (C3.shadeOn !== lv) {
        C3.shadeOn = lv; S.castShadow = lv !== 'off'; C3.inSun.castShadow = lv === 'high';
        const n = SHADE.size[lv] || 512; if (S.shadow.mapSize.x !== n) { S.shadow.mapSize.set(n, n); if (S.shadow.map) { S.shadow.map.dispose(); S.shadow.map = null; } }
      }
      if (C3.lightFor !== stadiumLights || !C3.nightLights || C3.nightLights.parent !== C3.world) { C3.lightFor = stadiumLights; if (!C3.nightLights || C3.nightLights.parent !== C3.world) buildNightLights(); paintLightMap(); }
      const night = timeOfDay === 'night'; C3.nightLights.visible = timeOfDay !== 'day'; C3.poleMesh.visible = timeOfDay !== 'day' || DAY.id !== 'pocono';   // Pocono has no track lights, so its towers are only there when they are lit
      C3.beams.visible = lv !== 'off'; C3.beamK.value = night ? 1 : 0.35; C3.halo.material.color.setScalar(night ? 0.8 : 0.3); shadeU().time.value = C3.t;
      { // floodlights pass over the driver one after another, and their shadows sweep across the cabin
        const x = player.x / PX_M, y = player.y / PX_M, h0 = P.elements[13] + 1, D = C3.lampDir = C3.lampDir || new T.Vector3(); D.set(0, 0.0004, 0); let pool = 0;
        for (const h of C3.heads) { const dx = h[0] - x, dz = h[2] - y, q = dx * dx + dz * dz; if (q > 14400) continue; const dy = h[1] - h0, w = 1 / (q + 260) ** 1.5; D.x += dx * w; D.y += dy * w; D.z += dz * w; pool += 1100 / (q + 700); }
        C3.pool = Math.min(1, pool);
        if (night) { D.normalize(); if (D.y < 0.35) D.y = 0.35; C3.inSun.position.copy(D.normalize()).applyQuaternion(C3.q); C3.inSun.intensity = 0.4 + 3.2 * C3.pool; }
      }
      const d = C3.sunDir, X = C3.shX = C3.shX || new T.Vector3(), Y = C3.shY = C3.shY || new T.Vector3(), t = S.target.position, px = SHADE.half * 2 / S.shadow.mapSize.x;
      const at = C3.shadeAt || player, ahead = C3.shadeAt ? 0 : SHADE.ahead;      // the pit chief looks from the booth, not from the car
      t.set(at.x / PX_M + Math.sin(at.heading) * ahead, P.elements[13], at.y / PX_M - Math.cos(at.heading) * ahead);
      X.set(0, 1, 0).cross(d).normalize(); Y.crossVectors(d, X);                       // step by whole shadow pixels, so edges do not crawl
      t.addScaledVector(X, Math.round(t.dot(X) / px) * px - t.dot(X)); t.addScaledVector(Y, Math.round(t.dot(Y) / px) * px - t.dot(Y));
      S.position.copy(t).addScaledVector(d, 500); C3.inSun.position.multiplyScalar(4); C3.gl.shadowMap.needsUpdate = lv !== 'off';
    }

    