/**
 * engine/MX5Cup.js
 * Mazda MX-5 Cup race car: open two-seater, roll cage, long hood, short tail.
 *
 * Proportions from the road car it is built on: 3.915 m long, 1.735 m wide, 1.225 m tall, 2.31 m wheelbase, on 17 inch wheels.
 * Everything that makes this car is here: overhead artwork, 3D body, cage and driver, wrap, cockpit, gauges and paint schemes.
 * Its physics are in RoadRacing.js.
 */
    /** The player's paint for a menu button: a make in the oval series, a paint scheme here */
    const playerLivery = (make) => (getActiveSeries().playerLiveries || PLAYER_LIVERIES)[make] || PLAYER_LIVERIES[make] || PLAYER_LIVERIES.chevy;

    // ---- Overhead artwork ------------------------------------------------------------------------
    // Nose at y = -38.2, tail at y = +38.2 (19.5 units per metre along), 20 units per metre across.
    const MX5 = { halfL: 1.957, u: 19.52, ux: 20, px: 13.09, H: 1600, front: -1.155, rear: 1.155, tyre: 0.302 };
    const MX5_BODY = 'M0,-38.2 C5.4,-38.1 9.6,-37.2 12.6,-34.6 C15.4,-32 16.9,-28 17.3,-23.4 C17.4,-18.6 16.7,-14 16.1,-8.6 C15.8,-2 15.8,5 16.2,10.4 C16.8,14.4 17.4,18 17.4,22.6 C17.3,28.4 15.8,33.4 12.6,36.4 C8.6,38 4,38.2 0,38.2 Z';
    const MX5_HOLE = 'M0,1.2 C5,1.2 9.4,1.5 12.3,2.4 L12.9,8 L12.7,15.4 C11.6,17.2 9,17.9 6,18 L0,18 Z';
    Object.assign(CAR_ART, { mx5: { name: 'MX-5', halfL: 38.2, body: MX5_BODY, tires: [-29.3, 15.8], custom: mx5Art } });

    /** Stripes over the hood and tail, in the style of the factory car */
    function mx5Paint(g, lv) {
      const band = (x0, x1, y0, y1, k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1 * k, y1); g.lineTo(x0 * k, y1); g.closePath(); g.fill(); };
      if (lv.pattern === 'wedge') {
        shape(g, 'M24,-14 L16,-2 L8,40 L24,42 Z', lv.secondary, 0); shape(g, 'M24,-19 L15.4,-5 L6.2,40 L8,40 L16,-2 L24,-14 Z', lv.accent, 0); shape(g, 'M0,-42 L24,-42 L24,-33 L10,-36.4 L0,-37 Z', lv.secondary, 0); return;
      }
      if (lv.pattern === 'split') {
        g.fillStyle = lv.secondary; g.fillRect(0, -42, 24, 84); g.fillStyle = lv.accent; g.fillRect(-1.1, -42, 2.2, 84); return;
      }
      if (lv.pattern === 'tiger') { for (let i = 0; i < 6; i++) shape(g, `M24,${-36 + i * 12} L${10 + (i % 2) * 2},${-27 + i * 12} L${12 + (i % 2) * 2},${-24 + i * 12} L24,${-29 + i * 12} Z`, i % 2 ? lv.accent : lv.secondary, 0); return; }
      for (const s of [1, -1]) for (const [y0, y1, k] of [[-42, -8, 0.86], [17, 42, 1]]) { band(s * -0.1, s * 6.1, y0, y1, k, lv.secondary); band(s * 7.3, s * 9.9, y0, y1, k, lv.accent); }
    }
    function mx5Art(g, lv, number, skin) {
      const body = whole(MX5_BODY), hole = whole(MX5_HOLE), dark = luma(lv.primary) > 0.6;
      if (skin) { g.fillStyle = lv.primary; g.fillRect(-24, -42, 48, 84); mx5Paint(g, lv); }
      else {
        both(g, () => { g.fillStyle = '#101216'; for (const y of [-29.3, 15.8]) { g.beginPath(); g.roundRect(13.6, y, 4.5, 12.2, 1.5); g.fill(); } });
        shape(g, 'M0,-39.8 C6,-39.7 10.6,-38.8 13.8,-36 L16.6,-31.4 L15,-29 L0,-35 Z', CARBON, 0.5);                                         // front lip
        shape(g, 'M15.4,-14 L17,-14.8 L17,13 L15.4,12.4 Z', CARBON, 0.45); shape(g, 'M0,36 L12,35.6 L10.8,38.8 L0,39.6 Z', CARBON, 0.45);   // sills, diffuser
        g.fillStyle = lv.primary; g.fill(body); g.save(); g.clip(body); mx5Paint(g, lv);
        // swollen fenders: light along the crest, shade down the sides
        both(g, () => { g.fillStyle = 'rgba(8,10,18,0.24)'; g.fill(new Path2D('M24,-38 L15.8,-30 C16.4,-20 15.2,-12 14.7,-4 C14.6,6 15,12 15.6,20 C15.6,28 14,34 11,38 L24,40 Z')); g.fillStyle = 'rgba(255,255,255,0.20)'; g.fill(new Path2D('M12.6,-31 C15,-26 15.2,-18 13.6,-11 L11.8,-11 C13.4,-18 13,-26 11,-31 Z M13.4,14 C15.2,19 15.2,26 12.6,31 L11,31 C13.2,26 13.4,19 11.8,14 Z')); });
        g.restore();
      }
      // hood cut lines, headlights, wide grille, emblem
      line(g, 'M10.6,-10 C11.6,-18 11.4,-26 8.8,-33.2 C6,-34.6 3,-35 0.01,-35', INK, 0.5); line(g, 'M13.8,-10.6 C14.8,-15 14.4,-20 13.4,-24', 'rgba(8,10,16,0.45)', 0.45);
      if (!skin) shape(g, 'M0,-38 L7,-37.5 C9,-37 9.6,-36.4 8.8,-35.8 C6,-36.5 3,-36.8 0,-36.8 Z', '#090b0e', 0.4);
      const eye = 'M8.6,-34.6 C11,-34.3 13.9,-32 15.4,-27.6 C13.2,-28.4 10.6,-30.6 8.6,-34.6 Z'; shape(g, eye, '#12161c', 0.5); shape(g, 'M10,-33.4 C12,-32.6 13.6,-30.8 14.6,-28.6 C12.8,-29.4 11.2,-31 10,-33.4 Z', '#c9d2dc', 0); for (const s of [-1, 1]) oval(g, s * 12.6, -30.9, 0.95, 0.95, '#8794a3'); shape(g, 'M14.2,-29.4 L15.2,-27.8 L13.8,-28.4 Z', '#e08a1e', 0);
      oval(g, 0, -33.6, 1.7, 1.15, '#cfd6de'); line(g, 'M0.01,-33 C0.6,-33.8 1,-34 1.5,-34', INK, 0.35);
      const flip = skin ? Math.PI : 0, onBand = lv.pattern === 'stripes' ? (luma(lv.secondary) > 0.6 ? '#14161b' : '#ffffff') : lv.pattern === 'split' ? '#ffffff' : dark ? '#14161b' : '#ffffff', ink = lv.pattern === 'split' ? 0.8 : 0;
      lettering(g, 'MAZDA', 0, -29.4, 3.1, onBand, 11, flip, ink); lettering(g, lv.sponsor, 0, -23.4, 3.6, onBand, 10.6, flip, ink); lettering(g, 'MX-5 CUP', 0, -13.6, 2.6, onBand, 10, flip, ink);
      // tail: deck lid, number panel, round lights with a fin inside
      line(g, 'M10.4,19.8 L9.6,34.4 L0.01,35.2 M10.4,19.8 L0.01,19.4', INK, 0.5); if (!skin) line(g, 'M0.01,36.4 L6,36.2', '#7d1c22', 0.8);
      if (!skin) for (const s of [-1, 1]) { oval(g, s * 11.3, 34.4, 1.7, 1.35, DECAL_RED); oval(g, s * 13.3, 32.6, 0.9, 1.1, DECAL_RED); }
      g.fillStyle = '#0c0e12'; g.strokeStyle = '#ffffff'; g.lineWidth = 0.55; g.beginPath(); g.ellipse(0, 27.2, 7.2, 5.6, 0, 0, 7); g.fill(); g.stroke(); lettering(g, String(number), 0, 27.5, 8.2, '#ffffff', 10.6);
      oval(g, 13.6, 16.4, 1, 1, dark ? '#c3cad3' : '#2a2f37');                                                                                 // fuel filler, right rear
      if (!skin) line(g, 'M16,-7.6 L13.2,-6.4 L13,14 L16.2,12.4', INK, 0.5);
      // the open cabin
      g.save(); g.clip(hole); g.fillStyle = '#0d0f13'; g.fillRect(-20, -4, 40, 30); if (skin) { g.restore(); g.fillStyle = '#0d0f13'; g.fill(hole); return; }
      g.fillStyle = '#1d2127'; g.beginPath(); g.roundRect(-1.7, 1, 3.4, 15, 1); g.fill(); g.fillStyle = '#23272e'; g.fillRect(-14, 0.6, 28, 3.6);              // tunnel, dash
      g.fillStyle = '#15181d'; g.strokeStyle = '#3a4048'; g.lineWidth = 0.5; g.beginPath(); g.roundRect(-11.4, 6.4, 8.4, 11, 2.6); g.fill(); g.stroke();       // race seat
      g.strokeStyle = '#30353d'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(-7.2, 5, 3.1, 1.1, 0, 0, 7); g.stroke();                                          // wheel
      g.fillStyle = lv.suit || '#1b2a44'; g.beginPath(); g.ellipse(-7.2, 11.4, 4.3, 2.6, 0, 0, 7); g.fill(); g.strokeStyle = lv.suit || '#1b2a44'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-10.6, 10.6); g.lineTo(-9.7, 5.6); g.moveTo(-3.8, 10.6); g.lineTo(-4.7, 5.6); g.stroke();
      g.strokeStyle = '#c62a31'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-8.9, 9.6); g.lineTo(-8.5, 14); g.moveTo(-5.5, 9.6); g.lineTo(-5.9, 14); g.stroke(); g.restore();
      oval(g, -7.2, 11.4, 2.45, 2.75, lv.helmet || '#f1f4f7'); g.fillStyle = '#0c1016'; g.beginPath(); g.ellipse(-7.2, 9.6, 1.9, 0.75, 0, 0, 7); g.fill(); g.fillStyle = lv.accent; g.fillRect(-7.6, 10.4, 0.8, 3.4);
      inked(g, MX5_HOLE, 0.7);
      // windshield in its dark frame
      shape(g, 'M0,-10.4 C6,-10.2 11,-9 14.6,-6.8 L12.4,2.6 C8,1.4 4,1 0,1 Z', '#1a1e25', 0.6); glass(g, 'M0,-9.2 C5.6,-9 10,-8 13.2,-6 L11.4,1 C7.6,0.1 4,-0.3 0,-0.3 Z', [-9.2, -3]);
      g.save(); g.clip(whole('M0,-9.2 C5.6,-9 10,-8 13.2,-6 L11.4,1 C7.6,0.1 4,-0.3 0,-0.3 Z')); g.fillStyle = '#12151b'; g.fillRect(-16, -2.2, 32, 4); g.restore(); lettering(g, lv.sponsor, 0, -1, 1.9, '#ffffff', 14);
      // roll cage over the cabin
      const bar = (d, w = 1.05) => { const p = new Path2D(d); g.strokeStyle = INK; g.lineWidth = w + 0.7; g.stroke(p); g.strokeStyle = '#b9c1ca'; g.lineWidth = w; g.stroke(p); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = w * 0.3; g.stroke(p); };
      both(g, () => { bar('M11,2 L11.3,14.6'); bar('M10.6,15 L9.4,22.6', 0.9); }); bar('M-11.4,15 L11.4,15', 1.25); bar('M-11.2,2.2 L11.2,2.2', 0.9); bar('M-11,3 L-3.4,14.6', 0.8);
      // mirrors, outline
      shape(g, 'M14,-4.4 L16.2,-6 L20.4,-5.8 L20.8,-3.4 L17,-2.6 L14.4,-3 Z', '#15181d', 0.6); inked(g, MX5_BODY, 1.15);
    }

    // ---- 3D body ---------------------------------------------------------------------------------
    // Local axes as in Cockpit3D: x right, y up, z back. The cabin is a real opening with a floor in it.
    const MX5_HULL = [ // z, centre height, shoulder height, half width, underside: low smiling nose, fenders that rise above the hood
      [-1.957, 0.50, 0.455, 0.42, 0.21], [-1.925, 0.575, 0.525, 0.58, 0.17], [-1.83, 0.635, 0.60, 0.70, 0.14], [-1.62, 0.695, 0.70, 0.80, 0.125], [-1.38, 0.745, 0.785, 0.85, 0.12], [-1.155, 0.785, 0.825, 0.868, 0.12], [-0.92, 0.82, 0.835, 0.86, 0.12], [-0.68, 0.853, 0.832, 0.835, 0.12], [-0.46, 0.878, 0.845, 0.815, 0.12], [-0.20, 0.885, 0.86, 0.805, 0.12],
      [0.06, 0.885, 0.868, 0.803, 0.12], [0.45, 0.885, 0.875, 0.808, 0.12], [0.80, 0.895, 0.888, 0.825, 0.12], [0.95, 0.90, 0.90, 0.845, 0.12], [1.155, 0.905, 0.905, 0.868, 0.125], [1.42, 0.90, 0.885, 0.85, 0.15], [1.68, 0.88, 0.84, 0.78, 0.19], [1.88, 0.845, 0.785, 0.66, 0.235], [1.957, 0.79, 0.73, 0.55, 0.28]];
    const MX5_CABIN = [10, 12];     // hull sections where the top is open
    const MX5_UV = { x: (z) => (512 + z / MX5.halfL * 500) / 1024, top: (x) => 1 - (240 - x * MX5.ux * MX5.px) / MX5.H, side: (y, r) => 1 - ((r ? 1012 : 746) - (y - 0.06) / 0.92 * 250) / MX5.H,
      tail: (x, y) => [(256 + x * 380) / 1024, 1 - (1280 - (y - 0.20) / 0.62 * 240) / MX5.H], nose: (x, y) => [(256 + x * 420) / 1024, 1 - (1550 - (y - 0.14) / 0.48 * 240) / MX5.H], black: [0.72, 1 - 1100 / MX5.H] };
    function mx5BodyGeo() {
      const pos = [], uv = [], idx = [], AT = MX5_UV, add = (p, t) => { pos.push(...p); uv.push(...t); return pos.length / 3 - 1; }, H = MX5_HULL;
      const crown = ([z, t, sh, w]) => [[-w, sh - 0.075, z], [-w * 0.965, sh - 0.022, z], [-w * 0.88, sh + 0.004, z], [-w * 0.62, (t * 1.25 + sh) / 2.25, z], [-w * 0.3, t - 0.004, z], [0, t, z], [w * 0.3, t - 0.004, z], [w * 0.62, (t * 1.25 + sh) / 2.25, z], [w * 0.88, sh + 0.004, z], [w * 0.965, sh - 0.022, z], [w, sh - 0.075, z]];
      const tub = (R) => { const q = crown(R), z = R[0], w = R[3] * 0.80; return [q[0], q[1], q[2], [-w, R[2] - 0.004, z], [-w + 0.02, 0.24, z], [0, 0.24, z], [w - 0.02, 0.24, z], [w, R[2] - 0.004, z], q[8], q[9], q[10]]; };
      const flank = ([z, , sh, w, b], s) => { const y1 = sh - 0.075, y0 = b + 0.05, h = y1 - y0; return [[w, y1], [w * 0.998, y1 - h * 0.25], [w * 0.985, y0 + h * 0.45], [w * 0.992, y0 + h * 0.16], [w * 0.975, y0], [w * 0.90, b]].map(([x, y]) => [s * x, y, z]); };
      const strip = (rows, uvOf) => { const s0 = pos.length / 3, m = rows[0].length; rows.forEach((q) => q.forEach((p, k) => add(p, uvOf(p, k)))); for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < m; k++) { const a = s0 + i * m + k, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); } };
      const top = (p) => [AT.x(p[2]), AT.top(p[0])], inTub = (p, k) => (k > 2 && k < 8 ? AT.black : top(p)), [c0, c1] = MX5_CABIN;
      strip(H.slice(0, c0 + 1).map(crown), top); strip(H.slice(c0, c1 + 1).map(tub), inTub); strip(H.slice(c1).map(crown), top);
      for (const [i, f] of [[c0, 1], [c1, -1]]) { const a = crown(H[i]), b = tub(H[i]); for (let k = 2; k < 8; k++) { const q = [a[k], a[k + 1], b[k + 1], b[k]].map((p) => add(p, AT.black)); f > 0 ? idx.push(q[0], q[2], q[1], q[0], q[3], q[2]) : idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }   // front and back walls of the cabin
      for (const s of [1, -1]) strip(H.map((R) => (s > 0 ? flank(R, 1) : flank(R, -1).reverse())), (p) => [AT.x(p[2]), AT.side(p[1], s > 0 ? 1 : 0)]);
      for (const [R, f] of [[H[0], -1], [H[H.length - 1], 1]]) { const loop = [...crown(R), ...flank(R, 1).slice(1), ...flank(R, -1).slice(1).reverse()], map = f > 0 ? AT.tail : AT.nose, cy = (R[1] + R[4]) / 2, c = add([0, cy, R[0]], map(0, cy)), v = loop.map((p) => add(p, map(p[0], p[1]))); v.forEach((a, k) => { const b = v[(k + 1) % v.length]; f > 0 ? idx.push(c, b, a) : idx.push(c, a, b); }); }
      for (let i = 0; i + 1 < H.length; i++) { const [z, , , w, b] = H[i], [z2, , , w2, b2] = H[i + 1], q = [[-w * 0.90, b, z], [w * 0.90, b, z], [w2 * 0.90, b2, z2], [-w2 * 0.90, b2, z2]].map((p) => add(p, AT.black)); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
      const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(pos, 3)); g.setAttribute('uv', new F(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }

    /** Round bar between two points */
    function addBar(mk, a, b, r, col, n = 8) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); d.forEach((v, i) => (d[i] = v / L)); const h = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]]; const l = Math.hypot(...u); u = u.map((v) => v / l); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      const P = (o, t) => o.map((v, i) => v + (u[i] * Math.cos(t) + w[i] * Math.sin(t)) * r); for (let k = 0; k < n; k++) { const s = k / n * 6.2832, e = (k + 1) / n * 6.2832, m = (s + e) / 2; mk.quad(P(a, s), P(b, s), P(b, e), P(a, e), col, null, [0, 1, 2].map((i) => u[i] * Math.cos(m) + w[i] * Math.sin(m))); }
    }
    /** Wheels, tyres, lip, sills, mirrors: fixed to every car */
    function mx5TrimGeo() {
      const mk = new MeshMaker(), blk = hexLin('#0f1115'), hole = hexLin('#040507'), rim = hexLin('#17191d'), spoke = hexLin('#30343b'), lip = hexLin('#3d434c'), alu = hexLin('#8d959f'), red = hexLin('#c0252c'), wht = hexLin('#dfe4ea'), R = MX5.tyre, N = 28;
      for (const sx of [-1, 1]) for (const z of [MX5.front, MX5.rear]) {
        const X = 0.872, P = (x, t, q) => [sx * x, R + Math.sin(t) * q, z + Math.cos(t) * q], F = [sx, 0, 0], ring = (x, r0, r1, c, t0 = 0, t1 = 6.2832, n = N) => { for (let k = 0; k < n; k++) { const a = t0 + (t1 - t0) * k / n, b = t0 + (t1 - t0) * (k + 1) / n; if (r0) mk.quad(P(x, a, r1), P(x, b, r1), P(x, b, r0), P(x, a, r0), c, null, F); else mk.tri(P(x, 0, 0), P(x, a, r1), P(x, b, r1), c, null, null, null, F); } };
        ring(X, 0, 0.352, hole); ring(X + 0.010, 0.218, R, blk); ring(X + 0.0105, 0, 0.222, hole); ring(X + 0.013, 0.206, 0.222, lip); ring(X + 0.013, 0.194, 0.206, rim);
        ring(X + 0.0112, 0.075, 0.165, hexLin('#4b525b')); mk.quad(P(X + 0.0116, -0.4, 0.17), P(X + 0.0116, 0.4, 0.17), P(X + 0.0116, 0.4, 0.10), P(X + 0.0116, -0.4, 0.10), red, null, F);
        for (let k = 0; k < 5; k++) for (const o of [-0.17, 0.17]) { const a = k / 5 * 6.2832 + 0.31, q0 = a + o * 0.55, q1 = a + o * 1.45; mk.quad(P(X + 0.017, q0 - 0.17, 0.05), P(X + 0.017, q0 + 0.17, 0.05), P(X + 0.013, q1 + 0.042, 0.207), P(X + 0.013, q1 - 0.042, 0.207), spoke, null, F); }   // five pairs of thin spokes
        ring(X + 0.018, 0, 0.056, rim, 0, 6.2832, 14); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832; const y = Math.sin(a) * 0.038, w = Math.cos(a) * 0.038, q = 0.008; mk.quad([sx * (X + 0.02), R + y - q, z + w - q], [sx * (X + 0.02), R + y - q, z + w + q], [sx * (X + 0.02), R + y + q, z + w + q], [sx * (X + 0.02), R + y + q, z + w - q], alu, null, F); }
        for (const mid of [1.5708, 4.7124]) for (let k = 0; k < 7; k++) { const a = mid + (k - 3) * 0.13; ring(X + 0.0106, 0.246, 0.276, wht, a - 0.045, a + 0.045, 1); }
        for (let k = 0; k < N; k++) { const a = k / N * 6.2832, b = (k + 1) / N * 6.2832; mk.quad(P(0.655, a, R), P(0.655, b, R), P(X + 0.010, b, R), P(X + 0.010, a, R), blk, null, [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)]); }
      }
      // front lip follows the bumper
      const E = [[-0.835, -1.50], [-0.81, -1.72], [-0.70, -1.90], [-0.45, -2.0], [0, -2.03], [0.45, -2.0], [0.70, -1.90], [0.81, -1.72], [0.835, -1.50]]; for (let i = 0; i + 1 < E.length; i++) { const [a, b] = E[i], [c, d] = E[i + 1]; mk.tri([0, 0.135, -1.45], [a, 0.135, b], [c, 0.135, d], blk, null, null, null, [0, 1, 0]); mk.quad([a, 0.085, b], [c, 0.085, d], [c, 0.135, d], [a, 0.135, b], lip, null, [(a + c) / 2, 0, -1]); }
      mk.box(0, 0.10, 0.1, 1.4, 0.05, 3.3, 0, blk); for (const s of [-1, 1]) mk.box(s * 0.80, 0.085, 0, 0.05, 0.07, 1.60, 0, blk);
      for (const s of [-1, 1]) { mirrorShell(mk, s, blk, lip); mk.box(s * 0.80, 0.86, -0.24, 0.12, 0.035, 0.05, 0, blk); mk.quad([s * 0.82, 0.90, -0.197], [s * 0.985, 0.90, -0.197], [s * 0.985, 0.952, -0.197], [s * 0.82, 0.952, -0.197], hexLin('#4b545e'), null, [0, 0, 1]); mk.quad([s * 0.82, 0.952, -0.197], [s * 0.985, 0.952, -0.197], [s * 0.985, 1.005, -0.197], [s * 0.82, 1.005, -0.197], hexLin('#8fa3b8'), null, [0, 0, 1]); }
      for (const s of [-1, 1]) mk.box(s * 0.36, 0.22, 1.945, 0.09, 0.07, 0.09, 0, alu); mk.box(0, 0.24, 1.90, 0.95, 0.09, 0.10, 0, blk);          // exhausts, diffuser
      return mk.geo();
    }
    /** Rounded mirror housing: fat in the middle, tapering to the front */
    function mirrorShell(mk, s, c, top) {
      const ring = (z, k) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.2832, cx = Math.cos(a), sy = Math.sin(a); return [s * 0.902 + Math.sign(cx) * Math.sqrt(Math.abs(cx)) * 0.098 * k, 0.952 + Math.sign(sy) * Math.sqrt(Math.abs(sy)) * 0.066 * k, z]; }), R = [ring(-0.20, 1), ring(-0.26, 0.96), ring(-0.31, 0.72), ring(-0.335, 0.30)];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) { const m = (i + 0.5) / 12 * 6.2832; mk.quad(R[j][i], R[j + 1][i], R[j + 1][(i + 1) % 12], R[j][(i + 1) % 12], Math.sin(m) > 0.5 ? top : c, null, [Math.cos(m), Math.sin(m), -0.5 * j]); }
    }
    /** Windshield frame, sun strip, cage, seat and driver: left out for your own car when you sit in it */
    function mx5OpenGeo() {
      const mk = new MeshMaker(), frame = hexLin('#1a1d23'), cage = hexLin('#aab2bc'), seat = hexLin('#16191e'), suit = hexLin('#1b2a44'), helm = hexLin('#eef1f5'), belt = hexLin('#c62a31'), visor = hexLin('#0a0d12');
      const B = [0.70, 0.872, -0.50], T = [0.545, 1.185, 0.075]; for (const s of [-1, 1]) addBar(mk, [s * B[0], B[1], B[2]], [s * T[0], T[1], T[2]], 0.026, frame); addBar(mk, [-T[0], T[1], T[2]], [T[0], T[1], T[2]], 0.027, frame);
      const y0 = 1.105, k = (y0 - B[1]) / (T[1] - B[1]), sx = B[0] + (T[0] - B[0]) * k, sz = B[2] + (T[2] - B[2]) * k; mk.quad([-sx, y0, sz - 0.012], [sx, y0, sz - 0.012], [T[0], T[1], T[2] - 0.012], [-T[0], T[1], T[2] - 0.012], frame, null, [0, 0.8, -1]); mk.quad([-sx, y0, sz], [sx, y0, sz], [T[0], T[1], T[2]], [-T[0], T[1], T[2]], frame, null, [0, -0.8, 1]);
      mx5Cage((a, b, r) => addBar(mk, a, b, r, cage));
      mk.box(-0.36, 0.26, 0.60, 0.46, 0.12, 0.44, 0, seat); mk.quad([-0.60, 0.34, 0.74], [-0.12, 0.34, 0.74], [-0.15, 1.02, 0.90], [-0.57, 1.02, 0.90], seat, null, [0, 0, -1]); mk.quad([-0.60, 0.34, 0.80], [-0.12, 0.34, 0.80], [-0.15, 1.02, 0.94], [-0.57, 1.02, 0.94], seat, null, [0, 0, 1]); for (const s of [-1, 1]) mk.box(-0.36 + s * 0.235, 0.34, 0.68, 0.035, 0.44, 0.34, 0, seat);
      // driver
      mk.box(-0.36, 0.38, 0.66, 0.38, 0.44, 0.22, 0, suit); for (const s of [-1, 1]) { mk.box(-0.36 + s * 0.09, 0.44, 0.545, 0.035, 0.385, 0.012, 0, belt); addBar(mk, [-0.36 + s * 0.20, 0.76, 0.62], [-0.36 + s * 0.24, 0.62, 0.38], 0.05, suit); addBar(mk, [-0.36 + s * 0.24, 0.62, 0.38], [-0.36 + s * 0.13, 0.76, 0.10], 0.042, suit); }
      { const c = [-0.36, 0.985, 0.62], q = (a, b, r = 0.142) => [c[0] + Math.sin(a) * Math.cos(b) * r * 0.92, c[1] + Math.sin(b) * r, c[2] - Math.cos(a) * Math.cos(b) * r]; for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { const a = i / 16 * 6.2832, b = -1.3 + j / 8 * 2.87, a1 = (i + 1) / 16 * 6.2832, b1 = -1.3 + (j + 1) / 8 * 2.87, m = (a + a1) / 2, front = Math.cos(m) > 0.35 && j > 2 && j < 5, n = [Math.sin(m) * Math.cos((b + b1) / 2), Math.sin((b + b1) / 2), -Math.cos(m) * Math.cos((b + b1) / 2)]; mk.quad(q(a, b), q(a1, b), q(a1, b1), q(a, b1), front ? visor : helm, null, n); } }
      return mk.geo();
    }
    /** The cage, once for the outside of the car and once for the cockpit */
    function mx5Cage(bar) {
      const h = 1.165, z = 0.80, w = 0.52; for (const s of [-1, 1]) { bar([s * 0.60, 0.28, z], [s * w, h, z], 0.021); bar([s * w, h, z], [s * 0.525, 1.150, 0.10], 0.020); bar([s * 0.525, 1.150, 0.10], [s * 0.675, 0.86, -0.40], 0.020); bar([s * w, h - 0.02, z], [s * 0.46, 0.89, 1.30], 0.019); bar([s * 0.655, 0.70, -0.28], [s * 0.63, 0.44, z], 0.019); bar([s * 0.655, 0.42, -0.28], [s * 0.63, 0.70, z], 0.019); }
      bar([-w, h, z], [w, h, z], 0.022); bar([-0.525, 1.150, 0.10], [0.525, 1.150, 0.10], 0.019); bar([-w, h, z], [0.58, 0.42, z], 0.019); bar([-0.60, 0.74, z], [0.60, 0.74, z], 0.018); bar([w, h, z], [-0.2, 1.150, 0.10], 0.018);
    }
    function mx5GlassGeo() { const mk = new MeshMaker(); mk.quad([-0.685, 0.875, -0.495], [0.685, 0.875, -0.495], [0.57, 1.11, -0.065], [-0.57, 1.11, -0.065]); return mk.geo(); }
    const MX5_SPEC = { open: true, halfL: MX5.halfL, eye: { x: -0.36, y: 1.045, z: 0.45 }, body: mx5BodyGeo, trim: mx5TrimGeo, wide: 0.88, long: 0.80 };

    /** The printed wrap: top, two sides, tail and nose */
    function mx5SkinTexture(car) {
      const lv = car.livery, k = car.isPlayer ? 1 : 0.65, H = MX5.H, pale = luma(lv.primary) > 0.6, on = pale ? '#14161b' : '#ffffff';
      return canvasTex(1024 * k, H * k, (g) => {
        g.scale(k, k); g.fillStyle = lv.primary; g.fillRect(0, 0, 1024, H); g.fillStyle = '#0d0f13'; g.fillRect(600, 1030, 300, 200);
        g.save(); g.beginPath(); g.rect(0, 0, 1024, 482); g.clip(); g.translate(512, 240); g.rotate(-Math.PI / 2); g.scale(MX5.px, MX5.px); g.lineJoin = g.lineCap = 'round'; mx5Art(g, lv, car.number, true); g.restore();
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        const X = (z) => 512 + z / MX5.halfL * 500, poly = (pts, map, fill, ink = 3, col = INK) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = map(...p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (ink) { g.strokeStyle = col; g.lineWidth = ink; g.stroke(); } };
        for (const r of [0, 1]) { // r = 1 is the right side, drawn mirrored because its picture runs nose to tail the other way
          const y0 = r ? 762 : 496, S = (z, y) => [X(z), 250 - (y - 0.06) / 0.92 * 250]; g.save(); g.beginPath(); g.rect(0, y0, 1024, 256); g.clip(); g.translate(0, y0);
          const text = (s, z, y, font, fill, maxW, sp = 0) => { const [x, Y] = S(z, y); g.save(); g.translate(x, Y); if (r) g.scale(-1, 1); g.font = font; if ('letterSpacing' in g) g.letterSpacing = sp + 'px'; const w = g.measureText(s).width; if (maxW && w > maxW) g.scale(maxW / w, 1); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
          if (lv.pattern === 'wedge') poly([[-0.4, 0.95], [1.96, 0.95], [1.96, 0.06], [-0.85, 0.06]], S, lv.secondary, 0); if (lv.pattern === 'split' && r) { g.fillStyle = lv.secondary; g.fillRect(0, 0, 1024, 256); }
          // black wedge that climbs along the sill, then the row of small stickers
          poly([[-0.80, 0.06], [-0.80, 0.215], [0.80, 0.40], [0.80, 0.06]], S, '#14161b', 0); poly([[-0.80, 0.215], [0.80, 0.40], [0.80, 0.425], [-0.80, 0.238]], S, lv.accent, 0);
          ['#f8fafc', '#facc15', '#ef4444', '#38bdf8', '#f8fafc', '#22c55e'].forEach((c, i) => { const z = -0.66 + i * 0.24; poly([[z, 0.13], [z + 0.21, 0.13], [z + 0.21, 0.205], [z, 0.205]], S, c, 0); poly([[z + 0.03, 0.158], [z + 0.18, 0.158], [z + 0.18, 0.18], [z + 0.03, 0.18]], S, 'rgba(10,12,16,0.7)', 0); });
          // door lines, handle, number in its oval, lettering
          g.strokeStyle = 'rgba(0,0,0,0.42)'; g.lineWidth = 2.5; g.beginPath(); for (const p of [[[-0.60, 0.80], [-0.63, 0.45], [-0.60, 0.24]], [[0.50, 0.86], [0.54, 0.60], [0.44, 0.36]]]) p.forEach((q, i) => (i ? g.lineTo(...S(...q)) : g.moveTo(...S(...q)))); g.stroke();
          poly([[0.30, 0.72], [0.45, 0.725], [0.45, 0.70], [0.30, 0.695]], S, pale ? '#cfd5dc' : tint(lv.primary, 0.2), 2, 'rgba(0,0,0,0.5)');
          { const [x, y] = S(-0.42, 0.545); g.fillStyle = '#0c0e12'; g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 40, 54, 0, 0, 7); g.fill(); g.stroke(); } text(String(car.number), -0.42, 0.54, 'italic 900 62px system-ui', '#ffffff', 62);
          text('MAZDA MOTORSPORTS', 0.10, 0.575, '500 23px system-ui', on, 196, 1); text(lv.sponsor, 1.05, 0.75, 'italic 900 34px system-ui', lv.pattern === 'wedge' && luma(lv.secondary) < 0.6 ? '#ffffff' : lv.pattern === 'split' && r && luma(lv.secondary) < 0.6 ? '#ffffff' : on, 84);
          poly([[-1.60, 0.52], [-1.52, 0.545], [-1.51, 0.48], [-1.60, 0.455]], S, '#e08a1e', 2);                                               // side marker
          // bumper corner: air duct and lip
          poly([[-1.90, 0.36], [-1.76, 0.41], [-1.62, 0.25], [-1.70, 0.22]], S, '#0b0d11', 3); for (const z of [-1.79, -1.71]) { const [x, y] = S(z, z < -1.75 ? 0.345 : 0.285); g.fillStyle = '#2b3038'; g.beginPath(); g.ellipse(x, y, 7, 8, 0, 0, 7); g.fill(); }
          poly([[-1.96, 0.06], [-1.96, 0.185], [-1.45, 0.175], [-1.45, 0.06]], S, '#14161b', 0); text(lv.sponsor, -1.72, 0.50, 'italic 900 19px system-ui', on, 60);
          g.restore();
        }
        // tail: round lights with a fin, plate, name, diffuser
        const tail = (x, y) => [256 + x * 380, 1280 - (y - 0.20) / 0.62 * 240]; g.save(); g.beginPath(); g.rect(0, 1030, 512, 256); g.clip(); poly([[-0.6, 0.28], [0.6, 0.28], [0.52, 0.44], [-0.52, 0.44]], tail, '#12151a', 0);
        for (const s of [-1, 1]) { const [x, y] = tail(s * 0.40, 0.64); g.fillStyle = '#7d161d'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 34, 29, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = DECAL_RED; g.beginPath(); g.ellipse(x, y, 22, 18, 0, 0, 7); g.fill(); poly([[s * 0.40, 0.675], [s * 0.56, 0.665], [s * 0.56, 0.625], [s * 0.40, 0.61]], tail, DECAL_RED, 4); }
        g.font = '800 30px system-ui'; g.fillStyle = on; g.fillText('MAZDA', ...tail(0, 0.685)); g.font = '900 25px system-ui'; g.fillText('MX-5 CUP', ...tail(0, 0.60)); g.font = '800 20px system-ui'; g.fillText(lv.sponsor, ...tail(0, 0.515)); g.restore();
        // nose: the big smiling grille with its honeycomb, emblem above it
        const nose = (x, y) => [256 + x * 420, 1550 - (y - 0.14) / 0.48 * 240]; g.save(); g.beginPath(); g.rect(0, 1300, 512, 256); g.clip(); g.fillStyle = lv.primary; g.fillRect(0, 1300, 512, 256); if (lv.pattern === 'stripes') for (const s of [-1, 1]) { g.fillStyle = lv.secondary; g.fillRect(256, 1300, s * 0.264 * 420, 256); g.fillStyle = lv.accent; g.fillRect(256 + s * 0.315 * 420, 1300, s * 0.113 * 420, 256); } if (lv.pattern === 'split') { g.fillStyle = lv.secondary; g.fillRect(256, 1300, 256, 256); }
        const lipPath = () => { const P = (x, y) => nose(x, y); g.beginPath(); g.moveTo(...P(-0.40, 0.425)); g.quadraticCurveTo(...P(0, 0.475), ...P(0.40, 0.425)); g.quadraticCurveTo(...P(0.405, 0.30), ...P(0.28, 0.235)); g.quadraticCurveTo(...P(0, 0.205), ...P(-0.28, 0.235)); g.quadraticCurveTo(...P(-0.405, 0.30), ...P(-0.40, 0.425)); g.closePath(); };
        poly([[-1, 0.14], [1, 0.14], [1, 0.205], [-1, 0.205]], nose, '#14161b', 0); lipPath(); g.fillStyle = '#07090c'; g.fill(); g.save(); g.clip(); g.strokeStyle = '#3a4049'; g.lineWidth = 2; for (let j = 0; j < 14; j++) for (let i = 0; i < 28; i++) { const x = 70 + i * 14 + (j % 2) * 7, y = 1380 + j * 12; g.beginPath(); for (let q = 0; q <= 6; q++) { const a = q / 6 * 6.2832 + 0.52; g[q ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 7, y + Math.sin(a) * 7); } g.stroke(); } g.restore(); lipPath(); g.strokeStyle = '#1a1d22'; g.lineWidth = 9; g.stroke(); g.restore();
      }, false);
    }

    // ---- Cockpit ---------------------------------------------------------------------------------
    // Laid out like the real car: arched logger display seen through the top of the wheel, round vents, carbon switch panel,
    // chrome trim and climate knobs. Positions are metres in the car, driver's eye at MX5_SPEC.eye.
    const MX5_WHEEL = { y: 0.825, z: 0.03, tilt: -0.24, turn: 0.62, hands: 0.16 };

    /** Dash shape from the glass down to the knees: z, height, colour step */
    const MX5_DASH = [[-0.500, 0.870, 0], [-0.440, 0.893, 0], [-0.370, 0.912, 0], [-0.300, 0.921, 0], [-0.245, 0.921, 0], [-0.212, 0.914, 0], [-0.193, 0.900, 0], [-0.184, 0.884, 0], [-0.176, 0.812, 0], [-0.190, 0.800, 1], [-0.190, 0.772, 1], [-0.172, 0.760, 0], [-0.170, 0.700, 0], [-0.176, 0.600, 0], [-0.230, 0.470, 1]];
    function mx5Cockpit(shell, bar, M) {
      const T = THREE, mk = new MeshMaker(), hide = new MeshMaker(), d0 = hexLin('#454950'), d1 = hexLin('#1b1d22'), body = hexLin('#2f343c'), chrome = '#c9d0d8';
      // grained dash skin
      const grain = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = 170 + Math.random() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},0.55)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 1.6, 1, Math.random() * 3, 0, 7); g.fill(); } }, false); grain.wrapS = grain.wrapT = T.RepeatWrapping;
      const DP = (x, i) => { const [z, y] = MX5_DASH[i], q = Math.abs(x) / 0.70; return [x, y - (i < 9 ? 0.018 * q * q : 0), z - 0.012 * q * q * q]; }, NX = 14;
      for (let i = 0; i + 1 < MX5_DASH.length; i++) for (let k = 0; k < NX; k++) { const x0 = -0.70 + k * 1.4 / NX, x1 = x0 + 1.4 / NX, uv = (x, j) => [x * 9, j * 0.55]; hide.quad(DP(x0, i), DP(x1, i), DP(x1, i + 1), DP(x0, i + 1), MX5_DASH[i][2] ? d1 : d0, [uv(x0, i), uv(x1, i), uv(x1, i + 1), uv(x0, i + 1)], i < 6 ? [0, 1, 0] : [0, 0, 1]); }
      // hood that arches over the display
      const arch = (t, r, z) => [-0.36 + Math.cos(t) * r * 1.0, 0.862 + Math.sin(t) * r * 0.50, z], AN = 18; for (let k = 0; k < AN; k++) { const t0 = Math.PI * k / AN, t1 = Math.PI * (k + 1) / AN, up = [0, 1, 0.1]; hide.quad(arch(t0, 0.190, -0.150), arch(t1, 0.190, -0.150), arch(t1, 0.165, -0.42), arch(t0, 0.165, -0.42), d0, [[k * 0.3, 0], [k * 0.3 + 0.3, 0], [k * 0.3 + 0.3, 2], [k * 0.3, 2]], up); mk.quad(arch(t0, 0.190, -0.150), arch(t1, 0.190, -0.150), arch(t1, 0.176, -0.156), arch(t0, 0.176, -0.156), d1, null, [0, 0, 1]); mk.tri([-0.36, 0.862, -0.163], arch(t0, 0.178, -0.163), arch(t1, 0.178, -0.163), hexLin('#0a0b0d'), null, null, null, [0, 0, 1]); }
      shell.add(new T.Mesh(hide.geo(), new T.MeshLambertMaterial({ vertexColors: true, map: grain, side: T.DoubleSide })));

      // round vents: chrome ring, dark throat, turning vanes
      const at = (x, y, z, m) => { m.position.set(x, y, z); shell.add(m); return m; }, cyl = (r0, r1, l, col, n = 28) => { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, l, n), M({ color: col })); m.rotation.x = Math.PI / 2; return m; };
      for (const [x, y] of [[-0.605, 0.800], [-0.115, 0.812], [0.60, 0.800]]) {
        const z = -0.158; at(x, y, z - 0.006, cyl(0.047, 0.050, 0.03, '#141619')); at(x, y, z + 0.010, new T.Mesh(new T.TorusGeometry(0.0445, 0.0036, 8, 36), new T.MeshPhongMaterial({ color: '#aab2bb', shininess: 90, specular: '#ffffff' }))); at(x, y, z + 0.0095, cyl(0.041, 0.041, 0.002, '#050607'));
        for (let k = 0; k < 6; k++) { const v = at(x, y, z + 0.011, new T.Mesh(new T.BoxGeometry(0.0022, 0.078, 0.003), M({ color: '#2a2e34' }))); v.rotation.z = k * Math.PI / 6; } at(x, y, z + 0.012, cyl(0.013, 0.014, 0.008, '#1d2025', 18));
      }
      // carbon switch panel, standing just proud of the dash face
      const pt = canvasTex(1024, 256, (g, w, h) => {
        g.fillStyle = '#1b1d21'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = ((x + y) / 8) % 4 < 2 ? '#24272c' : '#15171a'; g.fillRect(x, y, 8, 8); }
        g.strokeStyle = '#08090b'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.textAlign = 'center'; g.textBaseline = 'middle';
        g.save(); g.translate(470, 62); g.transform(1, 0, -0.25, 1, 0, 0); g.fillStyle = '#e8edf2'; g.fillRect(-205, -26, 24, 50); g.fillStyle = '#4aa3df'; g.fillRect(-175, -26, 40, 50); g.restore(); g.font = 'italic 900 66px system-ui'; g.fillStyle = '#4aa3df'; g.fillText('MAZDA', 480, 58); g.font = '700 21px system-ui'; g.fillStyle = '#e8edf2'; if ('letterSpacing' in g) g.letterSpacing = '5px'; g.fillText('MOTORSPORTS', 480, 104); if ('letterSpacing' in g) g.letterSpacing = '0px';
        const tag = (s, x, y, c = '#2f2a8f', bg = '#d5d6ee') => { g.font = '800 25px system-ui'; const q = g.measureText(s).width + 16; g.fillStyle = bg; g.fillRect(x - q / 2, y - 16, q, 32); g.fillStyle = c; g.fillText(s, x, y + 1); };
        tag('IGN', 140, 60); tag('OFF', 140, 224); tag('ACC', 262, 160); tag('TRANS', 430, 224, '#22262c', '#cfd4da'); tag('DIFF', 590, 224, '#22262c', '#cfd4da'); tag('FIRE', 800, 220, '#ffffff', '#c02a2a');
        g.fillStyle = '#2f2a8f'; g.beginPath(); g.moveTo(26, 90); g.lineTo(98, 90); g.lineTo(62, 160); g.closePath(); g.fill(); g.fillStyle = '#ff6a3d'; g.beginPath(); g.moveTo(66, 96); g.lineTo(48, 124); g.lineTo(60, 124); g.lineTo(56, 148); g.lineTo(76, 116); g.lineTo(64, 116); g.closePath(); g.fill();
        g.strokeStyle = '#ffffff'; g.fillStyle = '#c02a2a'; g.lineWidth = 6; g.beginPath(); g.arc(920, 130, 36, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; g.font = '900 48px system-ui'; g.fillText('E', 920, 133); for (const [x, y] of [[24, 24], [1000, 24], [24, 232], [1000, 232]]) { g.fillStyle = '#5a616a'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
      }, false);
      const P0 = { x: 0.10, y: 0.852, z: -0.1745, w: 0.33, h: 0.076, rx: -0.12 }, panel = new T.Group(); panel.position.set(P0.x, P0.y, P0.z); panel.rotation.x = P0.rx; shell.add(panel); const face = new T.Mesh(new T.BoxGeometry(P0.w, P0.h, 0.004), [0, 1, 2, 3, 4, 5].map((i) => M(i === 4 ? { map: pt } : { color: '#101215' }))); panel.add(face);
      const on = (px, py, z, m) => { m.position.set((px / 1024 - 0.5) * P0.w, (0.5 - py / 256) * P0.h, z); panel.add(m); return m; };
      for (const [x, up] of [[140, 1], [430, 1], [590, 1]]) { on(x, 160, 0.004, cyl(0.0068, 0.0075, 0.006, '#9aa2ab', 16)); const s = on(x, 160, 0.011, new T.Mesh(new T.CylinderGeometry(0.0031, 0.0020, 0.020, 10), M({ color: '#d5dae0' }))); s.rotation.x = 0.85 * up; s.position.y += 0.004; }
      on(800, 122, 0.012, cyl(0.0060, 0.0060, 0.020, '#7a2c22', 16)); on(800, 122, 0.022, new T.Mesh(new T.TorusGeometry(0.0125, 0.0042, 10, 26), M({ color: '#a43a2b' })));
      // chrome trim around the slot under it, hazard button, screen-less centre
      for (const y of [0.806, 0.766]) bar([-0.060, y, -0.166], [0.265, y, -0.166], 0.0034, chrome); bar([0.265, 0.806, -0.166], [0.292, 0.780, -0.170], 0.0034, chrome); bar([0.292, 0.780, -0.170], [0.265, 0.766, -0.166], 0.0034, chrome);
      mk.box(0.005, 0.774, -0.183, 0.062, 0.024, 0.010, 0, hexLin('#24272c')); { const z = -0.177, y = 0.786, r = 0.0085; for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * 2.0944, b = a + 2.0944, q = (t, s) => [0.005 + Math.cos(t) * r * s, y - 0.002 + Math.sin(t) * r * s, z]; mk.quad(q(a, 1), q(b, 1), q(b, 0.68), q(a, 0.68), hexLin('#c23a30'), null, [0, 0, 1]); } }
      // climate knobs
      const kt = canvasTex(768, 256, (g) => { g.clearRect(0, 0, 768, 256); for (let k = 0; k < 3; k++) { g.save(); g.translate(128 + k * 256, 128); g.fillStyle = '#1a1c20'; g.beginPath(); g.arc(0, 0, 126, 0, 7); g.fill(); g.lineWidth = 9; for (let i = 0; i < 24; i++) { const a = Math.PI * (0.80 + 1.40 * i / 24), b = a + Math.PI * 1.40 / 34; g.strokeStyle = k === 0 ? (i < 12 ? '#3f6fd8' : '#d0463c') : '#c9ced5'; if (k === 2 && i % 5) continue; g.lineWidth = k === 1 ? 4 + i * 0.7 : 9; g.beginPath(); g.arc(0, 0, 82, a, b); g.stroke(); } g.fillStyle = '#c9ced5'; g.textAlign = 'center'; g.font = '700 20px system-ui'; g.fillText('PUSH', 0, 20); g.font = '800 34px system-ui'; g.fillText(['A/C', '\u21bb', '\u2261'][k], 0, 54); g.restore(); } }, false);
      for (let k = 0; k < 3; k++) { const x = -0.045 + k * 0.098, y = 0.694; at(x, y, -0.166, cyl(0.041, 0.044, 0.014, '#0f1114')); at(x, y, -0.150, cyl(0.033, 0.036, 0.026, '#23262b')); const f = new T.Mesh(new T.PlaneGeometry(0.066, 0.066), M({ map: kt, alphaTest: 0.5 })); { const u = f.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (k + u.getX(i)) / 3); } at(x, y, -0.1365, f); }
      // tunnel with the sequential lever, steering column, floor, pedals
      mk.box(0.02, 0.26, 0.24, 0.24, 0.30, 0.85, 0, d1); bar([0.0, 0.56, 0.02], [-0.02, 0.70, 0.05], 0.011, '#c3cad2'); bar([-0.02, 0.695, 0.05], [-0.02, 0.745, 0.055], 0.021, '#15181c');
      bar([-0.36, MX5_WHEEL.y - 0.005, MX5_WHEEL.z - 0.02], [-0.36, 0.790, -0.18], 0.033, '#131518'); for (const [x, c] of [[-0.40, 0.055], [-0.285, 0.045]]) mk.quad([x - c / 2, 0.40, -0.33], [x + c / 2, 0.40, -0.33], [x + c / 2, 0.49, -0.36], [x - c / 2, 0.49, -0.36], hexLin('#0d0e10'), null, [0, 0, 1]);
      mk.quad([-0.70, 0.24, -0.5], [0.70, 0.24, -0.5], [0.70, 0.24, 1.0], [-0.70, 0.24, 1.0], hexLin('#8d949c'), null, [0, 1, 0]); mk.quad([-0.70, 0.24, -0.46], [0.70, 0.24, -0.46], [0.70, 0.60, -0.46], [-0.70, 0.60, -0.46], hexLin('#7b828a'), null, [0, 0, 1]);
      // doors: padded card with a pull handle, and the painted sill on top
      for (const s of [-1, 1]) { mk.quad([s * 0.665, 0.872, -0.50], [s * 0.655, 0.880, 1.0], [s * 0.66, 0.24, 1.0], [s * 0.66, 0.24, -0.50], d1, null, [-s, 0, 0]); mk.quad([s * 0.665, 0.872, -0.50], [s * 0.735, 0.868, -0.50], [s * 0.72, 0.884, 1.0], [s * 0.655, 0.884, 1.0], body, null, [0, 1, 0]); mk.box(s * 0.635, 0.66, 0.16, 0.055, 0.075, 0.62, 0, hexLin('#25282d'), hexLin('#303339')); bar([s * 0.60, 0.755, -0.10], [s * 0.60, 0.790, 0.02], 0.009, '#aeb5bd'); bar([s * 0.60, 0.790, 0.02], [s * 0.60, 0.795, 0.16], 0.009, '#aeb5bd'); }
      shell.add(new T.Mesh(mk.geo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
      // roll cage, padded where the driver could touch it, and the windshield frame. The top bars sit a little higher than outside, so they do not cut the view
      const up = (p) => (p[1] > 1.1 ? [p[0], p[1] + 0.045, p[2]] : p); mx5Cage((a, b, r) => bar(up(a), up(b), r * 0.72, '#c4cad1')); for (const s of [-1, 1]) bar([s * 0.70, 0.872, -0.50], [s * 0.545, 1.222, 0.075], 0.017, '#17191d'); bar([-0.545, 1.222, 0.075], [0.545, 1.222, 0.075], 0.018, '#17191d');
      const A = up([-0.525, 1.150, 0.10]), Z = [-0.675, 0.86, -0.40], on1 = (t) => A.map((v, i) => v + (Z[i] - v) * t); bar(on1(0.17), on1(0.98), 0.0245, '#0e0f12'); for (const t of [0.44, 0.71]) bar(on1(t), on1(t + 0.012), 0.0252, '#25282d');
      for (const [a, b] of [[[-0.10, 0.890, -0.480], [-0.52, 0.897, -0.470]], [[0.42, 0.890, -0.485], [-0.04, 0.899, -0.470]]]) bar(a, b, 0.0042, '#0b0c0e');   // wipers
      // window net on the driver's side
      const netT = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#15171a'; g.lineWidth = 7; for (let x = 4; x < w; x += 41) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 4; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, false), nm = new MeshMaker(); nm.quad([-0.655, 0.885, 0.20], [-0.65, 0.89, 0.78], [-0.53, 1.14, 0.78], [-0.535, 1.13, 0.20], [1, 1, 1], null, [1, 0, 0]); shell.add(new T.Mesh(nm.geo(), M({ map: netT, alphaTest: 0.5, side: T.DoubleSide })));
      const gl = new MeshMaker(); gl.quad([-0.68, 0.878, -0.492], [0.68, 0.878, -0.492], [0.54, 1.214, 0.062], [-0.54, 1.214, 0.062], [1, 1, 1], null, [0, 0, 1]);
      shell.add(new T.Mesh(gl.geo(), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, map: canvasTex(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(8,9,11,0.97)'; g.fillRect(0, 0, w, 62); const r = g.createLinearGradient(0, 68, w * 0.7, h); r.addColorStop(0, 'rgba(255,255,255,0.06)'); r.addColorStop(0.4, 'rgba(255,255,255,0)'); r.addColorStop(0.6, 'rgba(255,255,255,0.03)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 62, w, h); g.fillStyle = 'rgba(30,28,24,0.35)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(Math.random() * w, 100 + Math.random() * 380, 1 + Math.random() * 1.6, 0, 7); g.fill(); } }, false) })));

      // the display itself, on its own canvas
      const c = document.createElement('canvas'); c.width = 1152; c.height = 512; C3.mxDash = c.getContext('2d'); C3.mxDashTex = new T.CanvasTexture(c); C3.mxDashTex.colorSpace = T.SRGBColorSpace; C3.mxDashTex.anisotropy = C3.aniso;
      const scr = new T.Mesh(new T.PlaneGeometry(0.336, 0.1493), new T.MeshBasicMaterial({ map: C3.mxDashTex, transparent: true })); scr.position.set(-0.36, 0.879, -0.132); scr.rotation.x = -0.18; shell.add(scr);
    }

    /** Steering wheel: black suede rim, orange centre mark, lettering on the rim, flat black spokes, grey hub, red radio button */
    function mx5Wheel(M) {
      const T = THREE, W = new T.Group(), R = 0.168, add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); W.add(m); return m; }, disc = (r, l, col, n = 28) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, l, n), M({ color: col })); m.rotation.x = Math.PI / 2; return m; };
      add(new T.Mesh(new T.TorusGeometry(R, 0.0178, 14, 60), M({ color: '#1a1b1e' }))); const mark = add(new T.Mesh(new T.TorusGeometry(R, 0.0184, 14, 8, 0.085), M({ color: '#e07b1f' }))); mark.rotation.z = Math.PI / 2 - 0.0425;
      const px = 1024, U = px / 0.40, plate = canvasTex(px, px, (g) => {
        g.clearRect(0, 0, px, px); g.translate(px / 2, px / 2); g.scale(U, U); g.lineJoin = 'round';
        const path = () => { g.beginPath(); g.moveTo(-0.160, 0.030); g.lineTo(-0.158, -0.018); g.lineTo(-0.070, -0.052); g.quadraticCurveTo(0, -0.066, 0.070, -0.052); g.lineTo(0.158, -0.018); g.lineTo(0.160, 0.030); g.lineTo(0.074, 0.022); g.quadraticCurveTo(0.052, 0.050, 0.044, 0.158); g.lineTo(-0.044, 0.158); g.quadraticCurveTo(-0.052, 0.050, -0.074, 0.022); g.closePath(); };
        path(); g.fillStyle = '#26282c'; g.fill(); g.strokeStyle = '#0b0c0e'; g.lineWidth = 0.004; g.stroke();
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.52; g.fillStyle = '#0c0d0f'; g.beginPath(); g.arc(Math.cos(a) * 0.040, Math.sin(a) * 0.040, 0.0052, 0, 7); g.fill(); g.fillStyle = '#6d747d'; g.beginPath(); g.arc(Math.cos(a) * 0.040, Math.sin(a) * 0.040, 0.0030, 0, 7); g.fill(); }
        g.scale(0.001, 0.001); g.fillStyle = '#d5dae0'; g.textAlign = 'center'; g.font = 'italic 800 12px system-ui'; g.fillText('MX-5 CUP', 0, 92); g.font = 'italic 900 15px system-ui'; g.fillText('PANDA', 0, 116);
      }, false), rim = canvasTex(px, px, (g) => { // letters follow the rim, starting just right of the mark
        g.clearRect(0, 0, px, px); g.translate(px / 2, px / 2); g.scale(U / 1000, U / 1000); g.fillStyle = '#4a3fe0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 27px system-ui'; let a = 0.17; for (const ch of 'mazda') { const w = g.measureText(ch).width / 168; a += w / 2; g.save(); g.rotate(a); g.fillText(ch, 0, -169); g.restore(); a += w / 2 + 0.012; }
      }, false);
      const flat = (map, z) => add(new T.Mesh(new T.PlaneGeometry(0.40, 0.40), M({ map, alphaTest: 0.5, side: T.DoubleSide })), 0, 0, z); flat(plate, -0.004); flat(rim, 0.0187);
      add(disc(0.027, 0.020, '#7d848d'), 0, 0, 0.004); add(disc(0.0165, 0.026, '#4c525a'), 0, 0, 0.004); add(disc(0.0115, 0.030, '#0b0c0e'), 0, 0, 0.004); add(disc(0.0105, 0.016, '#d8352a', 18), -0.082, 0.006, 0.004); return W;
    }
    /** Interior mirror with rounded corners */
    function mx5Mirror() {
      const T = THREE, G = new T.Group(), rr = (w, h, r) => { const o = []; for (const [cx, cy, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 6; k++) { const t = (a + k / 6) * Math.PI / 2; o.push([cx * (w / 2 - r) + Math.cos(t) * r, cy * (h / 2 - r) + Math.sin(t) * r]); } return o; };
      const glass = new MeshMaker(), back = new MeshMaker(), a = rr(0.40, 0.080, 0.022), b = rr(0.424, 0.104, 0.032), uv = ([x, y]) => [0.5 - x / 0.40, 0.5 + y / 0.080], white = [1, 1, 1], c = hexLin('#15171a');
      a.forEach((p, i) => { const q = a[(i + 1) % a.length], P = b[i], Q = b[(i + 1) % b.length]; glass.tri([0, 0, 0], [...p, 0], [...q, 0], white, [0.5, 0.5], uv(p), uv(q), [0, 0, 1]); back.quad([...p, 0], [...q, 0], [...Q, 0.004], [...P, 0.004], c, null, [0, 0, 1]); back.quad([...P, 0.004], [...Q, 0.004], [...Q, -0.03], [...P, -0.03], c, null, [P[0], P[1], 0]); back.tri([0, 0, -0.03], [...P, -0.03], [...Q, -0.03], c, null, null, null, [0, 0, -1]); });
      G.add(new T.Mesh(back.geo(), new T.MeshLambertMaterial({ vertexColors: true })), new T.Mesh(glass.geo(), new T.MeshBasicMaterial({ map: C3.mirRT.texture }))); return G;
    }

    /** Seven-segment digits, like the real display. Right-aligned at x; y is the baseline */
    const SEG = { 0: 63, 1: 6, 2: 91, 3: 79, 4: 102, 5: 109, 6: 125, 7: 7, 8: 127, 9: 111, N: 55, '-': 64, ' ': 0 };
    function segText(g, s, x, y, h, col) {
      const w = h * 0.52, t = h * 0.12, adv = w + h * 0.17; g.fillStyle = col; s = String(s); let cx = x; const bars = [[0, -h, w, t], [w - t, -h, t, h / 2], [w - t, -h / 2, t, h / 2], [0, -t, w, t], [0, -h / 2, t, h / 2], [0, -h, t, h / 2], [0, -h / 2 - t / 2, w, t]];
      for (let i = s.length - 1; i >= 0; i--) { const ch = s[i]; if (ch === '.' || ch === ':') { cx -= h * 0.2; g.fillRect(cx + h * 0.02, y - t, t, t); if (ch === ':') g.fillRect(cx + h * 0.02, y - h * 0.62, t, t); continue; } cx -= adv; const m = SEG[ch] || 0; bars.forEach(([a, b, c, d], k) => { if (m >> k & 1) g.fillRect(cx + a + (c > d ? t * 0.35 : 0), y + b + (d > c ? t * 0.35 : 0), c - (c > d ? t * 0.7 : 0), d - (d > c ? t * 0.7 : 0)); }); }
    }
    /** Arched race display: rev sweep, shift lights, gear, speed, lap time, both axles' tires, and warnings */
    function drawMx5Dash(mph) {
      const g = C3.mxDash, { gear, rpm } = roadGear(mph), night = timeOfDay === 'night', bg = night ? '#9fb0b6' : timeOfDay === 'sunset' ? '#dfe3e0' : '#eef2f1', ink = '#14181b', T = (s, x, y, z, al = 'left', c = ink) => { g.font = `700 ${z}px ui-monospace, Consolas, monospace`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
      if (C3.mxLap !== player.lap || raceElapsed < (C3.mxLapAt || 0)) { C3.mxLast = C3.mxLap === player.lap - 1 && player.lap > 1 ? raceElapsed - C3.mxLapAt : 0; C3.mxLap = player.lap; C3.mxLapAt = player.lap > 1 ? raceElapsed : 0; }
      const lapT = Math.max(0, raceElapsed - C3.mxLapAt), clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor(t * 10 % 10)}`;
      g.clearRect(0, 0, 1152, 512); g.lineJoin = 'round';
      for (const [x, tx] of [[150, ['H', 'C']], [1002, ['140', '120']]]) { g.fillStyle = '#0c0d10'; g.beginPath(); g.arc(x, 300, 145, 0, 7); g.fill(); g.strokeStyle = '#3b4149'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#7d858f'; g.lineWidth = 4; for (let k = 0; k < 13; k++) { const a = Math.PI * (0.75 + 1.5 * k / 12); g.beginPath(); g.moveTo(x + Math.cos(a) * 126, 300 + Math.sin(a) * 126); g.lineTo(x + Math.cos(a) * 108, 300 + Math.sin(a) * 108); g.stroke(); } T(tx[0], x + (x < 500 ? -70 : 72), 250, 30, 'center', '#8d959f'); T(tx[1], x + (x < 500 ? -76 : 82), 340, 30, 'center', '#8d959f'); }
      // housing and screen
      const dome = (x0, x1, y0, y1, r) => { const cx = (x0 + x1) / 2, w = (x1 - x0) / 2; g.beginPath(); g.moveTo(x0, y1 - r); g.lineTo(x0, y0 + (y1 - y0) * 0.60); g.bezierCurveTo(x0 + w * 0.06, y0 + (y1 - y0) * 0.24, cx - w * 0.55, y0, cx, y0); g.bezierCurveTo(cx + w * 0.55, y0, x1 - w * 0.06, y0 + (y1 - y0) * 0.24, x1, y0 + (y1 - y0) * 0.60); g.lineTo(x1, y1 - r); g.quadraticCurveTo(x1, y1, x1 - r, y1); g.lineTo(x0 + r, y1); g.quadraticCurveTo(x0, y1, x0, y1 - r); g.closePath(); };
      dome(148, 1004, 4, 506, 40); g.fillStyle = '#1d1f24'; g.fill(); g.strokeStyle = '#363b43'; g.lineWidth = 6; g.stroke(); dome(232, 920, 92, 440, 26); g.fillStyle = bg; g.fill(); g.strokeStyle = '#08090b'; g.lineWidth = 6; g.stroke();
      // shift lights along the top, warning lights down both shoulders
      const lit = Math.floor(clamp((rpm - 4600) / 2500, 0, 1) * 10), flash = lit >= 10 && C3.n % 20 < 10, led = (x, y, c) => { g.fillStyle = c || '#3a3f47'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); };
      for (let i = 0; i < 10; i++) { const u = (i - 4.5) / 4.5; led(576 + u * 218, 46 + u * u * 36, i < lit ? (flash ? '#38bdf8' : i > 7 ? '#ef4444' : i > 4 ? '#facc15' : '#5ee02a') : null); }
      const worst = Math.min(player.wearF === undefined ? 100 : player.wearF, player.wearR === undefined ? 100 : player.wearR), b = player.balance || 0; [[262, 158, player.damage > 25 ? '#ef4444' : 0], [222, 202, worst < 40 ? '#facc15' : 0], [196, 250, player.fuel < 15 ? '#facc15' : '#5ee02a'], [890, 158, b < -0.5 ? '#facc15' : 0], [930, 202, b > 0.5 ? '#ef4444' : 0], [956, 250, player.flat ? '#ef4444' : 0]].forEach(([x, y, c]) => led(x, y, c));
      // rev sweep: a fan of thin bars, 0 to 8 thousand
      const sweep = (f) => { const a = Math.PI * (1.0 + 0.62 * f); return [Math.cos(a), Math.sin(a)]; }, C = [590, 372], rx = 330, ry = 262; for (let i = 0; i <= 80; i++) { const f = i / 80, [c, s] = sweep(f), big = i % 10 === 0, on = rpm / 8000 >= f, r0 = on ? 0.80 : big ? 0.80 : 0.955; if (!on && !big && i % 2) continue; g.strokeStyle = i >= 75 ? '#c22a22' : ink; g.lineWidth = on ? 6 : big ? 5 : 3; g.beginPath(); g.moveTo(C[0] + c * rx, C[1] + s * ry); g.lineTo(C[0] + c * rx * r0, C[1] + s * ry * r0); g.stroke(); if (big && i) T(i / 10, C[0] + c * rx * 0.725, C[1] + s * ry * 0.725 + 9, 26, 'center'); }
      segText(g, gear, 838, 262, 96, ink); segText(g, Math.round(mph), 640, 276, 58, ink); T('mph', 646, 276, 24);
      T('FRONT', 432, 318, 23); segText(g, Math.round(player.wearF === undefined ? 100 : player.wearF), 590, 320, 36, ink); T('%', 592, 318, 22); T('REAR', 636, 318, 23); segText(g, Math.round(player.wearR === undefined ? 100 : player.wearR), 780, 320, 36, ink); T('%', 782, 318, 22); segText(g, Math.round(player.fuel), 876, 300, 32, ink); T('FUEL', 896, 324, 19, 'right');
      g.fillRect(258, 340, 636, 4); const warn = player.flat ? 'FLAT TIRE' : b > 0.5 ? 'OVERSTEER' : b < -0.5 ? 'UNDERSTEER' : player.damage >= 1 && C3.n % 160 < 60 ? `DAMAGE ${Math.round(player.damage)}%` : '';
      if (warn) { g.fillStyle = ink; g.fillRect(250, 352, 652, 74); T(warn, 576, 406, 52, 'center', bg); } else { T('LAP', 256, 408, 28); T(hudLap.textContent, 312, 408, 40); segText(g, clock(lapT), 690, 412, 54, ink); T(hudPos.textContent, 896, 408, 46, 'right'); }
      T('MX-5 CUP', 262, 484, 26, 'left', '#c5ccd4'); g.font = 'italic 900 26px system-ui'; g.fillStyle = '#4aa3df'; g.textAlign = 'right'; g.fillText('MAZDA', 884, 484);
      C3.mxDashTex.needsUpdate = true; return rpm;
    }

    // ---- Paint schemes ---------------------------------------------------------------------------
    const mx5Lv = (primary, secondary, accent, pattern, sponsor, o = {}) => ({ primary, secondary, accent, pattern, sponsor, numColor: '#ffffff', roofBg: primary, ...o });
    Object.assign(SERIES_CONFIG.mx5, {
      playerLiveries: { // the first is the factory show car
        chevy: mx5Lv('#f4f6f8', '#55657c', '#d6322b', 'stripes', 'PANDA'), ford: mx5Lv('#a80f1d', '#16181d', '#f1f5f9', 'stripes', 'PANDA'),
        toyota: mx5Lv('#1557b5', '#f8fafc', '#facc15', 'stripes', 'PANDA'), dodge: mx5Lv('#1b1e24', '#7cc21e', '#f8fafc', 'wedge', 'PANDA') },
      buttons: { chevy: ['Factory', 'White'], ford: ['Soul', 'Red'], toyota: ['Coast', 'Blue'], dodge: ['Night', 'Lime'] },
      liveries: [
        mx5Lv('#f8fafc', '#1d4ed8', '#ef4444', 'stripes', 'APEX'), mx5Lv('#facc15', '#18181b', '#18181b', 'stripes', 'TURBO'), mx5Lv('#0f766e', '#f8fafc', '#fb923c', 'wedge', 'SURF'), mx5Lv('#dc2626', '#f8fafc', '#18181b', 'split', 'NOVA'),
        mx5Lv('#18181b', '#ef4444', '#f8fafc', 'stripes', 'VOLT'), mx5Lv('#7c3aed', '#facc15', '#f8fafc', 'wedge', 'GRIP'), mx5Lv('#f97316', '#0f172a', '#f8fafc', 'stripes', 'DRIFT'), mx5Lv('#e2e8f0', '#0f172a', '#22d3ee', 'split', 'MONO'),
        mx5Lv('#15803d', '#facc15', '#f8fafc', 'stripes', 'PINE'), mx5Lv('#38bdf8', '#f472b6', '#f8fafc', 'tiger', 'CANDY'), mx5Lv('#1e3a8a', '#f97316', '#f8fafc', 'wedge', 'OIL'), mx5Lv('#f8fafc', '#15803d', '#facc15', 'tiger', 'LIME'),
        mx5Lv('#be185d', '#f8fafc', '#18181b', 'stripes', 'ROSE'), mx5Lv('#64748b', '#dc2626', '#f8fafc', 'wedge', 'IRON'), mx5Lv('#fde68a', '#1d4ed8', '#dc2626', 'split', 'RETRO'), mx5Lv('#0ea5e9', '#0f172a', '#facc15', 'tiger', 'WAVE') ],
      grid: ['87', '32', '5', '13', '44', '76', '2', '18', '96', '72', '24', '9', '83', '55', '11', '28', '43', '08', '7', '64', '15', '22', '57', '99', '3', '51', '70', '33', '61', '80'].map((number, i) => ({ number, make: 'chevy', skill: 1.0145 - i * 0.00085 })),
    });
