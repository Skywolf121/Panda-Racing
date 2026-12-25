// =========================================================================
    // 8C. IN-CAR VIEW: real 3D Daytona + stock cars + cockpit (three.js, all shapes and textures made in code)
    // Same world as the overhead view: metres = world px / PX_M. three axes: x = x, z = y, y = height.
    // =========================================================================
    const C3 = { ready: false, failed: false, on: false };

    /** Oval frame at a point in metres: distance out from the centreline, half width, banking */
    function ovalFrameAt(x, y) {
      const O = DAY.oval, n = O.length; let b = 0, bd = 1e18;
      for (let i = 0; i < n; i += 9) { const d = (O[i][0] - x) ** 2 + (O[i][1] - y) ** 2; if (d < bd) { bd = d; b = i; } }
      for (let k = -9, c = b; k <= 9; k++) { const i = (c + k + n) % n, d = (O[i][0] - x) ** 2 + (O[i][1] - y) ** 2; if (d < bd) { bd = d; b = i; } }
      const seg = (i) => {
        const p = O[i], q = O[(i + 1) % n], tx = q[0] - p[0], ty = q[1] - p[1], L = Math.hypot(tx, ty) || 1;
        return { p, q, L, tx: tx / L, ty: ty / L, t: ((x - p[0]) * tx + (y - p[1]) * ty) / (L * L) };
      };
      let s = seg(b); if (s.t < 0) { b = (b - 1 + n) % n; s = seg(b); }
      const t = Math.max(0, Math.min(1, s.t)), lat = -(x - s.p[0]) * s.ty + (y - s.p[1]) * s.tx;
      return { i: b, lat, hw: (s.p[2] + (s.q[2] - s.p[2]) * t) / 2, bank: s.p[3] + (s.q[3] - s.p[3]) * t };
    }
    /** Ground height in metres: flat infield, real banking between the yellow line and the wall, grass bank outside */
    function groundHeight(x, y) {
      const f = ovalFrameAt(x, y), up = f.lat + f.hw;
      if (up <= 0) return 0;
      const top = 2 * f.hw * Math.tan(f.bank * Math.PI / 180);
      if (up <= 2 * f.hw + 0.8) return Math.min(up, 2 * f.hw) * Math.tan(f.bank * Math.PI / 180);
      return top * Math.max(0, 1 - (up - 2 * f.hw - 0.8) / 15);
    }

    /** Collects quads and triangles into one mesh */
    class MeshMaker {
      constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
      tri(a, b, c, col, ua, ub, uc, face) {
        let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
        if (face && nx * face[0] + ny * face[1] + nz * face[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; nx = -nx; ny = -ny; nz = -nz; }
        this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); }
        this.u.push(...(ua || [0, 0]), ...(ub || [0, 0]), ...(uc || [0, 0]));
      }
      quad(a, b, c, d, col = [1, 1, 1], uv = null, face = null) {
        const q = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.tri(a, b, c, col, q[0], q[1], q[2], face); this.tri(a, c, d, col, q[0], q[2], q[3], face);
      }
      /** Box centred at x,z standing on y0; ang turns it about the vertical */
      box(x, y0, z, l, h, w, ang, col, topCol = col) {
        const c = Math.cos(ang), s = Math.sin(ang), P = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c], a = l / 2, b = w / 2, y1 = y0 + h;
        this.quad(P(-a, y1, -b), P(a, y1, -b), P(a, y1, b), P(-a, y1, b), topCol, null, [0, 1, 0]);
        this.quad(P(-a, y0, -b), P(a, y0, -b), P(a, y1, -b), P(-a, y1, -b), col, null, [s, 0, -c]);
        this.quad(P(-a, y0, b), P(a, y0, b), P(a, y1, b), P(-a, y1, b), col, null, [-s, 0, c]);
        this.quad(P(-a, y0, -b), P(-a, y0, b), P(-a, y1, b), P(-a, y1, -b), col, null, [-c, 0, -s]);
        this.quad(P(a, y0, -b), P(a, y0, b), P(a, y1, b), P(a, y1, -b), col, null, [c, 0, s]);
      }
      geo() {
        const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
        g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('uv', new F(this.u, 2)); g.setAttribute('color', new F(this.c, 3));
        return g;
      }
    }
    const hexLin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

    function canvasTex(w, h, paint, repeat = true) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = C3.aniso; return t;
    }

    /** Adds large soft variation (and mowing stripes) so nothing looks tiled */
    function macroVary(mat, amt, stripes) {
      mat.shadeKey = 'vary' + amt + (stripes ? 's' : '');   // each strength needs its own shader
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.0)).xz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec2 vWp;
          float h21(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
          float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`)
          .replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb *= 1.0 + ${amt.toFixed(3)} * (vn(vWp / 13.0) + vn(vWp / 57.0) - 1.0);
          ${stripes ? 'if (abs(vWp.x) < 860.0 && abs(vWp.y) < ' + (DAY.id === 'pocono' ? '580.0' : '500.0') + ') diffuseColor.rgb *= mod(vWp.x, 24.0) < 12.0 ? 1.07 : 0.95;' : ''}`);
      };
      return mat;
    }

    /** Fill nested outlines (even-odd) as flat triangles */
    function flatShape(mk, sets, y = 0) {
      const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
      const V = (r) => { const q = r.pts.slice(); const a = q[0], b = q[q.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02) q.pop(); return q.map((p) => new THREE.Vector2(p[0], p[1])); };
      const up = (o, k) => k.x0 <= o.x0 && k.x1 >= o.x1 && k.y0 <= o.y0 && k.y1 >= o.y1 && o !== k && inside(o.pts[0], k.pts);
      const par = sets.map((o) => sets.filter((k) => up(o, k))), white = [1, 1, 1];
      sets.forEach((o, i) => {
        if (par[i].length % 2) return;
        const outer = V(o), holes = sets.filter((h, j) => par[j].length === par[i].length + 1 && par[j].includes(o)).map(V);
        const all = outer.concat(...holes);
        for (const f of THREE.ShapeUtils.triangulateShape(outer, holes)) {
          const [a, b, c] = f.map((k) => all[k]);
          mk.tri([a.x, y, a.y], [b.x, y, b.y], [c.x, y, c.y], white, [a.x / 4, a.y / 4], [b.x / 4, b.y / 4], [c.x / 4, c.y / 4], [0, 1, 0]);
        }
      });
    }
    function flatLine(mk, pts, w, col, y = 0, dash = 0, gap = 0) {
      let s = 0;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-4) continue;
        const nx = -dy / L * w / 2, ny = dx / L * w / 2, put = (t0, t1) => {
          const p = [a[0] + dx * t0, a[1] + dy * t0], q = [a[0] + dx * t1, a[1] + dy * t1];
          mk.quad([p[0] + nx, y, p[1] + ny], [q[0] + nx, y, q[1] + ny], [q[0] - nx, y, q[1] - ny], [p[0] - nx, y, p[1] - ny], col, null, [0, 1, 0]);
        };
        if (!dash) put(0, 1);
        else for (let d = -(s % (dash + gap)); d < L; d += dash + gap) { const t0 = Math.max(0, d / L), t1 = Math.min(1, (d + dash) / L); if (t1 > t0) put(t0, t1); }
        s += L;
      }
    }

    // ---- The world ----------------------------------------------------------------------
    function buildWorld3D(scene) {
      const rnd = makeRng(90210), T = THREE, Lam = (o) => new T.MeshLambertMaterial(o);
      const add = (mk, mat, order) => { const m = new T.Mesh(mk.geo ? mk.geo() : mk, mat); m.matrixAutoUpdate = false; if (order !== undefined) m.renderOrder = order; scene.add(m); return m; };
      const speck = (base, spread, n, sz) => (g, w, h) => { g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = base + (rnd() - 0.5) * spread | 0; g.fillStyle = `rgba(${v},${v},${v},0.8)`; const s = 1 + rnd() * sz; g.fillRect(rnd() * w, rnd() * h, s, s); } };
      const asphaltTex = canvasTex(512, 512, (g, w, h) => { speck(222, 95, 26000, 1.6)(g, w, h); g.strokeStyle = 'rgba(120,120,125,0.35)'; for (let k = 0; k < 5; k++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) g.lineTo(x += (rnd() - 0.5) * 60, y += rnd() * 26); g.stroke(); } });
      const grassTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d9dfcf'; g.fillRect(0, 0, w, h); for (let i = 0; i < 24000; i++) { const v = 165 + rnd() * 90 | 0; g.strokeStyle = `rgba(${v - 8},${v},${v - 40},0.55)`; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 5, y - 2 - rnd() * 6); g.stroke(); } });

      // Flat ground is painted back to front like the overhead map, so its edges stay razor sharp and never flicker
      let layer = -100;
      const flat = (mat) => { mat.depthTest = false; mat.depthWrite = false; if (mat.transparent) { mat.transparent = false; mat.blending = 5; mat.blendSrc = 204; mat.blendDst = 205; mat.blendSrcAlpha = 201; mat.blendDstAlpha = 205; } return mat; };
      const base = new MeshMaker(), G = 4200; base.quad([-G, 0, -G], [G, 0, -G], [G, 0, G], [-G, 0, G], [1, 1, 1], [[-G / 5, -G / 5], [G / 5, -G / 5], [G / 5, G / 5], [-G / 5, G / 5]], [0, 1, 0]);
      add(base, flat(macroVary(Lam({ color: PAL.grass, map: grassTex }), 0.34, true)), layer++);
      const paint = (sets, col, amt = 0.16, map = asphaltTex) => { const mk = new MeshMaker(); flatShape(mk, sets); add(mk, flat(macroVary(Lam({ color: col, map }), amt, false)), layer++); };
      if (W_WOOD.length) paint(W_WOOD, '#3f6535', 0.34, grassTex); paint(W_HWY, PAL.hwy); paint(W_LIGHT, PAL.light); paint(W_DARK, PAL.dark); paint(W_BEDS, PAL.grass2, 0.3, grassTex); paint(W_RUN, PAL.run); paint(W_TRACK, '#43474f');
      paint(W_WATER, '#2b6f8b', 0.3, canvasTex(256, 256, speck(235, 26, 1500, 5)));
      const lines = new MeshMaker(), white = hexLin('#e6e9ee'), yellow = hexLin('#e8b923');
      for (let i = 0; i < DAY.st.length; i += 4) flatLine(lines, [[DAY.st[i] / 10, DAY.st[i + 1] / 10], [DAY.st[i + 2] / 10, DAY.st[i + 3] / 10]], 0.12, white);
      W_HWYC.forEach((c, k) => { for (const s of [-1, 1]) { if (DAY.id === 'pocono') { flatLine(lines, offLine(c, s * 0.2), 0.15, yellow); flatLine(lines, offLine(c, s * 5.2), 0.15, white); continue; } flatLine(lines, offLine(c, s * 2), 0.2, yellow); flatLine(lines, offLine(c, s * (k ? 6.5 : 6)), 0.15, white, 0, 3, 9); } });
      const R = DAY.road, rn = R.length;
      for (const side of [-1, 1]) {
        let run = [];
        for (let i = 0; i <= rn; i++) {
          const p = R[i % rn], q = R[(i + 1) % rn], tx = q[0] - p[0], ty = q[1] - p[1], d = Math.hypot(tx, ty) || 1, o = side * (p[2] / 2 - 0.45), x = p[0] - ty / d * o, y = p[1] + tx / d * o;
          if (p[4] && !onOvalBand(x, y)) run.push([x, y]); else { if (run.length > 1) flatLine(lines, run, 0.16, white); run = []; }
        }
        if (run.length > 1) flatLine(lines, run, 0.16, white);
      }
      for (const k of KERBS) for (let h = 0; h < 2; h++) {
        const q = k.q, L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t];
        lines.quad(L(q[0], q[1], h / 2), L(q[0], q[1], (h + 1) / 2), L(q[3], q[2], (h + 1) / 2), L(q[3], q[2], h / 2), h ? hexLin('#f1f3f6') : hexLin('#cf2029'), null, [0, 1, 0]);
      }
      add(lines, flat(Lam({ vertexColors: true })), layer++);
      // Pit road paint, straight from the overhead painter, in 40 m sheets
      for (let x0 = PIT.x0 - 6; x0 < PIT.x1 + 28; x0 += 40) {
        const y0 = PIT.sheetY - 1, dy = 44, res = 25;
        const tex = canvasTex(1000, 1100, (g) => { g.setTransform(res, 0, 0, res, -x0 * res, -y0 * res); if (DAY.id === 'pocono') drawPoconoPaint(g, { x0, y0, x1: x0 + 40, y1: y0 + dy }); drawPitRoad(g, { x0, y0, x1: x0 + 40, y1: y0 + dy }, true); }, false);
        const mk = new MeshMaker(); mk.quad([x0, 0, y0], [x0 + 40, 0, y0], [x0 + 40, 0, y0 + dy], [x0, 0, y0 + dy], [1, 1, 1], [[0, 1], [1, 1], [1, 0], [0, 0]], [0, 1, 0]);
        add(mk, flat(Lam({ map: tex, transparent: true })), layer);
      }
      if (DAY.id === 'daytona') { const mk = new MeshMaker(); mk.quad([-24.2, 0, 434], [67.8, 0, 434], [67.8, 0, 468.7], [-24.2, 0, 468.7], [1, 1, 1], [[0, 1], [1, 1], [1, 0], [0, 0]], [0, 1, 0]);
        const t = new T.CanvasTexture(TRACK_ASSETS.sprites.daytonaEmblem); t.colorSpace = T.SRGBColorSpace; t.anisotropy = C3.aniso; add(mk, flat(Lam({ map: t, transparent: true })), layer); }
      // transparent paint must still come before the 3D things
      // --- banked oval surface
      const O = DAY.oval, n = O.length, frame = [], tan = (b) => Math.tan(b * Math.PI / 180); let s = 0;
      for (let i = 0; i <= n; i++) {
        const p = O[i % n], a = O[(i - 1 + n) % n], b = O[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1;
        if (i) s += Math.hypot(p[0] - O[i - 1][0], p[1] - O[i - 1][1]);
        frame.push({ x: p[0], y: p[1], nx: -ty / d, ny: tx / d, hw: p[2] / 2, t: tan(p[3]), top: p[2] * tan(p[3]), s });
      }
      const at = (f, o, h = 0) => { const u = Math.max(0, Math.min(2 * f.hw, o + f.hw)); return [f.x + f.nx * o, u * f.t + h, f.y + f.ny * o]; };
      C3.frame = frame; C3.at = at;
      const ovalTex = canvasTex(512, 1024, (g, w, h) => {
        speck(214, 90, 60000, 1.5)(g, w, h);
        for (const [u, ww, al] of [[0.17, 0.12, 0.30], [0.42, 0.12, 0.24], [0.68, 0.12, 0.18], [0.9, 0.08, 0.08]]) { const gr = g.createLinearGradient((u - ww) * w, 0, (u + ww) * w, 0); gr.addColorStop(0, 'rgba(10,11,14,0)'); gr.addColorStop(0.5, `rgba(10,11,14,${al})`); gr.addColorStop(1, 'rgba(10,11,14,0)'); g.fillStyle = gr; g.fillRect((u - ww) * w, 0, 2 * ww * w, h); }
        for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '15,16,20' : '245,245,250'},${0.02 + rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 60 + rnd() * 500); }
        { const q = g.createLinearGradient(w * 0.86, 0, w, 0); q.addColorStop(0, 'rgba(6,8,14,0)'); q.addColorStop(1, 'rgba(6,8,14,0.42)'); g.fillStyle = q; g.fillRect(w * 0.86, 0, w * 0.14, h); }   // shade at the foot of the wall
        g.strokeStyle = 'rgba(18,20,24,0.55)'; g.lineWidth = 2.2; for (const u of [0.305, 0.555, 0.8]) { g.beginPath(); g.moveTo(u * w, 0); for (let y = 0; y <= h; y += 32) g.lineTo(u * w + (y % h ? (rnd() - 0.5) * 3 : 0), y); g.stroke(); }
      });
      const oval = new MeshMaker(), paintO = new MeshMaker(), wall = new MeshMaker(), top = new MeshMaker(), fence = new MeshMaker(), posts = new MeshMaker(), bankG = new MeshMaker();
      const cw = [1, 1, 1], steel = hexLin('#7d8792');
      for (let i = 0; i < n; i++) {
        const a = frame[i], b = frame[i + 1], K = 4, v0 = a.s / 14, v1 = b.s / 14;
        for (let k = 0; k < K; k++) { const u0 = k / K, u1 = (k + 1) / K, o = (f, u) => -f.hw + 2 * f.hw * u + (u === 1 ? 0.3 : 0); oval.quad(at(a, o(a, u0)), at(b, o(b, u0)), at(b, o(b, u1)), at(a, o(a, u1)), cw, [[u0, v0], [u0, v1], [u1, v1], [u1, v0]], [0, 1, 0]); }
        const gap = DAY.id === 'daytona' && a.y < -300 && ((a.x > -135 && a.x < -78) || (a.x > -385 && a.x < -322));
        if (!gap) for (const o of [0.03, 0.33]) paintO.quad(at(a, -a.hw + o, 0.012), at(b, -b.hw + o, 0.012), at(b, -b.hw + o + 0.15, 0.012), at(a, -a.hw + o + 0.15, 0.012), DAY.id === 'pocono' ? white : yellow, null, [0, 1, 0]);
        // SAFER barrier, concrete, catch fence, grass bank
        const wa = (f, o, h) => [f.x + f.nx * (f.hw + o), f.top + h, f.y + f.ny * (f.hw + o)], inw = [-a.nx, 0, -a.ny];
        wall.quad(wa(a, 0.02, -0.15), wa(b, 0.02, -0.15), wa(b, 0.02, 1.07), wa(a, 0.02, 1.07), cw, [[-a.s / 48, -0.12], [-b.s / 48, -0.12], [-b.s / 48, 1], [-a.s / 48, 1]], inw);
        top.quad(wa(a, 0.02, 1.07), wa(b, 0.02, 1.07), wa(b, 0.95, 1.07), wa(a, 0.95, 1.07), hexLin('#c9ced4'), null, [0, 1, 0]);
        top.quad(wa(a, 0.95, 1.07), wa(b, 0.95, 1.07), wa(b, 0.95, -a.top), wa(a, 0.95, -a.top), hexLin('#aab1b8'), null, [a.nx, 0, a.ny]);
        fence.quad(wa(a, 0.75, 1.05), wa(b, 0.75, 1.05), wa(b, 0.75, 5.4), wa(a, 0.75, 5.4), cw, [[a.s / 1.5, 0], [b.s / 1.5, 0], [b.s / 1.5, 2.9], [a.s / 1.5, 2.9]]);
        fence.quad(wa(a, 0.75, 5.4), wa(b, 0.75, 5.4), wa(b, -0.35, 6.7), wa(a, -0.35, 6.7), cw, [[a.s / 1.5, 0], [b.s / 1.5, 0], [b.s / 1.5, 1.1], [a.s / 1.5, 1.1]]);
        if (i % 2 === 0) {
          const an = Math.atan2(a.ny, a.nx), q = wa(a, 0.86, 1.0); posts.box(q[0], q[1], q[2], 0.12, 4.5, 0.12, an, steel);
          const p0 = wa(a, 0.86, 5.4), p1 = wa(a, -0.35, 6.75), tx = -a.ny * 0.05, tz = a.nx * 0.05; posts.quad([p0[0] - tx, p0[1], p0[2] - tz], [p0[0] + tx, p0[1], p0[2] + tz], [p1[0] + tx, p1[1], p1[2] + tz], [p1[0] - tx, p1[1], p1[2] - tz], steel, null, inw);
        }
        for (const h of [2.2, 3.4, 4.6]) fence.quad(wa(a, 0.72, h), wa(b, 0.72, h), wa(b, 0.72, h + 0.03), wa(a, 0.72, h + 0.03), cw, [[0.02, 0.02], [0.03, 0.02], [0.03, 0.03], [0.02, 0.03]]);
        const ga = wa(a, 0.9, 0), gb = wa(b, 0.9, 0), ea = [a.x + a.nx * (a.hw + 16), -0.05, a.y + a.ny * (a.hw + 16)], eb = [b.x + b.nx * (b.hw + 16), -0.05, b.y + b.ny * (b.hw + 16)];
        if (a.top > 0.4) bankG.quad(ga, gb, eb, ea, cw, [[ga[0] / 5, ga[2] / 5], [gb[0] / 5, gb[2] / 5], [eb[0] / 5, eb[2] / 5], [ea[0] / 5, ea[2] / 5]], [0, 1, 0]);
      }
      { // start / finish line
        const a = frame[0], b = frame[1], ux = (b.x - a.x) / (b.s - a.s), uy = (b.y - a.y) / (b.s - a.s);
        for (let r = 0; r < 2; r++) for (let k = 0; k * 0.5 < 2 * a.hw; k++) {
          const o0 = -a.hw + k * 0.5, o1 = Math.min(a.hw, o0 + 0.5), P = (o, d) => { const q = at(a, o, 0.02); return [q[0] + ux * d, q[1], q[2] + uy * d]; };
          paintO.quad(P(o0, r * 0.5 - 0.5), P(o0, r * 0.5), P(o1, r * 0.5), P(o1, r * 0.5 - 0.5), (r + k) % 2 ? hexLin('#101318') : hexLin('#f4f6f8'), null, [0, 1, 0]);
        }
      }
      add(oval, macroVary(Lam({ color: '#474b52', map: ovalTex }), 0.14, false));
      add(paintO, Lam({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      const boards = canvasTex(2048, 64, (g, w, h) => {
        g.fillStyle = '#eef1f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4cad1'; for (let x = 0; x < w; x += 256) g.fillRect(x, 0, 3, h);
        g.textBaseline = 'middle'; g.textAlign = 'center';
        [[DAY.id === 'pocono' ? 'POCONO' : 'DAYTONA', '#123f8c', 256], ['APEX OVAL', '#b91c1c', 1280]].forEach(([t, c, x]) => { g.fillStyle = c; g.fillRect(x - 250, 0, 500, h); g.fillStyle = '#fff'; g.font = 'italic 900 50px system-ui'; g.fillText(t, x, h / 2 + 3); });
        g.fillStyle = 'rgba(20,22,26,0.16)'; for (let i = 0; i < 60; i++) g.fillRect(rnd() * w, h * (0.3 + rnd() * 0.5), 40 + rnd() * 160, 1 + rnd() * 3);
        g.fillStyle = 'rgba(20,22,26,0.30)'; g.fillRect(0, h - 7, w, 7);
      });
      add(wall, Lam({ map: boards })); add(top, Lam({ vertexColors: true })); add(posts, Lam({ vertexColors: true }));
      add(bankG, macroVary(Lam({ color: PAL.grass, map: grassTex }), 0.34, false));
      const net = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(205,212,220,0.9)'; g.lineWidth = 2; for (let k = -128; k <= 256; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.moveTo(k, 0); g.lineTo(k - 128, 128); g.stroke(); } });
      const fm = add(fence, Lam({ map: net, transparent: true, depthWrite: false, side: T.DoubleSide, opacity: 0.55 })); fm.renderOrder = 5;

      // --- infield walls and tyre barriers
      const inf = new MeshMaker(), tyre = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#16181c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 16) { g.fillStyle = (x / 32) % 4 < 1 ? '#d8dce1' : '#24272d'; g.fillRect(x + 1, y + 1, 30, 14); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, y + 11, 30, 4); } }), tw = new MeshMaker();
      const strip = (mk, pts, w, h, col, uk) => {
        for (let i = 0, d = 0; i + 1 < pts.length; i++) {
          const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, ny = (b[0] - a[0]) / L * w / 2, uv = [[d / uk, 0], [(d + L) / uk, 0], [(d + L) / uk, 1], [d / uk, 1]]; d += L;
          for (const k of [1, -1]) mk.quad([a[0] + nx * k, 0, a[1] + ny * k], [b[0] + nx * k, 0, b[1] + ny * k], [b[0] + nx * k, h, b[1] + ny * k], [a[0] + nx * k, h, a[1] + ny * k], col, uv, [nx * k, 0, ny * k]);
          mk.quad([a[0] + nx, h, a[1] + ny], [b[0] + nx, h, b[1] + ny], [b[0] - nx, h, b[1] - ny], [a[0] - nx, h, a[1] - ny], col.map((v) => v * 0.92), uv, [0, 1, 0]);
        }
      };
      for (const o of W_WALL) if (o.kind === 1) strip(inf, o.pts, 0.45, 0.95, hexLin('#dfe3e8'), 6); else if (o.kind === 2) strip(tw, o.pts, 1.3, 1.15, cw, 7);
      strip(inf, [[PIT.boxX0, PIT.wallY - 0.25], [PIT.boxX1, PIT.wallY - 0.25]], 0.45, 0.85, hexLin('#e9ecf0'), 6);
      // pit boxes: war wagons behind the wall
      for (let k = 0; k < PIT.stalls; k++) {
        const x = PIT.boxX1 - (k + 0.5) * PIT.boxLen, c = hexLin(RAINBOW_PIT_COLORS[k % 6].bay);
        inf.box(x, 0, PIT.boxY0 - 3.6, 3.2, 1.9, 1.7, 0, c, hexLin('#22262d')); inf.box(x, 2.9, PIT.boxY0 - 3.6, 3.6, 0.12, 2.3, 0, hexLin('#f3f5f7'));
        for (const [a, b] of [[-1.5, -0.8], [1.5, -0.8], [-1.5, 0.8], [1.5, 0.8]]) inf.box(x + a, 1.9, PIT.boxY0 - 3.6 + b, 0.07, 1.0, 0.07, 0, steel);
        for (let t = 0; t < 4; t++) inf.box(x - 1.2 + t * 0.8, 0, PIT.boxY0 - 1.8, 0.66, 0.66, 0.32, 0, hexLin('#17191d'));
        inf.box(x + 4.2, 0.85, PIT.boxY0 - 0.85, 0.06, 2.0, 0.06, 0, steel); inf.box(x + 4.2, 2.5, PIT.boxY0, 0.05, 0.7, 1.4, 0, c); // sign on a pole over the wall
      }
      // --- buildings
      const BC = [['#d7dbe0', '#eef0f3'], ['#cfcabf', '#e6e3da'], ['#33455e', '#e3e8ee'], ['#dfe3e8', '#eef1f4']];
      for (const o of W_BLD) {
        if (o.st === 4) { solarRow3D(inf, o); continue; }
        const an = o.a * Math.PI / 180, [w0, r0] = BC[o.st].map(hexLin), H = Math.max(3, o.h), win = hexLin('#1f2a38');
        inf.box(o.x, 0, o.y, o.l, H, o.w, an, w0, r0);
        if (o.st === 2) for (let f = 1; f + 2.4 < H; f += 3.2) inf.box(o.x, f, o.y, o.l + 0.1, 1.9, o.w + 0.1, an, hexLin('#5a86b4'));
        else if (o.st === 3) { inf.box(o.x, 0, o.y, o.l - 2, 3.4, o.w + 0.08, an, hexLin('#2b3440')); inf.box(o.x, H - 0.7, o.y, o.l + 0.2, 0.6, o.w + 0.2, an, hexLin('#1d4f9c')); }
        else inf.box(o.x, 1.1, o.y, o.l * 0.86, 1.1, o.w + 0.08, an, win), inf.box(o.x, 1.1, o.y, o.l + 0.08, 1.1, o.w * 0.8, an, win);
        if (H < 9) { // low pitched roof
          const c = Math.cos(an), si = Math.sin(an), wide = o.l >= o.w, P = (u, y, v) => { const [a, b] = wide ? [u, v] : [v, u]; return [o.x + a * c - b * si, y, o.y + a * si + b * c]; }, a = Math.max(o.l, o.w) / 2 + 0.4, b = Math.min(o.l, o.w) / 2 + 0.4, e = H + Math.min(2.4, b * 0.22);
          for (const k of [1, -1]) { inf.quad(P(-a, H, k * b), P(a, H, k * b), P(a, e, 0), P(-a, e, 0), r0, null, [0, 1, 0]); inf.tri(P(k * a, H, -b), P(k * a, H, b), P(k * a, e, 0), w0, null, null, null, [k * c * (wide ? 1 : 0) + (wide ? 0 : -k * si), 0, k * si * (wide ? 1 : 0) + (wide ? 0 : k * c)]); }
        }
      }
      // --- vehicles
      const veh = [new MeshMaker(), new MeshMaker(), new MeshMaker()], dk = hexLin('#141a22');
      veh[2].box(0, 0.35, 0, 1, 0.55, 1, 0, cw); veh[2].box(-0.04, 0.9, 0, 0.55, 0.48, 0.86, 0, dk, cw);
      veh[0].box(0, 0.5, 0, 1, 2.8, 1, 0, cw); veh[0].box(0.0, 1.7, 0, 0.84, 0.7, 1.02, 0, dk); veh[0].box(0.49, 1.5, 0, 0.03, 1.0, 0.86, 0, dk); veh[0].box(0, 0, 0, 0.94, 0.5, 0.9, 0, hexLin('#22262c')); veh[0].box(0.1, 3.3, 0, 0.12, 0.3, 0.4, 0, hexLin('#c5ccd4'));
      veh[1].box(-0.13, 1.1, 0, 0.74, 3.0, 1, 0, cw, hexLin('#e8ecf0')); veh[1].box(-0.13, 0, 0, 0.7, 1.1, 0.8, 0, hexLin('#1c2026')); veh[1].box(0.4, 0.6, 0, 0.19, 2.5, 0.92, 0, hexLin('#e6eaee')); veh[1].box(0.485, 1.9, 0, 0.03, 0.8, 0.8, 0, dk);
      const buckets = [[], [], []]; for (let i = 0; i < DAY.veh.length; i += 6) buckets[DAY.veh[i + 5] - 1].push(i);
      const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), col = new T.Color();
      buckets.forEach((b, k) => {
        const mk = k === 0 ? veh[0] : k === 1 ? veh[1] : veh[2], im = new T.InstancedMesh(mk.geo(), Lam({ vertexColors: true }), b.length), cols = k === 0 ? RV_COL.map((c) => c[0]) : k === 1 ? HAUL_COL : CAR_COL;
        b.forEach((i, j) => {
          const x = DAY.veh[i] / 10, y = DAY.veh[i + 1] / 10; Q.setFromAxisAngle(UP, -DAY.veh[i + 4] * Math.PI / 180);
          M.compose(new T.Vector3(x, 0, y), Q, new T.Vector3(DAY.veh[i + 2] / 10, 1, DAY.veh[i + 3] / 10)); im.setMatrixAt(j, M); im.setColorAt(j, col.set(cols[(i / 6 * 37 + (i / 6 >> 3)) % cols.length | 0]));
        });
        im.frustumCulled = false; scene.add(im);
      });
      // --- grandstand
      const S = DAY.stand, st = new MeshMaker(), seat = new MeshMaker(), glass = new MeshMaker(), midS = S.length / 2, c0 = Math.floor(midS - 9), c1 = Math.ceil(midS + 9);
      const seatTex = canvasTex(256, 1024, (g, w, h) => { // one 6 m section: a stair, then rows of seats and fans
        g.fillStyle = '#5d6672'; g.fillRect(0, 0, w, h); const cols = ['#a83238', '#2c5aa0', '#cda032', '#d8dce1', '#3f7fc0'], shirts = ['#d8dce1', '#b3262d', '#1f4f9c', '#e8b923', '#222831', '#7c8794', '#3f8f4f', '#e07b2c'], skin = ['#e3b08f', '#c98d68', '#8d5a3c', '#f0c7a8'];
        for (let r = 0; r < 26; r++) { const y = r * h / 26; g.fillStyle = 'rgba(20,24,30,0.5)'; g.fillRect(0, y + 32, w, 8);
          for (let k = 0; k < 11; k++) { const x = 24 + k * 20.5; g.fillStyle = cols[Math.floor(rnd() * 5)]; g.fillRect(x, y + 14, 17, 17); if (rnd() < 0.62) { g.fillStyle = shirts[Math.floor(rnd() * 8)]; g.fillRect(x + 2, y + 9, 13, 17); g.fillStyle = skin[Math.floor(rnd() * 4)]; g.beginPath(); g.arc(x + 8.5, y + 6, 5, 0, 7); g.fill(); if (rnd() < 0.5) { g.fillStyle = shirts[Math.floor(rnd() * 8)]; g.fillRect(x + 4, y, 9, 4); } } } }
        g.fillStyle = '#c9ced5'; g.fillRect(0, 0, 18, h); g.fillStyle = 'rgba(30,36,44,0.4)'; for (let y = 0; y < h; y += 20) g.fillRect(0, y, 18, 4);
      });
      const facade = canvasTex(2048, 128, (g, w, h) => { g.fillStyle = '#173f86'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8b923'; g.fillRect(0, h - 10, w, 10); g.fillStyle = '#fff'; g.font = 'italic 900 92px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(DAY.id === 'pocono' ? 'POCONO' : 'DAYTONA', w * 0.25, h / 2); g.font = '800 56px system-ui'; g.fillText(DAY.id === 'pocono' ? 'THE TRICKY TRIANGLE' : 'WORLD CENTER OF RACING', w * 0.75, h / 2); }), fac = new MeshMaker();
      const hTop = S.map((p) => { const f = ovalFrameAt(p[0], p[1]); return 2 * f.hw * tan(f.bank); });
      if (DAY.id === 'pocono') poconoStand3D(st, seat, fac, glass);
      else for (let i = 0; i + 1 < S.length; i++) {
        const a = S[i], b = S[i + 1], P = (q, d, h, k) => [q[0] + q[2] * d, h + hTop[k], q[1] + q[3] * d], fr = [-a[2], 0, -a[3]], bk = [a[2], 0, a[3]], lite = hexLin('#b9c0c8'), mid2 = hexLin('#8a929c');
        const Z = (mk, d0, h0, d1, h1, c, uv, face) => mk.quad(P(a, d0, h0, i), P(b, d0, h0, i + 1), P(b, d1, h1, i + 1), P(a, d1, h1, i), c, uv, face);
        const U = [[(i % 2) / 2, 0], [(i % 2 + 1) / 2, 0], [(i % 2 + 1) / 2, 1], [(i % 2) / 2, 1]], center = i >= c0 && i < c1, u0 = i / 14, u1 = (i + 1) / 14;
        Z(st, 7.5, -8, 7.5, 2.6, lite, null, fr); Z(st, 7.5, 2.6, 9, 2.6, lite, null, [0, 1, 0]);
        Z(seat, 9, 2.6, 34, 14.5, cw, U, [0, 1, 0]); Z(st, 34, 14.5, 40, 14.5, mid2, null, [0, 1, 0]);
        if (!center) {
          Z(st, 40, 14.5, 40, 17.2, hexLin('#39424f'), null, fr); Z(fac, 39.8, 17, 39.8, 20.6, cw, [[-u0, 0], [-u1, 0], [-u1, 1], [-u0, 1]], fr); Z(seat, 40, 20.4, 69, 38, cw, U, [0, 1, 0]);
          Z(st, 69, 38, 69, 41.5, hexLin('#dfe4ea'), null, fr); Z(st, 67, 41.5, 75, 42.5, hexLin('#eef1f4'), null, [0, 1, 0]); Z(st, 67, 41.5, 67, 40.9, hexLin('#1d4f9c'), null, fr); Z(st, 74.5, -8, 74.5, 42.4, hexLin('#cbd2da'), null, bk);
        } else {
          Z(st, 38, 14.5, 38, 46, hexLin('#dfe4ea'), null, fr); for (let f = 17; f < 44; f += 4.4) Z(glass, 37.9, f, 37.9, f + 3, cw, null, fr); Z(st, 37, 46, 75, 46, hexLin('#eef1f4'), null, [0, 1, 0]); Z(st, 74.5, -8, 74.5, 46, hexLin('#cbd2da'), null, bk);
        }
        for (const e of [0, S.length - 2]) if (i === e) { const q = e ? b : a, k = e ? i + 1 : i, fx = [e ? 1 : -1, 0, 0], g = hexLin('#aeb6bf'), quadE = (d0, h0, d1, h1) => st.quad(P(q, d0, -8, k), P(q, d1, -8, k), P(q, d1, h1, k), P(q, d0, h0, k), g, null, fx); quadE(7.5, 2.6, 34, 14.5); quadE(34, 14.5, 40, 14.5); quadE(40, 20.4, 69, 38); quadE(69, 41.6, 74.5, 42.4); }
      }
      { const f = frame[0], an = Math.atan2(f.ny, f.nx), P = (o, h) => [f.x + f.nx * (f.hw + o), f.top + h, f.y + f.ny * (f.hw + o)]; let q = P(1.6, 0); st.box(q[0], q[1], q[2], 2.6, 4.2, 3.4, an, hexLin('#e6eaef')); q = P(0.9, 4.2); st.box(q[0], q[1], q[2], 3.2, 1.0, 3.6, an, hexLin('#c5262f')); q = P(1.4, 7.4); st.box(q[0], q[1], q[2], 3.6, 0.2, 4.2, an, hexLin('#1d4f9c')); q = P(0.6, 5.2); st.box(q[0], q[1], q[2], 0.4, 1.1, 0.5, an, hexLin('#f3f5f7')); q = P(0.6, 6.3); st.box(q[0], q[1], q[2], 0.26, 0.28, 0.26, an, hexLin('#d9a37f')); q = P(-0.3, 5.7); st.box(q[0], q[1], q[2], 0.05, 0.9, 1.2, an, hexLin('#1fa34a')); }
      add(st, Lam({ vertexColors: true })); add(seat, Lam({ map: seatTex })); add(fac, Lam({ map: facade })); C3.glassMat = Lam({ color: '#5b86b3', emissive: '#000000' }); add(glass, C3.glassMat);
      add(inf, Lam({ vertexColors: true })).userData.foot = [2.6, 0.42]; add(tw, Lam({ map: tyre })).userData.foot = [0.9, 0.45];

      // --- trees and palms: crossed cards
      const leaf = (palm) => canvasTex(256, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.fillStyle = '#6b5840';
        if (palm) { g.fillRect(122, 60, 11, 196); for (let k = 0; k < 15; k++) { const a = -Math.PI * (k / 14), L = 74 + rnd() * 26; g.strokeStyle = ['#3d6b2f', '#4d7f3a', '#2f5626'][k % 3]; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 62); g.quadraticCurveTo(128 + Math.cos(a) * L * 0.7, 62 + Math.sin(a) * L * 0.75, 128 + Math.cos(a) * L, 62 + Math.sin(a) * L * 0.4 + 26); g.stroke(); } }
        else { g.fillRect(120, 150, 16, 106); for (let k = 0; k < 150; k++) { const t = k / 150, a = rnd() * 7, r = Math.sqrt(rnd()) * 92, v = 0.7 + t * 0.6; g.fillStyle = `rgb(${46 * v | 0},${84 * v | 0},${38 * v | 0})`; g.beginPath(); g.arc(128 + Math.cos(a) * r * 1.05 - t * 9, 100 + Math.sin(a) * r * 0.86 - t * 12, 13 + rnd() * 15, 0, 7); g.fill(); } }
      }, false);
      const card = new MeshMaker(); for (const k of [0, 1]) { const x = k ? 0 : 0.5, z = k ? 0.5 : 0; card.quad([-x, 0, -z], [x, 0, z], [x, 1, z], [-x, 1, -z], cw, null, null); } const cg = card.geo(); { const nn = cg.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); }
      const TR = [[], []]; for (let i = 0; i < DAY.trees.length; i += 4) TR[DAY.trees[i + 2] < 27 ? 1 : 0].push(i);
      TR.forEach((b, palm) => {
        const im = new T.InstancedMesh(cg, Lam({ map: leaf(palm), alphaTest: 0.45, side: T.DoubleSide }), b.length);
        b.forEach((i, j) => { const x = DAY.trees[i] / 10, y = DAY.trees[i + 1] / 10, r = DAY.trees[i + 2] / 10, h = palm ? 9 + (i * 7 % 40) / 10 : r * 2.5; Q.setFromAxisAngle(UP, i * 1.3); M.compose(new T.Vector3(x, groundHeight(x, y), y), Q, new T.Vector3(palm ? 6.5 : r * 2.4, h, palm ? 6.5 : r * 2.4)); im.setMatrixAt(j, M); im.setColorAt(j, col.setHSL(0.28, 0.1, 0.78 + (i * 13 % 20) / 100)); });
        im.frustumCulled = false; scene.add(im);
      });
      { // distant tree line
        const tl = canvasTex(1024, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 0; k < 420; k++) { const v = 0.75 + rnd() * 0.5, x = rnd() * w, r = 6 + rnd() * 13; g.fillStyle = `rgb(${48 * v | 0},${78 * v | 0},${46 * v | 0})`; for (const o of [-w, 0, w]) { g.beginPath(); g.arc(x + o, h - 12 - rnd() * 22, r, 0, 7); g.fill(); } } g.fillStyle = '#34552f'; g.fillRect(0, h - 14, w, 14); }), mk = new MeshMaker(), Rr = 1750;
        tl.wrapT = 1001; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, b = (k + 1) / 72 * Math.PI * 2; mk.quad([Math.cos(a) * Rr, -1, Math.sin(a) * Rr], [Math.cos(b) * Rr, -1, Math.sin(b) * Rr], [Math.cos(b) * Rr, 27, Math.sin(b) * Rr], [Math.cos(a) * Rr, 27, Math.sin(a) * Rr], cw, [[k / 3, 0], [(k + 1) / 3, 0], [(k + 1) / 3, 1], [k / 3, 1]], [-Math.cos(a), 0, -Math.sin(a)]); }
        const m = add(mk, Lam({ map: tl, transparent: true, side: T.DoubleSide, depthWrite: false })); m.renderOrder = -10;
      }
      // --- light towers
      const pole = new MeshMaker(), lampPts = [];
      lampPosts(pole, lampPts, steel);
      C3.poleMesh = add(pole, Lam({ vertexColors: true }));
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lampPts, 3));
      C3.lamps = new T.Points(lg, new T.PointsMaterial({ size: 11, map: canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,250,232,0.9)'); r.addColorStop(0.4, 'rgba(220,232,255,0.22)'); r.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, false), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      C3.lamps.frustumCulled = false; C3.lamps.renderOrder = 6; scene.add(C3.lamps);
    }

    // ---- Sky -----------------------------------------------------------------------------
    function buildSky(scene) {
      const T = THREE; C3.sky = new T.Mesh(new T.SphereGeometry(3600, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, fog: false,
        uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, cloud: { value: new T.Color() }, sun: { value: new T.Vector3() }, sunC: { value: new T.Color() }, stars: { value: 0 }, cover: { value: 0.5 } },
        vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 d; uniform vec3 top, hor, cloud, sun, sunC; uniform float stars, cover;
          float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
          float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
          void main() { vec3 v = normalize(d); float y = max(v.y, 0.0); vec3 c = mix(hor, top, pow(y, 0.45));
            float s = max(dot(v, sun), 0.0); c += sunC * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.28 + pow(s, 4.0) * 0.10);
            if (v.y > 0.015) { vec2 q = v.xz / (v.y + 0.12) * 2.1 + 40.0; float k = smoothstep(cover, cover + 0.28, fbm(q)) * smoothstep(0.015, 0.16, v.y); c = mix(c, cloud * (0.86 + 0.22 * fbm(q * 2.0 + 3.0)) + sunC * pow(s, 6.0) * 0.25, k * 0.85);
              if (stars > 0.0) { vec2 g = v.xz / (v.y + 0.3) * 90.0; float r = h(floor(g)); c += stars * step(0.985, r) * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * (1.0 - k); } }
            gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>
          }`.replace('vec4(c, 1.0); #include', 'vec4(c, 1.0);\n#include') }));
      C3.sky.renderOrder = -200; C3.sky.frustumCulled = false; scene.add(C3.sky);
    }
    const TOD3 = {
      day: { top: '#2f6fc0', hor: '#c3daee', cloud: '#ffffff', sunC: '#fff3d6', dir: [-0.45, 0.72, 0.42], sun: 3.1, sky: '#cfe2f7', gnd: '#7a7d6c', amb: 1.5, fog: '#c3d6e6', f0: 250, f1: 4200, stars: 0, cover: 0.5, lamps: 0, dash: 0.75 },
      sunset: { top: '#33508f', hor: '#f2a765', cloud: '#f0a184', sunC: '#ffb765', dir: [-0.86, 0.16, 0.42], sun: 2.9, sky: '#d6b3b8', gnd: '#6d5c50', amb: 1.35, fog: '#dba57f', f0: 250, f1: 3600, stars: 0, cover: 0.44, lamps: 0.45, dash: 1.0 },
      night: { top: '#040711', hor: '#1d2942', cloud: '#141c2e', sunC: '#000000', dir: [0.15, 0.95, 0.2], sun: 2.5, sky: '#b9c8e4', gnd: '#4a505b', amb: 1.25, fog: '#141d30', f0: 160, f1: 2300, stars: 0.8, cover: 0.52, lamps: 1, dash: 0.42 },
    };
    function applyTod3D() {
      const k = TOD3[timeOfDay]; if (C3.tod === timeOfDay) return; C3.tod = timeOfDay; shadeTod(k);
      const u = C3.sky.material.uniforms; u.top.value.set(k.top); u.hor.value.set(k.hor); u.cloud.value.set(k.cloud); u.sunC.value.set(k.sunC); u.sun.value.set(...k.dir).normalize(); u.stars.value = k.stars; u.cover.value = k.cover;
      C3.sun.position.set(...k.dir).normalize(); C3.sun.intensity = k.sun; C3.sun.color.set(timeOfDay === 'night' ? '#e6eeff' : k.sunC); C3.hemi.color.set(k.sky); C3.hemi.groundColor.set(k.gnd); C3.hemi.intensity = k.amb;
      C3.scene.fog.color.set(k.fog); C3.scene.fog.near = k.f0; C3.scene.fog.far = k.f1; C3.lamps.visible = k.lamps > 0; C3.lamps.material.opacity = k.lamps;
      C3.glassMat.emissive.set(timeOfDay === 'day' ? '#000000' : '#8f7f55'); C3.inSun.intensity = k.sun * 0.95; C3.inSun.color.copy(C3.sun.color); C3.inHemi.color.set(k.sky); C3.inHemi.intensity = k.amb * k.dash * 2.3; C3.sunDir = new THREE.Vector3(...k.dir).normalize();
    }

    // ---- Stock cars ------------------------------------------------------------------------
    // Local axes: x right, y up, z back. 4.92 m long, 1.98 m wide, 1.28 m tall.
    const LOFT = [ // z, centre height, shoulder height, half width, underside
      [-2.46, 0.46, 0.44, 0.74, 0.16], [-2.42, 0.56, 0.53, 0.84, 0.12], [-2.26, 0.65, 0.62, 0.92, 0.10], [-1.95, 0.72, 0.71, 0.965, 0.10], [-1.42, 0.79, 0.82, 0.99, 0.11], [-1.0, 0.835, 0.84, 0.985, 0.12], [-0.62, 0.875, 0.86, 0.975, 0.12],
      [0.1, 0.89, 0.875, 0.965, 0.12], [0.8, 0.90, 0.89, 0.97, 0.12], [1.37, 0.92, 0.925, 0.99, 0.12], [1.85, 0.935, 0.92, 0.985, 0.15], [2.25, 0.935, 0.90, 0.965, 0.2], [2.44, 0.92, 0.87, 0.94, 0.24]];
    const ART_X = 21.3, ART_Z = 96 / 4.92;                       // car art units per metre, across and along
    // One entry per body style: half length, art pixels per unit, roof height, texture height. Gen 5 has its own in Gen5Cars.js
    const CAR_SPEC = { halfL: 2.46, artPx: 10.42, roof: 1.285, texH: 1280, loft: LOFT };
    const carSpec = () => getActiveSeries().body3d || (getActiveSeries().id === 'gen5' ? GEN5_SPEC : getActiveSeries().id === 'mx5' ? MX5_SPEC : CAR_SPEC);
    /** Where each part of the car finds its paint in the wrap texture */
    const wrapMap = (K) => ({ x: (z) => (512 + z / K.halfL * 500) / 1024, top: (x) => 1 - (220 - x * ART_X * K.artPx) / K.texH, side: (y, right) => 1 - ((right ? 968 : 704) - (y - 0.08) / 0.92 * 256) / K.texH, tail: (x, y) => [(256 + x * 256) / 1024, 1 - (1272 - (y - 0.15) / 0.8 * 240) / K.texH],
      primary: [0.90, 1 - 1150 / K.texH], secondary: [0.57, 1 - 1235 / K.texH], black: [0.66, 1 - 1235 / K.texH], chrome: (t) => [0.77, 1 - (1205 + t * 68) / K.texH] });
    /** One closed shell per model, shaped from the same CAR_ART outlines as the overhead artwork, so the wrap lines up */
    function carBodyGeo(make) {
      if (carSpec().body) return carSpec().body(make);
      const art = CAR_ART[carModel(make)], K = carSpec(), LOFT = K.lofts ? K.lofts[make] : K.loft, ROOF = art.roofH || K.roof, AT = wrapMap(K), SWATCH = AT, pos = [], uv = [], idx = [], add = (p, t) => { pos.push(...p); uv.push(...t); return pos.length / 3 - 1; }, tp = (p) => [AT.x(p[2]), AT.top(p[0])];
      const quad = (a, b, c, d, f) => { const [i, j, k, l] = [a, b, c, d].map((p, n) => add(p, f(p, n))); idx.push(i, j, k, i, k, l); };
      // body sections, waist taken from the art outline
      const probe = document.createElement('canvas').getContext('2d'), outline = new Path2D(art.body);
      const rings = LOFT.map(([z, t, sh, w, b], n) => { if (n > 2 && n < LOFT.length - 1) { let u = 22.5; while (u > 15 && !probe.isPointInPath(outline, u, z * ART_Z)) u -= 0.1; w = Math.min(0.995, u / ART_X); } return [z, t, sh, w, b]; });
      const topRing = ([z, t, sh, w]) => [[-w * 0.975, sh - 0.055, z], [-w * 0.9, sh, z], [-w * 0.6, (t + sh) / 2 + 0.012, z], [0, t, z], [w * 0.6, (t + sh) / 2 + 0.012, z], [w * 0.9, sh, z], [w * 0.975, sh - 0.055, z]];
      const sideRing = ([z, , sh, w, b], s) => { const y1 = sh - 0.055, y0 = b + 0.08, h = y1 - y0; return [[w * 0.975, y1], [w, y1 - h * 0.17], [w, y0 + h * 0.27], [w * 0.985, y0], [w * 0.93, b]].map(([x, y]) => [s * x, y, z]); };
      const strip = (ring, uvOf) => { const s0 = pos.length / 3; let m = 0; rings.forEach((L) => { const q = ring(L); m = q.length; q.forEach((p) => add(p, uvOf(p))); }); for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k + 1 < m; k++) { const a = s0 + i * m + k, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); } };
      strip(topRing, tp); strip((L) => sideRing(L, 1), (p) => [AT.x(p[2]), AT.side(p[1], 1)]); strip((L) => sideRing(L, -1).reverse(), (p) => [AT.x(p[2]), AT.side(p[1], 0)]);
      // nose, tail and floor use the very same edge points, so there is no gap anywhere
      for (const [L, f] of [[rings[0], -1], [rings[rings.length - 1], 1]]) { const loop = [...topRing(L), ...sideRing(L, 1).slice(1), ...sideRing(L, -1).slice(1).reverse()], uvOf = (p) => (f > 0 ? AT.tail(p[0], p[1]) : K.noseUV ? K.noseUV(p[0], p[1]) : SWATCH.primary), c = add([0, (L[1] + L[4]) / 2, L[0]], uvOf([0, (L[1] + L[4]) / 2])), v = loop.map((p) => add(p, uvOf(p))); v.forEach((a, k) => { const b = v[(k + 1) % v.length]; f > 0 ? idx.push(c, b, a) : idx.push(c, a, b); }); }
      for (let i = 0; i + 1 < rings.length; i++) { const [z, , , w, b] = rings[i], [z2, , , w2, b2] = rings[i + 1]; quad([-w * 0.93, b, z], [w * 0.93, b, z], [w2 * 0.93, b2, z2], [-w2 * 0.93, b2, z2], () => SWATCH.black); }
      // deck height, to seat the cabin and the wing
      const deck = (x, z) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][0] < z) i++; const h = (R) => { const q = topRing(R).slice(3), X = Math.abs(x); for (let k = 0; k < 3; k++) if (X <= q[k + 1][0]) return q[k][1] + (q[k + 1][1] - q[k][1]) * (X - q[k][0]) / (q[k + 1][0] - q[k][0]); return q[3][1]; }, k = Math.max(0, Math.min(1, (z - rings[i][0]) / (rings[i + 1][0] - rings[i][0]))); return h(rings[i]) * (1 - k) + h(rings[i + 1]) * k; };
      // cabin: windshield, side windows, rear glass and roof are all painted on one closed shell
      const nums = (d) => d.match(/-?[\d.]+/g).map(Number), S = nums(art.shield), R = nums(art.roofPath), B = nums(art.back);   // M0,y C.. x,y L x,y ..
      const low = [[0, S[1] - 0.5], [S[6] * 0.5, S[1] + 0.2], [S[6] + 0.4, S[7] - 0.4], [18, 0], [18, 14], [B[8] + 0.7, B[9] + 0.3], [B[8] * 0.5, B[15] + 0.1], [0, B[15] + 0.4]];
      const up = [[0, R[1]], [R[6] * 0.5, R[1] + 0.4], [R[6], R[7]], [R[6] + 0.1, R[7] + (R[9] - R[7]) / 3], [R[8] + 0.1, R[7] + (R[9] - R[7]) * 2 / 3], [R[8], R[9]], [R[8] * 0.5, R[15] - 0.3], [0, R[15]]];
      const full = (h) => [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
      const lo = full(low).map(([x, y]) => { const X = x / ART_X, z = y / ART_Z; return [X, deck(X, z) - 0.03, z]; }), hi = full(up).map(([x, y]) => { const X = x / ART_X; return [X, ROOF - X * X * 0.11 - (y < R[7] + 0.1 ? 0.012 : 0), y / ART_Z]; });
      const l = lo.map((p) => add(p, tp(p))), h = hi.map((p) => add(p, tp(p))), n = l.length; for (let k = 0; k < n; k++) { const j = (k + 1) % n; idx.push(l[k], h[k], h[j], l[k], h[j], l[j]); }
      const cz = (hi[0][2] + hi[7][2]) / 2, c = add([0, ROOF + 0.015, cz], tp([0, 0, cz])), rf = hi.map((p) => add(p, tp(p))); for (let k = 0; k < n; k++) idx.push(c, rf[(k + 1) % n], rf[k]);
      let finAt = 0; const done = () => { const g = new THREE.BufferGeometry(); g.userData.finAt = finAt; const F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(pos, 3)); g.setAttribute('uv', new F(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
      if (K.aero) { const S = K.spoiler; K.aero({ quad, sw: (k) => () => SWATCH[k], chrome: AT.chrome, nameUV: (p) => [(768 + p[0] / S.w * 240) / 1024, 1 - (1104 - (p[1] - S.y0) / (S.y1 - S.y0) * 60) / K.texH], make, art }); return done(); }   // Gen4Cars.js, Classic70sCars.js
      if (K.spoiler) { const S = K.spoiler; gen5Aero(quad, (k) => () => SWATCH[k], (p) => [(768 + p[0] / S.w * 240) / 1024, 1 - (1104 - (p[1] - 0.96) / (S.y1 - 0.96) * 60) / K.texH], () => { finAt = idx.length; }); return done(); }
      // wing: a solid blade standing on the deck, model name on the front and the back
      const ww = art.wing.w / ART_X, z0 = 2.08, z1 = 2.24, th = 0.035, y1 = 1.055, y0 = 0.87, name = (flip) => (p) => [(768 + (flip ? -1 : 1) * p[0] / ww * 240) / 1024, 1 - (1104 - (p[1] - 0.93) / 0.125 * 60) / K.texH], sw = (k) => () => SWATCH[k];
      const P = (x, y, back) => [x, y, z0 + (z1 - z0) * (y - 0.93) / (y1 - 0.93) + (back ? th : 0)], ym = 0.93;
      quad(P(-ww, ym, 1), P(ww, ym, 1), P(ww, y1, 1), P(-ww, y1, 1), name(false)); quad(P(ww, ym, 0), P(-ww, ym, 0), P(-ww, y1, 0), P(ww, y1, 0), name(true)); quad(P(-ww, y1, 1), P(ww, y1, 1), P(ww, y1, 0), P(-ww, y1, 0), sw('black'));
      quad([-ww, y0, z0 + th], [ww, y0, z0 + th], P(ww, ym, 1), P(-ww, ym, 1), sw('black')); quad([ww, y0, z0], [-ww, y0, z0], P(-ww, ym, 0), P(ww, ym, 0), sw('black'));
      for (const s of [-1, 1]) for (const [x, d] of [[s * (ww + 0.02), s], [s * (ww - 0.004), -s]]) { const e = [[x, y0, z0 - 0.07], [x, y0, z1 + 0.02], [x, y1 + 0.012, z1 + 0.06], [x, y1 + 0.012, z1 - 0.05]]; if (d > 0) e.reverse(); quad(...e, sw('secondary')); }
      return done();
    }
    function carTrimGeo() {
      const mk = new MeshMaker(), blk = hexLin('#0f1115'), rim = hexLin('#3a3f47'), yl = hexLin('#e3b81f'), sil = hexLin('#aeb6bf');
      for (const sx of [-1, 1]) for (const z of [-1.42, 1.37]) { // wheel arch, tyre, rim
        const disc = (x, r, col, r1 = 0) => { for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832, b = (k + 1) / 20 * 6.2832, P = (t, q) => [x, 0.335 + Math.sin(t) * q, z + Math.cos(t) * q]; if (r1) mk.quad(P(a, r), P(b, r), P(b, r1), P(a, r1), col, null, [sx, 0, 0]); else mk.tri([x, 0.335, z], P(a, r), P(b, r), col, null, null, null, [sx, 0, 0]); } };
        disc(sx * 0.996, 0.385, hexLin('#060708')); disc(sx * 1.004, 0.335, blk); disc(sx * 1.008, 0.292, yl, 0.276); disc(sx * 1.010, 0.225, rim); disc(sx * 1.014, 0.07, sil);
        for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832, P = (t, q) => [sx * 1.013, 0.335 + Math.sin(t) * q, z + Math.cos(t) * q]; mk.quad(P(a - 0.5, 0.07), P(a + 0.5, 0.07), P(a + 0.16, 0.215), P(a - 0.16, 0.215), sil, null, [sx, 0, 0]); }
        for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832, b = (k + 1) / 20 * 6.2832, P = (t, x) => [x, 0.335 + Math.sin(t) * 0.335, z + Math.cos(t) * 0.335]; mk.quad(P(a, sx * 0.72), P(b, sx * 0.72), P(b, sx * 1.0), P(a, sx * 1.0), blk, null, [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)]); }
      }
      mk.box(0, 0.07, -2.30, 1.80, 0.045, 0.55, 0, blk); mk.box(0, 0.10, 0, 1.7, 0.08, 4.2, 0, blk);                    // splitter, floor
      mk.quad([-0.62, 0.19, -2.475], [0.62, 0.19, -2.475], [0.56, 0.385, -2.475], [-0.56, 0.385, -2.475], blk, null, [0, 0, -1]);  // grille
      for (const s of [-1, 1]) { mk.box(s * 1.03, 0.89, -0.38, 0.16, 0.11, 0.09, 0, blk); }
      mk.quad([-0.92, 0.24, 2.448], [0.92, 0.24, 2.448], [0.92, 0.46, 2.448], [-0.92, 0.46, 2.448], blk, null, [0, 0, 1]);        // diffuser
      return mk.geo();
    }
    function carSkin(car) {
      const lv = car.livery, k = car.isPlayer ? 1 : 0.65;
      const t = carSpec().skin ? carSpec().skin(car, CAR_ART[carModel(car.make)]) : carSpec().open ? mx5SkinTexture(car) : getActiveSeries().id === 'gen5' ? gen5SkinTexture(car, CAR_ART[carModel(car.make)]) : canvasTex(1024 * k, 1280 * k, (g) => {
        g.scale(k, k); g.fillStyle = lv.primary; g.fillRect(0, 0, 1024, 1280);
        g.save(); g.beginPath(); g.rect(0, 0, 1024, 440); g.clip(); g.translate(512, 220); g.rotate(-Math.PI / 2); drawCarArt(g, car.make, lv, car.number, 10.42, true); g.restore();
        g.fillStyle = lv.primary; g.fillRect(0, 440, 1024, 840);
        for (const r of [0, 1]) {
          const y0 = r ? 712 : 448; g.save(); g.beginPath(); g.rect(0, y0, 1024, 256); g.clip(); g.translate(0, y0);
          g.fillStyle = lv.secondary; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, 170); g.lineTo(430, 206); g.lineTo(760, 60); g.lineTo(1024, 20); g.lineTo(1024, 256); g.fill();
          if (lv.pattern === 'tiger') { g.fillStyle = lv.primary; for (let x = 620; x < 1024; x += 62) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 70, 60); g.lineTo(x + 92, 60); g.lineTo(x + 34, 256); g.fill(); } }
          if (lv.pattern === 'stripes') { g.fillStyle = lv.accent; g.fillRect(0, 126, 1024, 12); g.fillRect(0, 146, 1024, 5); }
          g.strokeStyle = lv.accent; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 165); g.lineTo(432, 201); g.lineTo(757, 55); g.lineTo(1024, 14); g.stroke();
          g.fillStyle = '#15171b'; g.fillRect(0, 238, 1024, 18); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(392, 24, 232, 200);
          const text = (s, x, y, font, fill, stroke, lw) => { g.save(); g.translate(x, y); if (r) g.scale(-1, 1); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, 0, 0); } g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
          text(car.number, 500, 128, 'italic 900 176px system-ui', '#ffffff', '#0d1117', 20); text(lv.sponsor, 872, 100, 'italic 900 78px system-ui', '#ffffff', 'rgba(10,12,16,0.75)', 10); text(lv.sponsor, 232, 70, '900 34px system-ui', lv.accent, 'rgba(10,12,16,0.75)', 6);
          for (let i = 0; i < 5; i++) { g.fillStyle = ['#f8fafc', '#facc15', '#ef4444', '#38bdf8', '#22c55e'][i]; g.fillRect(318 + (i % 2) * 34, 60 + i * 24, 28, 14); }
          g.restore();
        }
        // tail panel
        g.fillStyle = lv.secondary; g.beginPath(); g.moveTo(0, 1280); g.lineTo(0, 1190); g.lineTo(256, 1150); g.lineTo(512, 1190); g.lineTo(512, 1280); g.fill();
        g.fillStyle = 'rgba(8,10,13,0.85)'; g.fillRect(150, 1072, 212, 34); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 900 58px system-ui'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,12,16,0.8)'; g.fillStyle = '#ffffff'; g.strokeText(lv.sponsor, 256, 1140); g.fillText(lv.sponsor, 256, 1140);
        g.font = '900 26px system-ui'; g.fillText('#' + car.number, 256, 1090);
        // taillight stickers: flat print, they do not light up
        g.fillStyle = DECAL_RED; g.strokeStyle = INK; g.lineWidth = 5; const sticker = (x, y, w, h) => { for (const X of [x, 512 - x - w]) { g.beginPath(); g.roundRect(X, y, w, h, 5); g.fill(); g.stroke(); } };
        if (car.make === 'ford') for (let i = 0; i < 3; i++) sticker(24 + i * 32, 1072, 22, 38); else if (car.make === 'toyota') { sticker(20, 1074, 104, 20); sticker(20, 1074, 22, 44); } else if (car.make === 'dodge') { sticker(18, 1070, 110, 38); g.fillStyle = '#0b0e13'; for (const x of [32, 398]) g.fillRect(x, 1082, 82, 14); } else { sticker(24, 1072, 46, 36); sticker(80, 1072, 46, 36); }
        // wing and plain colours
        g.fillStyle = CARBON; g.fillRect(516, 1036, 508, 74); g.fillStyle = lv.primary; g.fillRect(516, 1110, 508, 90); g.fillStyle = lv.secondary; g.fillRect(520, 1204, 100, 70); g.fillStyle = CARBON; g.fillRect(630, 1204, 100, 70);
        g.save(); g.translate(768, 1075); g.font = 'italic 900 50px system-ui'; g.fillStyle = '#ffffff'; g.fillText(CAR_ART[carModel(car.make)].name, 0, 0); g.restore();
      }, false);
      return new THREE.MeshPhongMaterial({ map: t, shininess: 70, specular: '#3a3f47', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12, side: car.isPlayer ? THREE.FrontSide : THREE.DoubleSide });   // you look out through your own body
    }

    // ---- Cockpit -------------------------------------------------------------------------------
    const EYE = { x: -0.38, y: 1.06, z: 0.30 };
    function buildCockpit() {
      const T = THREE, S = C3.inScene = new T.Scene(), root = new T.Group(); S.add(root);
      const shell = C3.shell = new T.Group(), open = C3.openShell = new T.Group(), kit = C3.kit = new T.Group(); root.add(shell, open, kit); open.visible = false;   // stock car cabin, MX-5 cabin, and what both share: wheel, display, mirror
      C3.inHemi = new T.HemisphereLight('#ffffff', '#30343a', 1); C3.inSun = new T.DirectionalLight('#ffffff', 1); S.add(C3.inHemi, C3.inSun, C3.inSun.target);
      const matte = new T.MeshLambertMaterial({ vertexColors: true }), M = (o) => new T.MeshLambertMaterial(o);
      const tube = (a, b, r, col, sg = 10, to = shell) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B), m = new T.Mesh(new T.CylinderGeometry(r, r, L, sg), M({ color: col })); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); to.add(m); return m; };
      const mk = new MeshMaker(), d0 = hexLin('#1b1e23'), d1 = hexLin('#14161a'), d2 = hexLin('#2a2e35');
      // dash top, hump over the display, face, floor tunnel, doors
      mk.quad([-0.80, 0.885, -0.66], [0.80, 0.885, -0.66], [0.78, 0.862, -0.36], [-0.78, 0.862, -0.36], d0, null, [0, 1, 0]);
      mk.quad([-0.78, 0.862, -0.36], [0.78, 0.862, -0.36], [0.76, 0.46, -0.28], [-0.76, 0.46, -0.28], d2, null, [0, 0.2, 1]);
      mk.quad([-0.60, 0.965, -0.42], [-0.16, 0.965, -0.42], [-0.14, 0.945, -0.33], [-0.62, 0.945, -0.33], d0, null, [0, 1, 0.2]);
      mk.quad([-0.62, 0.945, -0.33], [-0.62, 0.80, -0.36], [-0.62, 0.86, -0.52], [-0.60, 0.965, -0.42], d1, null, [-1, 0, 0]); mk.quad([-0.14, 0.945, -0.33], [-0.14, 0.80, -0.36], [-0.14, 0.86, -0.52], [-0.16, 0.965, -0.42], d1, null, [1, 0, 0]);
      mk.quad([-0.62, 0.945, -0.33], [-0.14, 0.945, -0.33], [-0.14, 0.78, -0.355], [-0.62, 0.78, -0.355], d1, null, [0, 0, 1]);
      mk.quad([-0.60, 0.965, -0.42], [-0.16, 0.965, -0.42], [-0.14, 0.87, -0.58], [-0.62, 0.87, -0.58], d0, null, [0, 0.7, -0.7]);
      for (const s of [-1, 1]) { mk.quad([s * 0.80, 0.885, -0.66], [s * 0.80, 0.885, 1.2], [s * 0.84, 0.2, 1.2], [s * 0.84, 0.2, -0.66], d2, null, [-s, 0, 0]); mk.quad([s * 0.80, 0.885, -0.66], [s * 0.97, 0.875, -0.66], [s * 0.97, 0.885, 1.2], [s * 0.80, 0.885, 1.2], d1, null, [0, 1, 0]); }
      mk.quad([-0.84, 0.2, -0.66], [0.84, 0.2, -0.66], [0.84, 0.2, 1.4], [-0.84, 0.2, 1.4], d1, null, [0, 1, 0]);
      mk.quad([-0.54, 1.255, 0.02], [0.54, 1.255, 0.02], [0.52, 1.25, 1.1], [-0.52, 1.25, 1.1], hexLin('#33383f'), null, [0, -1, 0]);
      mk.box(0.06, 0.3, 0.0, 0.26, 0.30, 0.9, 0, d2);
      // switch panel
      mk.box(0.13, 0.62, -0.335, 0.42, 0.2, 0.03, 0, hexLin('#0d0f12'));
      for (let i = 0; i < 7; i++) { const x = -0.04 + i * 0.056; mk.box(x, 0.715, -0.312, 0.006, 0.022, 0.014, 0, hexLin('#aeb5bd')); mk.box(x, 0.765, -0.316, 0.009, 0.009, 0.01, 0, hexLin(['#22c55e', '#22c55e', '#f59e0b', '#22c55e', '#ef4444', '#22c55e', '#38bdf8'][i])); if (i > 4) mk.box(x, 0.708, -0.308, 0.02, 0.034, 0.010, 0, hexLin('#8f1a1f')); }
      const im = new T.Mesh(mk.geo(), matte); matte.side = T.DoubleSide; shell.add(im);
      // windshield frame, roll cage, braces
      const cage = '#4a5059', trim = '#17191d';
      for (const s of [-1, 1]) { tube([s * 0.80, 0.87, -0.66], [s * 0.545, 1.262, 0.02], 0.022, trim); tube([s * 0.815, 0.83, -0.60], [s * 0.525, 1.235, 0.06], 0.017, cage); tube([s * 0.50, 1.225, 0.10], [s * 0.50, 1.215, 1.1], 0.018, cage); tube([s * 0.76, 0.74, -0.40], [s * 0.77, 0.70, 1.1], 0.018, cage); tube([s * 0.76, 0.56, -0.36], [s * 0.77, 0.54, 1.1], 0.018, cage); tube([s * 0.72, 0.84, 1.1], [s * 0.5, 1.215, 1.1], 0.018, cage); }
      tube([-0.54, 1.262, 0.02], [0.54, 1.262, 0.02], 0.026, trim); tube([-0.50, 1.225, 0.10], [0.50, 1.225, 0.10], 0.018, cage); tube([-0.76, 0.52, -0.42], [0.76, 0.52, -0.42], 0.018, cage); tube([-0.5, 1.215, 1.1], [0.72, 0.6, 1.1], 0.018, cage);
      for (const x of [0.10, 0.44]) tube([x * 1.25, 0.885, -0.60], [x, 1.25, 0.03], 0.008, '#2a2e34', 8);
      // window net
      const netT = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#15171a'; g.lineWidth = 7; for (let x = 4; x < w; x += 41) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 4; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, false), nm = new MeshMaker();
      nm.quad([-0.775, 0.875, -0.30], [-0.755, 0.885, 0.62], [-0.555, 1.23, 0.62], [-0.575, 1.21, 0.0], [1, 1, 1], null, [1, 0, 0]); shell.add(new T.Mesh(nm.geo(), M({ map: netT, alphaTest: 0.5, side: T.DoubleSide })));
      // glass: sun strip and a faint reflection of the dash
      const gl = new MeshMaker(); gl.quad([-0.78, 0.88, -0.655], [0.78, 0.88, -0.655], [0.54, 1.258, 0.01], [-0.54, 1.258, 0.01], [1, 1, 1], null, [0, 0, 1]);
      shell.add(new T.Mesh(gl.geo(), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, map: canvasTex(512, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(12,16,24,0.88)'; g.fillRect(0, 0, w, 26); g.fillStyle = '#f8fafc'; g.font = 'italic 900 19px system-ui'; g.textAlign = 'center'; g.save(); g.translate(256, 20); g.fillText('A P E X   O V A L', 0, 0); g.restore(); const r = g.createLinearGradient(0, 26, w * 0.7, h); r.addColorStop(0, 'rgba(255,255,255,0.055)'); r.addColorStop(0.35, 'rgba(255,255,255,0.0)'); r.addColorStop(0.55, 'rgba(255,255,255,0.03)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 26, w, h); g.fillStyle = 'rgba(30,28,24,0.35)'; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(Math.random() * w, 40 + Math.random() * 200, 0.5 + Math.random() * 0.9, 0, 7); g.fill(); } }, false) })));
      buildCracks(root);
      // display
      const dc = document.createElement('canvas'); dc.width = 800; dc.height = 180; C3.dash = dc.getContext('2d'); C3.dashTex = new T.CanvasTexture(dc); C3.dashTex.colorSpace = T.SRGBColorSpace; C3.dashTex.anisotropy = C3.aniso;
      const scr = new T.Mesh(new T.PlaneGeometry(0.44, 0.099), new T.MeshBasicMaterial({ map: C3.dashTex })); scr.position.set(-0.38, 0.892, -0.333); scr.rotation.x = 0.14; kit.add(scr); C3.stockScreen = scr;
      // mirror
      C3.mirRT = new T.WebGLRenderTarget(768, 160, { samples: 2 }); C3.mirRT.texture.colorSpace = T.SRGBColorSpace;
      const mg = new T.PlaneGeometry(0.40, 0.076); { const u = mg.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); }
      const mir = C3.mir = new T.Group(); mir.position.set(-0.13, 1.186, -0.17); mir.rotation.set(0.14, 0.24, 0); mir.add(new T.Mesh(mg, new T.MeshBasicMaterial({ map: C3.mirRT.texture })));
      const back = new T.Mesh(new T.BoxGeometry(0.418, 0.092, 0.03), M({ color: '#0e1013' })); back.position.z = -0.017; mir.add(back); kit.add(mir); C3.stockMirror = mir.children.slice(); C3.mxMirror = mx5Mirror(); C3.mxMirror.visible = false; mir.add(C3.mxMirror); tube([-0.13, 1.215, -0.19], [-0.13, 1.262, -0.0], 0.008, trim);
      mx5Cockpit(open, (a, b, r, col) => tube(a, b, r, col, 10, open), M);
      C3.mirCam = new T.PerspectiveCamera(17, 768 / 160, 0.6, 5200);
      // steering wheel and hands
      const W = C3.wheel = new T.Group(), tilt = new T.Group(); tilt.position.set(EYE.x, 0.726, -0.12); tilt.rotation.x = -0.30; tilt.add(W); kit.add(tilt); C3.tilt = tilt;
      const SW = C3.stockWheel = new T.Group(); W.add(SW); C3.mxWheel = mx5Wheel(M); C3.mxWheel.visible = false; W.add(C3.mxWheel);
      SW.add(new T.Mesh(new T.TorusGeometry(0.168, 0.0165, 12, 48), M({ color: '#1d1f23' })));
      const w2 = new MeshMaker(), alu = hexLin('#a9b0b8'); for (const a of [0, Math.PI, -Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), P = (r, t, z) => [c * r - s * t, s * r + c * t, z]; w2.quad(P(0.03, -0.024, -0.012), P(0.03, 0.024, -0.012), P(0.158, 0.014, 0), P(0.158, -0.014, 0), alu, null, [0, 0, 1]); } SW.add(new T.Mesh(w2.geo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
      const hub = new T.Mesh(new T.CylinderGeometry(0.047, 0.052, 0.05, 24), M({ color: '#24272d' })); hub.rotation.x = Math.PI / 2; SW.add(hub); const cap = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.056, 20), M({ color: '#c0262d' })); cap.rotation.x = Math.PI / 2; SW.add(cap);
      const mark = new T.Mesh(new T.TorusGeometry(0.168, 0.0172, 12, 8, 0.08), M({ color: '#e8b923' })); mark.rotation.z = Math.PI / 2 - 0.04; SW.add(mark);
      for (const s of [-1, 1]) { const b = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.016, 12), M({ color: s < 0 ? '#22c55e' : '#ef4444' })); b.rotation.x = Math.PI / 2; b.position.set(s * 0.085, 0.022, 0.006); SW.add(b); }
      C3.hands = [-1, 1].map((s) => {
        const g = new T.Group(), a = s < 0 ? Math.PI - 0.62 : 0.62; g.position.set(Math.cos(a) * 0.168, Math.sin(a) * 0.168, 0.004); g.rotation.z = a;
        const glove = M({ color: '#20242b' }), accent = M({ color: '#2f3640' }), part = (r, l, x, y, z, rx, rz, m = glove) => { const q = new T.Mesh(new T.CapsuleGeometry(r, l, 4, 10), m); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); g.add(q); };
        part(0.031, 0.045, 0.018, 0, 0.012, 0, 0); for (let k = 0; k < 4; k++) part(0.0105, 0.032, -0.004, -0.031 + k * 0.021, 0.027, 0, Math.PI / 2 - 0.15); part(0.0125, 0.045, -0.024, 0.04, 0.02, 0, 0.9); part(0.012, 0.03, 0.03, 0.0, 0.042, 0, 0, accent);
        W.add(g); const arm = new T.Mesh(new T.CylinderGeometry(0.036, 0.052, 1, 14), M({ color: '#123f8c' })); root.add(arm); const cuff = new T.Mesh(new T.CylinderGeometry(0.036, 0.038, 0.05, 14), M({ color: '#f1f4f7' })); root.add(cuff); return { g, arm, cuff, s };
      });
      C3.inRoot = root; C3.inCam = new T.PerspectiveCamera(60, 1, 0.03, 10);
    }

    /** Another kind of car: move the driver's seat, swap the cabin, and add the parts only an open car has */
    const EYE_STOCK = { ...EYE };
    function fitCarType(K) {
      const T = THREE, e = K.eye || EYE_STOCK, open = !!K.open; Object.assign(EYE, e); C3.kit.position.set(e.x - EYE_STOCK.x, e.y - EYE_STOCK.y, e.z - EYE_STOCK.z); C3.shell.visible = !open; { const k = open ? 0.55 : 1, o = EYE_STOCK, m = [-0.13, 1.186, -0.17]; C3.mir.scale.setScalar(k); C3.mir.position.set(o.x + (m[0] - o.x) * k, o.y + (m[1] - o.y) * k, o.z + (m[2] - o.z) * k); }   // the open car's glass is closer: same mirror in your view, hung in front of it
      C3.openShell.visible = C3.mxWheel.visible = C3.mxMirror.visible = open; C3.stockWheel.visible = !open && !K.wheel; C3.stockScreen.visible = !open; for (const m of C3.stockMirror) m.visible = !open;
      if (open) { C3.tilt.position.set(EYE_STOCK.x, MX5_WHEEL.y - C3.kit.position.y, MX5_WHEEL.z - C3.kit.position.z); C3.tilt.rotation.x = MX5_WHEEL.tilt; } else { C3.tilt.position.set(EYE_STOCK.x, 0.726, -0.12); C3.tilt.rotation.x = -0.30; }
      for (const h of C3.hands) { const q = open ? MX5_WHEEL.hands : 0.62, a = h.s < 0 ? Math.PI - q : q; h.g.position.set(Math.cos(a) * 0.168, Math.sin(a) * 0.168, 0.004); h.g.rotation.z = a; }   // hands at nine and three in the MX-5
      if (open) { C3.cracks.scale.set(0.89, 0.758, 0.816); C3.cracks.position.set(0, 0.222, 0.040); } else { C3.cracks.scale.set(1, 1, 1); C3.cracks.position.set(0, 0, 0); }
      const s = C3.shadow.geometry, was = s.userData.k || [1, 1], now = [K.wide || 1, K.long || 1]; s.scale(now[0] / was[0], 1, now[1] / was[1]); s.userData.k = now;
      if (open && !C3.openCars) {
        const cage = new T.InstancedMesh(mx5OpenGeo(), new T.MeshLambertMaterial({ vertexColors: true }), 48), pane = new T.InstancedMesh(mx5GlassGeo(), new T.MeshLambertMaterial({ color: '#9fc4dc', transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }), 48);
        shadeMat(cage.material); cage.castShadow = cage.receiveShadow = true; pane.renderOrder = 3; C3.openCars = [cage, pane]; for (const m of C3.openCars) { m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); C3.scene.add(m); }
      }
      if (C3.openCars) for (const m of C3.openCars) m.visible = open;
      // a series may bring its own steering wheel and interior panels; built once, shown only for that series
      C3.extras = C3.extras || new Map(); if ((K.wheel || K.cabin) && !C3.extras.has(K)) { const mat = (o) => new T.MeshLambertMaterial(o), L = []; if (K.wheel) { const w = K.wheel(mat); C3.wheel.add(w); L.push(w); } if (K.cabin) { const c = K.cabin(mat); C3.shell.add(c); L.push(c); } C3.extras.set(K, L); }
      for (const [k, L] of C3.extras) for (const o of L) o.visible = k === K;
    }
    function drawDash(mph) {
      const g = C3.dash, W = 800, H = 180; g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H);
      const box = carSpec().gearbox;   // older stock cars bring their own dash and 4-speed
      if (box) { let n = 1; while (mph > box.cuts[n]) n++; const a = box.cuts[n - 1], b = Math.min(box.cuts[n], box.top), rev = player.speed < 5 ? 1100 : Math.min(box.max, box.from + (mph - a) / (b - a) * (box.to - box.from) - (n === 1 ? (box.from - 1800) * (1 - mph / b) : 0)); carSpec().dash(g, W, H, mph, rev, n); C3.dashTex.needsUpdate = true; C3.rpm = rev; return; }
      const old = getActiveSeries().id === 'gen5';   // Gen 5 has a 4-speed
      const cuts = old ? [0, 62, 104, 148, 400] : [0, 42, 78, 112, 146, 400]; let gear = 1; while (mph > cuts[gear]) gear++;
      const lo = cuts[gear - 1], hi = Math.min(cuts[gear], old ? 216 : 208), rpm = player.speed < 5 ? 1200 : Math.min(9400, 5600 + (mph - lo) / (hi - lo) * 3400 + (gear === 1 ? -2600 * (1 - mph / hi) : 0));
      if (carSpec().open) { C3.rpm = drawMx5Dash(mph); return; }
      if (old) { drawGen5Dash(g, W, H, mph, rpm, gear); C3.dashTex.needsUpdate = true; C3.rpm = rpm; return; }
      for (let i = 0; i < 40; i++) { const r = i * 9500 / 40; g.fillStyle = r < rpm ? (r > 8700 ? '#ef4444' : r > 7600 ? '#facc15' : '#22c55e') : '#1b222c'; g.fillRect(10 + i * 19.6, 8, 15.6, 30); }
      const T = (s, x, y, sz, c, al = 'left') => { g.font = `900 ${sz}px system-ui`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
      T(String(Math.round(mph)), 196, 134, 100, '#f8fafc', 'right'); T('MPH', 206, 134, 24, '#8b98aa'); T(String(Math.round(rpm / 10) * 10), 206, 88, 34, '#38bdf8');
      T(String(gear), 372, 140, 112, '#facc15', 'center');
      T(hudPos.textContent, 622, 92, 48, '#f8fafc', 'right'); const warn = player.flat ? 'FLAT ' + player.flat : player.damage >= 1 ? `DMG ${Math.round(player.damage)}%` : player.tires <= 0 ? 'NO GRIP' : player.tires < WEAR.worn ? 'WORN' : '';
      T(warn && C3.n % 60 < 40 ? warn : 'LAP ' + hudLap.textContent, 622, 134, 32, warn && C3.n % 60 < 40 ? '#ff5a4d' : '#8b98aa', 'right');
      const bar = (x, v, c, t) => { g.fillStyle = '#1b222c'; g.fillRect(x, 50, 34, 88); g.fillStyle = v > 50 ? c : v > 25 ? '#f59e0b' : '#ef4444'; g.fillRect(x, 138 - 0.88 * v, 34, 0.88 * v); T(t, x + 17, 162, 17, '#8b98aa', 'center'); };
      bar(636, player.tires, '#22c55e', 'TIRE'); bar(692, player.fuel, '#38bdf8', 'FUEL');
      const wt = Math.max(3, Math.min(100, (player.water - 160) / 1.25)), hot = player.water >= WATER.warn; g.fillStyle = '#1b222c'; g.fillRect(748, 50, 34, 88); g.fillStyle = waterColor(); g.fillRect(748, 138 - 0.88 * wt, 34, 0.88 * wt); T(Math.round(player.water) + '°', 765, 162, 18, hot ? '#ff5a4d' : '#8b98aa', 'center');
      C3.dashTex.needsUpdate = true; C3.rpm = rpm;
    }

    /** One pit crew member, hidden until needed */
    function crewFigure(S) {
      const T = THREE; const g = new T.Group(), L = (o) => new T.MeshLambertMaterial(o), suit = L({ color: '#f97316' }), b = new T.Mesh(new T.CapsuleGeometry(0.21, 0.55, 4, 10), suit), l = new T.Mesh(new T.CylinderGeometry(0.17, 0.13, 0.8, 10), L({ color: '#1c2026' })), h = new T.Mesh(new T.SphereGeometry(0.16, 14, 10), L({ color: '#f4f6f8' })), v = new T.Mesh(new T.BoxGeometry(0.24, 0.08, 0.06), L({ color: '#10151c' })), tool = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.28, 18), L({ color: '#15171b' })); b.position.y = 1.1; l.position.y = 0.4; h.position.y = 1.62; v.position.set(0, 1.63, -0.14); tool.position.set(0, 0.85, -0.42); g.add(b, l, h, v, tool); g.visible = false; g.userData = { suit, tool }; S.add(g); return g;
    }

    // ---- Setup -------------------------------------------------------------------------------------
    function initCockpit3D() {
      if (C3.ready || C3.failed) return C3.ready;
      try {
        const T = THREE; C3.canvas = document.getElementById('game3d');
        C3.gl = new T.WebGLRenderer({ canvas: C3.canvas, antialias: true, powerPreference: 'high-performance' }); C3.gl.autoClear = false; C3.aniso = Math.min(8, C3.gl.capabilities.getMaxAnisotropy());
        const S = C3.scene = new T.Scene(); S.fog = new T.Fog('#ffffff', 100, 3000); C3.hemi = new T.HemisphereLight(); C3.sun = new T.DirectionalLight(); S.add(C3.hemi, C3.sun);
        C3.cam = new T.PerspectiveCamera(60, 1, 0.3, 5200); buildSky(S); S.add(C3.world = new T.Group()); buildWorld3D(C3.world); shadeWorld3D(C3.world); buildCockpit();
        C3.bodyGeos = {}; C3.bodies = [];
        C3.trim = new T.InstancedMesh(carTrimGeo(), new T.MeshLambertMaterial({ vertexColors: true }), 48);
        const sh = new MeshMaker(); sh.quad([-1.25, 0.03, -2.75], [1.25, 0.03, -2.75], [1.25, 0.03, 2.75], [-1.25, 0.03, 2.75], [1, 1, 1], null, [0, 1, 0]);
        C3.shadow = new T.InstancedMesh(sh.geo(), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: canvasTex(64, 128, (g, w, h) => { g.filter = 'blur(6px)'; g.fillStyle = 'rgba(0,0,0,0.72)'; g.fillRect(10, 12, w - 20, h - 24); }, false) }), 48);
        C3.shadow.renderOrder = 2; for (const m of [C3.trim, C3.shadow]) { m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); S.add(m); }
        // smoke, sparks
        const pts = (n, size, tex, add) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 4), 4)); const m = new T.Points(g, new T.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : 1 })); m.frustumCulled = false; m.renderOrder = 7; S.add(m); return m; };
        const puff = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, false);
        C3.smoke = buildSmoke3D(260); C3.spark = pts(90, 0.16, puff, true);
        // pit crew
        C3.crew = []; for (let i = 0; i < 6; i++) C3.crew.push(crewFigure(S));
        C3.scale = Math.min(window.devicePixelRatio || 1, 1.75); shadeSetup(); C3.ready = true; C3.t = 0; C3.look = 0; C3.gx = C3.gz = 0; C3.shake = 0; C3.steer = 0; C3.wheelA = 0; C3.slow = 0; C3.n = 0; sizeCockpit();
      } catch (e) { console.warn('In-car view needs WebGL:', e); C3.failed = true; }
      return C3.ready;
    }
    function sizeCockpit() {
      if (!C3.gl) return; const w = innerWidth, h = innerHeight; C3.gl.setPixelRatio(C3.scale); C3.gl.setSize(w, h, false);
      const a = w / h, v = Math.min(84, Math.max(59, 2 * Math.atan(Math.tan(33 * Math.PI / 180) / Math.min(a, 1.35) * 1.12) * 180 / Math.PI)); for (const c of [C3.cam, C3.inCam]) { c.aspect = a; c.fov = v; c.updateProjectionMatrix(); }
    }
    window.addEventListener('resize', sizeCockpit);

    /** Car position and tilt on the 3D surface */
    const _f = {}, V3 = () => new THREE.Vector3();
    function carMatrix(c, out, lift = 0) {
      _f.a = _f.a || { r: V3(), u: V3(), b: V3() }; const x = c.x / PX_M, y = c.y / PX_M, hd = c.heading + (c.slipAngle || 0) * 0.32, s = Math.sin(hd), k = Math.cos(hd), A = _f.a;
      const F = groundHeight(x + s * 1.4, y - k * 1.4), B = groundHeight(x - s * 1.4, y + k * 1.4), Rr = groundHeight(x + k * 0.85, y + s * 0.85), L = groundHeight(x - k * 0.85, y - s * 0.85);
      A.b.set(-s, (B - F) / 2.8, k).normalize(); A.r.set(k, (Rr - L) / 1.7, s).normalize(); A.u.crossVectors(A.b, A.r).normalize(); A.r.crossVectors(A.u, A.b).normalize();
      out.makeBasis(A.r, A.u, A.b); out.setPosition(x, Math.max((F + B) / 2, (Rr + L) / 2) + lift, y); return out;
    }

    const spotEl = document.getElementById('spotter'), spotL = document.getElementById('spot-l'), spotR = document.getElementById('spot-r'), spotM = document.getElementById('spot-m');
    /** Spotter: you cannot see beside a stock car, so call the traffic and the next corner */
    function updateSpotter(dt) {
      let l = false, r = false; const s = Math.sin(player.heading), k = Math.cos(player.heading);
      for (const c of cars) { if (c === player) continue; const dx = (c.x - player.x) / PX_M, dy = (c.y - player.y) / PX_M; if (dx * dx + dy * dy > 90) continue; const f = dx * s - dy * k, o = dx * k + dy * s; if (Math.abs(f) < 5.6 && Math.abs(o) < 5.5 && Math.abs(o) > 0.9) { if (o < 0) l = true; else r = true; } }
      spotL.classList.toggle('on', l); spotR.classList.toggle('on', r);
      if (l || r) { C3.clear = 1.1; } else if (C3.clear > 0) C3.clear -= dt;
      let msg = l && r ? 'THREE WIDE' : l ? 'CAR INSIDE' : r ? 'CAR OUTSIDE' : C3.clear > 0 ? 'CLEAR' : '';
      if (trackLayout === 'road' && !l && !r && racePhase === 'racing') {
        for (let i = 4; i < 62; i += 2) { const p = spline[(player.splineIdx + i) % spline.length]; if (p.infield && Math.abs(p.curvature) * PX_M > 1 / 95) { msg = (p.curvature > 0 ? 'RIGHT' : 'LEFT') + (Math.abs(p.curvature) * PX_M > 1 / 40 ? ' HAIRPIN ' : ' ') + (i < 9 ? 'NOW' : `IN ${Math.round(i * 3 / 10) * 10} M`); break; } }
      }
      const crew = crewMsgT > 0; if (crew) msg = crewMsg; spotM.classList.toggle('crew', crew);
      spotM.textContent = msg; spotM.style.opacity = msg ? 1 : 0;
    }

    function cockpitActive() { return (cameraMode === 'cockpit' || cameraMode === 'chase3d') && raceActive && !!player && !mapViewMode && initCockpit3D(); }
    function setCockpitDom(on) { if (C3.on === on) return; C3.on = on; document.body.classList.toggle('in-car', on); if (on) { C3.steer = 0; C3.lastSpeed = player.speed; } }


    /** Puts every car, the smoke and the crew where they are now. all: show cars at any distance. Returns the player's car matrix */
    function placeCars3D(dt, all = false) {
      const T = THREE, inside = !all && cameraMode === 'cockpit';
      if (C3.cars !== cars || C3.nCars !== cars.length) { for (const b of C3.bodies) { C3.scene.remove(b); b.material.map.dispose(); b.material.dispose(); } C3.bodies = cars.map((c) => { const m = new T.Mesh(C3.bodyGeos[carModel(c.make)] = C3.bodyGeos[carModel(c.make)] || carBodyGeo(c.make), carSkin(c)); shadeCar3D(m, c === player); m.matrixAutoUpdate = false; m.frustumCulled = false; C3.scene.add(m); return m; }); C3.cars = cars; C3.nCars = cars.length; if (C3.trimFor !== carSpec()) { C3.trimFor = carSpec(); C3.trim.geometry.dispose(); C3.trim.geometry = C3.trimFor.trim ? C3.trimFor.trim() : C3.trimFor === CAR_SPEC ? carTrimGeo() : gen5TrimGeo(); fitCarType(C3.trimFor); } if (C3.trimFor.repaint) C3.trimFor.repaint(player.livery); }
      const M = C3.m = C3.m || new T.Matrix4(), hide = C3.hide = C3.hide || new T.Matrix4().makeScale(0, 0, 0), P = C3.pm = C3.pm || new T.Matrix4();
      cars.forEach((c, i) => { const me = c === player, far = !me && !all && Math.hypot(c.x - player.x, c.y - player.y) > 900 * PX_M; carMatrix(c, M); if (me) { (C3.flatM = C3.flatM || new T.Matrix4()).copy(M); jackTilt(M); flatTilt(M); P.copy(M); C3.cracks.visible = player.damage > 30; C3.cracks.material.opacity = Math.min(1, 0.35 + player.damage / 110); } if (!me && c.pit) { (C3.flatM = C3.flatM || new T.Matrix4()); liftCar(c, M); } C3.bodies[i].visible = !far; C3.bodies[i].matrix.copy(M); C3.bodies[i].matrixWorldNeedsUpdate = true; C3.trim.setMatrixAt(i, far ? hide : M); if (C3.openCars) for (const o of C3.openCars) o.setMatrixAt(i, far || (me && inside) ? hide : M); C3.shadow.setMatrixAt(i, far ? hide : me ? C3.flatM : M); });
      for (const m of [C3.trim, C3.shadow, ...(C3.openCars || [])]) { m.count = cars.length; m.instanceMatrix.needsUpdate = true; }

      // smoke and sparks
      const fill = (o, list, f) => { const p = o.geometry.attributes.position, k = o.geometry.attributes.color; let i = 0; for (; i < list.length && i < p.count; i++) f(list[i], i, p, k); o.geometry.setDrawRange(0, i); p.needsUpdate = k.needsUpdate = true; };
      const age = (list, grow) => { for (let i = list.length - 1; i >= 0; i--) { const q = list[i]; q.x += q.vx * dt; q.y += q.vy * dt; if (grow) q.radius += 26 * dt; q.life -= dt; if (q.life <= 0) list.splice(i, 1); } }; age(smokePuffs, true); age(sparks);
      fill(C3.smoke, smokePuffs, putSmoke3D);
      fill(C3.spark, sparks, (q, i, p, k) => { const x = q.x / PX_M, y = q.y / PX_M; p.setXYZ(i, x, groundHeight(x, y) + 0.25 + (q.life * 1.7) ** 2, y); k.setXYZW(i, 1, 0.75, 0.3, q.life / q.maxLife); });
      const list = C3.crewList || []; C3.crew.forEach((g, i) => { const q = list[i]; g.visible = !!q; if (!q) return; g.position.set(q.x / PX_M, 0, q.y / PX_M); g.rotation.y = -q.a; g.userData.suit.color.set(q.c); g.userData.tool.visible = q.t === 'tire' || q.t === 'fuel'; });
      return P;
    }

    function renderCockpit(dt, steer) {
      const T = THREE; setCockpitDom(true); applyTod3D(); C3.t += dt; C3.n++;
      const P = placeCars3D(dt);

      // head movement: g-forces, road buzz, looking into the corner
      const v = player.speed / PX_M, ax = Math.max(-1.6, Math.min(1.6, (v - (C3.lastSpeed || 0) / PX_M) / Math.max(dt, 0.004) / 9.81)); C3.lastSpeed = player.speed;
      const latG = Math.max(-2, Math.min(2, trackBend() * v * v / 9.81)); C3.gx += (latG - C3.gx) * Math.min(1, dt * 2.2); C3.gz += (ax - C3.gz) * Math.min(1, dt * 5);
      if (player.contactDragTimer > (C3.lastHit || 0)) C3.shake = Math.min(1, C3.shake + 0.25); C3.lastHit = player.contactDragTimer; C3.shake *= Math.exp(-dt * 5);
      const wantLook = keys.has('q') ? 1.25 : keys.has('e') ? -1.15 : 0; C3.look += (wantLook - C3.look) * Math.min(1, dt * 9);
      const t = C3.t, buzz = Math.min(1, v / 85) * 0.0011 + C3.shake * 0.010 + (surfaceAt(player.x, player.y) === 2 ? 0.006 * Math.min(1, v / 20) : 0), nz = (f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 1.73 + p * 2.1) * 0.4;
      const ex = EYE.x - C3.gx * 0.016 + nz(61, 1) * buzz, ey = EYE.y + nz(74, 2) * buzz * 1.3, ez = EYE.z + C3.gz * -0.022, rx = -0.085 + nz(67, 4) * buzz * 0.5 + C3.gz * 0.006, ry = C3.look + Math.max(-0.16, Math.min(0.16, -C3.gx * 0.05)), rz = C3.gx * 0.012;
      const is3rd = cameraMode === 'chase3d';
      const E = C3.e = C3.e || new T.Euler(0, 0, 0, 'YXZ');
      const loc = C3.loc = C3.loc || new T.Matrix4();
      C3.cam.matrixAutoUpdate = C3.inCam.matrixAutoUpdate = C3.mirCam.matrixAutoUpdate = false;
      if (is3rd) {
        const spdK = Math.min(1, v / 92);
        const cx3 = -C3.gx * 0.24 + nz(61, 1) * buzz * 4;
        const cy3 = 2.45 + spdK * 0.28 + nz(74, 2) * buzz * 3;
        const cz3 = 7.1 + spdK * 0.95;
        E.set(-0.165, C3.look + Math.max(-0.14, Math.min(0.14, -C3.gx * 0.04)), C3.gx * 0.014);
        loc.makeRotationFromEuler(E);
        loc.setPosition(cx3, cy3, cz3);
        C3.cam.matrix.multiplyMatrices(P, loc);
        C3.cam.matrix.decompose(C3.cam.position, C3.cam.quaternion, C3.cam.scale);
        C3.cam.updateMatrixWorld(true);
      } else {
        E.set(rx, ry, rz); loc.makeRotationFromEuler(E); loc.setPosition(ex, ey, ez);
        C3.cam.matrix.multiplyMatrices(P, loc); C3.cam.matrix.decompose(C3.cam.position, C3.cam.quaternion, C3.cam.scale); C3.inCam.matrix.copy(loc); C3.cam.updateMatrixWorld(true); C3.inCam.updateMatrixWorld(true);
      }
      C3.sky.position.copy(C3.cam.position); C3.sky.updateMatrixWorld();
      const q = C3.q = C3.q || new T.Quaternion(); q.setFromRotationMatrix(P).invert(); C3.inSun.position.copy(C3.sunDir).applyQuaternion(q); shadeFrame(P);

      // wheel, hands, arms, dash
      C3.wheelA += (-steer * (carSpec().open ? MX5_WHEEL.turn : 1.35) - C3.wheelA) * Math.min(1, dt * 14); C3.wheel.rotation.z = C3.wheelA + nz(43, 3) * buzz * 3; C3.inRoot.updateMatrixWorld(true);
      const hp = C3.hp = C3.hp || new T.Vector3(), el = C3.el = C3.el || new T.Vector3(), dir = C3.dir = C3.dir || new T.Vector3(), up = C3.up = C3.up || new T.Vector3(0, 1, 0);
      for (const h of C3.hands) { hp.set(0.03, -0.01, 0.035); h.g.localToWorld(hp); el.set(EYE.x + h.s * 0.30, 0.60, 0.22); dir.copy(el).sub(hp); const L = dir.length(); dir.normalize(); h.arm.scale.y = L; h.arm.position.copy(hp).addScaledVector(dir, L / 2 + 0.03); h.arm.quaternion.setFromUnitVectors(up, dir).multiply(C3.flip = C3.flip || new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI)); h.cuff.position.copy(hp).addScaledVector(dir, 0.045); h.cuff.quaternion.copy(h.arm.quaternion); }
      if (!is3rd && C3.n % 5 === 1) drawDash(player.speed / BASE_TOP_SPEED * (202 * getActiveSeries().topSpeedMult));
      updateSpotter(dt);

      const gl = C3.gl;
      if (!is3rd && (C3.n % 2 === 1 || C3.n < 3)) {
        const mm = C3.mm = C3.mm || new T.Matrix4(); mm.makeRotationY(Math.PI); mm.setPosition(-0.1, EYE.y + 0.11, EYE.z); C3.mirCam.matrix.multiplyMatrices(P, mm); C3.mirCam.matrix.decompose(C3.mirCam.position, C3.mirCam.quaternion, C3.mirCam.scale); C3.mirCam.updateMatrixWorld(true);
        const own = C3.bodies[cars.indexOf(player)].geometry; if (own.userData.finAt) own.setDrawRange(0, own.userData.finAt);   // your own shark fin would hide the car on your left
        gl.setRenderTarget(C3.mirRT); gl.clear(); gl.render(C3.scene, C3.mirCam); gl.setRenderTarget(null); own.setDrawRange(0, Infinity);
      }
      gl.clear(); gl.render(C3.scene, C3.cam);
      if (!is3rd) {
        gl.clearDepth(); if (C3.shadeOn === 'high') gl.shadowMap.needsUpdate = true; gl.render(C3.inScene, C3.inCam);
      } else if (C3.shadeOn === 'high') {
        gl.shadowMap.needsUpdate = true;
      }

      // drop the resolution a step if the machine cannot keep up
      C3.slow += ((dt > 0.024 ? 1 : 0) - C3.slow) * 0.02; if (C3.slow > 0.6 && C3.n > 120 && shadeLevel() === 'high') { C3.autoLow = true; C3.slow = 0; }
      else if (C3.slow > 0.6 && C3.scale > 0.6 && C3.n > 120) { C3.scale = Math.max(0.6, C3.scale * 0.8); C3.slow = 0; sizeCockpit(); }
    }

    // Drag anywhere on the windshield to steer (mouse or touch)
    { const cv = document.getElementById('game'); let id = null, x0 = 0;
      cv.addEventListener('pointerdown', (e) => { if (!C3.on) return; sfx.init(); id = e.pointerId; x0 = e.clientX; cv.setPointerCapture(id); });
      cv.addEventListener('pointermove', (e) => { if (e.pointerId === id && C3.on) steerInput = Math.max(-1, Math.min(1, (e.clientX - x0) / Math.min(170, innerWidth * 0.28))); });
      const end = (e) => { if (e.pointerId === id) { id = null; steerInput = 0; } }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); }

    