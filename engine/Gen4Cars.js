/**
 * engine/Gen4Cars.js
 * Late 1990s Gen 4 stock cars: Monte Carlo, Taurus, Grand Prix and Thunderbird, in the 1997-1999 form.
 *
 * 110 in wheelbase, moulded nose and tail, rounded sides, front air dam instead of a splitter, one low flat spoiler,
 * roof flaps, 15 inch steel wheels with five lugs. Rear spoiler heights in 1998 were 4.75 to 6.5 in, depending on make.
 * Lights are printed stickers. They never glow. In this series the key 'toyota' is Pontiac and 'dodge' is the second Ford.
 */

    /** The shared body. m adds what makes each model its own: cabin, corner, windows, hood, nose, tail */
    function gen4Art(m) {
      const c = m.cabin, y0 = r2(c.r + 2.6);
      return {
        name: m.name, roof: null, halfL: 50.5, tires: [-35.7, 18.8], bigNumber: true, roofH: m.roofH,
        body: `M0,-50.5 ${m.corner} C21,-33 20.8,-27 20.4,-21 C19.8,-12 19.7,0 19.9,10 C20.3,16 20.8,21 20.8,27 C20.8,36 ${m.tailCorner} L0,50.5 Z`,
        ...cabinPaths(c),
        sides: [`M${r2(c.wr + 1)},${y0} L${r2(c.ws + 0.6)},${r2(c.b + 8.2)} L17.6,${y0} L17.6,${m.pillar} L${r2(c.wr + 1)},${m.pillar} Z`, ...m.windows],
        doors: m.doors,
        under(g, lv) { // air dam, skirts, rear bumper, mirrors
          shape(g, 'M0,-51.7 C8,-51.6 13.6,-50.6 17.4,-48 L20.4,-43 L19.6,-40 L0,-44 Z', CARBON, 0.6); shape(g, 'M18,-20 L20.9,-21 L20.9,17 L18,16 Z', CARBON, 0.5); shape(g, 'M0,48 L17.4,47.6 L16.4,50.8 L0,51.6 Z', CARBON, 0.5);
          const y = r2(c.b + 8.8); shape(g, `M17.4,${y} L20.4,${r2(y - 1.6)} L23.2,${r2(y - 0.9)} L23,${r2(y + 1.5)} L20.6,${r2(y + 1.5)} L17.6,${r2(y + 2)} Z`, tint(lv.primary, -0.12), 0.7);
        },
        hood(g, l) { line(g, `M${r2(c.ws - 0.8)},${r2(c.b + 3.6)} C16.4,-28 15.6,-35 ${m.hoodEnd}`); m.hood(g, l); shape(g, `M0,${r2(c.b - 3.2)} L5,${r2(c.b - 3)} L5,${r2(c.b - 1.6)} L0,${r2(c.b - 1.8)} Z`, '#0a0d12', 0.4); },
        nose: m.nose, tail: m.tail,
        extra(g, lv, number, skin) {
          hoodPins(g, [[7.6, -39.6], [11.6, -37.4]]);
          lettering(g, lv.sponsor, 0, r2((c.b - 40) / 2 - 1), 8.6, '#ffffff', 20, skin ? Math.PI : 0, 1.3);
          if (!skin) lettering(g, m.name, 0, -47.6, 2.4, '#ffffff', 13, 0, 0.7);
          line(g, `M4.2,${r2(c.e + 0.2)} L5,${r2(c.k - 0.5)}`, '#aab3bf', 0.55);                                             // rear glass straps
          line(g, `M${r2(c.wr - 0.9)},${r2(c.r + 1.8)} L${r2(c.we - 0.8)},${r2(c.e - 2)}`, INK, 0.7);                            // roof rails
          line(g, `M2,${r2(c.e - 3.8)} L9.4,${r2(c.e - 4.4)} L9.4,${r2(c.e - 1.8)} L2,${r2(c.e - 1.1)} Z`, 'rgba(8,10,14,0.7)', 0.45);   // roof flaps
          g.strokeStyle = '#12151b'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-8, c.r + 3.4); g.lineTo(-9.6, c.r + 5.6); g.stroke(); oval(g, -8, r2(c.r + 3.4), 0.7, 0.7, '#20242b');   // radio aerial
          windowNet(g, this.sides[0], r2(c.b + 9), m.pillar); oval(g, -18.3, 33, 1.25, 1.5, '#20242b');
        },
        spoiler(g) { // flat blade, almost corner to corner
          shape(g, 'M0,46 L17.9,45.4 L18.2,48 L0,48.7 Z', CARBON, 0.8); line(g, 'M0.01,46.4 L17.7,45.8', '#5b6573', 0.4); lettering(g, m.name, 0, 47.3, 2.4, '#ffffff', 28);
        },
        front: m.front, rear: m.rear,
      };
    }
    /** Headlight sticker: dark edge, pale lens, darker inner lamps */
    function g4Lamp(g, d, lens, lamps = []) { shape(g, d, '#10141a', 0.45); shape(g, lens, '#d3d9e0', 0); for (const [x, y, rx, ry] of lamps) for (const s of [-1, 1]) oval(g, s * x, y, rx, ry, KIT_LENS); }

    const G4_ROUND = 'C6.6,-50.4 12,-49.5 15.4,-47.2 C18.4,-45 20.2,-42 20.6,-37.6', G4_OVAL = 'C6,-50.4 11,-49 14.8,-46 C18,-43.2 20,-40.6 20.6,-37', G4_WEDGE = 'L8.6,-50.1 C14,-49.6 17.6,-48 19.2,-44.6 C20.2,-42 20.5,-40 20.6,-37.6';
    const g4Tail = (P, lv, onPri, name) => { // lower bumper with exhaust-side cut, sponsor, model name
      P.poly([[-1, 0.15], [-1, 0.46], [0, 0.42], [1, 0.46], [1, 0.15]], lv.secondary, 0); P.poly([[-0.72, 0.34], [0.72, 0.34], [0.62, 0.24], [-0.62, 0.24]], '#0f1217', 3);
      P.text(lv.sponsor, 0, 0.555, 46, onPri, 300); P.text(name, 0, 0.42, 28, '#ffffff', 220, 5);
    };
    const g4Nose = (P, lv, onPri, name) => { P.poly([[-1, 0.13], [-1, 0.20], [1, 0.20], [1, 0.13]], '#14171c', 0); P.text(name, 0, 0.385, 46, onPri, 270); };

    Object.assign(CAR_ART, {
      // Two-door coupe: low round nose, thin wide headlights, gold bow tie, wide taillights that wrap the corner
      gen4_chevy: gen4Art({
        name: 'MONTE CARLO', corner: G4_ROUND, tailCorner: '20,43.6 18.6,48.8', hoodEnd: '12,-41', pillar: 6.8, roofH: 1.295,
        cabin: { b: -19.8, r: -5, e: 19.4, k: 35.4, ws: 16.2, wr: 12.5, we: 12, wk: 14.6 },
        windows: ['M13.5,9.2 L17.6,9.2 L17.2,16 L15,23.6 L13.2,16.6 Z'], doors: ['M20,-10.6 L17,-11.4', 'M19.9,8 L17.6,8'],
        hood(g, l) { line(g, 'M8.8,-20 C8.4,-29 7.2,-36 5,-41.4'); shape(g, 'M8.8,-20 L10.2,-19.6 C9.8,-29 8.6,-36 6.2,-41.2 L5,-41.4 C7.2,-36 8.4,-29 8.8,-20 Z', 'rgba(8,10,18,0.22)', 0); },
        nose(g) {
          shape(g, 'M0,-42.6 L2,-42.6 L2,-41.8 L5.2,-41.8 L4.3,-40 L2,-40 L2,-39.2 L0,-39.2 Z', '#e8b923', 0.45);
          g4Lamp(g, 'M7.4,-46.6 C12,-46.4 16.4,-44.4 19.2,-39.4 L19.4,-37.4 C16.4,-40.6 12,-43.4 7.6,-44.4 Z', 'M8.4,-46 C12.2,-45.7 16,-43.8 18.6,-39.4 C15.8,-42 12.2,-44 8.5,-44.8 Z', [[11.4, -45, 1.5, 0.55], [15.4, -42.9, 1.3, 0.6]]);
        },
        tail(g) { shape(g, 'M8.6,49.9 L17.6,49 L20,43.4 L19,43.2 L16.8,47.6 L8.4,48.6 Z', DECAL_RED, 0.45); },
        front(P, lv, o) { g4Nose(P, lv, o, 'MONTE CARLO'); P.poly([[-0.40, 0.32], [0.40, 0.32], [0.36, 0.215], [-0.36, 0.215]], '#0a0d11', 3); P.pair([[0.46, 0.315], [0.60, 0.33], [0.58, 0.215], [0.46, 0.215]], '#0a0d11', 3); },
        rear(P, lv, o) { g4Tail(P, lv, o, 'MONTE CARLO'); P.pair([[0.95, 0.86], [0.44, 0.84], [0.44, 0.67], [0.95, 0.64]], DECAL_RED); P.pair([[0.90, 0.79], [0.50, 0.775], [0.50, 0.735], [0.90, 0.735]], '#e9c9cb', 0); P.poly([[-0.42, 0.83], [0.42, 0.83], [0.42, 0.68], [-0.42, 0.68]], 'rgba(8,10,14,0.55)', 2); },
      }),
      // Four-door shape: tall round roof, long cabin with an extra window, oval grille and oval lights
      gen4_ford: gen4Art({
        name: 'TAURUS', corner: G4_OVAL, tailCorner: '19.6,43 17.2,48.6', hoodEnd: '11,-41.6', pillar: 1.6, roofH: 1.335,
        cabin: { b: -22, r: -7.4, e: 19.6, k: 36.4, ws: 16.2, wr: 12.7, we: 11.8, wk: 14 },
        windows: ['M13.6,3.4 L17.6,3.4 L17.5,13 L13.2,13.6 Z', 'M13.1,15.4 L17.3,14.8 L16.4,20 L14.4,25.6 L13,19.6 Z'], doors: ['M20,-13.4 L17,-14', 'M19.8,2.5 L17.6,2.5', 'M20.2,15.6 L17.4,14.6'],
        hood(g, l) { line(g, 'M10.4,-21.4 C10.4,-30 9,-36 5.6,-41.4'); shape(g, 'M10.4,-21.4 L11.6,-21 C11.6,-30 10.2,-36 7,-41 L5.6,-41.4 C9,-36 10.4,-30 10.4,-21.4 Z', 'rgba(8,10,18,0.2)', 0); },
        nose(g) {
          for (const [rx, ry, f] of [[5.4, 1.75, '#07090c'], [2.6, 1.15, '#1d4ea8']]) oval(g, 0, -43.7, rx, ry, f); line(g, 'M2.8,-44.3 L4.9,-44.1 M2.8,-43.2 L4.9,-43.3', '#59626e', 0.4);
          g4Lamp(g, 'M8.6,-46.4 C13.4,-46 17.6,-42.6 18.8,-38 C18.6,-36.6 17.4,-36.8 16,-38 C12.8,-40.4 9.4,-42.4 8,-44.4 C7.6,-45.6 7.8,-46.4 8.6,-46.4 Z', 'M9.2,-45.6 C13.2,-45 16.8,-42 17.9,-38.2 C15.6,-40 11.2,-42.6 9,-44.6 Z', [[11.6, -44, 1.2, 0.8], [15.4, -41, 1.1, 0.9]]);
        },
        tail(g) { shape(g, 'M9.8,49.7 C14,49.4 17,48.2 18.8,44.2 L17.8,43.8 C16.2,47 13.4,48.2 9.6,48.4 Z', DECAL_RED, 0.45); },
        front(P, lv, o) { g4Nose(P, lv, o, 'TAURUS'); P.poly([[-0.44, 0.30], [-0.38, 0.33], [0.38, 0.33], [0.44, 0.30], [0.36, 0.215], [-0.36, 0.215]], '#0a0d11', 3); P.disc(0.56, 0.27, 0.05, '#0a0d11', 3); },
        rear(P, lv, o) { g4Tail(P, lv, o, 'TAURUS'); for (const [k, c] of [[1, DECAL_RED], [0.55, '#d8646a']]) { const a = []; for (let i = 0; i < 16; i++) { const t = i / 16 * 6.2832; a.push([0.70 + Math.cos(t) * 0.23 * k, 0.745 + Math.sin(t) * 0.10 * k + Math.cos(t) * 0.02]); } P.pair(a, c, k === 1 ? 4 : 0); } P.disc(0, 0.76, 0.055, '#1d4ea8', 3, KIT_CHROME); },
      }),
      // Split grille either side of a pointed nose, narrow cat-eye lights, two hood nostrils
      gen4_toyota: gen4Art({
        name: 'GRAND PRIX', corner: G4_WEDGE, tailCorner: '20.2,43.8 18.9,48.8', hoodEnd: '13,-41', pillar: 6.4, roofH: 1.30,
        cabin: { b: -21, r: -6, e: 18.4, k: 36.6, ws: 16.4, wr: 12.6, we: 11.9, wk: 14.8 },
        windows: ['M13.4,8.8 L17.6,8.8 L17.1,15 L14.8,24.4 L13.1,15.6 Z'], doors: ['M20,-11.8 L17,-12.6', 'M19.9,7.6 L17.6,7.6'],
        hood(g, l) { line(g, 'M3,-22 L1.6,-41.6 M11,-20.4 C11.4,-29 10.6,-35.6 8.8,-41'); shape(g, 'M0,-23.6 L3,-22 L1.6,-41.6 L0,-42 Z', 'rgba(8,10,18,0.16)', 0); shape(g, 'M5,-35 L8,-34.6 L7.6,-37 L5,-37.6 Z', '#06080b', 0.45); },
        nose(g) {
          shape(g, 'M0.9,-46.2 L6.8,-45.4 C7.4,-44 7,-42.4 6,-41.8 L1.5,-42.8 Z', '#07090c', 0.5); line(g, 'M1.4,-45.2 L6.6,-44.4 M1.5,-44 L6.6,-43.2', '#59626e', 0.4); shape(g, 'M0,-44.9 L0.7,-44.4 L0,-42 Z', '#d42f36', 0.3);
          g4Lamp(g, 'M8.8,-45.6 L15.4,-44.6 C17.8,-43 19.2,-40.4 19.9,-36.4 C17.2,-39.6 13,-42 9,-43 Z', 'M9.6,-45 L15,-44 C17,-42.6 18.2,-40.8 18.9,-38.4 C16.4,-41 13,-42.6 9.7,-43.4 Z', [[12, -44, 1.35, 0.55], [16.2, -42, 1, 0.65]]);
        },
        tail(g) { shape(g, 'M5.6,50.2 L17.4,49.1 L19.8,43.8 L18.9,43.6 L16.9,47.9 L5.6,49 Z', DECAL_RED, 0.45); },
        front(P, lv, o) { g4Nose(P, lv, o, 'GRAND PRIX'); P.poly([[-0.34, 0.32], [0.34, 0.32], [0.32, 0.225], [-0.32, 0.225]], '#0a0d11', 3); P.pair([[0.42, 0.325], [0.64, 0.325], [0.60, 0.225], [0.42, 0.225]], '#0a0d11', 3); P.disc(0.53, 0.275, 0.035, '#cdd4dc', 3); },
        rear(P, lv, o) { g4Tail(P, lv, o, 'GRAND PRIX'); P.pair([[0.95, 0.85], [0.30, 0.83], [0.34, 0.69], [0.95, 0.66]], DECAL_RED); for (const x of [0.46, 0.60, 0.74]) P.pair([[x, 0.838], [x + 0.022, 0.838], [x + 0.022, 0.675], [x, 0.68]], '#5d1419', 0); P.poly([[-0.26, 0.81], [0.26, 0.81], [0.24, 0.71], [-0.24, 0.71]], 'rgba(8,10,14,0.55)', 2); },
      }),
      // Long hood and short cabin with an upright rear glass, one slim slot, square lights, full-width taillight
      gen4_dodge: gen4Art({
        name: 'THUNDERBIRD', corner: G4_WEDGE, tailCorner: '20.6,44 19.4,49', hoodEnd: '13.4,-41.4', pillar: 7.6, roofH: 1.285,
        cabin: { b: -17.6, r: -2.8, e: 19.6, k: 33.2, ws: 16, wr: 12.4, we: 12.2, wk: 14.4 },
        windows: ['M13.4,10 L17.6,10 L17.4,17 L15.4,23.4 L13.3,18 Z'], doors: ['M20,-8.6 L17,-9.4', 'M19.9,8.8 L17.6,8.8'],
        hood(g, l) { line(g, 'M4.8,-18.4 L3.4,-41.6 M12.4,-16.6 L12,-40'); shape(g, 'M4.8,-18.4 L6.2,-18.2 L4.6,-41.4 L3.4,-41.6 Z', 'rgba(8,10,18,0.24)', 0); },
        nose(g) {
          shape(g, 'M0,-45.6 L7.6,-45 L7,-43.4 L0,-43.8 Z', '#07090c', 0.5); shape(g, 'M0,-42.6 L0.9,-41.8 L3.8,-42.2 L1.4,-40.6 L0,-38.8 Z', KIT_CHROME, 0.4);
          g4Lamp(g, 'M8.8,-46.8 L16,-45.6 C18.2,-44 19.2,-41.6 19.6,-38.6 L16.4,-41.2 L9,-43.4 Z', 'M9.7,-45.9 L15.6,-44.8 C17.3,-43.4 18.2,-41.8 18.6,-40.2 L16.2,-42 L9.8,-44 Z', [[12.2, -44.6, 1.25, 0.75], [15.8, -43.2, 1.1, 0.75]]);
        },
        tail(g) { shape(g, 'M0,49.4 L18.8,48.2 L18.7,49.4 L0,50.5 Z', DECAL_RED, 0.45); },
        front(P, lv, o) { g4Nose(P, lv, o, 'THUNDERBIRD'); P.poly([[-0.60, 0.325], [0.60, 0.325], [0.55, 0.225], [-0.55, 0.225]], '#0a0d11', 3); P.line([[-0.56, 0.275], [0.56, 0.275]], '#5b6573', 5); },
        rear(P, lv, o) { g4Tail(P, lv, o, 'THUNDERBIRD'); P.poly([[-0.95, 0.85], [0.95, 0.85], [0.95, 0.68], [-0.95, 0.68]], DECAL_RED); P.poly([[-0.95, 0.785], [0.95, 0.785], [0.95, 0.755], [-0.95, 0.755]], '#5d1419', 0); P.poly([[-0.11, 0.77], [0, 0.83], [0.11, 0.77], [0, 0.70]], KIT_CHROME, 3); },
      }),
    });

    // ---- 3D body: 5.18 m long, 1.95 m wide --------------------------------------------------------
    // z, centre height, shoulder height, half width, underside
    const GEN4_LOFT = [[-2.59, 0.43, 0.40, 0.64, 0.14], [-2.55, 0.515, 0.485, 0.78, 0.115], [-2.38, 0.60, 0.575, 0.905, 0.10], [-2.02, 0.69, 0.675, 0.965, 0.10], [-1.48, 0.775, 0.79, 0.985, 0.11], [-1.05, 0.815, 0.825, 0.98, 0.11], [-0.64, 0.848, 0.85, 0.975, 0.11],
      [0.1, 0.87, 0.868, 0.96, 0.11], [0.8, 0.89, 0.888, 0.965, 0.11], [1.314, 0.92, 0.922, 0.985, 0.12], [1.85, 0.945, 0.928, 0.98, 0.15], [2.32, 0.95, 0.912, 0.95, 0.19], [2.58, 0.935, 0.885, 0.91, 0.22]];
    const g4Loft = (nose, tail) => GEN4_LOFT.map(([z, t, s, w, b]) => { const d = z < -1.3 ? nose * Math.min(1, (-1.3 - z) / 1) : z > 1.4 ? tail * (z - 1.4) / 1.18 : 0; return [z, t + d, s + d, w, b]; });
    const GEN4_SPEC = {
      halfL: 2.59, artPx: 10.42 * 48 / 50.5, roof: 1.30, texH: 1536, spoiler: { w: 0.855, z0: 2.46, z1: 2.53, y0: 0.925, y1: 1.065, name: true },
      loft: GEN4_LOFT, lofts: { chevy: g4Loft(-0.01, 0), ford: g4Loft(0.02, -0.025), toyota: g4Loft(0, 0.005), dodge: g4Loft(0.01, 0.015) },
      nose: { sx: 300, y0: 0.11, sy: 232 / 0.36 }, noseUV: (x, y) => [(256 - x * 300) / 1024, 1 - (1524 - (y - 0.11) * 232 / 0.36) / 1536],
      gearbox: { cuts: [0, 64, 110, 156, 400], top: 219, from: 5400, to: 9000, max: 9300 },
      side: {
        doors: [408, 592],
        draw(g, { text, lv, car, X, right: r }) {
          text(car.number, 500, 134, 'italic 900 176px system-ui', '#ffffff', '#0d1117', 20, 194, r);
          text(lv.sponsor, 926, 122, 'italic 900 58px system-ui', '#ffffff', 'rgba(10,12,16,0.8)', 9, 158, r); text(lv.sponsor, 645, 84, 'italic 900 30px system-ui', '#ffffff', 'rgba(10,12,16,0.75)', 6, 86, r);
          const cc = ['#f8fafc', '#facc15', '#ef4444', '#38bdf8', '#f8fafc', '#22c55e', '#f97316', '#f8fafc', '#facc15', '#ef4444', '#f8fafc', '#38bdf8'];   // contingency stickers
          for (let i = 0; i < 12; i++) { const x = 314 + (i % 2) * 42, y = 50 + (i >> 1) * 24; g.fillStyle = cc[i]; g.fillRect(x, y, 38, 19); g.fillStyle = 'rgba(10,12,16,0.72)'; g.fillRect(x + 5, y + 7, 28, 5); }
          if (!r) { g.fillStyle = '#20242b'; g.strokeStyle = KIT_CHROME; g.lineWidth = 3; g.beginPath(); g.ellipse(X(1.72), 48, 15, 12, 0, 0, 7); g.fill(); g.stroke(); }
        },
      },
      aero({ quad, sw, nameUV }) { kitSpoiler(quad, GEN4_SPEC.spoiler, nameUV, sw('black')); },
      skin: (car, art) => stockSkin(car, art, GEN4_SPEC),
      trim: gen4TrimGeo, dash: drawGen4Dash,
    };
    SERIES_CONFIG.gen4.body3d = GEN4_SPEC;

    /** Wheels, tyres, air dam, skirts, mirrors, exhaust */
    function gen4TrimGeo() {
      const mk = new MeshMaker(), blk = hexLin('#0f1115'), lip = hexLin('#2b3038'), sil = hexLin('#aeb6bf');
      kitWheels(mk, { axles: [-1.48, 1.314], R: 0.350, arch: 0.396, rim: 0.212, letters: '#e3b81f', letter: 0.026, steel: '#15181d', lip: '#3a414b', nuts: '#e3c21f', holes: { n: 10, r0: 0.130, r1: 0.172, a: 0.16 } });
      const edge = [[-0.955, -2.08], [-0.945, -2.34], [-0.80, -2.56], [-0.5, -2.635], [0, -2.655], [0.5, -2.635], [0.80, -2.56], [0.945, -2.34], [0.955, -2.08]];   // air dam: a short upright skirt under the nose
      for (let i = 0; i + 1 < edge.length; i++) { const [a, b] = edge[i], [c, d] = edge[i + 1], out = i === 0 ? [-1, 0, 0] : i === 7 ? [1, 0, 0] : [(a + c) / 2, 0, -1]; mk.quad([a, 0.07, b], [c, 0.07, d], [c * 0.985, 0.15, d + 0.02], [a * 0.985, 0.15, b + 0.02], blk, null, out); mk.tri([0, 0.15, -2.0], [a * 0.985, 0.15, b + 0.02], [c * 0.985, 0.15, d + 0.02], lip, null, null, null, [0, 1, 0]); }
      mk.box(0, 0.10, 0.1, 1.66, 0.08, 4.3, 0, blk);
      for (const s of [-1, 1]) { mk.box(s * 0.945, 0.075, -0.08, 0.03, 0.10, 1.90, 0, blk); mk.box(s * 1.00, 0.885, -0.54, 0.14, 0.10, 0.08, 0, blk); }
      for (const z of [0.44, 0.57]) mk.box(0.965, 0.10, z, 0.05, 0.05, 0.10, 0, sil);
      return mk.geo();
    }

    /** Brushed aluminium panel, black gauges in chrome rings, big rev counter with a red telltale */
    function drawGen4Dash(g, W, H, mph, rpm, gear) {
      const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#737b85'); b.addColorStop(0.5, '#59616b'); b.addColorStop(1, '#434a53'); g.fillStyle = b; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; g.beginPath(); for (let y = 2; y < H; y += 4) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
      const S = dashState(), D = (o) => kitDial(g, { ticks: 8, ring: 5, needle: '#f8fafc', ...o });
      for (const [x, y] of [[10, 10], [790, 10], [10, 170], [790, 170]]) { g.fillStyle = '#c5ccd4'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
      C3.tell = Math.max((C3.tell || 0) - 6, rpm);
      D({ x: 56, y: 60, r: 44, v: (player.water - 140) / 160, red: [0.8, 1], label: 'WATER', value: Math.round(player.water) + '°', alarm: S.hot });
      D({ x: 160, y: 60, r: 44, v: player.fuel / 100, red: [0, 0.15], label: 'FUEL', value: Math.round(player.fuel), alarm: player.fuel < 15 });
      D({ x: 290, y: 90, r: 80, v: rpm / 10000, red: [0.88, 1], ticks: 20, label: 'RPM x1000', value: String(Math.round(rpm / 10) * 10), nums: ['0', '2', '4', '6', '8', '10'], telltale: C3.tell / 10000 });
      D({ x: 420, y: 60, r: 44, v: player.tires / 100, red: [0, 0.25], label: 'TIRE', value: Math.round(player.tires), alarm: player.tires < 25 });
      // printed label strips
      const strip = (x, y, w, h) => { g.fillStyle = '#0b0d10'; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill(); };
      strip(14, 128, 190, 42); dashText(g, 'GEAR', 30, 158, 22, '#aeb8c4', 'left'); dashText(g, String(gear), 132, 162, 38, '#facc15'); g.fillStyle = rpm > 8800 && S.blink ? '#ff3b30' : '#4a1512'; g.beginPath(); g.arc(178, 149, 12, 0, 7); g.fill();
      strip(486, 14, 300, 92); dashText(g, String(Math.round(mph)), 638, 88, 78, '#f8fafc', 'right'); dashText(g, 'MPH', 646, 88, 20, '#8b98aa', 'left'); dashText(g, S.pos, 776, 52, 34, '#f8fafc', 'right');
      strip(382, 120, 404, 48); dashText(g, S.warn || 'LAP ' + S.lap, 776, 156, 34, S.warn ? '#ff5a4d' : '#e5e9ee', 'right');
      for (let i = 0; i < 3; i++) { g.fillStyle = '#c5ccd4'; g.beginPath(); g.arc(404 + i * 34, 144, 8, 0, 7); g.fill(); g.fillStyle = '#6b737d'; g.fillRect(401 + i * 34, 126, 6, 18); }
    }

    // ---- Paint and grid -----------------------------------------------------------------------------
    { const L = (primary, secondary, accent, pattern, sponsor, o = {}) => ({ primary, secondary, accent, pattern, sponsor, ...o }), S = SERIES_CONFIG.gen4;
      S.playerLiveries = {
        chevy: L('#1747c9', '#f97316', '#facc15', 'splash', 'PANDA', { numColor: '#ffffff', roofBg: '#1747c9' }),
        ford: L('#c81e1e', '#f8fafc', '#111318', 'swoosh', 'PANDA', { numColor: '#ffffff', roofBg: '#c81e1e' }),
        toyota: L('#f3b50c', '#111318', '#0f766e', 'checks', 'PANDA', { numColor: '#111318', roofBg: '#f3b50c' }),
        dodge: L('#0f766e', '#6d28d9', '#f8fafc', 'swoosh', 'PANDA', { numColor: '#ffffff', roofBg: '#0f766e' }),
      };
      S.liveries = [
        L('#111318', '#c81e1e', '#f8fafc', 'stripes', 'WRENCH'), L('#1d4ed8', '#f8fafc', '#ef4444', 'swoosh', 'BATTERY'), L('#facc15', '#1d4ed8', '#ef4444', 'splash', 'CANDY'), L('#15803d', '#facc15', '#f8fafc', 'swoosh', 'TRACTOR'),
        L('#f8fafc', '#dc2626', '#111318', 'checks', 'PIZZA'), L('#c81e1e', '#facc15', '#f8fafc', 'splash', 'KETCHUP'), L('#6d28d9', '#22d3ee', '#f8fafc', 'swoosh', 'ARCADE'), L('#f97316', '#f8fafc', '#1d4ed8', 'checks', 'DETERGENT'),
        L('#0f766e', '#f8fafc', '#f472b6', 'splash', 'SODA'), L('#1e3a8a', '#dc2626', '#f8fafc', 'swoosh', 'MOTOR OIL'), L('#f8fafc', '#1d4ed8', '#facc15', 'stripes', 'PARTS'), L('#111318', '#facc15', '#f8fafc', 'checks', 'TOOLS'),
        L('#0ea5e9', '#f8fafc', '#dc2626', 'checks', 'PAINT'), L('#be123c', '#111318', '#f8fafc', 'swoosh', 'RADIO'), L('#eab308', '#15803d', '#f8fafc', 'swoosh', 'CEREAL'), L('#27272a', '#f97316', '#f8fafc', 'splash', 'BURGERS'),
      ];
      // The Thunderbird was still allowed on superspeedways after the Taurus arrived, so two cars at the back use it
      for (const c of S.grid) if (c.number === '90' || c.number === '98') c.make = 'dodge';
    }
