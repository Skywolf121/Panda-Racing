/**
 * engine/Gen5Cars.js
 * 2010s Gen 5 stock cars: Impala, Fusion, Camry and Charger, in the 2011-2012 form (rear spoiler, moulded nose).
 *
 * Proportions come from the published size of the real car: 206 in long, 78.5 in wide, 53 in tall, 110 in wheelbase.
 * All four share one body, as the real ones did, and differ in nose, lights, grille, hood and tail.
 * Lights are printed stickers. They never glow.
 *
 * Used through carModel(), so every view (overhead, 3rd person, in-car, menu) picks these up when the series is gen5.
 */

    // ---- Overhead artwork ----------------------------------------------------------------------
    // Car units as in CAR_ART: nose at y = -51, tail at y = +51 (19.5 units per metre), half width about 21.
    const CHROME = '#d5dbe3', AMBER = '#e08a1e', LENS = '#8794a3';

    /** The shared body. m adds what makes each model its own: name, corner, hood, nose, tail */
    function gen5Art(m) {
      return {
        name: m.name, roof: null, halfL: 51, tires: [-36.1, 18.4], bigNumber: true,
        body: `M0,-51 ${m.corner} C21.2,-33 21.1,-27 20.7,-21 C20.3,-12 20.2,0 20.3,10 C20.7,16 21.1,21 21.1,27 C21.1,36 20.6,44 19.6,49.8 L0,51 Z`,
        shield: 'M0,-20.6 C7,-20.4 12.8,-18.2 16.6,-14.6 L12.9,-3.8 C8.6,-5.2 4,-5.6 0,-5.6 Z',
        roofPath: 'M0,-5.6 C4,-5.6 8.6,-5.2 12.9,-3.8 L12.5,18.6 C9,19.8 4,20.2 0,20.2 Z',
        back: 'M0,20.2 C4,20.2 9,19.8 12.5,18.6 L15.2,33.4 C10.6,35.4 5,36 0,36 Z',
        sides: ['M13.9,-3 L17.2,-12.4 L17.9,-3 L17.9,6.4 L13.9,6.4 Z', 'M13.9,8.8 L17.9,8.8 L17.5,16.4 L15.4,24.8 L13.8,17.6 Z'],
        doors: ['M20.4,-11.4 L17.4,-12.2', 'M20.3,7.6 L17.9,7.6'],
        under(g, lv) { // splitter lip, side skirts, rear bumper, mirrors
          shape(g, 'M0,-53.2 C8,-53.1 14,-52.2 17.8,-49.6 L20.8,-44.6 L20,-41 L0,-45 Z', CARBON, 0.6); shape(g, 'M18,-20 L21.4,-21 L21.4,17 L18,16 Z', CARBON, 0.5); shape(g, 'M0,48 L18.6,48 L17.6,51.6 L0,52.4 Z', CARBON, 0.5);
          shape(g, 'M17.6,-11.6 L21,-13.4 L24,-12.6 L23.8,-10 L21,-10 L17.8,-9.4 Z', tint(lv.primary, -0.12), 0.7);
        },
        hood(g, c) { line(g, 'M16,-16.8 C16.4,-26 15.4,-34 12.6,-40.4 C8,-41.4 4,-41.8 0.01,-41.8'); m.hood(g, c); shape(g, 'M0,-24 L4.6,-23.8 L4.6,-22.3 L0,-22.5 Z', '#0a0d12', 0.4); },
        nose: m.nose, tail: m.tail,
        extra(g, lv, number, skin) {
          for (const [x, y] of [[7.8, -39.8], [11.6, -37.6]]) both(g, () => { g.fillStyle = CHROME; g.strokeStyle = INK; g.lineWidth = 0.3; g.beginPath(); g.arc(x, y, 0.62, 0, 7); g.fill(); g.stroke(); });   // hood pins
          // the hood logo faces the nose on the real car; seen from above it reads the way you are driving
          lettering(g, lv.sponsor, 0, -31.4, 8.4, '#ffffff', 19, skin ? Math.PI : 0, 1.3);
          if (!skin) lettering(g, m.name, 0, -48.8, 2.8, '#ffffff', 13, 0, 0.8);
          for (const x of [4.2]) line(g, `M${x},20.4 L${x + 0.9},35.6`, '#aab3bf', 0.55);                                              // rear glass straps
          line(g, 'M12,-4 L11.7,18.2', INK, 0.75); line(g, 'M2.2,16.2 L9.8,15.8 L9.8,18.4 L2.2,19 Z', 'rgba(8,10,14,0.7)', 0.45);         // roof rails and flaps
          g.fillStyle = '#12151b'; g.beginPath(); g.roundRect(3.6, -4.2, 2.6, 2.2, 0.7); g.fill();                                       // roof camera
          g.save(); g.beginPath(); g.rect(-18, -8, 4.2, 14.2); g.clip(); g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 0.45; g.beginPath(); for (let y = -7; y < 7; y += 1.7) { g.moveTo(-18, y); g.lineTo(-13.8, y); } for (let x = -17.2; x < -13.8; x += 1.4) { g.moveTo(x, -8); g.lineTo(x, 7); } g.stroke(); g.restore();   // window net, driver's side
          oval(g, -18.5, 33.5, 1.25, 1.5, '#20242b');                                                                                 // fuel filler, left rear
          if (!skin) { g.fillStyle = CARBON; g.strokeStyle = INK; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-11.6, 17.6); g.lineTo(-12.7, 17.4); g.lineTo(-15.9, 45.4); g.lineTo(-14.5, 45.4); g.closePath(); g.fill(); g.stroke(); }   // shark fin, left side only
        },
        spoiler(g) { // one solid upright blade, corner to corner, on small braces
          for (const x of [3.6, 9.4, 15]) shape(g, `M${x},42.8 L${x + 0.9},42.8 L${x + 0.9},45.4 L${x},45.4 Z`, '#8b95a3', 0.35);
          shape(g, 'M0,44.6 L18.8,44 L19.2,47.7 L0,48.3 Z', CARBON, 0.9); line(g, 'M0.01,45 L18.6,44.4', '#5b6573', 0.4);
          lettering(g, m.name, 0, 46.6, 3.3, '#ffffff', 31);
        },
        front: m.front, rear: m.rear,
      };
    }
    /** Headlight sticker: dark surround, clear lens, round lamps */
    function g5Lamp(g, d, lens, lamps = []) { shape(g, d, '#10141a', 0.5); shape(g, lens, '#cdd4dc', 0); for (const [x, y, r] of lamps) for (const s of [-1, 1]) oval(g, s * x, y, r, r, LENS); }

    const NOSE_ROUND = 'C7,-50.9 12.5,-50.3 16,-48.4 C18.8,-46.7 20.2,-43.5 20.8,-38', NOSE_SQUARE = 'L11.4,-50.7 C16.6,-50.3 19.2,-48.6 20,-45 C20.5,-42.6 20.7,-40.4 20.8,-38';
    Object.assign(CAR_ART, {
      // Gold bow tie on the hood edge, one slim chrome grille, almond headlights, two round lamps in each taillight
      gen5_chevy: gen5Art({
        name: 'IMPALA', corner: NOSE_ROUND,
        hood(g, c) { line(g, 'M9.6,-20 C9.4,-28 8.6,-35 7,-41'); shape(g, 'M9.6,-20 L10.9,-19.6 C10.7,-28 9.8,-35 8,-41 L7,-41 C8.6,-35 9.4,-28 9.6,-20 Z', tint(c.primary, -0.24), 0); },
        nose(g) {
          shape(g, 'M0,-45.9 L9.8,-45.3 L8.8,-43.6 L0,-44 Z', '#07090c', 0.5); line(g, 'M0.01,-44.9 L9.2,-44.4', CHROME, 0.6);
          shape(g, 'M0,-43.2 L2.1,-43.2 L2.1,-42.3 L6,-42.3 L5,-40.3 L2.1,-40.3 L2.1,-39.4 L0,-39.4 Z', '#e8b923', 0.45);
          g5Lamp(g, 'M10.8,-46.4 C14,-46.8 17.2,-45.2 18.8,-42.2 L19.6,-37.6 C16.4,-39.2 12.8,-41.4 10.8,-44.2 Z', 'M11.6,-45.8 C14.2,-46 16.8,-44.6 18.2,-42 L18.8,-39 C16.2,-40.4 13.4,-42 11.6,-44.4 Z', [[14, -43.9, 1.25], [16.8, -41.6, 1.1]]);
        },
        tail(g) { for (const [x, y] of [[13, 49.2], [16.6, 48.9]]) both(g, () => { if (noTailDecals) return; g.fillStyle = DECAL_RED; g.strokeStyle = INK; g.lineWidth = 0.4; g.beginPath(); g.ellipse(x, y, 1.55, 1.1, 0, 0, 7); g.fill(); g.stroke(); }); },
        front(P) { P.slot(-0.36, 0.36, 0.215, 0.335); P.slot(-0.66, -0.47, 0.235, 0.32); P.slot(0.47, 0.66, 0.235, 0.32); P.bar(-0.36, 0.36, 0.275); },
        rear(P) { for (const s of [-1, 1]) { P.lamp([[s * 0.95, 0.87], [s * 0.50, 0.84], [s * 0.60, 0.64], [s * 0.95, 0.61]]); P.ring(s * 0.67, 0.745, 0.06); P.ring(s * 0.83, 0.735, 0.065); } },
      }),
      // Three thick chrome bars with the blue oval, sharp swept headlights, triangle taillights
      gen5_ford: gen5Art({
        name: 'FUSION', corner: NOSE_SQUARE,
        hood(g, c) { line(g, 'M6,-20.4 L8.6,-41.2'); line(g, 'M11.6,-19 L12,-39.6'); shape(g, 'M6,-20.4 L7.4,-20.3 L9.8,-41 L8.6,-41.2 Z', tint(c.primary, -0.24), 0); },
        nose(g) {
          shape(g, 'M0,-47.4 L9,-46.6 L11.8,-41.6 L0,-42.2 Z', '#07090c', 0.55); for (const [y, w] of [[-46.2, 9], [-44.6, 9.9], [-43, 10.7]]) line(g, `M0.01,${y} L${w},${y + 0.6}`, CHROME, 0.95); oval(g, 0, -44.6, 2.7, 1.35, '#1d4ea8');
          g5Lamp(g, 'M11,-46.8 L17.6,-45.4 L20.2,-36.2 L13.8,-40.8 Z', 'M12.2,-45.8 L17,-44.6 L19,-38.6 L14.6,-41.4 Z', [[15.6, -43, 1.3]]);
          shape(g, 'M12.2,-45.8 L13.6,-45.4 L15,-41.8 L14.6,-41.4 Z', AMBER, 0);
        },
        tail(g) { shape(g, 'M9.6,50 L19.4,47.9 L18.8,50.2 L12,50.9 Z', DECAL_RED, 0.45); },
        front(P) { P.slot(-0.30, 0.30, 0.27, 0.355); P.slot(-0.62, 0.62, 0.195, 0.24); for (const s of [-1, 1]) P.fog(s * 0.58, 0.31, 0.045); },
        rear(P) { for (const s of [-1, 1]) { P.lamp([[s * 0.95, 0.88], [s * 0.66, 0.88], [s * 0.42, 0.60], [s * 0.95, 0.63]]); P.lens([[s * 0.90, 0.85], [s * 0.70, 0.85], [s * 0.64, 0.78], [s * 0.90, 0.77]]); } },
      }),
      // Honeycomb grille that dips round the emblem, long teardrop headlights, taillights wrapped round the corner
      gen5_toyota: gen5Art({
        name: 'CAMRY', corner: NOSE_ROUND,
        hood(g, c) { line(g, 'M12.4,-18.6 C11,-28 7.4,-36 3.2,-41.6'); shape(g, 'M12.4,-18.6 C11,-28 7.4,-36 3.2,-41.6 L4.6,-41.6 C8.8,-36 12.4,-28 13.6,-18.2 Z', tint(c.primary, -0.22), 0); },
        nose(g) {
          shape(g, 'M0,-46.8 L6.4,-46.4 L9.8,-41.2 L5.2,-41.6 L2.9,-43.4 L0,-43.9 Z', '#07090c', 0.55); line(g, 'M1,-45.6 L6.6,-45.2 M3,-44.2 L7.6,-43.8 M5.4,-42.7 L8.4,-42.4', '#59626e', 0.45);
          oval(g, 0, -41.7, 2.5, 1.5, CHROME); oval(g, 0, -41.7, 1.1, 1.45, 'rgba(0,0,0,0)'); line(g, 'M0.01,-42.6 L1.8,-42.4', INK, 0.4);
          g5Lamp(g, 'M10.6,-46.2 C15,-46.4 18.8,-42.6 20.4,-33.6 C17.4,-36.4 12.6,-39.6 10.6,-43.8 Z', 'M11.6,-45.4 C15.2,-45.2 18,-42 19.4,-36.4 C16.8,-38.4 13.2,-41 11.6,-44 Z', [[14.2, -42.9, 1.3]]);
          shape(g, 'M18,-41.2 L19.4,-36.4 L17.6,-37.8 Z', AMBER, 0);
        },
        tail(g) { shape(g, 'M12.6,50.6 L18.4,50 L20.2,45.4 L19.2,45.2 L17.6,48.6 L12.4,49.2 Z', DECAL_RED, 0.45); },
        front(P) { P.slot(-0.30, 0.30, 0.21, 0.345); for (const s of [-1, 1]) { P.slot(Math.min(s * 0.36, s * 0.70), Math.max(s * 0.36, s * 0.70), 0.225, 0.345); P.bar(Math.min(s * 0.36, s * 0.56), Math.max(s * 0.36, s * 0.56), 0.285); P.fog(s * 0.63, 0.285, 0.045); } },
        rear(P) { for (const s of [-1, 1]) { P.lamp([[s * 0.95, 0.90], [s * 0.72, 0.88], [s * 0.60, 0.70], [s * 0.72, 0.58], [s * 0.95, 0.60]]); P.lens([[s * 0.92, 0.75], [s * 0.66, 0.74], [s * 0.66, 0.70], [s * 0.92, 0.70]]); } },
      }),
      // Crosshair grille, DODGE across the hood edge, square twin-lamp headlights, one light bar across the whole tail
      gen5_dodge: gen5Art({
        name: 'CHARGER', corner: NOSE_SQUARE,
        hood(g, c) { shape(g, 'M3,-21.4 L10.4,-20.6 L9.8,-37.6 L4.2,-38.4 Z', tint(c.primary, -0.26), 0.6); line(g, 'M12.8,-18.6 L12.4,-40'); },
        nose(g) {
          shape(g, 'M0,-46.9 L9,-46.1 L10.4,-41.6 L0,-42.2 Z', '#07090c', 0.55); line(g, 'M9.6,-43.8 L0.01,-44.5 M0.01,-46.7 L0.01,-42.4', CHROME, 1.3); line(g, 'M0.01,-46.9 L9,-46.1 L10.4,-41.6 L0.01,-42.2', CHROME, 0.45);
          lettering(g, 'DODGE', 0, -39.4, 2.7, '#ffffff', 12, 0, 0.5);
          g5Lamp(g, 'M11.6,-47 L17.8,-45.6 L20,-38 L12.6,-41.6 Z', 'M12.6,-45.8 L17,-44.6 L18.6,-39.8 L13.2,-42.4 Z', [[14.3, -43.8, 1.15], [16.7, -42.2, 1.15]]);
          shape(g, 'M17.4,-44 L18.4,-43.6 L19.4,-39.4 L18.4,-39.8 Z', AMBER, 0);
        },
        tail(g) { shape(g, 'M0,49.2 L19.2,47.9 L18.8,50.1 L0,51 Z', '#0b0e13', 0.5); shape(g, 'M0,49.4 L18.8,48.2 L18.5,49.9 L0,50.8 L0,50.2 L17.6,49.4 L17.6,48.9 L0,50 Z', DECAL_RED, 0); },
        front(P) { P.slot(-0.34, 0.34, 0.205, 0.32); for (const s of [-1, 1]) P.fog(s * 0.56, 0.27, 0.05); },
        rear(P) { P.bezel([[-0.95, 0.87], [0.95, 0.87], [0.95, 0.68], [-0.95, 0.68]]); P.loop(-0.92, 0.92, 0.71, 0.84); },
      }),
    });

    // ---- 3D body -------------------------------------------------------------------------------
    // Local axes as in Cockpit3D: x right, y up, z back. 5.23 m long, 1.99 m wide, 1.35 m tall.
    const GEN5_WHEELS = [-1.50, 1.294];
    const GEN5_SPEC = {
      halfL: 2.615, artPx: 10.42 * 48 / 51, roof: 1.335, texH: 1536, spoiler: { w: 0.90, z0: 2.50, z1: 2.565, y0: 0.93, y1: 1.075 },
      // z, centre height, shoulder height, half width, underside: blunt upright nose, tall flat sides, high tail
      loft: [[-2.615, 0.50, 0.465, 0.72, 0.17], [-2.575, 0.585, 0.55, 0.84, 0.14], [-2.42, 0.655, 0.625, 0.93, 0.115], [-2.05, 0.725, 0.71, 0.97, 0.11], [-1.50, 0.80, 0.815, 0.99, 0.11], [-1.05, 0.84, 0.85, 0.985, 0.11], [-0.64, 0.872, 0.875, 0.98, 0.11],
        [0.1, 0.895, 0.895, 0.97, 0.11], [0.8, 0.915, 0.915, 0.975, 0.11], [1.29, 0.945, 0.945, 0.99, 0.12], [1.85, 0.965, 0.95, 0.985, 0.15], [2.35, 0.972, 0.94, 0.965, 0.19], [2.60, 0.965, 0.925, 0.945, 0.22]],
      noseUV: (x, y) => [(256 - x * 300) / 1024, 1 - (1524 - (y - 0.13) / 0.42 * 232) / 1536],
    };

    /** Spoiler with braces, shark fin on the driver's side, roof rails. quad and sw come from carBodyGeo */
    function gen5Aero(quad, sw, name, mark) {
      const S = GEN5_SPEC.spoiler, w = S.w, ym = 0.96, th = 0.014, P = (x, y, back) => [x, y, S.z0 + (S.z1 - S.z0) * (y - S.y0) / (S.y1 - S.y0) + (back ? th : 0)], blk = sw('black');
      quad(P(-w, ym, 1), P(w, ym, 1), P(w, S.y1, 1), P(-w, S.y1, 1), name); quad(P(w, ym, 0), P(-w, ym, 0), P(-w, S.y1, 0), P(w, S.y1, 0), blk);   // plain toward the driver, as it fills the mirror
      quad(P(-w, S.y0, 1), P(w, S.y0, 1), P(w, ym, 1), P(-w, ym, 1), blk); quad(P(w, S.y0, 0), P(-w, S.y0, 0), P(-w, ym, 0), P(w, ym, 0), blk); quad(P(-w, S.y1, 1), P(w, S.y1, 1), P(w, S.y1, 0), P(-w, S.y1, 0), blk);
      quad(P(w, S.y0, 1), P(w, S.y0, 0), P(w, S.y1, 0), P(w, S.y1, 1), blk); quad(P(-w, S.y0, 0), P(-w, S.y0, 1), P(-w, S.y1, 1), P(-w, S.y1, 0), blk);
      const thin = (a, b, c, d) => { quad(a, b, c, d, blk); quad(d, c, b, a, blk); };
      for (const x of [-0.66, -0.33, 0, 0.33, 0.66]) thin([x, 0.94, 2.36], [x, 0.94, 2.50], [x, 1.045, 2.55], [x, 1.03, 2.53]);
      for (const s of [-1, 1]) thin([s * 0.555, 1.28, -0.16], [s * 0.54, 1.28, 0.93], [s * 0.54, 1.325, 0.93], [s * 0.555, 1.325, -0.16]);
      mark();                                                                                                        // the fin comes last, so the driver's mirror can leave it out
      const fin = [[-0.585, 0.92, 1.29, 1.375], [-0.66, 1.45, 1.10, 1.27], [-0.73, 1.80, 0.94, 1.17], [-0.74, 2.49, 0.94, 1.065]];
      for (let i = 0; i < 3; i++) { const [x, z, a, b] = fin[i], [X, Z, A, B] = fin[i + 1]; thin([x, a, z], [X, A, Z], [X, B, Z], [x, b, z]); }
    }

    /** Wheels, tyres, splitter, mirrors, side exhaust: the same for all four, so drawn as one instanced mesh */
    function gen5TrimGeo() {
      const mk = new MeshMaker(), blk = hexLin('#0f1115'), steel = hexLin('#1d2026'), lip = hexLin('#343a43'), hole = hexLin('#050608'), yl = hexLin('#e3b81f'), lug = hexLin('#e0701c'), sil = hexLin('#aeb6bf'), R = 0.352, N = 24;
      for (const sx of [-1, 1]) for (const z of GEN5_WHEELS) {
        const P = (x, t, q) => [x, R + Math.sin(t) * q, z + Math.cos(t) * q], F = [sx, 0, 0];
        const ring = (x, r0, r1, col, t0 = 0, t1 = 6.2832, n = N) => { for (let k = 0; k < n; k++) { const a = t0 + (t1 - t0) * k / n, b = t0 + (t1 - t0) * (k + 1) / n; if (r0) mk.quad(P(x, a, r1), P(x, b, r1), P(x, b, r0), P(x, a, r0), col, null, F); else mk.tri(P(x, 0, 0), P(x, a, r1), P(x, b, r1), col, null, null, null, F); } };
        ring(sx * 0.996, 0, 0.402, hole); ring(sx * 1.004, 0, R, blk);
        // yellow tyre lettering, a long word on top and a short one below
        for (const [mid, n] of [[1.5708, 8], [4.7124, 5]]) for (let k = 0; k < n; k++) { const a = mid + (k - (n - 1) / 2) * 0.21; ring(sx * 1.008, 0.262, 0.318, yl, a - 0.075, a + 0.075, 1); }
        ring(sx * 1.009, 0.205, 0.222, lip); ring(sx * 1.010, 0, 0.205, steel);                                      // 15 inch steel wheel
        for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; ring(sx * 1.012, 0.135, 0.178, hole, a - 0.17, a + 0.17, 2); }
        for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + 0.3, y = Math.sin(a) * 0.082, w = Math.cos(a) * 0.082, q = 0.017, X = sx * 1.016; mk.quad([X, R + y - q, z + w - q], [X, R + y - q, z + w + q], [X, R + y + q, z + w + q], [X, R + y + q, z + w - q], lug, null, F); }   // five lug nuts
        ring(sx * 1.015, 0, 0.042, sil, 0, 6.2832, 10);
        for (let k = 0; k < N; k++) { const a = k / N * 6.2832, b = (k + 1) / N * 6.2832; mk.quad(P(sx * 0.70, a, R), P(sx * 0.70, b, R), P(sx * 1.0, b, R), P(sx * 1.0, a, R), blk, null, [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)]); }
      }
      // splitter: a flat black plate that follows the curve of the nose
      const edge = [[-0.97, -2.12], [-0.965, -2.38], [-0.86, -2.60], [-0.55, -2.70], [0, -2.73], [0.55, -2.70], [0.86, -2.60], [0.965, -2.38], [0.97, -2.12]], y0 = 0.075, y1 = 0.105;
      for (let i = 0; i + 1 < edge.length; i++) { const [a, b] = edge[i], [c, d] = edge[i + 1], n = [d - b, 0, a - c]; if (n[2] > 0 && i > 0 && i < 7) n[2] = -n[2]; mk.tri([0, y1, -2.0], [a, y1, b], [c, y1, d], blk, null, null, null, [0, 1, 0]); mk.quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], lip, null, i === 0 ? [-1, 0, 0] : i === 7 ? [1, 0, 0] : [(a + c) / 2, 0, -1]); }
      mk.box(0, 0.10, 0.1, 1.7, 0.08, 4.4, 0, blk);                                                                  // floor
      for (const s of [-1, 1]) { mk.box(s * 0.955, 0.075, -0.10, 0.03, 0.10, 1.95, 0, blk); mk.box(s * 1.02, 0.90, -0.50, 0.15, 0.10, 0.08, 0, blk); }   // skirts, mirrors
      for (const z of [0.42, 0.55]) mk.box(0.975, 0.10, z, 0.05, 0.05, 0.10, 0, sil);                                // exhaust leaves on the right side
      return mk.geo();
    }

    /** The printed wrap for one 3D car: art on top, sides, tail, nose, spoiler */
    function gen5SkinTexture(car, art) {
      const lv = car.livery, k = car.isPlayer ? 1 : 0.65, H = GEN5_SPEC.texH, dark = luma(lv.primary) > 0.62, onPri = dark ? '#14161b' : '#ffffff';
      return canvasTex(1024 * k, H * k, (g) => {
        g.scale(k, k); g.fillStyle = lv.primary; g.fillRect(0, 0, 1024, H);
        g.save(); g.beginPath(); g.rect(0, 0, 1024, 440); g.clip(); g.translate(512, 220); g.rotate(-Math.PI / 2); drawCarArt(g, car.make, lv, car.number, GEN5_SPEC.artPx, true); g.restore();
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        const text = (s, x, y, font, fill, stroke, lw, maxW, flip) => { g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.font = font; const w = g.measureText(s).width; if (maxW && w > maxW) g.scale(maxW / w, 1); if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, 0, 0); } g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
        for (const r of [0, 1]) { // r = 1 is the right side, drawn mirrored because its picture runs nose to tail the other way
          g.save(); g.beginPath(); g.rect(0, r ? 712 : 448, 1024, 256); g.clip(); g.translate(0, r ? 712 : 448);
          g.fillStyle = lv.secondary; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, 196); g.quadraticCurveTo(330, 236, 560, 150); g.quadraticCurveTo(720, 84, 1024, 74); g.lineTo(1024, 256); g.fill();
          g.save(); g.clip();
          if (lv.pattern === 'tiger') { g.fillStyle = lv.primary; for (let x = 600; x < 1040; x += 64) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 74, 70); g.lineTo(x + 96, 70); g.lineTo(x + 34, 256); g.fill(); } }
          if (lv.pattern === 'stripes') { g.fillStyle = lv.accent; g.fillRect(0, 176, 1024, 10); g.fillRect(0, 194, 1024, 5); }
          g.restore();
          g.strokeStyle = lv.accent; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 190); g.quadraticCurveTo(330, 230, 557, 145); g.quadraticCurveTo(717, 79, 1024, 69); g.stroke();
          g.fillStyle = '#12151a'; g.fillRect(300, 234, 385, 22);
          g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.beginPath(); for (const x of [402, 588]) { g.moveTo(x, 36); g.lineTo(x, 234); } g.moveTo(880, 60); g.lineTo(884, 236); g.stroke();
          text(car.number, 497, 136, 'italic 900 178px system-ui', '#ffffff', '#0d1117', 20, 196, r);
          text(lv.sponsor, 928, 128, 'italic 900 58px system-ui', '#ffffff', 'rgba(10,12,16,0.75)', 9, 150, r); text(lv.sponsor, 640, 92, 'italic 900 30px system-ui', '#ffffff', 'rgba(10,12,16,0.75)', 6, 80, r);
          // contingency stickers between the front wheel and the door
          const cc = ['#f8fafc', '#facc15', '#ef4444', '#38bdf8', '#22c55e', '#f97316', '#f8fafc', '#facc15', '#ef4444', '#f8fafc'];
          for (let i = 0; i < 10; i++) { const x = 312 + (i % 2) * 40, y = 58 + (i >> 1) * 25; g.fillStyle = cc[i]; g.fillRect(x, y, 36, 20); g.fillStyle = 'rgba(10,12,16,0.72)'; g.fillRect(x + 5, y + 7, 26, 6); }
          if (!r) { g.fillStyle = '#20242b'; g.strokeStyle = CHROME; g.lineWidth = 3; g.beginPath(); g.ellipse(846, 52, 15, 13, 0, 0, 7); g.fill(); g.stroke(); }   // fuel filler
          g.restore();
        }
        // tail panel, in metres: x across, y up
        const tail = (x, y) => [256 + x * 256, 1272 - (y - 0.15) / 0.8 * 240], poly = (pts, map, fill, ink = 4) => { g.beginPath(); pts.forEach((p, i) => { const [X, Y] = map(...p); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } };
        g.save(); g.beginPath(); g.rect(0, 1016, 512, 260); g.clip();
        poly([[-1, 0.15], [-1, 0.52], [0, 0.46], [1, 0.52], [1, 0.15]], tail, lv.secondary, 0); poly([[-0.78, 0.36], [0.78, 0.36], [0.66, 0.24], [-0.66, 0.24]], tail, '#0f1217', 3);
        for (const s of [-1, 1]) { const [X, Y] = tail(s * 0.58, 0.30); g.fillStyle = '#9aa4b0'; g.beginPath(); g.ellipse(X, Y, 15, 11, 0, 0, 7); g.fill(); g.fillStyle = '#07090c'; g.beginPath(); g.ellipse(X, Y, 10, 7, 0, 0, 7); g.fill(); }
        art.rear({
          lamp: (p) => poly(p, tail, DECAL_RED), lens: (p) => poly(p, tail, '#d9dee4', 2), bezel: (p) => poly(p, tail, '#0b0e13', 3),
          ring: (x, y, r) => { const [X, Y] = tail(x, y); g.fillStyle = '#c9343d'; g.strokeStyle = '#f2d6d8'; g.lineWidth = 3; g.beginPath(); g.ellipse(X, Y, r * 256, r * 300, 0, 0, 7); g.fill(); g.stroke(); },
          loop: (x0, x1, y0, y1) => { const [X, Y] = tail(x0, y1), [X1, Y1] = tail(x1, y0); g.strokeStyle = DECAL_RED; g.lineWidth = 13; g.beginPath(); g.roundRect(X + 7, Y + 7, X1 - X - 14, Y1 - Y - 14, 14); g.stroke(); },
        });
        const onTail = car.make === 'dodge'; text(lv.sponsor, 256, tail(0, onTail ? 0.595 : 0.755)[1], `italic 900 ${onTail ? 44 : 50}px system-ui`, onPri, '', 0, onTail ? 300 : 190); if (!onTail) text(art.name, 256, tail(0, 0.60)[1], 'italic 900 34px system-ui', onPri, '', 0, 210);
        g.restore();
        // nose panel: name across the bumper, air intakes, fog lights
        const nose = (x, y) => [256 + x * 300, 1524 - (y - 0.13) / 0.42 * 232]; g.save(); g.beginPath(); g.rect(0, 1280, 512, 256); g.clip(); g.fillStyle = lv.primary; g.fillRect(0, 1280, 512, 256);
        { const [, y] = nose(0, 0.20); g.fillStyle = lv.secondary; g.fillRect(0, y, 512, 1536 - y); }
        art.front({
          slot: (x0, x1, y0, y1) => poly([[x0, y1], [x1, y1], [x1 - 0.02, y0], [x0 + 0.02, y0]], nose, '#0a0d11', 3),
          bar: (x0, x1, y) => { const [X, Y] = nose(x0, y), [X1] = nose(x1, y); g.fillStyle = '#5b6573'; g.fillRect(X + 6, Y - 3, X1 - X - 12, 6); },
          fog: (x, y, r) => { const [X, Y] = nose(x, y); g.fillStyle = '#cdd4dc'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(X, Y, r * 300, r * 500, 0, 0, 7); g.fill(); g.stroke(); },
        });
        text(art.name, 256, nose(0, 0.415)[1], 'italic 900 58px system-ui', onPri, '', 0, 270); g.restore();
        // spoiler and plain colours
        g.fillStyle = CARBON; g.fillRect(516, 1036, 508, 74); g.fillStyle = lv.primary; g.fillRect(516, 1110, 508, 90); g.fillStyle = lv.secondary; g.fillRect(520, 1204, 100, 70); g.fillStyle = CARBON; g.fillRect(630, 1204, 100, 70);
        text(art.name, 768, 1074, 'italic 900 50px system-ui', '#ffffff', '', 0);
      }, false);
    }

    // ---- Dashboard: round gauges, as in a 2012 car ------------------------------------------------
    function drawGen5Dash(g, W, H, mph, rpm, gear) {
      g.fillStyle = '#15181c'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.035)'; g.lineWidth = 2; for (let x = -H; x < W; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); }
      const T = (s, x, y, sz, c, al = 'center') => { g.font = `900 ${sz}px system-ui`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
      /** v 0..1 along the scale; bad = [from, to] red part of the scale */
      const dial = (x, y, r, v, bad, ticks, label, value, alarm, nums) => {
        const A = (q) => (0.75 + 1.5 * q) * Math.PI; g.fillStyle = '#8b949f'; g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.fill(); g.fillStyle = '#06080a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.strokeStyle = '#d42f36'; g.lineWidth = r * 0.10; g.beginPath(); g.arc(x, y, r * 0.88, A(bad[0]), A(bad[1])); g.stroke();
        g.strokeStyle = '#f1f5f9'; for (let i = 0; i <= ticks; i++) { const a = A(i / ticks), big = i % 2 === 0; g.lineWidth = big ? 3 : 1.6; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93); g.lineTo(x + Math.cos(a) * r * (big ? 0.76 : 0.84), y + Math.sin(a) * r * (big ? 0.76 : 0.84)); g.stroke(); }
        if (nums) nums.forEach((n, i) => { const a = A(i / (nums.length - 1)); T(n, x + Math.cos(a) * r * 0.60, y + Math.sin(a) * r * 0.60 + r * 0.08, r * 0.22, '#f1f5f9'); });
        T(label, x, y + r * (nums ? -0.22 : 0.50), r * (nums ? 0.15 : 0.30), '#aeb8c4'); T(value, x, y + r * (nums ? 0.76 : 0.88), r * (nums ? 0.30 : 0.38), alarm ? '#ff5a4d' : '#f8fafc');
        const a = A(Math.max(0, Math.min(1, v))); g.strokeStyle = '#ff6a1f'; g.lineWidth = r * 0.075; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.16, y - Math.sin(a) * r * 0.16); g.lineTo(x + Math.cos(a) * r * 0.80, y + Math.sin(a) * r * 0.80); g.stroke(); g.lineCap = 'butt';
        g.fillStyle = '#c5ccd4'; g.beginPath(); g.arc(x, y, r * 0.10, 0, 7); g.fill();
      };
      const warn = player.flat ? 'FLAT ' + player.flat : player.damage >= 1 ? `DMG ${Math.round(player.damage)}%` : player.tires <= 0 ? 'NO GRIP' : player.tires < WEAR.worn ? 'WORN' : '', hot = player.water >= WATER.warn, blink = C3.n % 60 < 40;
      dial(60, 62, 50, (player.water - 140) / 160, [0.8, 1], 8, 'WATER', Math.round(player.water) + '°', hot);
      dial(170, 62, 50, player.fuel / 100, [0, 0.15], 8, 'FUEL', Math.round(player.fuel), player.fuel < 15);
      dial(300, 90, 82, rpm / 10000, [0.87, 1], 20, 'RPM x1000', String(Math.round(rpm / 10) * 10), false, ['0', '2', '4', '6', '8', '10']);
      dial(430, 62, 50, player.tires / 100, [0, 0.25], 8, 'TIRE', Math.round(player.tires), player.tires < 25);
      T('GEAR', 60, 160, 20, '#8b98aa'); T(String(gear), 108, 168, 40, '#facc15'); if (rpm > 8900 && blink) { g.fillStyle = '#ef4444'; g.beginPath(); g.arc(170, 152, 13, 0, 7); g.fill(); }
      T(String(Math.round(mph)), 640, 92, 80, '#f8fafc', 'right'); T('MPH', 650, 92, 22, '#8b98aa', 'left'); T(hudPos.textContent, 784, 50, 36, '#f8fafc', 'right');
      T(warn && blink ? warn : 'LAP ' + hudLap.textContent, 784, 152, 34, warn && blink ? '#ff5a4d' : '#aeb8c4', 'right');
    }

    // Same paint schemes as the modern field, without the sponsors that only arrived later
    SERIES_CONFIG.gen5.liveries = AI_LIVERIES.map((l) => ({ ...l, sponsor: { '23XI': 'TOOLS', RFK: 'OIL', TRK: 'LUBE', ALLY: 'BREW' }[l.sponsor] || l.sponsor }));
