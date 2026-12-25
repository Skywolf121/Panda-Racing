    // =========================================================================
    // THE BOOTH: a room above the frontstretch with a window on the race, camera monitors, the running order and the car's numbers.
    // It only reads chiefView() and only sends chiefCommand(); the race itself is in PitChief.js.
    // =========================================================================
    const BOOTH = { screens: [], cams: [], yaw: 0, pitch: 0, open: -1, zoom: 0, n: 0, built: false, texT: 0 };
    const MON = { w: 512, h: 288 };

    // ---- Where the booth stands and what the cameras see ----
    /** In the suites above the stand, low enough to see the cars go by. Pocono's is on the stand roof, as near as possible to a spot between the start line and your stall */
    function boothPlace() {
      const S = DAY.stand;
      if (DAY.id === 'pocono') { const x = Math.max(PSTAND.x0 + 20, Math.min(PSTAND.x1 - 20, (spline[0].x + TRACKS[selectedTrack].pitStallX) / 2 / PX_M)); return { x, y: PSTAND.upY1 - 0.4, h: 23.4, nx: 0, ny: 1 }; }
      const m = S[Math.floor(S.length / 2)], f = ovalFrameAt(m[0], m[1]); return { x: m[0] + m[2] * 36.6 - m[3] * 21, y: m[1] + m[3] * 36.6 + m[2] * 21, h: 19 + 2 * f.hw * Math.tan(f.bank * Math.PI / 180), nx: m[2], ny: m[3] };
    }
    /** Real corners of this layout, in driving order: { node, side (+1 right, -1 left) } */
    function findTurns() {
      const N = spline.length, road = roadRacing() || trackLayout === 'road', min = road ? 1 / 150 : 1 / 480, list = []; let c = null;
      for (let i = 0; i < N; i++) { const k = spline[i].curvature * PX_M; if (Math.abs(k) > min) { if (!c || Math.sign(k) !== c.s || i - c.b > (road ? 6 : 25)) list.push(c = { a: i, b: i, s: Math.sign(k), top: 0 }); c.b = i; if (Math.abs(k) > c.top) { c.top = Math.abs(k); c.peak = i; } } }
      if (!road) { const big = list.filter((t) => t.b - t.a > 60); return big.length === 2 ? big.flatMap((t) => [0.22, 0.78].map((u) => ({ node: Math.round(t.a + (t.b - t.a) * u), side: t.s }))) : big.map((t) => ({ node: Math.round((t.a + t.b) / 2), side: t.s })); }
      const out = []; for (const t of list) { if (t.b - t.a < 5) continue; if (t.b - t.a > 110) { out.push({ node: Math.round(t.a + (t.b - t.a) * 0.25), side: t.s }, { node: Math.round(t.a + (t.b - t.a) * 0.75), side: t.s }); continue; } out.push({ node: t.peak, side: t.s }); }
      return out;
    }
    function trackCameras() {
      const N = spline.length, cams = [], put = (name, node, lat, up, o = {}) => { const s = spline[(node + N) % N], x = s.x / PX_M + s.nx * lat, y = s.y / PX_M + s.ny * lat; cams.push({ name, node: (node + N) % N, x, y, h: groundHeight(x, y) + up, reach: 260, ...o }); };
      const road = trackLayout === 'road'; findTurns().forEach((t, i) => {
        const hw = spline[t.node].hw / PX_M; if (!road) { put(`TURN ${i + 1}`, t.node, -hw - 17, 6.5); return; }
        // road courses: stand on the outside of the corner, unless something is in the way there
        for (const [side, d] of [[-t.side, 13], [t.side, 13], [-t.side, 8], [t.side, 8]]) { const s = spline[t.node], x = s.x + s.nx * side * (s.hw + d * PX_M), y = s.y + s.ny * side * (s.hw + d * PX_M); if (surfaceAt(x, y) !== 0 || d === 8 && side === t.side) { put(`TURN ${i + 1}`, t.node, side * (hw + d), 6.5); break; } }
      });
      put('START / FINISH', 6, -spline[6].hw / PX_M - 12, 5.5);
      const st = TRACKS[selectedTrack], sx = st.pitStallX / PX_M;
      cams.push({ name: 'PIT ROAD', x: PIT.x1 - 8, y: PIT.boxY0 - 5, h: 8.5, look: () => { const c = player.pit ? player : pitCarNear(PIT.x1 - 8); return c ? [c.x / PX_M, 0.6, c.y / PX_M, c === player ? 11 : 30] : [PIT.x1 - 95, 0, PIT.laneY, 46]; } });
      cams.push({ name: 'OUR STALL', x: sx + 7.5, y: PIT.laneY - 1, h: 4.6, look: () => [sx - 0.6, 0.5, st.pitLaneY / PX_M - 44 / PX_M, 9] });
      cams.push({ name: 'OUR CAR', chase: () => player }, { name: 'LEADER', chase: () => BOOTH.view ? BOOTH.view.rows[0].car : player }, { name: 'ROOF CAM', roof: true });
      return cams;
    }
    function pitCarNear(x) { let b = null, d = 160; for (const c of cars) if (c.pit) { const q = Math.abs(c.x / PX_M - x); if (q < d) { d = q; b = c; } } return b; }
    const LIVE = 5;                       // the first five screens are cameras, then the running order, the car and the map
    function startCams() { const k = BOOTH.cams, at = (name) => k.findIndex((c) => c.name === name), turns = k.filter((c) => c.name.startsWith('TURN')).length; return [0, Math.floor(turns / 2), at('PIT ROAD'), at('OUR CAR'), at('LEADER')]; }

    /** Points a camera at the action: your car if it is near, else the closest car, else the empty corner */
    function aimCamera(cam, C, dt) {
      const T = THREE; if (!cam.aim) { cam.aim = new T.Vector3(); cam.fresh = true; } const w = BOOTH.v = BOOTH.v || new T.Vector3(); let wide = 30;
      if (cam.chase || cam.roof) {
        const c = cam.roof ? player : cam.chase(), s = Math.sin(c.heading), k = Math.cos(c.heading), x = c.x / PX_M, y = c.y / PX_M;
        if (cam.roof) { const hx = x - s * 0.2, hy = y + k * 0.2; C.position.set(hx, groundHeight(x, y) + (carSpec().open ? 1.42 : 1.62), hy); w.set(x + s * 30, groundHeight(x + s * 30, y - k * 30) + 0.4, y - k * 30); C.up.set(0, 1, 0); C.lookAt(w); C.fov = 62; C.updateProjectionMatrix(); return; }
        const want = c.pit ? 1.57 : c.heading; if (cam.h === undefined || cam.on !== c) { cam.h = want; cam.on = c; } cam.h += angleDiff(want, cam.h) * Math.min(1, dt * 2.2); const S = Math.sin(cam.h + 0.3), K = Math.cos(cam.h + 0.3), px = x - S * 15, py = y + K * 15;
        C.position.set(px, Math.max(groundHeight(px, py), groundHeight(x, y)) + 6.2, py); w.set(x + s * 3, groundHeight(x, y) + 0.5, y - k * 3); C.lookAt(w); C.fov = 38; C.updateProjectionMatrix(); return;
      }
      if (cam.look) { const q = cam.look(); w.set(q[0], q[1], q[2]); wide = q[3]; }
      else {
        const N = spline.length; let best = null, bd = 1e9;
        for (const c of cars) { let d = (c.splineIdx - cam.node + N) % N; if (d > N / 2) d -= N; const m = Math.hypot(c.x / PX_M - cam.x, c.y / PX_M - cam.y); if (m > cam.reach || c.pit) continue; const cost = m + (d > 12 ? 60 : 0) - (c === player ? 170 : 0); if (cost < bd) { bd = cost; best = c; } }
        if (best) w.set(best.x / PX_M, groundHeight(best.x / PX_M, best.y / PX_M) + 0.7, best.y / PX_M); else { const s = spline[(cam.node - 24 + N) % N]; w.set(s.x / PX_M, groundHeight(s.x / PX_M, s.y / PX_M) + 1, s.y / PX_M); wide = 60; }
      }
      const far = cam.fresh || cam.aim.distanceTo(w) > 420; cam.fresh = false; cam.aim.lerp(w, far ? 1 : Math.min(1, dt * 5)); C.position.set(cam.x, cam.h, cam.y); C.lookAt(cam.aim);
      const d = C.position.distanceTo(cam.aim), f = Math.max(9, Math.min(64, 2 * Math.atan(wide / 2 / Math.max(6, d)) * 180 / Math.PI)); cam.fov = cam.fov === undefined || far ? f : cam.fov + (f - cam.fov) * Math.min(1, dt * 3); C.fov = cam.fov; C.updateProjectionMatrix();
    }

    // ---- The room ----
    /** Metres from the chief's eyes. -z is out of the window */
    function buildBooth() {
      const T = THREE, S = BOOTH.scene = new T.Scene(), wall = new MeshMaker(), C = (h) => hexLin(h), dark = C('#1a212c'), mid = C('#2a3442'), trim = C('#3c4a5d'), wood = C('#4a3626'), woodT = C('#6b4d34');
      const box = (x0, x1, y0, y1, z0, z1, c, top) => wall.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, 0, c, top || c);
      const Z = -2.55, W = 3.6; box(-W, W, -1.9, -1.33, Z - 0.12, Z, mid); box(-W, W, 1.02, 1.5, Z - 0.12, Z, mid); box(-W, W, 0.96, 1.03, Z - 0.02, Z + 0.10, trim); box(-W, W, -1.36, -1.30, Z - 0.02, Z + 0.12, trim);
      for (const x of [-W, -1.62, 1.62, W]) box(x - 0.04, x + 0.04, -1.33, 1.02, Z - 0.08, Z + 0.04, trim);
      box(-W - 0.1, -W, -1.9, 1.5, Z, 1.2, dark); box(W, W + 0.1, -1.9, 1.5, Z, 1.2, dark); box(-W, W, -2.0, -1.9, Z, 1.2, C('#12161d')); wall.quad([-W, 1.5, Z], [W, 1.5, Z], [W, 1.5, 1.2], [-W, 1.5, 1.2], C('#202835'), null, [0, -1, 0]);
      for (const x of [-1.8, 0, 1.8]) box(x - 0.5, x + 0.5, 1.46, 1.5, -1.3, -1.1, C('#cfd8e6'));
      box(-W, W, -1.50, -1.44, -2.45, -1.0, wood, woodT); box(-W, W, -1.9, -1.50, -1.12, -1.06, dark);                               // the long desk
      // a mug, a notebook, a headset stand
      const add = (g, col, x, y, z, rx = 0, ry = 0) => { const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); S.add(m); return m; };
      add(new T.CylinderGeometry(0.036, 0.032, 0.09, 18), '#c5262f', 0.62, -1.395, -1.36); add(new T.TorusGeometry(0.026, 0.006, 8, 16), '#c5262f', 0.662, -1.395, -1.36); add(new T.BoxGeometry(0.2, 0.012, 0.27), '#e9e2cf', -0.62, -1.434, -1.36, 0, 0.3); add(new T.BoxGeometry(0.012, 0.012, 0.15), '#1d4f9c', -0.57, -1.42, -1.34, 0, 0.7);
      add(new T.TorusGeometry(0.075, 0.011, 8, 24, Math.PI), '#111418', 0.9, -1.36, -1.36); for (const s of [-1, 1]) add(new T.CylinderGeometry(0.032, 0.032, 0.03, 16), '#111418', 0.9 + s * 0.075, -1.37, -1.36, 0, 0).rotation.z = Math.PI / 2;
      S.add(new T.Mesh(wall.geo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
      BOOTH.hemi = new T.HemisphereLight('#dfe8f5', '#4a4038', 1.5); BOOTH.sun = new T.DirectionalLight('#ffffff', 1.2); BOOTH.sun.position.set(0.4, 1, 0.9); S.add(BOOTH.hemi, BOOTH.sun);
      BOOTH.cam = new T.PerspectiveCamera(60, 1.6, 0.05, 40); BOOTH.out = new T.PerspectiveCamera(60, 1.6, 0.5, 5200); BOOTH.eye = new T.PerspectiveCamera(40, MON.w / MON.h, 0.4, 5200);
      // the screens: x, y, z, width, height, turn, tilt
      const spots = [...[-0.675, -0.225, 0.225, 0.675].map((x) => [x, -1.10, -1.62 + Math.abs(x) * 0.08, 0.432, 0.243, -x * 0.25, -0.5]), [1.36, 0.16, -2.1, 0.72, 0.405, -0.40, 0.10], [-1.18, -0.64, -1.42, 0.56, 0.70, 0.66, -0.26], [1.18, -0.64, -1.42, 0.56, 0.70, -0.66, -0.26], [-1.36, 0.16, -2.1, 0.72, 0.405, 0.40, 0.10]];
      BOOTH.screens = spots.map(([x, y, z, w, h, turn, tilt], i) => {
        const G = new T.Group(), live = i < LIVE, frame = new T.Mesh(new T.BoxGeometry(w + 0.03, h + 0.03 + (live ? 0.034 : 0), 0.03), new T.MeshLambertMaterial({ color: '#0b0e13' })); frame.position.set(0, live ? -0.017 : 0, -0.018); G.add(frame); G.position.set(x, y, z); G.rotation.set(tilt, turn, 0, 'YXZ');
        const o = { G, w, h, live }; if (live) { o.rt = new T.WebGLRenderTarget(MON.w, MON.h, { samples: 2 }); o.rt.texture.colorSpace = T.SRGBColorSpace; o.tag = document.createElement('canvas'); o.tag.width = 512; o.tag.height = 32; o.tagTex = new T.CanvasTexture(o.tag); o.tagTex.colorSpace = T.SRGBColorSpace; const t = new T.Mesh(new T.PlaneGeometry(w, w / 16), new T.MeshBasicMaterial({ map: o.tagTex })); t.position.set(0, -h / 2 - w / 32 - 0.001, 0); G.add(t); }
        else { o.cv = document.createElement('canvas'); o.cv.width = i === 7 ? 1024 : 800; o.cv.height = i === 7 ? 576 : 1000; o.tex = new T.CanvasTexture(o.cv); o.tex.colorSpace = T.SRGBColorSpace; o.tex.anisotropy = C3.aniso; }
        o.face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: live ? o.rt.texture : o.tex })); G.add(o.face); S.add(G); return o;
      });
      for (const i of [4, 7]) { const s = spots[i]; add(new T.CylinderGeometry(0.018, 0.018, 1.0, 10), '#2b3340', s[0], 0.99, s[2] - 0.05); }
      BOOTH.built = true;
    }

    // ---- Screens drawn as pictures: running order, car, map ----
    const tone = (v) => (v > 60 ? '#22c55e' : v > 32 ? '#f59e0b' : '#ef4444');
    const secs = (t) => (!t ? '--' : t >= 60 ? `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}` : t.toFixed(1));
    function pen(g) { return (s, x, y, size, col, al = 'left', weight = 800) => { g.font = `${weight} ${size}px system-ui`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); }; }
    function drawBoard(o, V, all) {
      const g = o.cv.getContext('2d'), W = o.cv.width, H = o.cv.height, T = pen(g); g.fillStyle = '#0a0f18'; g.fillRect(0, 0, W, H); g.fillStyle = '#b3262d'; g.fillRect(0, 0, W, 66);
      T('RUNNING ORDER', 20, 46, 34, '#fff', 'left', 900); T(`LAP ${Math.min(raceLaps, V.rows[0].car.lap)} / ${raceLaps}`, W - 20, 46, 32, '#fff', 'right', 900);
      const n = V.rows.length, fit = all ? n : Math.min(n, 18), top = 5; let list = V.rows; if (n > fit) { const from = Math.max(top, Math.min(n - (fit - top), V.pos - 1 - Math.floor((fit - top) / 2))); list = [...V.rows.slice(0, top), ...V.rows.slice(from, from + fit - top)]; }
      const y0 = 100, rh = (H - y0 - 8) / fit, f = Math.min(33, rh * 0.68), X = [62, 160, 380, 510, 598, 700, W - 14]; for (const [s, x, al] of [['POS', X[0], 'right'], ['CAR', X[1], 'right'], ['GAP', X[2], 'right'], ['LAST LAP', X[3], 'right'], ['STOPS', X[4], 'right'], ['PIT LAP', X[5], 'right']]) T(s, x, 92, 19, '#8b98aa', al);
      list.forEach((r, i) => {
        const y = y0 + i * rh, b = y + rh * 0.72; g.fillStyle = r.me ? '#0c4a6e' : i % 2 ? '#0f1622' : '#131c2b'; g.fillRect(0, y, W, rh - 2); if (r.me) { g.fillStyle = '#38bdf8'; g.fillRect(0, y, 8, rh - 2); }
        T(r.pos, X[0], b, f, r.me ? '#fff' : '#cbd5e1', 'right', 900); const p = r.car.livery || {}; g.fillStyle = p.base || p.body || p.main || Object.values(p).find((q) => typeof q === 'string' && q[0] === '#') || '#64748b'; g.fillRect(X[0] + 14, y + rh * 0.2, 14, rh * 0.56); T('#' + r.number, X[1], b, f, '#fff', 'right', 900);
        T(r.pos === 1 ? 'LEADER' : r.down > 0 ? `-${r.down} LAP${r.down > 1 ? 'S' : ''}` : '+' + r.gap.toFixed(1), X[2], b, f, '#e2e8f0', 'right'); T(secs(r.last), X[3], b, f, '#94a3b8', 'right'); T(r.stops, X[4], b, f, r.stops ? '#facc15' : '#64748b', 'right'); T(r.lastStop || '--', X[5], b, f, r.lastStop ? '#facc15' : '#64748b', 'right');
        if (r.state) T(r.state, X[6], b, f * 0.62, r.state.includes('PIT') || r.state === 'STALL' ? '#4ade80' : '#f87171', 'right', 900);
      }); o.tex.needsUpdate = true;
    }
    function drawCarScreen(o, V) {
      const g = o.cv.getContext('2d'), W = o.cv.width, H = o.cv.height, T = pen(g); g.fillStyle = '#0a0f18'; g.fillRect(0, 0, W, H); g.fillStyle = '#0369a1'; g.fillRect(0, 0, W, 66); T(`CAR #${V.number}`, 20, 46, 34, '#fff', 'left', 900); T(`P${V.pos}   ${Math.round(V.mph)} MPH`, W - 20, 46, 32, '#fff', 'right', 900);
      // the car from above with its four tires
      const cx = 400, y0 = 96; g.strokeStyle = '#64748b'; g.lineWidth = 5; g.fillStyle = '#162033'; g.beginPath(); g.roundRect(cx - 82, y0, 164, 372, [44, 44, 26, 26]); g.fill(); g.stroke(); g.fillStyle = '#0b1220'; g.beginPath(); g.roundRect(cx - 60, y0 + 116, 120, 150, 18); g.fill(); T(V.number, cx, y0 + 214, 62, '#94a3b8', 'center', 900);
      CORNERS.forEach((k, i) => { const L = i % 2 === 0, y = y0 + (i < 2 ? 34 : 232), v = V.tires[i], x = L ? cx - 146 : cx + 92, flat = V.flat === k; g.fillStyle = '#1e293b'; g.beginPath(); g.roundRect(x, y, 54, 112, 10); g.fill(); g.fillStyle = flat ? '#ef4444' : tone(v); const h = 112 * Math.max(0.04, v / 100); g.beginPath(); g.roundRect(x, y + 112 - h, 54, h, 10); g.fill(); const tx = L ? x - 18 : x + 72, al = L ? 'right' : 'left'; T(flat ? 'FLAT' : `${v.toFixed(0)}%`, tx, y + 66, 56, flat ? '#ef4444' : tone(v), al, 900); T(k, tx, y + 100, 26, '#8b98aa', al); });
      const bar = (y, name, v, text, col, sub) => { T(name, 24, y + 27, 24, '#8b98aa'); g.fillStyle = '#1e293b'; g.fillRect(178, y, 330, 36); g.fillStyle = col; g.fillRect(178, y, 330 * Math.max(0, Math.min(1, v / 100)), 36); T(text, 526, y + 31, 36, '#fff', 'left', 900); if (sub) T(sub, W - 18, y + 29, 24, '#cbd5e1', 'right'); };
      bar(506, 'FUEL', V.fuel, `${V.fuel.toFixed(1)}%`, V.fuelLaps < 2 && V.fuelLaps < V.lapsLeft ? '#ef4444' : '#38bdf8'); bar(558, 'DAMAGE', V.damage, `${V.damage.toFixed(0)}%`, V.damage > 25 ? '#ef4444' : '#f59e0b'); bar(610, 'WATER', (V.water - 160) / 1.25, `${V.water.toFixed(0)}°`, V.water >= WATER.hot ? '#ef4444' : V.water >= WATER.warn ? '#f59e0b' : '#38bdf8');
      const cell = (i, a, b, col = '#fff') => { const x = 18 + (i % 3) * 258, y = 668 + Math.floor(i / 3) * 104; g.fillStyle = '#131c2b'; g.fillRect(x, y, 248, 94); T(a, x + 14, y + 29, 20, '#8b98aa'); T(b, x + 14, y + 76, 42, col, 'left', 900); };
      cell(0, 'FUEL LASTS', `${V.fuelLaps.toFixed(1)} laps`, V.fuelLaps < V.lapsLeft && V.fuelLaps < 2 ? '#f87171' : '#fff'); cell(1, 'LAPS TO GO', V.lapsLeft.toFixed(1)); cell(2, 'STOP BY', V.boxBy ? `Lap ${V.boxBy}` : 'Can finish', V.boxBy ? '#facc15' : '#4ade80');
      cell(3, 'LAST LAP', secs(V.last)); cell(4, 'BEST LAP', secs(V.best)); cell(5, 'LAPS ON TIRES', String(Math.max(0, V.stint)));
      g.fillStyle = '#131c2b'; g.fillRect(18, 880, W - 36, 102); T('IF WE STOPPED NOW', 34, 912, 20, '#8b98aa'); T(`About ${V.loss.toFixed(0)} s lost, back out near P${V.after}`, 34, 960, 36, '#facc15', 'left', 900); o.tex.needsUpdate = true;
    }
    function drawMapScreen(o, V) {
      const g = o.cv.getContext('2d'), W = o.cv.width, H = o.cv.height, T = pen(g); if (o.mapFor !== spline) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of spline) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } const k = Math.min((W - 90) / (x1 - x0), (H - 130) / (y1 - y0)); o.M = [k, W / 2 - (x0 + x1) / 2 * k, H / 2 + 26 - (y0 + y1) / 2 * k]; o.mapFor = spline; }
      const [k, ox, oy] = o.M, P = (x, y) => [x * k + ox, y * k + oy]; g.fillStyle = '#0a0f18'; g.fillRect(0, 0, W, H); T('TRACK MAP', 22, 46, 34, '#fff', 'left', 900); T(`LAP ${V.lap} / ${V.laps}`, W - 22, 46, 34, '#facc15', 'right', 900); g.lineJoin = 'round';
      const path = () => { g.beginPath(); for (let i = 0; i < spline.length; i += 4) g[i ? 'lineTo' : 'moveTo'](...P(spline[i].x, spline[i].y)); g.closePath(); }; path(); g.strokeStyle = '#475569'; g.lineWidth = 20; g.stroke(); path(); g.strokeStyle = '#1e293b'; g.lineWidth = 14; g.stroke(); g.strokeStyle = '#475569'; g.lineWidth = 6; g.beginPath(); g.moveTo(...P(PIT.x0 * PX_M, PIT.laneY * PX_M)); g.lineTo(...P(PIT.x1 * PX_M, PIT.laneY * PX_M)); g.stroke();
      const s = spline[0], a = P(s.x - s.nx * s.hw * 2.5, s.y - s.ny * s.hw * 2.5), b = P(s.x + s.nx * s.hw * 2.5, s.y + s.ny * s.hw * 2.5); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
      for (const c of BOOTH.cams) if (c.name.startsWith('TURN')) { const p = spline[c.node], q = P(p.x - p.nx * (p.hw + 38 / k * (trackLayout === 'road' ? 0.7 : 1)), p.y - p.ny * (p.hw + 38 / k * (trackLayout === 'road' ? 0.7 : 1))); T(c.name.replace('TURN ', 'T'), q[0], q[1] + 8, 22, '#8b98aa', 'center'); }
      for (const r of [...V.rows].reverse()) if (!r.me) { const p = P(r.car.x, r.car.y); g.fillStyle = r.pos === 1 ? '#facc15' : r.car.pit ? '#4ade80' : '#e2e8f0'; g.beginPath(); g.arc(p[0], p[1], r.pos === 1 ? 10 : 7, 0, 7); g.fill(); }
      const p = P(player.x, player.y); g.fillStyle = '#38bdf8'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(p[0], p[1], 14, 0, 7); g.fill(); g.stroke(); T('#' + V.number, p[0], p[1] - 22, 26, '#7dd3fc', 'center', 900); o.tex.needsUpdate = true;
    }
    function drawTag(o) { const g = o.tag.getContext('2d'), c = BOOTH.cams[o.cam]; g.fillStyle = '#0b0e13'; g.fillRect(0, 0, 512, 32); g.fillStyle = '#ef4444'; g.beginPath(); g.arc(18, 16, 6, 0, 7); g.fill(); pen(g)(c.name, 34, 24, 23, '#e2e8f0', 'left', 900); o.tagTex.needsUpdate = true; o.shown = o.cam; }

    // ---- Every frame ----
    function chiefMode(on) {
      if (on === chiefOn) return; chiefOn = on; document.body.classList.toggle('chief', on); if (on) { setCockpitDom(false); steerInput = 0; } else { C3.shadeAt = null; if (C3.gl) { C3.gl.setViewport(0, 0, innerWidth, innerHeight); C3.gl.setScissorTest(false); } carJackLift = 0; }
    }
    function boothStart() {
      Object.assign(BOOTH, { yaw: 0, pitch: 0, open: -1, zoom: 0, view: null, texT: 0, logN: -1, place: boothPlace() }); BOOTH.cams = trackCameras(); BOOTH.pick = startCams(); if (BOOTH.built) BOOTH.screens.forEach((o, i) => { if (o.live) { o.cam = BOOTH.pick[i]; o.shown = -1; } else o.mapFor = null; }); buildViewKeys(); lookAtScreen(-1);
    }
    function liftCar(c, M) { const J = jackOf(c), a = carJackLift, b = carJackSide; carJackLift = J.lift; carJackSide = J.side; jackTilt(M); carJackLift = a; carJackSide = b; }

    function chiefFrame(track, w, h) {
      const step = realDt * (roadRacing() ? ROAD : DRIVE).pace[settings.pace];
      for (let i = 0; i < chief.speed && raceActive; i++) chiefStep(track, step);
      if (!raceActive) { chiefMode(false); return; }
      if (!BOOTH.view || (BOOTH.texT -= realDt) <= 0) { BOOTH.view = chiefView(); BOOTH.texT = 0.2; BOOTH.fresh = true; chiefDesk(); }
      const V = BOOTH.view; hudPos.textContent = `P${V.pos}/${cars.length}`; hudLap.textContent = `${V.lap}/${raceLaps}`; hudMph.textContent = Math.round(V.mph);
      { const B = BOOTH.place, focus = BOOTH.open >= 0 && BOOTH.open < LIVE; let near = 1e9; for (const c of cars) near = Math.min(near, Math.hypot(c.x / PX_M - B.x, c.y / PX_M - B.y)); const loud = Math.max(0, 1 - (near - 70) / 380); sfx.update(true, Math.min(1.1, player.speed / BASE_TOP_SPEED), 0, loud, 'track', racePhase); if (sfx.ready && sfx.engineGain) sfx.engineGain.gain.setTargetAtTime(focus ? 0.12 : 0.02 + 0.10 * loud, sfx.ctx.currentTime, 0.1); }
      ctx.clearRect(0, 0, w, h);
      if (C3.ready) renderBooth(realDt); else { // no 3D on this machine: the overhead view, with the same desk
        camX = player.x; camY = player.y; camAngle = 0; camZoom = 0.42; camScreenY = 0.4; ctx.save(); ctx.translate(w * 0.5, h * camScreenY); ctx.scale(camZoom, camZoom); ctx.translate(-camX, -camY); drawTrack(track); for (const c of cars) drawCar(c); ctx.restore(); applyDynamicLighting(w, h);
      }
    }
    function renderBooth(dt) {
      const T = THREE, gl = C3.gl, W = innerWidth, H = innerHeight; if (!BOOTH.built) { buildBooth(); BOOTH.screens.forEach((o, i) => { if (o.live) { o.cam = BOOTH.pick[i]; o.shown = -1; } }); }
      applyTod3D(); C3.t += dt; C3.n++; const list = C3.crewList = []; crewAround(player, list); const cx = BOOTH.cams.find((c) => c.name === 'PIT ROAD').x * PX_M; for (const c of [...cars].filter((q) => q.pit && q !== player).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))) if (list.length < 36) crewAround(c, list);
      while (C3.crew.length < Math.min(40, list.length)) { const f = crewFigure(C3.scene); C3.crew.push(f); }
      const P = placeCars3D(dt, true); (C3.q = C3.q || new T.Quaternion()).setFromRotationMatrix(P).invert(); C3.inSun.position.copy(C3.sunDir); 
      const B = BOOTH.place, front = { x: (B.x - B.nx * 85) * PX_M, y: (B.y - B.ny * 85) * PX_M, heading: 0 }, seen = BOOTH.open >= 0 && BOOTH.open < LIVE ? BOOTH.cams[BOOTH.screens[BOOTH.open].cam] : null; C3.shadeAt = seen && seen.chase ? seen.chase() : seen && seen.x !== undefined ? { x: (seen.aim ? seen.aim.x : seen.x) * PX_M, y: (seen.aim ? seen.aim.z : seen.y) * PX_M, heading: 0 } : seen ? player : front; shadeFrame(P);

      // camera screens take turns; one that is open big is redrawn every frame
      const show = (o, size) => { const cam = BOOTH.cams[o.cam]; if (o.shown !== o.cam) { drawTag(o); cam.fresh = true; } if (o.size !== size) { o.size = size; o.rt.setSize(MON.w * size, MON.h * size); } const now = C3.t, gone = Math.min(0.5, now - (cam.seen || 0)); cam.seen = now; aimCamera(cam, BOOTH.eye, gone); BOOTH.eye.updateMatrixWorld(true); sky(BOOTH.eye); gl.setRenderTarget(o.rt); gl.clear(); gl.render(C3.scene, BOOTH.eye); gl.setRenderTarget(null); };
      const sky = (c) => { C3.sky.position.copy(c.position); C3.sky.updateMatrixWorld(); };
      const big = BOOTH.open >= 0 && BOOTH.open < LIVE ? BOOTH.open : -1; if (big >= 0) { show(BOOTH.screens[big], 2); if (C3.n % 6 === 0) show(BOOTH.screens[(big + 1 + (BOOTH.n++ % (LIVE - 1))) % LIVE], 1); } else show(BOOTH.screens[BOOTH.n++ % LIVE], 1);
      if (BOOTH.fresh) { BOOTH.fresh = false; const s = BOOTH.screens; drawBoard(s[5], BOOTH.view, BOOTH.open === 5); drawCarScreen(s[6], BOOTH.view); } if (C3.n % 4 === 0 || !BOOTH.screens[7].M) drawMapScreen(BOOTH.screens[7], BOOTH.view);

      // where the chief is looking: around the room, or leaning in to one screen
      const desk = Math.min(H * 0.62, BOOTH.deskH || 178), vh = Math.max(120, H - desk), a = W / vh, cam = BOOTH.cam, out = BOOTH.out, tall = a < 1.25; BOOTH.zoom += ((BOOTH.open >= 0 ? 1 : 0) - BOOTH.zoom) * Math.min(1, dt * 7); if (BOOTH.open >= 0) BOOTH.last = BOOTH.open; const z = BOOTH.zoom < 0.003 ? 0 : smooth01(BOOTH.zoom);
      const fov = a > 1.7 ? 2 * Math.atan(1.13 / a) * 180 / Math.PI : tall ? 66 : 67; for (const c of [cam, out]) { c.aspect = a; c.fov = fov; }
      const E = BOOTH.e = BOOTH.e || new T.Euler(0, 0, 0, 'YXZ'), q0 = BOOTH.q0 = BOOTH.q0 || new T.Quaternion(), pos = cam.position.set(0, 0, 0); cam.up.set(0, 1, 0); E.set(-0.235 + BOOTH.pitch, BOOTH.yaw, 0, 'YXZ'); q0.setFromEuler(E);
      if (z > 0) { const o = BOOTH.screens[BOOTH.last], n = BOOTH.nv = BOOTH.nv || new T.Vector3(), c = BOOTH.cv = BOOTH.cv || new T.Vector3(); o.G.updateMatrixWorld(true); n.set(0, 0, 1).applyQuaternion(o.G.quaternion); const t = Math.tan(fov * Math.PI / 360), away = Math.max((o.h / 2 + 0.05) / t, (o.w / 2 + 0.03) / t / a); c.set(0, o.live ? -0.012 : 0, 0).applyQuaternion(o.G.quaternion).add(o.G.position).addScaledVector(n, away); pos.lerp(c, z); q0.slerp(o.G.quaternion, z); }
      cam.quaternion.copy(q0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      const yaw = Math.atan2(B.nx, B.ny); (BOOTH.qy = BOOTH.qy || new T.Quaternion()).setFromEuler(E.set(0, yaw, 0, 'YXZ')); out.position.copy(pos).applyQuaternion(BOOTH.qy); out.position.x += B.x; out.position.y += B.h; out.position.z += B.y; out.quaternion.copy(BOOTH.qy).multiply(q0); out.updateProjectionMatrix(); out.updateMatrixWorld(true);
      BOOTH.hemi.intensity = { day: 2.0, sunset: 1.6, night: 0.75 }[timeOfDay]; BOOTH.sun.intensity = { day: 1.5, sunset: 1.0, night: 0.35 }[timeOfDay]; BOOTH.hemi.color.set(timeOfDay === 'sunset' ? '#ffe0c0' : timeOfDay === 'night' ? '#b9c8e6' : '#eef3fb');
      gl.setViewport(0, 0, W, H); gl.clear(); gl.setViewport(0, H - vh === 0 ? 0 : desk, W, vh); BOOTH.box = { w: W, h: vh };
      sky(out); gl.render(C3.scene, out); gl.clearDepth(); gl.render(BOOTH.scene, cam); gl.setViewport(0, 0, W, H);
      C3.slow += ((dt > 0.026 ? 1 : 0) - C3.slow) * 0.02; if (C3.slow > 0.6 && C3.n > 120) { if (shadeLevel() === 'high') C3.autoLow = true; else if (C3.scale > 0.6) { C3.scale = Math.max(0.6, C3.scale * 0.8); sizeCockpit(); } C3.slow = 0; }
    }

    // ---- The desk: buttons, keys and the radio log ----
    const $id = (q) => document.getElementById(q), SCREEN_KEYS = ['WINDOW', 'CAM 1', 'CAM 2', 'CAM 3', 'CAM 4', 'CAM 5', 'ORDER', 'CAR', 'MAP'];
    function buildViewKeys() {
      const bar = $id('chief-views'); if (!bar.childElementCount) {
        SCREEN_KEYS.forEach((t, i) => { const b = document.createElement('button'); b.className = 'hud-btn'; b.textContent = t; b.title = `Key ${i}`; b.addEventListener('click', () => lookAtScreen(i - 1)); bar.append(b); });
        const b = document.createElement('button'); b.className = 'hud-btn'; b.id = 'chief-speed'; b.title = 'How fast time passes'; b.style.marginLeft = '10px'; b.addEventListener('click', () => { chiefCommand('speed', { 1: 2, 2: 4, 4: 1 }[chief.speed]); b.textContent = `TIME ${chief.speed}×`; }); bar.append(b);
      } $id('chief-speed').textContent = `TIME ${chief.speed}×`;
    }
    function lookAtScreen(i) { BOOTH.open = i; BOOTH.fresh = !!BOOTH.view; [...$id('chief-views').children].forEach((b, k) => b.classList.toggle('on', k === i + 1)); $id('chief-zoom').classList.toggle('on', i >= 0 && i < LIVE); if (i >= 0 && i < LIVE) $id('chief-cam-name').textContent = BOOTH.cams[BOOTH.pick[i]].name; }
    function changeCam(d) { const i = BOOTH.open; if (i < 0 || i >= LIVE) return; const n = BOOTH.cams.length; BOOTH.pick[i] = (BOOTH.pick[i] + d + n) % n; if (BOOTH.built) BOOTH.screens[i].cam = BOOTH.pick[i]; lookAtScreen(i); }
    $id('chief-prev').addEventListener('click', () => changeCam(-1)); $id('chief-next').addEventListener('click', () => changeCam(1));
    $id('chief-box').addEventListener('click', () => { chiefCommand('box', !chief.box); chiefDesk(); });
    for (const b of document.querySelectorAll('[data-tire]')) b.addEventListener('click', () => { chiefCommand('tire', b.dataset.tire); chiefDesk(); });
    for (const b of document.querySelectorAll('[data-tires]')) b.addEventListener('click', () => { chiefCommand('tires', b.dataset.tires); chiefDesk(); });
    for (const b of document.querySelectorAll('[data-fuel]')) b.addEventListener('click', () => { chiefCommand('fuel', b.dataset.fuel); chiefDesk(); });
    for (const b of document.querySelectorAll('[data-fix]')) b.addEventListener('click', () => { chiefCommand('fix', b.dataset.fix === '1'); chiefDesk(); });
    window.addEventListener('keydown', (e) => { if (!chiefOn || e.repeat || settingsOpen()) return; const k = e.key.toLowerCase(); if (k === 'b') { chiefCommand('box', !chief.box); chiefDesk(); } if (/^[0-8]$/.test(k)) lookAtScreen(+k - 1); if (k === 'arrowleft') changeCam(-1); if (k === 'arrowright') changeCam(1); });

    function chiefDesk() {
      const o = chief.order, V = BOOTH.view || chiefView(), set = (el, t) => { if (el.textContent !== t) el.textContent = t; }, n = tireCount(o), all = CORNERS.every((k) => o.tires[k]), left = n === 2 && o.tires.LF && o.tires.LR, right = n === 2 && o.tires.RF && o.tires.RR;
      BOOTH.deskH = $id('chief-desk').offsetHeight; document.body.style.setProperty('--desk', BOOTH.deskH + 'px');
      const press = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
      for (const b of document.querySelectorAll('[data-tire]')) press(b, o.tires[b.dataset.tire]); for (const b of document.querySelectorAll('[data-tires]')) press(b, { all, left, right, none: !n }[b.dataset.tires]); for (const b of document.querySelectorAll('[data-fuel]')) press(b, o.fuel === b.dataset.fuel); for (const b of document.querySelectorAll('[data-fix]')) press(b, o.fix === (b.dataset.fix === '1'));
      const btn = $id('chief-box'), p = player.pit; btn.disabled = !!p; btn.classList.toggle('called', chief.box && !p); set(btn, p ? 'IN THE PITS' : chief.box ? 'CANCEL, STAY OUT' : 'BOX THIS LAP');
      set($id('chief-call-note'), p ? (p.phase === 'serve' ? 'Car is in the stall.' : p.phase === 'in' ? 'Coming down pit road. You can still change the order.' : 'Rejoining the race.') : racePhase !== 'racing' ? 'Waiting for the green flag.' : `${chief.box ? 'Driver will turn in' : 'Pit entry'} in ${Math.max(0, V.toEntry).toFixed(0)} s.${V.boxBy ? ` Fuel lasts to lap ${V.boxBy}.` : ' Fuel is good to the end.'}`);
      const S = V.service, box = $id('chief-crew'), P = V.plan; let a, b, k = 0; if (S) { const done = Object.keys(S.done); a = `Working: ${S.t.toFixed(1)} s of about ${S.plan.total.toFixed(1)} s`; b = `${done.length ? done.join(' ') + ' changed. ' : ''}${S.plan.fuel ? `Fuel ${player.fuel.toFixed(0)}%. ` : ''}${S.plan.fix ? `Damage ${player.damage.toFixed(0)}%.` : ''}`; k = Math.min(1, S.t / S.plan.total); }
      else { a = `Ready: ${tireWords(o)}, ${fuelWords(o)}.`; b = `About ${P.total.toFixed(1)} s in the stall${P.fix ? `, with ${P.fix.toFixed(1)} s of repairs` : ''}.${chief.lastStop && player.stops ? ` Last stop ${chief.lastStop.t.toFixed(1)} s.` : ''}`; }
      const html = a + '|' + b; if (box.dataset.t !== html) { box.dataset.t = html; box.textContent = a; const s = document.createElement('small'); s.textContent = b; box.append(s); } $id('chief-crew-bar').style.width = k * 100 + '%';
      if (BOOTH.logN !== chief.radioN) { BOOTH.logN = chief.radioN; const log = $id('chief-log'); log.replaceChildren(...chief.radio.slice(-25).map((m) => { const d = document.createElement('div'), t = document.createElement('b'); d.className = m.who + (m.alarm ? ' alarm' : ''); t.textContent = `L${m.lap} ${{ driver: 'DRIVER', chief: 'YOU', crew: 'CREW' }[m.who]}`; d.append(t, m.text); return d; })); log.scrollTop = log.scrollHeight; }
    }

    // Drag to look around the booth, click a screen to lean in, click again to sit back
    { const cv = document.getElementById('game'); let id = null, x0 = 0, y0 = 0, a0 = 0, b0 = 0, moved = 0;
      cv.addEventListener('pointerdown', (e) => { if (!chiefOn) return; sfx.init(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; a0 = BOOTH.yaw; b0 = BOOTH.pitch; moved = 0; cv.setPointerCapture(id); });
      cv.addEventListener('pointermove', (e) => { if (e.pointerId !== id || !chiefOn) return; const dx = e.clientX - x0, dy = e.clientY - y0; moved = Math.max(moved, Math.hypot(dx, dy)); if (moved > 6 && BOOTH.open < 0) { BOOTH.yaw = Math.max(-1.05, Math.min(1.05, a0 + dx * 0.0028)); BOOTH.pitch = Math.max(-0.45, Math.min(0.4, b0 + dy * 0.0028)); } });
      const end = (e) => { if (e.pointerId !== id) return; id = null; if (chiefOn && moved <= 6 && e.type === 'pointerup') { if (BOOTH.open >= 0) lookAtScreen(-1); else { const i = screenAt(e.clientX, e.clientY); if (i >= 0) lookAtScreen(i); } } }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); }
    /** Which screen is under the pointer, -1 for none */
    function screenAt(x, y) {
      if (!BOOTH.built || !BOOTH.box) return -1; const v = new THREE.Vector3();
      for (let i = 0; i < BOOTH.screens.length; i++) { const o = BOOTH.screens[i], pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { v.set(a * o.w / 2, b * o.h / 2, 0); o.G.localToWorld(v); v.project(BOOTH.cam); return [(v.x + 1) / 2 * BOOTH.box.w, (1 - v.y) / 2 * BOOTH.box.h, v.z]; }); if (pts.some((p) => p[2] > 1)) continue; let inside = true, s = 0; for (let k = 0; k < 4; k++) { const p = pts[k], q = pts[(k + 1) % 4], c = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); if (s && Math.sign(c) !== s) { inside = false; break; } s = Math.sign(c); } if (inside) return i; }
      return -1;
    }
