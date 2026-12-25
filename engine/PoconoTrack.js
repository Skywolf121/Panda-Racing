// =========================================================================
    // 8E. POCONO RACEWAY: the parts that differ from Daytona (grandstand, front strip, solar farm, corner speeds)
    // Shapes and measurements are in POCONO_SCENE_JSON. Distances here are metres in the same world axes.
    // =========================================================================
    const PSTAND = { x0: -505, x1: 243, lowY0: 366, lowY1: 379, upY0: 381.2, upY1: 408, backY: 413.4, suiteY0: 406.5, suiteY1: 421.5 };

    /** Overhead view of the long, straight frontstretch stand with its suites */
    function drawPoconoStand(g, r, fine) {
      const P = PSTAND, [s0, s1] = DAY.suite;
      if (!overlaps({ x0: P.x0, x1: P.x1, y0: P.lowY0, y1: P.suiteY1 }, r, 12)) return;
      const R = (x0, y0, x1, y1, c) => { x0 = Math.max(x0, r.x0 - 1); x1 = Math.min(x1, r.x1 + 1); if (x1 > x0) { g.fillStyle = c; g.fillRect(x0, y0, x1 - x0, y1 - y0); } };
      for (const k of [1, 0.88]) { R(P.x0 + 8 * k, P.upY0 + 6, P.x1 + 8 * k, P.backY + 10 * k, 'rgba(6,10,20,0.16)'); R(s0 + 10 * k, P.suiteY0 + 6, s1 + 10 * k, P.suiteY1 + 13 * k, 'rgba(6,10,20,0.16)'); }
      R(P.x0, P.lowY0 - 1.4, P.x1, P.backY, '#aab1ba'); R(P.x0, P.lowY0 - 1.4, P.x1, P.lowY0 - 0.6, '#c6ccd3'); R(P.x0, P.lowY1, P.x1, P.upY0, '#8d959f');
      const n = Math.round((P.x1 - P.x0) / 6.2), w = (P.x1 - P.x0) / n;
      for (let i = 0; i < n; i++) {
        const x = P.x0 + i * w; if (x + w < r.x0 || x > r.x1) continue;
        for (const [y0, y1, src] of [[P.lowY0, P.lowY1, 256], [P.upY0, P.upY1, 493]]) {
          if (fine && SEATS) g.drawImage(SEATS, 0, 0, 124, src, x + 0.45, y0, w - 0.9, y1 - y0); else { g.fillStyle = '#7f8996'; g.fillRect(x + 0.45, y0, w - 0.9, y1 - y0); }
        }
      }
      R(P.x0, P.upY1, P.x1, P.backY, '#e9edf1'); R(P.x0, P.backY - 1, P.x1, P.backY, '#b3262d');
      R(s0, P.suiteY0, s1, P.suiteY1, '#27364a'); R(s0 + 0.9, P.suiteY0 + 0.9, s1 - 0.9, P.suiteY1 - 0.9, '#e9edf1'); R(s0 + 2.4, P.suiteY0 + 2.4, s1 - 2.4, P.suiteY0 + 5.4, '#3f5f86');
      shadePoconoStand(R, P, s0, s1);
      if (fine) for (let x = s0 + 6; x < s1 - 5; x += 13) { R(x + 0.4, P.suiteY0 + 8.4, x + 4.4, P.suiteY0 + 11.4, 'rgba(0,0,0,0.2)'); R(x, P.suiteY0 + 8, x + 4, P.suiteY0 + 11, '#a7b0ba'); }
    }

    /** Painted checkers between the track and pit road, and the winner's circle */
    function drawPoconoPaint(g, r) {
      const S = DAY.pit, y0 = 328.1, y1 = 334.4, c = (y1 - y0) / 6;
      if (!overlaps({ x0: S.x0, x1: S.x1, y0: 288, y1 }, r, 1)) return;
      const chk = (x0, x1, a, b, k) => { for (let i = Math.max(0, Math.floor((r.x0 - x0) / k)); x0 + i * k < Math.min(x1, r.x1 + k); i++) for (let j = 0; a + (j + 0.5) * k < b; j++) { g.fillStyle = (i + j) % 2 ? '#17191d' : '#eef1f4'; g.fillRect(x0 + i * k, a + j * k, k, k); } };
      chk(S.x0, S.x1 - 1, y0, y1, c);
      const l0 = -158.2, l1 = -42.6; if (overlaps({ x0: l0, x1: l1, y0, y1 }, r, 1)) {
        g.fillStyle = '#14181f'; g.fillRect(l0, y0, l1 - l0, c * 6); g.fillStyle = '#b3262d'; g.fillRect(l0, y0, l1 - l0, 0.5); g.fillRect(l0, y0 + c * 6 - 0.5, l1 - l0, 0.5);
        g.save(); g.fillStyle = '#f8fafc'; g.font = 'italic 900 5px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('POCONO', -128, y0 + 3.4); g.fillText('POCONO', -74, y0 + 3.4); g.restore(); g.fillStyle = '#17191d';
      }
      chk(-118, -90, 292.6, 299.6, 1);
    }

    function drawSolarRow(g, o, fine) {
      g.fillStyle = '#c9d2dc'; g.fillRect(-o.l / 2, -o.w / 2, o.l, o.w); g.fillStyle = '#1d3f78'; g.fillRect(-o.l / 2 + 0.15, -o.w / 2 + 0.15, o.l - 0.3, o.w - 0.3);
      g.fillStyle = 'rgba(120,170,235,0.28)'; g.fillRect(-o.l / 2 + 0.15, -o.w / 2 + 0.15, o.l - 0.3, o.w * 0.3);
      if (fine) { g.strokeStyle = 'rgba(205,218,235,0.6)'; g.lineWidth = 0.09; g.beginPath(); for (let x = -o.l / 2 + 2; x < o.l / 2; x += 2) { g.moveTo(x, -o.w / 2); g.lineTo(x, o.w / 2); } g.moveTo(-o.l / 2, 0); g.lineTo(o.l / 2, 0); g.stroke(); }
    }
    function solarRow3D(mk, o) {
      const a = o.a * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), P = (u, y, v) => [o.x + u * c - v * s, y, o.y + u * s + v * c], L = o.l / 2, W = o.w / 2, up = c > 0 ? 1 : -1;
      const lo = 0.8, hi = 2.3, y = (v) => (v * up > 0 ? lo : hi), blue = hexLin('#23467f'), back = hexLin('#8d97a3');
      mk.quad(P(-L, y(-1), -W), P(L, y(-1), -W), P(L, y(1), W), P(-L, y(1), W), blue, null, [0, 1, 0]); mk.quad(P(-L, y(-1) - 0.06, -W), P(L, y(-1) - 0.06, -W), P(L, y(1) - 0.06, W), P(-L, y(1) - 0.06, W), back, null, [0, -1, 0]);
      for (let u = -L + 2; u < L; u += 8) { const p = P(u, 0, 0); mk.box(p[0], 0, p[2], 0.14, 1.5, 0.14, a, back); }
    }

    /** The same stand in 3D, heights from the survey: lower rows to 5 m, upper rows to 17 m, suites to 26 m */
    function poconoStand3D(st, seat, fac, glass) {
      const P = PSTAND, [s0, s1] = DAY.suite, W = [1, 1, 1], lite = hexLin('#b9c0c8'), mid = hexLin('#8a929c'), pale = hexLin('#dfe4ea'), dark = hexLin('#39424f'), roof = hexLin('#eef1f4'), red = hexLin('#b3262d');
      const n = Math.round((P.x1 - P.x0) / 6.2), w = (P.x1 - P.x0) / n, F = [0, 0, -1], UPV = [0, 1, 0], BK = [0, 0, 1];
      const Q = (mk, x0, x1, y0, h0, y1, h1, c, uv, f) => mk.quad([x0, h0, y0], [x1, h0, y0], [x1, h1, y1], [x0, h1, y1], c, uv, f);
      for (let i = 0; i < n; i++) {
        const a = P.x0 + i * w, b = a + w, k = i % 2, U = (v) => [[k / 2, 0], [(k + 1) / 2, 0], [(k + 1) / 2, v], [k / 2, v]], inS = b > s0 && a < s1;
        Q(st, a, b, P.lowY0 - 1.4, -1, P.lowY0 - 1.4, 1.6, lite, null, F); Q(st, a, b, P.lowY0 - 1.4, 1.6, P.lowY0, 1.6, lite, null, UPV);
        Q(seat, a, b, P.lowY0, 1.6, P.lowY1, 5, W, U(0.5), UPV); Q(st, a, b, P.lowY1, 5, P.upY0, 5, mid, null, UPV); Q(st, a, b, P.upY0, 5, P.upY0, 7.3, dark, null, F);
        Q(seat, a, b, P.upY0, 7.3, P.upY1, 17, W, U(1), UPV);
        if (!inS) { Q(st, a, b, P.upY1, 17, P.upY1, 20.6, pale, null, F); Q(glass, a + 0.4, b - 0.4, P.upY1 - 0.08, 17.9, P.upY1 - 0.08, 19.8, W, null, F); Q(st, a, b, P.upY1, 20.6, P.backY, 21.1, roof, null, UPV); Q(st, a, b, P.backY, -5, P.backY, 21.1, lite, null, BK); Q(st, a, b, P.upY1 - 0.1, 20.3, P.upY1 - 0.1, 20.9, red, null, F); }
      }
      const m = 14; for (let i = 0; i < m; i++) { // suites
        const a = s0 + (s1 - s0) * i / m, b = s0 + (s1 - s0) * (i + 1) / m;
        Q(st, a, b, P.suiteY0, 15, P.suiteY0, 26, pale, null, F); for (const h of [16.4, 20.2]) Q(glass, a + 0.5, b - 0.5, P.suiteY0 - 0.08, h, P.suiteY0 - 0.08, h + 2.7, W, null, F);
        Q(st, a, b, P.suiteY0 - 1, 26, P.suiteY1, 26.2, roof, null, UPV); Q(st, a, b, P.suiteY1, -5, P.suiteY1, 26.2, lite, null, BK);
        Q(fac, a, b, P.suiteY0 - 0.12, 23.2, P.suiteY0 - 0.12, 25.8, W, [[i / m * 4, 0], [(i + 1) / m * 4, 0], [(i + 1) / m * 4, 1], [i / m * 4, 1]], F);
      }
      const end = (x, f, pts, c) => { for (let i = 1; i + 1 < pts.length; i++) st.tri([x, pts[0][1], pts[0][0]], [x, pts[i][1], pts[i][0]], [x, pts[i + 1][1], pts[i + 1][0]], c, null, null, null, f); };
      for (const [x, f] of [[P.x0, [-1, 0, 0]], [P.x1, [1, 0, 0]]]) { end(x, f, [[P.lowY1, -5], [P.lowY0 - 1.4, -5], [P.lowY0 - 1.4, 1.6], [P.lowY1, 5]], lite); end(x, f, [[P.backY, -5], [P.upY0, -5], [P.upY0, 7.3], [P.upY1, 17], [P.upY1, 20.6], [P.backY, 21.1]], lite); }
      for (const [x, f] of [[s0, [-1, 0, 0]], [s1, [1, 0, 0]]]) end(x, f, [[P.suiteY1, -5], [P.backY, -5], [P.suiteY0, 15], [P.suiteY0, 26], [P.suiteY1, 26.2]], lite);
    }

    /** Pocono's flatter turns cannot be taken flat out: each has its own top speed from its radius and banking */
    function limitCornerSpeeds(out) {
      const N = out.length, G = 9.81 * PX_M, W = 9;
      for (let i = 0; i < N; i++) {
        let k = 0; for (let j = -W; j <= W; j++) k += out[(i + j + N) % N].curvature; k = Math.abs(k) / (2 * W + 1);
        out[i].vMax = Math.min(BASE_TOP_SPEED * 1.1, Math.sqrt(G * (0.96 + 4.9 * Math.tan(out[i].bankDeg * Math.PI / 180)) / Math.max(1e-7, k)));
      }
      for (let pass = 0; pass < 2; pass++) for (let i = N - 1; i >= 0; i--) out[i].vMax = Math.min(out[i].vMax, Math.sqrt(out[(i + 1) % N].vMax ** 2 + 2 * 0.62 * G * out[i].segDist));
      return out;
    }

    /** Hardest a car can speed up at this speed, m/s². Pocono: about 670 hp against air drag, so it fades as speed builds. Daytona keeps its old value. */
    function pullAccel(v) { return _pullAccelBase(v) * getActiveSeries().accelMult; }
    function _pullAccelBase(v) {
      if (DAY.id !== 'pocono') return 15;
      const u = Math.max(8, v / PX_M);
      return Math.max(0.8, Math.min(7.5, 290 / u - 0.00026 * u * u));
    }

    /** Nose-to-tail push at Pocono: the front car gains only what the back car loses, over a few frames.
     *  (Daytona's version lifts both to the faster car's speed at once, which launches cars that have slowed for a turn.) */
    function shoveCar(pusher, pushed) {
      const dv = (pusher.speed - pushed.speed + 0.4 * PX_M) * 0.5 * 0.12;
      if (dv > 0) { pushed.speed += dv; pusher.speed -= dv; }
    }

    /** How hard the track itself bends just ahead of the player, 1/m (+ = right). The helmet camera uses this, so steering taps do not move it. */
    function trackBend() {
      if (pitState !== 'track' || !spline.length) return 0;
      const n = spline.length, i = player.splineIdx || 0; let k = 0;
      for (let j = -4; j <= 10; j++) k += spline[(i + j + n) % n].curvature;
      return k / 15 * PX_M;
    }

    