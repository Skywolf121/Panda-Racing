/**
 * engine/StockCarKit.js
 * Shared parts for the older stock cars (Gen4Cars.js, Classic70sCars.js): cabin outlines, paint patterns,
 * the printed wrap for the 3D car, wheels, bumpers and round gauges.
 *
 * A series joins with `SERIES_CONFIG.<id>.body3d = SPEC`. Cockpit3D.js reads from the spec:
 *   halfL, artPx, texH, loft / lofts[make], noseUV   shape of the body shell
 *   aero(kit)      extra pieces of one body (spoiler, bumpers), painted from the wrap
 *   trim()         wheels and other parts that every car of the series shares
 *   skin(car, art) the wrap texture            dash(g, W, H, mph, rpm, gear)   the instruments
 *   gearbox        speeds and revs for the dash    cabin(M), wheel(M)          optional own interior
 */

    const KIT_CHROME = '#d5dbe3', KIT_LENS = '#93a0ae';
    const r2 = (v) => Math.round(v * 100) / 100;

    /**
     * Windshield, roof and rear glass as the path strings drawCarArt() and carBodyGeo() read. All in car units.
     * b windshield base, r roof front, e roof rear, k rear glass base; w* half widths at windshield base, roof front, roof rear, glass base
     */
    function cabinPaths({ b, r, e, k, ws, wr, we, wk }) {
      return {
        shield: `M0,${r2(b)} C${r2(ws * 0.42)},${r2(b + 0.2)} ${r2(ws * 0.77)},${r2(b + 2.4)} ${ws},${r2(b + 6)} L${wr},${r2(r + 1.8)} C${r2(wr * 0.66)},${r2(r + 0.4)} ${r2(wr * 0.31)},${r2(r)} 0,${r2(r)} Z`,
        roofPath: `M0,${r2(r)} C${r2(wr * 0.31)},${r2(r)} ${r2(wr * 0.66)},${r2(r + 0.4)} ${wr},${r2(r + 1.8)} L${we},${r2(e - 1.6)} C${r2(we * 0.72)},${r2(e - 0.4)} ${r2(we * 0.32)},${r2(e)} 0,${r2(e)} Z`,
        back: `M0,${r2(e)} C${r2(we * 0.32)},${r2(e)} ${r2(we * 0.72)},${r2(e - 0.4)} ${we},${r2(e - 1.6)} L${wk},${r2(k - 2.6)} C${r2(wk * 0.7)},${r2(k - 0.6)} ${r2(wk * 0.33)},${r2(k)} 0,${r2(k)} Z`,
      };
    }

    /** Mesh of the window net, inside the window outline d, driver's side only. y0..y1 along the car */
    function windowNet(g, d, y0, y1) {
      const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix([-1, 0, 0, 1, 0, 0])); g.save(); g.clip(p); g.beginPath(); g.rect(-19, y0, 6, y1 - y0); g.clip(); g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 0.45; g.beginPath();
      for (let y = y0 + 1; y < y1; y += 1.7) { g.moveTo(-18, y); g.lineTo(-13.8, y); } for (let x = -17.2; x < -13.8; x += 1.4) { g.moveTo(x, y0); g.lineTo(x, y1); }
      g.stroke(); g.restore();
    }
    function hoodPins(g, list) { for (const [x, y] of list) both(g, () => { g.fillStyle = KIT_CHROME; g.strokeStyle = INK; g.lineWidth = 0.3; g.beginPath(); g.arc(x, y, 0.62, 0, 7); g.fill(); g.stroke(); }); }

    // ---- Paint patterns ------------------------------------------------------------------------
    // top(poly, lv): right half seen from above, nose at y = -50, mirrored. side(poly, lv): 1024 x 256, nose at the left.
    const KIT_PAINTS = {
      // 1990s: one big curve that dips behind the front wheel and sweeps up over the tail
      swoosh: {
        top(p, lv) { p(lv.accent, 'M24,-50 L9,-50 C16,-40 16.4,-28 17.6,-14 C18.6,0 14,18 9.6,50 L24,50 Z'); p(lv.secondary, 'M24,-50 L11,-50 C17.6,-40 17.8,-28 18.8,-14 C19.6,2 15.6,20 11.6,50 L24,50 Z'); },
        side(p, lv) { p(lv.accent, 'M0,96 C160,120 300,250 520,206 C720,164 820,40 1024,8 L1024,256 L0,256 Z'); p(lv.secondary, 'M0,118 C160,142 300,268 530,224 C730,184 830,62 1024,30 L1024,256 L0,256 Z'); },
      },
      // 1990s: torn edge across the hood and doors, as if the front half was dipped in paint
      splash: {
        nose: 'secondary',
        top(p, lv) { p(lv.accent, 'M0,-50 L24,-50 L24,-8 L20.6,-16 L18.4,-7 L15.6,-19 L12.4,-10 L9,-23 L5.4,-15 L2.6,-24 L0,-18 Z'); p(lv.secondary, 'M0,-50 L24,-50 L24,-12 L20.6,-20 L18.4,-11 L15.6,-23 L12.4,-14 L9,-27 L5.4,-19 L2.6,-28 L0,-22 Z'); },
        side(p, lv) { p(lv.accent, 'M0,0 L560,0 L512,38 L590,70 L486,104 L566,146 L440,170 L500,214 L392,256 L0,256 Z'); p(lv.secondary, 'M0,0 L526,0 L480,38 L556,70 L452,104 L532,146 L406,170 L466,214 L358,256 L0,256 Z'); },
      },
      // 1990s: rows of shrinking squares that break up the second colour
      checks: {
        top(p, lv) { p(lv.secondary, 'M0,24 L24,16 L24,50 L0,50 Z'); for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) if ((i + r) % 2 === 0) { const s = 2.8 - r * 0.7, x = i * 3, y = 20.6 - r * 3.3 - i * 1.0; p(r === 1 ? lv.accent : lv.secondary, `M${x},${y} L${x + s},${y - s * 0.33} L${x + s},${y + s * 0.67} L${x},${y + s} Z`); } },
        side(p, lv) { p(lv.secondary, 'M660,256 L760,0 L1024,0 L1024,256 Z'); for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) if ((i + r) % 2 === 0) { const s = 34 - r * 9, x = 728 - i * 14.4 - r * 38 - s, y = i * 37; p(r === 1 ? lv.accent : lv.secondary, `M${x},${y} L${x + s},${y} L${x + s - 12},${y + s} L${x - 12},${y + s} Z`); } },
      },
      // 1970s: second colour on the lower body, hood and deck kept in the first, pinstripe between
      twotone: {
        top(p, lv) { p(lv.secondary, 'M0,-50 L10,-50 L9.4,-12 L0,-12 Z'); p(lv.secondary, 'M0,28 L10.4,28 L11,50 L0,50 Z'); p(lv.accent, 'M10,-50 L11,-50 L10.4,-12 L9.4,-12 Z M10.4,28 L11.4,28 L12,50 L11,50 Z'); },
        side(p, lv) { p(lv.accent, 'M0,142 L1024,122 L1024,256 L0,256 Z'); p(lv.secondary, 'M0,154 L1024,134 L1024,256 L0,256 Z'); },
      },
      // 1970s: two broad stripes from nose to tail and a rocker band
      racer: {
        top(p, lv) { p(lv.secondary, 'M1.4,-50 L7.4,-50 L7.4,50 L1.4,50 Z'); p(lv.accent, 'M8.3,-50 L9.2,-50 L9.2,50 L8.3,50 Z'); },
        side(p, lv) { p(lv.secondary, 'M0,196 L1024,196 L1024,256 L0,256 Z'); p(lv.accent, 'M0,182 L1024,182 L1024,189 L0,189 Z'); },
      },
      // 1970s: a spear along the flank that opens toward the tail, second colour hood
      spear: {
        top(p, lv) { p(lv.secondary, 'M0,-42 L12.6,-41 L15.6,-14 L0,-14 Z'); p(lv.secondary, 'M24,-20 L18.6,6 L15,50 L24,50 Z'); p(lv.accent, 'M24,-24 L17.6,5 L14,50 L15,50 L18.6,6 L24,-20 Z'); },
        side(p, lv) { p(lv.accent, 'M0,128 L640,62 L1024,30 L1024,204 L640,176 Z'); p(lv.secondary, 'M60,128 L640,74 L1024,44 L1024,190 L640,164 Z'); },
      },
      // 1970s: plain body, second colour roof and a thin double coachline
      plain: {
        top(p, lv) { p(lv.accent, 'M17.4,-46 L18.2,-46 L18.2,46 L17.4,46 Z'); },
        side(p, lv) { p(lv.accent, 'M0,60 L1024,50 L1024,57 L0,67 Z M0,72 L1024,62 L1024,65 L0,75 Z'); },
      },
    };
    /** Called by paintScheme() in CarRenderer.js. Returns false for the patterns drawn there */
    function kitPaint(g, lv) { const P = KIT_PAINTS[lv.pattern]; if (P) P.top((col, d) => shape(g, d, col, 0), lv); return !!P; }

    // ---- 3D wrap ----------------------------------------------------------------------------------
    /** The printed wrap: art on top, sides, tail, nose, spoiler. Same places as wrapMap() in Cockpit3D.js */
    function stockSkin(car, art, K) {
      const lv = car.livery, k = car.isPlayer ? 1 : 0.65, H = K.texH, S = K.side, dark = luma(lv.primary) > 0.62, onPri = dark ? '#14161b' : '#ffffff';
      return canvasTex(1024 * k, H * k, (g) => {
        g.scale(k, k); g.fillStyle = lv.primary; g.fillRect(0, 0, 1024, H);
        g.save(); g.beginPath(); g.rect(0, 0, 1024, 440); g.clip(); g.translate(512, 220); g.rotate(-Math.PI / 2); drawCarArt(g, car.make, lv, car.number, K.artPx, true); g.restore();
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        const X = (z) => 512 + z / K.halfL * 500, Y = (y) => 256 - (y - 0.08) / 0.92 * 256;
        const text = (s, x, y, font, fill, stroke, lw, maxW, flip) => { g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.font = font; const w = g.measureText(s).width; if (maxW && w > maxW) g.scale(maxW / w, 1); if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, 0, 0); } g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
        for (const r of [0, 1]) { // r = 1 is the right side, drawn mirrored because its picture runs nose to tail the other way
          g.save(); g.beginPath(); g.rect(0, r ? 712 : 448, 1024, 256); g.clip(); g.translate(0, r ? 712 : 448);
          const poly = (col, d) => { g.fillStyle = col; g.fill(new Path2D(d)); }, P = KIT_PAINTS[lv.pattern];
          if (P) P.side(poly, lv);
          else { // the patterns shared with the other stock cars
            poly(lv.secondary, 'M0,196 Q330,236 560,150 Q720,84 1024,74 L1024,256 L0,256 Z');
            if (lv.pattern === 'tiger') { g.save(); g.clip(new Path2D('M0,196 Q330,236 560,150 Q720,84 1024,74 L1024,256 L0,256 Z')); for (let x = 600; x < 1040; x += 64) poly(lv.primary, `M${x},256 L${x + 74},70 L${x + 96},70 L${x + 34},256 Z`); g.restore(); }
            g.strokeStyle = lv.accent; g.lineWidth = 8; g.stroke(new Path2D('M0,190 Q330,230 557,145 Q717,79 1024,69'));
          }
          g.fillStyle = '#12151a'; g.fillRect(X(-1.1), 236, X(0.9) - X(-1.1), 20);
          g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2; g.beginPath(); for (const x of S.doors) { g.moveTo(x, 30); g.lineTo(x, 236); } g.stroke();
          S.draw(g, { text, lv, car, X, Y, right: r, onPri });
          g.restore();
        }
        // painter for a flat panel measured in metres: x across, y up
        const panel = (map, sx, sy) => { const P = {
          poly(pts, fill, ink = 4, both2 = false) { for (const s of both2 ? [-1, 1] : [1]) { g.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = map(s * x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } } },
          pair(pts, fill, ink) { P.poly(pts, fill, ink, true); },
          line(pts, col, w) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = map(x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); },
          disc(x, y, r, fill, ink = 4, col = INK) { for (const s of x ? [-1, 1] : [1]) { const [a, b] = map(s * x, y); g.fillStyle = fill; g.beginPath(); g.ellipse(a, b, r * sx, r * sy, 0, 0, 7); g.fill(); if (ink) { g.strokeStyle = col; g.lineWidth = ink; g.stroke(); } } },
          /** A sealed round headlamp in a chrome ring */
          lamp(x, y, r) { P.disc(x, y, r * 1.22, KIT_CHROME, 3); P.disc(x, y, r, '#b9c3ce', 3); P.disc(x, y, r * 0.45, '#8b97a5', 0); },
          text(s, x, y, px, col, maxW, ink = 0) { const [a, b] = map(x, y); text(s, a, b, `italic 900 ${px}px system-ui`, col, INK, ink, maxW); },
        }; return P; };
        g.save(); g.beginPath(); g.rect(0, 1016, 512, 260); g.clip();
        art.rear(panel((x, y) => [256 + x * 256, 1272 - (y - 0.15) / 0.8 * 240], 256, 300), lv, onPri); g.restore();
        g.save(); g.beginPath(); g.rect(0, 1280, 512, 256); g.clip(); const nc = lv[(KIT_PAINTS[lv.pattern] || {}).nose || 'primary']; g.fillStyle = nc; g.fillRect(0, 1280, 512, 256);
        art.front(panel((x, y) => [256 + x * K.nose.sx, 1524 - (y - K.nose.y0) * K.nose.sy], K.nose.sx, K.nose.sy), lv, luma(nc) > 0.62 ? '#14161b' : '#ffffff'); g.restore();
        // spoiler, plain colours, chrome (a strip of sky, dark horizon and ground, so it looks polished without reflections)
        g.fillStyle = K.spoiler.paint ? lv[K.spoiler.paint] : CARBON; g.fillRect(516, 1036, 508, 74); g.fillStyle = lv.primary; g.fillRect(516, 1110, 508, 90); g.fillStyle = lv.secondary; g.fillRect(520, 1204, 100, 70); g.fillStyle = CARBON; g.fillRect(630, 1204, 100, 70);
        const c = g.createLinearGradient(0, 1204, 0, 1274); for (const [q, col] of [[0, '#f6f8fa'], [0.30, '#c3ccd6'], [0.46, '#8d98a5'], [0.54, '#3d444d'], [0.66, '#7d8792'], [1, '#d3d9e0']]) c.addColorStop(q, col); g.fillStyle = c; g.fillRect(740, 1204, 100, 70);
        if (K.spoiler.name) text(art.name, 768, 1074, 'italic 900 46px system-ui', '#ffffff', '', 0, 440);
      }, false);
    }

    // ---- Extra pieces of the body shell --------------------------------------------------------------
    /** Closed bar across the car. pts: plan curve from left to right [x, z]; z grows toward the tail, dir = -1 at the nose */
    function kitBar(quad, pts, y0, y1, depth, dir, uvOf) {
      const uv = (t) => () => uvOf(t), sec = pts.map(([x, z]) => [[x, y1 - 0.012, z - dir * depth], [x, y1, z - dir * 0.02], [x, (y0 + y1) / 2, z], [x, y0, z - dir * 0.02], [x, y0 + 0.012, z - dir * depth]]), T = [0.02, 0.22, 0.5, 0.86, 0.98];
      const out = (a, b, c, d, f) => (dir > 0 ? quad(a, b, c, d, f) : quad(d, c, b, a, (p, n) => f(p, 3 - n)));
      for (let i = 0; i + 1 < sec.length; i++) for (let j = 0; j < 5; j++) { const n = (j + 1) % 5, a = sec[i], b = sec[i + 1]; out(a[n], b[n], b[j], a[j], (p, q) => uvOf(q < 2 ? (j === 4 ? 0.98 : T[n]) : T[j])); }
      for (const [s, flip] of [[sec[0], 0], [sec[sec.length - 1], 1]]) { const m = s.map((p) => p); for (const [a, b, c, d] of [[m[0], m[1], m[2], m[4]], [m[2], m[3], m[4], m[4]]]) flip ? out(a, b, c, d, uv(0.6)) : out(d, c, b, a, uv(0.6)); }
    }
    /** Flat spoiler blade across the deck. S: w, z0, z1 (lean), y0, y1, th */
    function kitSpoiler(quad, S, nameUV, plain) {
      const th = S.th || 0.014, P = (x, y, back) => [x, y, S.z0 + (S.z1 - S.z0) * (y - S.y0) / (S.y1 - S.y0) + (back ? th : 0)], w = S.w;
      quad(P(-w, S.y0, 1), P(w, S.y0, 1), P(w, S.y1, 1), P(-w, S.y1, 1), nameUV); quad(P(w, S.y0, 0), P(-w, S.y0, 0), P(-w, S.y1, 0), P(w, S.y1, 0), plain);
      quad(P(-w, S.y1, 1), P(w, S.y1, 1), P(w, S.y1, 0), P(-w, S.y1, 0), plain); quad(P(-w, S.y0, 0), P(w, S.y0, 0), P(w, S.y0, 1), P(-w, S.y0, 1), plain);
      quad(P(w, S.y0, 1), P(w, S.y0, 0), P(w, S.y1, 0), P(w, S.y1, 1), plain); quad(P(-w, S.y0, 0), P(-w, S.y0, 1), P(-w, S.y1, 1), P(-w, S.y1, 0), plain);
    }

    // ---- Wheels ------------------------------------------------------------------------------------------
    /** o: axles, R, rim radius, letter colour, wheel / lip / hole / nut colours, holes {n, r0, r1, a}, arch */
    function kitWheels(mk, o) {
      const blk = hexLin('#0f1115'), hub = hexLin('#aeb6bf'), C = (c) => hexLin(c), R = o.R, N = 24;
      for (const sx of [-1, 1]) for (const z of o.axles) {
        const P = (x, t, q) => [x, R + Math.sin(t) * q, z + Math.cos(t) * q], F = [sx, 0, 0];
        const ring = (x, r0, r1, col, t0 = 0, t1 = 6.2832, n = N) => { for (let k = 0; k < n; k++) { const a = t0 + (t1 - t0) * k / n, b = t0 + (t1 - t0) * (k + 1) / n; if (r0) mk.quad(P(x, a, r1), P(x, b, r1), P(x, b, r0), P(x, a, r0), col, null, F); else mk.tri(P(x, 0, 0), P(x, a, r1), P(x, b, r1), col, null, null, null, F); } };
        ring(sx * 0.996, 0, o.arch, C('#050608')); ring(sx * 1.004, 0, R, blk);
        const mid = (o.rim + R) / 2 + 0.012; for (const [at, n] of [[1.5708, 8], [4.7124, 5]]) for (let k = 0; k < n; k++) { const a = at + (k - (n - 1) / 2) * 0.21; ring(sx * 1.008, mid - o.letter, mid + o.letter, C(o.letters), a - 0.07, a + 0.07, 1); }   // tyre lettering
        ring(sx * 1.009, o.rim - 0.008, o.rim + 0.010, C(o.lip)); ring(sx * 1.010, 0, o.rim - 0.008, C(o.steel)); if (o.dish) ring(sx * 1.011, o.dish, o.rim - 0.024, C(o.dishCol));
        for (let k = 0; k < o.holes.n; k++) { const a = k / o.holes.n * 6.2832; ring(sx * 1.012, o.holes.r0, o.holes.r1, C('#050608'), a - o.holes.a, a + o.holes.a, 2); }
        for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + 0.3, y = Math.sin(a) * 0.066, w = Math.cos(a) * 0.066, q = 0.014, X = sx * 1.016; mk.quad([X, R + y - q, z + w - q], [X, R + y - q, z + w + q], [X, R + y + q, z + w + q], [X, R + y + q, z + w - q], C(o.nuts), null, F); }
        ring(sx * 1.015, 0, 0.036, hub, 0, 6.2832, 10);
        for (let k = 0; k < N; k++) { const a = k / N * 6.2832, b = (k + 1) / N * 6.2832; mk.quad(P(sx * 0.70, a, R), P(sx * 0.70, b, R), P(sx * 1.0, b, R), P(sx * 1.0, a, R), blk, null, [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)]); }
      }
    }

    // ---- Instruments ---------------------------------------------------------------------------------------
    const dashText = (g, s, x, y, sz, c, al = 'center', font = 'system-ui') => { g.font = `900 ${sz}px ${font}`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
    /** o: x, y, r, v 0..1, red [from, to], ticks, nums, label, face, ink, needle, ring, sweep */
    function kitDial(g, o) {
      const { x, y, r } = o, face = o.face || '#07090b', ink = o.ink || '#f1f5f9', A = (q) => (0.75 + 1.5 * q) * Math.PI;
      const m = g.createLinearGradient(x, y - r, x, y + r); m.addColorStop(0, '#eef2f6'); m.addColorStop(0.5, '#7b8590'); m.addColorStop(1, '#c4ccd5'); g.fillStyle = m; g.beginPath(); g.arc(x, y, r + (o.ring || 4), 0, 7); g.fill();
      g.fillStyle = face; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = '#d42f36'; g.lineWidth = r * 0.10; g.beginPath(); g.arc(x, y, r * 0.88, A(o.red[0]), A(o.red[1])); g.stroke();
      g.strokeStyle = ink; for (let i = 0; i <= o.ticks; i++) { const a = A(i / o.ticks), big = i % 2 === 0; g.lineWidth = big ? 3 : 1.5; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94); g.lineTo(x + Math.cos(a) * r * (big ? 0.76 : 0.85), y + Math.sin(a) * r * (big ? 0.76 : 0.85)); g.stroke(); }
      if (o.nums) o.nums.forEach((n, i) => { const a = A(i / (o.nums.length - 1)); dashText(g, n, x + Math.cos(a) * r * 0.60, y + Math.sin(a) * r * 0.60 + r * 0.08, r * 0.21, ink); });
      dashText(g, o.label, x, y + r * (o.nums ? -0.22 : 0.52), r * (o.nums ? 0.14 : 0.28), o.nums ? '#8b98aa' : ink); dashText(g, o.value, x, y + r * (o.nums ? 0.76 : 0.88), r * (o.nums ? 0.27 : 0.36), o.alarm ? '#ff3b30' : ink);
      const hand = (v, c, w, len) => { const a = A(Math.max(0, Math.min(1, v))); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.16, y - Math.sin(a) * r * 0.16); g.lineTo(x + Math.cos(a) * r * len, y + Math.sin(a) * r * len); g.stroke(); g.lineCap = 'butt'; };
      if (o.telltale) hand(o.telltale, '#e02b2b', r * 0.03, 0.74); hand(o.v, o.needle || '#ff6a1f', r * 0.065, 0.80);
      g.fillStyle = '#c5ccd4'; g.beginPath(); g.arc(x, y, r * 0.10, 0, 7); g.fill();
    }
    /** What the driver has to know, shared by every dash */
    function dashState() {
      const warn = player.flat ? 'FLAT ' + player.flat : player.damage >= 1 ? `DMG ${Math.round(player.damage)}%` : player.tires <= 0 ? 'NO GRIP' : player.tires < WEAR.worn ? 'WORN' : '', blink = C3.n % 60 < 40;
      return { warn: warn && blink ? warn : '', hot: player.water >= WATER.warn, blink, pos: hudPos.textContent, lap: hudLap.textContent };
    }
