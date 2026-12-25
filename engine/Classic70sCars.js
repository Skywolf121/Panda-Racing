/**
 * engine/Classic70sCars.js
 * Mid 1970s stock cars: Chevelle Laguna S-3, Gran Torino, Montego and Charger, as raced around 1975.
 *
 * 115 in wheelbase, steel bodies with a long flat hood and a short deck, chrome bumpers (the Laguna wears a painted nose),
 * a small spoiler, painted wheels, no roof flaps and no windshield banner. Each car has its own body shape in 3D.
 * Lamps never glow. In this series the key 'toyota' is Mercury.
 */

    /** The shared parts. m adds outline, cabin, windows, hood, deck, bumpers, nose and tail */
    function c70Art(m) {
      const c = m.cabin, y0 = r2(c.r + 2.6);
      return {
        name: m.name, roof: null, halfL: 52.3, tires: [-38.4, 18.5], bigNumber: true, noBanner: true, roofH: m.roofH,
        body: m.body, ...cabinPaths(c),
        sides: [`M${r2(c.wr + 1)},${y0} L${r2(c.ws + 0.6)},${r2(c.b + 8)} L17.7,${y0} L17.7,${m.pillar} L${r2(c.wr + 1)},${m.pillar} Z`, ...m.windows],
        doors: m.doors,
        under(g, lv) {
          shape(g, 'M18,-20 L20.9,-21 L20.9,15 L18,14 Z', CARBON, 0.4);
          m.bumpers(g, lv);
          g.fillStyle = KIT_CHROME; g.strokeStyle = INK; g.lineWidth = 0.5; g.beginPath(); g.roundRect(-22.8, c.b + 9, 2.9, 2, 0.8); g.fill(); g.stroke();   // one small mirror, driver's side
        },
        hood(g, l) { m.hood(g, l); shape(g, `M0,${r2(c.b - 2.4)} L11,${r2(c.b - 0.4)} L11,${r2(c.b + 0.5)} L0,${r2(c.b - 1.3)} Z`, '#0a0d12', 0.35); },   // cowl opening feeds the carburettor
        nose: m.nose, tail(g, l) { m.deck(g, l); m.tail(g, l); },
        extra(g, lv, number, skin) {
          hoodPins(g, m.pins);
          lettering(g, lv.sponsor, 0, m.hoodText, 6.6, '#ffffff', 17, skin ? Math.PI : 0, 1.1);
          for (const x of [5, 10.4]) line(g, `M${x},${r2(c.b + 1.2)} L${x - 0.5},${r2(c.b + 3.6)} M${x * 0.8},${r2(c.r - 0.2)} L${r2(x * 0.82)},${r2(c.r - 2.2)}`, KIT_CHROME, 0.6);   // windshield clips
          line(g, `M4.6,${r2(c.e + 0.2)} L5.6,${r2(c.k - 0.5)}`, '#aab3bf', 0.6);
          windowNet(g, this.sides[0], r2(c.b + 9), m.pillar); oval(g, -18.4, 36, 1.35, 1.6, KIT_CHROME);
          if (m.over) m.over(g, lv, skin);
        },
        spoiler(g, lv) { shape(g, 'M0,48 L16.8,47.5 L17,49 L0,49.6 Z', '#aab3bf', 0.6); if (m.rearBar) m.rearBar(g, lv); },
        front: m.front, rear: m.rear, bars: m.bars,
      };
    }
    const c70Chrome = (g, d) => { shape(g, d, '#c3ccd6', 0.7); };
    const REAR_BAR = (g) => { c70Chrome(g, 'M0,50.6 L18.6,50 L20.4,46.4 L21.3,46.8 L19.8,51.6 L0,52.6 Z'); line(g, 'M0.01,51.6 L19,51', '#f4f7fa', 0.5); };
    const FRONT_BAR = (g) => { c70Chrome(g, 'M0,-52.6 L17.6,-51.4 L21.4,-47.6 L20.6,-46 L17,-49 L0,-50 Z'); line(g, 'M0.01,-51.8 L17,-50.7', '#f4f7fa', 0.5); };
    const lowRear = (P, lv) => { P.poly([[-1, 0.15], [-1, 0.40], [1, 0.40], [1, 0.15]], lv.secondary, 0); P.poly([[-0.60, 0.26], [0.60, 0.26], [0.56, 0.18], [-0.56, 0.18]], '#0f1217', 3); };
    /** Round lamp behind a taped cover, the way they raced */
    const quad70 = (P, xs, y, r) => { for (const x of xs) P.lamp(x, y, r); };

    Object.assign(CAR_ART, {
      // Sloped painted nose with two small grilles and single lamps in square frames; louvred quarter windows; fastback glass
      c70_chevy: c70Art({
        name: 'LAGUNA', roofH: 1.31, pillar: 6.2, hoodText: -25, pins: [[8, -36.6], [13, -35]],
        body: 'M0,-51.4 C8,-51.2 14,-50.2 17.6,-48 C19.8,-46 20.6,-43 20.7,-39 C20.8,-32 20.5,-25 20,-18 C19.4,-8 19.3,0 19.7,8 C20.2,15 21,20 21,27 C21,36 20,44 18.4,50 L0,51 Z',
        cabin: { b: -17.4, r: -4.6, e: 16.6, k: 33.4, ws: 16, wr: 12.4, we: 12, wk: 13.4 },
        windows: ['M13.6,12.4 L17.4,11.4 L16.2,22 L14.2,22.6 Z'], doors: ['M20,-8.6 L17,-9.4', 'M19.8,9.4 L17.6,9.4'],
        bumpers() {},
        hood(g, l) { line(g, 'M15.6,-13.6 C16.6,-24 16,-33 14.4,-38.4 L0.01,-39.4'); shape(g, 'M0,-19 L5.8,-18.6 L7.4,-38.4 L0,-38.8 Z', 'rgba(8,10,18,0.14)', 0.5); },
        nose(g) {
          shape(g, 'M1.3,-49.6 L9.6,-48.8 L9.4,-44.6 L1.5,-45.2 Z', '#07090c', 0.6); for (const y of [-48.2, -46.8]) line(g, `M1.6,${y} L9.4,${y + 0.7}`, '#59626e', 0.45); shape(g, 'M0,-43.6 L1.4,-43.6 L1.4,-43 L3.4,-43 L2.9,-41.7 L1.4,-41.7 L1.4,-41.1 L0,-41.1 Z', '#e8b923', 0.35);
          shape(g, 'M11.2,-48.6 L17.2,-47 L17.6,-42.6 L11.2,-44 Z', '#3a4049', 0.6); for (const s of [-1, 1]) { oval(g, s * 14.3, -45.6, 2.25, 1.9, KIT_CHROME); oval(g, s * 14.3, -45.6, 1.75, 1.45, '#b9c3ce'); }
        },
        deck(g) { line(g, 'M14.6,35 L15.6,46.6 L0.01,47.4'); }, tail(g) { shape(g, 'M10.4,50.4 L17.8,49.9 L18,49.1 L10.4,49.6 Z', DECAL_RED, 0.4); },
        over(g) { for (let y = 13.2; y < 22; y += 1.55) line(g, `M${r2(13.7 + (y - 12) * 0.05)},${y} L${r2(17.4 - (y - 11.4) * 0.11)},${r2(y - 0.5)}`, '#0c0f13', 0.75); },   // louvres
        rearBar: REAR_BAR,
        front(P, lv, o) { P.poly([[-0.9, 0.28], [0.9, 0.28], [0.9, 0.10], [-0.9, 0.10]], tint(lv.primary, -0.25), 3); P.poly([[-0.42, 0.25], [0.42, 0.25], [0.38, 0.15], [-0.38, 0.15]], '#0a0d11', 3); P.pair([[0.52, 0.42], [0.72, 0.43], [0.72, 0.37], [0.52, 0.36]], '#d98a1e', 3); P.text('LAGUNA', 0, 0.40, 34, o, 170); },
        rear(P, lv, o) { lowRear(P, lv); P.pair([[0.90, 0.82], [0.48, 0.82], [0.48, 0.65], [0.90, 0.65]], KIT_CHROME); P.pair([[0.87, 0.80], [0.70, 0.80], [0.70, 0.67], [0.87, 0.67]], DECAL_RED, 2); P.pair([[0.68, 0.80], [0.51, 0.80], [0.51, 0.67], [0.68, 0.67]], DECAL_RED, 2); P.text('CHEVELLE', 0, 0.735, 34, o, 200); },
        bars: { rear: { w: 0.97, y0: 0.40, y1: 0.57 } },
      }),
      // Tall grille in eight upright sections, two lamps a side in chrome squares, lights that wrap the tail
      c70_ford: c70Art({
        name: 'TORINO', roofH: 1.33, pillar: 7.4, hoodText: -26, pins: [[8, -45.4], [14, -44.4]],
        body: 'M0,-50.6 L14.6,-50 C18.6,-49.4 20.2,-47.6 20.6,-44 C21,-38 20.9,-31 20.6,-24 C20,-12 19.6,-2 20,8 C20.6,15 21.2,20 21.2,28 C21.2,37 20.4,44 19.4,49.8 L0,50.6 Z',
        cabin: { b: -16.2, r: -3.4, e: 16.8, k: 30.4, ws: 16.2, wr: 12.7, we: 12.2, wk: 13.4 },
        windows: ['M13.7,9.6 L17.7,9.6 L17.3,14.6 L13.4,17.4 Z'], doors: ['M20.4,-7.4 L17.2,-8.2', 'M20,10.4 L17.6,10.4'],
        bumpers: FRONT_BAR,
        hood(g, l) { line(g, 'M16,-12.8 L16.8,-46 L0.01,-47.4'); shape(g, 'M0,-15.6 L4.4,-15.4 L6.6,-46.6 L0,-47 Z', 'rgba(8,10,18,0.12)', 0.5); line(g, 'M19,-46 C19.6,-34 19.2,-20 18.2,-8', 'rgba(8,10,18,0.3)', 0.6); },
        nose(g) { shape(g, 'M0,-50.4 L9.8,-49.9 L9.6,-48.8 L0,-49.3 Z', '#07090c', 0.4); for (const x of [2.4, 4.8, 7.2]) line(g, `M${x},-50.2 L${x},-49.1`, KIT_CHROME, 0.4); },
        deck(g, l) { line(g, 'M14.4,31.6 L15.6,47 L0.01,47.8'); line(g, 'M5.4,32.6 L6.2,47', 'rgba(8,10,18,0.25)', 0.5); }, tail(g) { shape(g, 'M11.4,50 L18.6,49.4 L20.4,44.4 L19.6,44.2 L18,48.4 L11.4,48.9 Z', DECAL_RED, 0.45); },
        rearBar: REAR_BAR,
        front(P, lv) {
          P.poly([[-0.88, 0.75], [0.88, 0.75], [0.88, 0.50], [-0.88, 0.50]], '#12151a', 4);
          P.poly([[-0.44, 0.745], [0.44, 0.745], [0.44, 0.50], [-0.44, 0.50]], KIT_CHROME, 3); for (let i = 0; i < 8; i++) { const x = -0.415 + i * 0.105; P.poly([[x, 0.725], [x + 0.090, 0.725], [x + 0.090, 0.52], [x, 0.52]], '#0a0d11', 0); P.line([[x + 0.045, 0.72], [x + 0.045, 0.525]], '#4a525d', 2); }
          P.pair([[0.47, 0.735], [0.865, 0.725], [0.865, 0.525], [0.47, 0.515]], KIT_CHROME, 3); quad70(P, [0.565, 0.765], 0.625, 0.072); P.poly([[-0.62, 0.30], [0.62, 0.30], [0.56, 0.16], [-0.56, 0.16]], '#0a0d11', 3);
        },
        rear(P, lv, o) { lowRear(P, lv); P.pair([[0.96, 0.83], [0.46, 0.80], [0.46, 0.66], [0.96, 0.62]], KIT_CHROME); P.pair([[0.94, 0.805], [0.49, 0.78], [0.49, 0.68], [0.94, 0.645]], DECAL_RED, 2); P.pair([[0.62, 0.77], [0.52, 0.765], [0.52, 0.695], [0.62, 0.685]], '#e6ebf0', 2); P.text('F O R D', 0, 0.73, 34, o, 170); },
        bars: { front: { w: 0.99, y0: 0.33, y1: 0.50 }, rear: { w: 0.97, y0: 0.40, y1: 0.57 } },
      }),
      // Narrow upright grille that stands forward of the lamps, long creased hood, red bar tail with a centre badge
      c70_toyota: c70Art({
        name: 'MONTEGO', roofH: 1.32, pillar: 6.8, hoodText: -25, pins: [[8.4, -45], [14.2, -43.6]],
        body: 'M0,-51.8 L6.8,-51.6 L8,-49.8 L16.4,-49 C19,-48.2 20.2,-46.6 20.6,-43 C21,-37 20.9,-30 20.5,-23 C19.9,-12 19.5,-2 19.9,8 C20.5,15 21.1,20 21.1,28 C21.1,37 20.4,44 19.4,49.8 L0,50.8 Z',
        cabin: { b: -16.6, r: -3.8, e: 17, k: 33, ws: 16, wr: 12.4, we: 11.9, wk: 12.8 },
        windows: ['M13.4,9 L17.5,9 L16.9,14.4 L13.2,19.4 Z'], doors: ['M20.3,-7.8 L17,-8.6', 'M19.9,9.8 L17.5,9.8'],
        bumpers(g) { c70Chrome(g, 'M0,-53.4 L7.6,-53.1 L9.4,-51.4 L17.4,-50.8 L21.4,-47 L20.6,-45.4 L17,-48.6 L0,-50 Z'); line(g, 'M0.01,-52.6 L7.4,-52.3', '#f4f7fa', 0.5); },
        hood(g, l) { line(g, 'M15.8,-13 L16.6,-45.4 L8.4,-46.6 L0.01,-46.8'); line(g, 'M6.8,-15.4 L7.6,-50'); shape(g, 'M6.8,-15.4 L8,-15.2 L8.8,-49 L7.6,-50 Z', 'rgba(8,10,18,0.26)', 0); line(g, 'M18.8,-45 C19.4,-34 19,-20 18,-8', 'rgba(8,10,18,0.3)', 0.6); },
        nose(g) { shape(g, 'M0,-51.6 L6.6,-51.4 L6.6,-50 L0,-50.2 Z', '#07090c', 0.4); for (const x of [1.4, 2.8, 4.2, 5.6]) line(g, `M${x},-51.4 L${x},-50.2`, KIT_CHROME, 0.4); },
        deck(g, l) { line(g, 'M13.8,34 L15.4,47 L0.01,47.8'); line(g, 'M2.4,34.6 L2.4,47.4', 'rgba(8,10,18,0.25)', 0.5); }, tail(g) { shape(g, 'M4,50.3 L19,49.4 L19.2,48.5 L4,49.4 Z', DECAL_RED, 0.4); },
        over(g, lv) { line(g, 'M12.6,17.2 L14.4,30.4 L17.2,22', tint(lv.primary, -0.3), 0.45); },
        rearBar: REAR_BAR,
        front(P) {
          P.poly([[-0.88, 0.745], [0.88, 0.745], [0.88, 0.50], [-0.88, 0.50]], '#12151a', 4); for (const y of [0.55, 0.60, 0.65, 0.70]) for (const s of [-1, 1]) P.line([[s * 0.36, y], [s * 0.88, y]], '#3a424d', 3);
          P.poly([[-0.33, 0.76], [0.33, 0.76], [0.33, 0.49], [-0.33, 0.49]], KIT_CHROME, 4); for (let i = 0; i < 14; i++) { const x = -0.30 + i * 0.0435; P.poly([[x, 0.735], [x + 0.026, 0.735], [x + 0.026, 0.51], [x, 0.51]], '#0a0d11', 0); }
          quad70(P, [0.50, 0.72], 0.625, 0.082); P.poly([[-0.62, 0.30], [0.62, 0.30], [0.56, 0.16], [-0.56, 0.16]], '#0a0d11', 3);
        },
        rear(P, lv, o) { lowRear(P, lv); P.poly([[-0.93, 0.80], [0.93, 0.80], [0.93, 0.64], [-0.93, 0.64]], KIT_CHROME); P.poly([[-0.90, 0.78], [0.90, 0.78], [0.90, 0.66], [-0.90, 0.66]], DECAL_RED, 2); for (const y of [0.70, 0.74]) P.line([[-0.90, y], [0.90, y]], '#5d1419', 3); P.poly([[-0.20, 0.80], [0.20, 0.80], [0.20, 0.64], [-0.20, 0.64]], '#14171c', 3); P.text('MERCURY', 0, 0.72, 22, '#ffffff', 92); },
        bars: { front: { w: 0.99, y0: 0.33, y1: 0.50, nose: 0.09 }, rear: { w: 0.97, y0: 0.40, y1: 0.57 } },
      }),
      // Loop of chrome round one wide black grille, coke-bottle hips, sail panels past a tunnelled rear glass, segmented tail
      c70_dodge: c70Art({
        name: 'CHARGER', roofH: 1.31, pillar: 5.6, hoodText: -27, pins: [[7.4, -46.6], [13.4, -45.4]],
        body: 'M0,-51 C8,-51 13.6,-50.8 17,-49.6 C19.6,-48.4 20.4,-46 20.6,-42 C20.9,-35 20.6,-27 20,-19 C19.2,-9 18.6,-2 18.9,6 C19.6,13 21.2,19 21.4,27 C21.4,36 20.2,44 18.6,50 L0,51.2 Z',
        cabin: { b: -16.4, r: -3.2, e: 15.4, k: 34, ws: 16, wr: 12.3, we: 11.8, wk: 13.6 },
        windows: ['M13.3,7.8 L17.2,7.8 L17,13.4 L14,18.8 L13.1,14.6 Z'], doors: ['M19.8,-7.4 L17,-8.2', 'M18.9,8.6 L17.5,8.6'],
        bumpers(g) { c70Chrome(g, 'M0,-52.6 C9,-52.6 15,-52.3 18.4,-50.8 C20.8,-49.4 21.4,-47.4 21.4,-45 L20.4,-45 C20.2,-48 18.4,-49.6 14.8,-50 L0,-50.4 Z'); line(g, 'M0.01,-51.8 L15,-51.4', '#f4f7fa', 0.5); },
        hood(g, l) { line(g, 'M15.6,-13 C16.4,-26 16,-38 14.6,-47.6 L0.01,-48.6'); shape(g, 'M0,-15.4 L8.4,-15 L4.2,-36 L0,-36.4 Z', 'rgba(8,10,18,0.16)', 0.55); for (const y of [-20, -22, -24]) line(g, `M3.6,${y} L6.6,${y + 0.2}`, '#0a0d12', 0.9); },
        nose(g) { shape(g, 'M0,-50.6 L15,-50.2 L14.6,-49.2 L0,-49.6 Z', '#07090c', 0.4); line(g, 'M0.4,-50.5 L0.4,-49.6', KIT_CHROME, 0.7); },
        deck(g, l) { line(g, 'M14.6,35.6 L15.6,47.2 L0.01,48'); line(g, 'M18.6,16 C19.8,24 19.6,36 18.4,46', 'rgba(8,10,18,0.28)', 0.6); }, tail(g) { shape(g, 'M1.4,50.8 L17.8,49.9 L18,49 L1.4,49.9 Z', DECAL_RED, 0.4); },
        over(g, lv) { const c = lv.pattern === 'stripes' || !lv.roofBg ? lv.primary : lv.roofBg; shape(g, 'M11.7,14 L13.6,31.6 L10.4,33 L9,15 Z', tint(c, -0.10), 0.6); },   // sail panels
        rearBar: REAR_BAR,
        front(P) {
          P.poly([[-0.90, 0.745], [0.90, 0.745], [0.88, 0.47], [-0.88, 0.47]], KIT_CHROME, 4); P.poly([[-0.85, 0.715], [0.85, 0.715], [0.83, 0.505], [-0.83, 0.505]], '#0a0d11', 3);
          for (const y of [0.545, 0.58, 0.64, 0.675]) P.line([[-0.44, y], [0.44, y]], '#4a525d', 3); P.line([[-0.84, 0.61], [0.84, 0.61]], '#8b95a3', 4); P.poly([[-0.035, 0.725], [0.035, 0.725], [0.035, 0.495], [-0.035, 0.495]], KIT_CHROME, 3);
          quad70(P, [0.545, 0.735], 0.61, 0.074); P.poly([[-0.62, 0.30], [0.62, 0.30], [0.56, 0.16], [-0.56, 0.16]], '#0a0d11', 3);
        },
        rear(P, lv, o) { lowRear(P, lv); P.poly([[-0.90, 0.81], [0.90, 0.81], [0.90, 0.63], [-0.90, 0.63]], '#14171c'); for (let i = 0; i < 7; i++) { const x = 0.10 + i * 0.112; P.pair([[x, 0.79], [x + 0.094, 0.79], [x + 0.094, 0.65], [x, 0.65]], DECAL_RED, 2); } },
        bars: { front: { w: 0.98, y0: 0.33, y1: 0.47 }, rear: { w: 0.97, y0: 0.40, y1: 0.57 } },
      }),
    });

    // ---- 3D body: 5.36 m long over the bumpers, 1.99 m wide ----------------------------------------------
    // z, centre height, shoulder height, half width, underside
    const C70_BACK = [[-1.62, 0.835, 0.838, 0.985, 0.15], [-1.10, 0.872, 0.866, 0.98, 0.15], [-0.60, 0.892, 0.885, 0.975, 0.15], [0.1, 0.90, 0.892, 0.965, 0.15], [0.75, 0.912, 0.905, 0.975, 0.15], [1.30, 0.945, 0.94, 0.995, 0.16], [1.85, 0.948, 0.928, 0.985, 0.18], [2.30, 0.932, 0.905, 0.955, 0.20], [2.56, 0.905, 0.875, 0.92, 0.22]];
    const C70_BLUNT = [[-2.585, 0.76, 0.735, 0.90, 0.18], [-2.54, 0.785, 0.765, 0.945, 0.16], [-2.30, 0.80, 0.795, 0.975, 0.15], [-2.02, 0.815, 0.815, 0.98, 0.15]];
    const c70Tail = (d) => C70_BACK.map(([z, t, s, w, b]) => { const k = z > 1.4 ? d * (z - 1.4) / 1.16 : 0; return [z, t + k, s + k, w, b]; });
    const C70_SPEC = {
      halfL: 2.68, artPx: 10.42 * 48 / 52.3, roof: 1.32, texH: 1536, spoiler: { w: 0.80, z0: 2.47, z1: 2.53, y0: 0.885, y1: 0.985, paint: 'primary' },
      loft: [...C70_BLUNT, ...C70_BACK],
      lofts: {
        chevy: [[-2.63, 0.44, 0.42, 0.76, 0.17], [-2.58, 0.525, 0.505, 0.88, 0.15], [-2.10, 0.775, 0.755, 0.975, 0.15], [-1.95, 0.80, 0.785, 0.98, 0.15], ...c70Tail(-0.01)],
        ford: [...C70_BLUNT, ...c70Tail(0.012)], toyota: [[-2.60, 0.77, 0.735, 0.90, 0.18], [-2.55, 0.80, 0.765, 0.945, 0.16], [-2.30, 0.815, 0.795, 0.975, 0.15], [-2.02, 0.83, 0.815, 0.98, 0.15], ...c70Tail(0.005)],
        dodge: [[-2.60, 0.755, 0.725, 0.88, 0.18], [-2.55, 0.78, 0.755, 0.935, 0.16], [-2.30, 0.795, 0.79, 0.97, 0.15], [-2.02, 0.81, 0.812, 0.98, 0.15], ...c70Tail(-0.02)],
      },
      nose: { sx: 270, y0: 0.10, sy: 232 / 0.72 }, noseUV: (x, y) => [(256 - x * 270) / 1024, 1 - (1524 - (y - 0.10) * 232 / 0.72) / 1536],
      gearbox: { cuts: [0, 58, 98, 142, 400], top: 203, from: 4000, to: 7000, max: 7300 },
      side: {
        doors: [382, 580],
        draw(g, { text, lv, car, X, right: r }) { // upright block numbers, few stickers, bright wheel lips
          text(car.number, 481, 136, '900 172px "Arial Black", Impact, system-ui', '#ffffff', '#0d1117', 18, 186, r);
          text(lv.sponsor, 908, 96, '900 42px "Arial Black", system-ui', '#ffffff', 'rgba(10,12,16,0.8)', 8, 142, r);
          text(CAR_ART[carModel(car.make)].name, 322, 66, 'italic 900 21px system-ui', '#ffffff', 'rgba(10,12,16,0.8)', 5, 90, r);
          const cc = ['#f8fafc', '#ef4444', '#facc15', '#f8fafc', '#38bdf8', '#f97316']; for (let i = 0; i < 6; i++) { g.fillStyle = cc[i]; g.beginPath(); const x = 306 + (i % 3) * 25, y = 104 + (i / 3 | 0) * 28; if (i % 2) g.arc(x + 9, y + 9, 10, 0, 7); else g.rect(x, y, 19, 18); g.fill(); g.strokeStyle = 'rgba(10,12,16,0.7)'; g.lineWidth = 2; g.stroke(); }
          g.fillStyle = KIT_CHROME; g.fillRect(552, 74, 20, 6);                                                       // door handle
          if (!r) { g.fillStyle = KIT_CHROME; g.strokeStyle = '#30363e'; g.lineWidth = 4; g.beginPath(); g.ellipse(X(1.86), 46, 15, 12, 0, 0, 7); g.fill(); g.stroke(); }
        },
      },
      /** Spoiler and the chrome bumpers, which stand clear of the body */
      aero({ quad, sw, nameUV, chrome, art }) {
        kitSpoiler(quad, C70_SPEC.spoiler, nameUV, sw('primary'));
        const F = art.bars.front, R = art.bars.rear;
        // plan of a bar from the middle outward, mirrored; the corners stand outside the body
        const bar = (half) => [...half.map(([x, z]) => [-x, z]).reverse(), ...half];
        if (F) { const n = F.nose || 0, w = F.w; kitBar(quad, bar([[0.34, -2.655 - n], [0.42, -2.655], [w - 0.10, -2.635], [w - 0.005, -2.56], [w + 0.01, -2.46], [w + 0.01, -2.22]]), F.y0, F.y1, 0.10, -1, chrome); }
        if (R) kitBar(quad, bar([[0.40, 2.665], [R.w - 0.10, 2.65], [R.w - 0.01, 2.595], [R.w + 0.015, 2.50], [R.w + 0.015, 2.28]]), R.y0, R.y1, 0.10, 1, chrome);
      },
      skin: (car, art) => stockSkin(car, art, C70_SPEC),
      trim: c70TrimGeo, dash: drawC70Dash, wheel: c70Wheel, cabin: c70Cabin,
      repaint(lv) { if (C70_SPEC.metal) C70_SPEC.metal.color.set(tint(lv.primary, -0.25)); },
    };
    SERIES_CONFIG.classic70s.body3d = C70_SPEC;

    function c70TrimGeo() {
      const mk = new MeshMaker(), blk = hexLin('#101216'), sil = hexLin('#b5bdc7');
      kitWheels(mk, { axles: [-1.62, 1.30], R: 0.352, arch: 0.400, rim: 0.208, letters: '#eef1f4', letter: 0.020, steel: '#8c949e', lip: '#d5dbe3', dish: 0.112, dishCol: '#747c87', nuts: '#2a2f36', holes: { n: 16, r0: 0.146, r1: 0.170, a: 0.075 } });
      const edge = [[-0.95, -2.10], [-0.93, -2.36], [-0.80, -2.50], [0, -2.56], [0.80, -2.50], [0.93, -2.36], [0.95, -2.10]];   // shallow air dam
      for (let i = 0; i < 6; i++) { const [a, b] = edge[i], [c, d] = edge[i + 1], out = i === 0 ? [-1, 0, 0] : i === 5 ? [1, 0, 0] : [(a + c) / 2, 0, -1]; mk.quad([a, 0.085, b], [c, 0.085, d], [c, 0.20, d + 0.01], [a, 0.20, b + 0.01], blk, null, out); }
      mk.box(0, 0.13, 0.1, 1.66, 0.07, 4.3, 0, blk);
      mk.box(-1.02, 0.905, -0.42, 0.10, 0.085, 0.06, 0, sil); mk.box(-0.97, 0.90, -0.42, 0.05, 0.02, 0.03, 0, sil);       // one chrome mirror
      for (const s of [-1, 1]) for (const z of [0.62, 0.76]) mk.box(s * 0.965, 0.125, z, 0.06, 0.06, 0.12, 0, sil);         // pipes out on both sides, ahead of the rear wheels
      return mk.geo();
    }

    /** Thin-rimmed wheel with three drilled spokes */
    function c70Wheel(M) {
      const T = THREE, w = new T.Group(), alu = hexLin('#b9c0c9'), hole = hexLin('#1b1e22'), mk = new MeshMaker();
      w.add(new T.Mesh(new T.TorusGeometry(0.170, 0.0125, 10, 48), M({ color: '#241a14' })));
      for (const a of [0, Math.PI, -Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), P = (r, t, z) => [c * r - s * t, s * r + c * t, z]; mk.quad(P(0.03, -0.021, -0.02), P(0.03, 0.021, -0.02), P(0.164, 0.016, 0), P(0.164, -0.016, 0), alu, null, [0, 0, 1]);
        for (const r of [0.072, 0.102, 0.130]) { const h = 0.0095; for (let k = 0; k < 10; k++) { const t0 = k / 10 * 6.2832, t1 = (k + 1) / 10 * 6.2832, z = -0.02 + (r - 0.03) / 0.134 * 0.02 + 0.0015, Q = (t) => P(r + Math.cos(t) * h, Math.sin(t) * h, z); mk.tri(P(r, 0, z), Q(t0), Q(t1), hole, null, null, null, [0, 0, 1]); } } }
      const m = M({ vertexColors: true }); m.side = T.DoubleSide; w.add(new T.Mesh(mk.geo(), m));
      const hub = new T.Mesh(new T.CylinderGeometry(0.040, 0.046, 0.05, 24), M({ color: '#1b1d21' })); hub.rotation.x = Math.PI / 2; w.add(hub); const cap = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.056, 20), M({ color: '#c5ccd4' })); cap.rotation.x = Math.PI / 2; w.add(cap);
      return w;
    }
    /** Painted sheet metal over the dash top, dash face and door tops, in the colour of the car */
    function c70Cabin(M) {
      const T = THREE, q = new MeshMaker(), g = new T.Group(), metal = C70_SPEC.metal = M({ color: '#444444', side: T.DoubleSide }), w = [1, 1, 1];
      q.quad([-0.80, 0.8875, -0.66], [0.80, 0.8875, -0.66], [0.78, 0.8655, -0.358], [-0.78, 0.8655, -0.358], w, null, [0, 1, 0]);
      q.quad([-0.10, 0.862, -0.356], [0.78, 0.862, -0.356], [0.76, 0.74, -0.334], [-0.10, 0.74, -0.334], w, null, [0, 0.2, 1]);
      for (const s of [-1, 1]) { q.quad([s * 0.798, 0.888, -0.66], [s * 0.97, 0.879, -0.66], [s * 0.97, 0.889, 1.2], [s * 0.798, 0.889, 1.2], w, null, [0, 1, 0]); q.quad([s * 0.797, 0.888, -0.66], [s * 0.797, 0.889, 1.2], [s * 0.812, 0.70, 1.2], [s * 0.812, 0.70, -0.66], w, null, [-s, 0, 0]); }
      g.add(new T.Mesh(q.geo(), metal)); return g;
    }

    /** Black crinkle panel, white-faced rev counter, small gauges, readings on drum counters and tape */
    function drawC70Dash(g, W, H, mph, rpm, gear) {
      g.fillStyle = '#1a1b1d'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.045)'; for (let i = 0; i < 700; i++) g.fillRect((i * 137.5) % W, (i * 71.3) % H, 2, 2);
      const S = dashState(), D = (o) => kitDial(g, { ticks: 8, ring: 6, needle: '#f8fafc', ...o });
      D({ x: 58, y: 58, r: 42, v: (player.water - 140) / 160, red: [0.8, 1], label: 'WATER', value: Math.round(player.water) + '°', alarm: S.hot });
      D({ x: 164, y: 58, r: 42, v: player.fuel / 100, red: [0, 0.15], label: 'FUEL', value: Math.round(player.fuel), alarm: player.fuel < 15 });
      D({ x: 294, y: 90, r: 79, v: rpm / 8000, red: [0.88, 1], ticks: 16, label: 'RPM x100', value: String(Math.round(rpm / 50) * 50), nums: ['0', '10', '20', '30', '40', '50', '60', '70', '80'], face: '#eceae2', ink: '#16181b', needle: '#d3401f' });
      D({ x: 426, y: 58, r: 42, v: player.tires / 100, red: [0, 0.25], label: 'TIRE', value: Math.round(player.tires), alarm: player.tires < 25 });
      // drum counter: one window for each digit
      const drum = (s, x, y, w, h) => { for (let i = 0; i < s.length; i++) { const c = g.createLinearGradient(0, y, 0, y + h); c.addColorStop(0, '#050607'); c.addColorStop(0.5, '#2a2d31'); c.addColorStop(1, '#050607'); g.fillStyle = c; g.fillRect(x + i * (w + 3), y, w, h); dashText(g, s[i], x + i * (w + 3) + w / 2, y + h * 0.80, h * 0.86, '#f6f3e8', 'center', '"Arial Black", system-ui'); } };
      g.fillStyle = '#8b949f'; g.fillRect(484, 14, 170, 78); drum(String(Math.round(mph)).padStart(3, '0'), 489, 19, 51, 68); dashText(g, 'MPH', 569, 114, 19, '#c9cfd6');
      // masking tape with marker pen
      const tape = (s, x, y, w, h, c = '#17191c') => { g.fillStyle = '#e4d9b4'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x, y + h - 4, w, 4); dashText(g, s, x + w / 2, y + h * 0.78, h * 0.78, c); };
      tape(S.pos, 668, 14, 120, 44); tape(S.warn || 'LAP ' + S.lap, 484, 128, 304, 42, S.warn ? '#c01818' : '#17191c'); tape('GEAR ' + gear, 20, 128, 172, 40);
      g.fillStyle = rpm > 6900 && S.blink ? '#ff3b30' : '#4a1512'; g.beginPath(); g.arc(426, 148, 13, 0, 7); g.fill(); g.strokeStyle = '#aeb6bf'; g.lineWidth = 4; g.stroke();
    }

    // ---- Paint ---------------------------------------------------------------------------------------------
    { const L = (primary, secondary, accent, pattern, sponsor, o = {}) => ({ primary, secondary, accent, pattern, sponsor, ...o }), S = SERIES_CONFIG.classic70s;
      S.playerLiveries = {
        chevy: L('#f1ede2', '#c4261d', '#16181b', 'twotone', 'PANDA', { numColor: '#c4261d', roofBg: '#f1ede2' }),
        ford: L('#1c3f94', '#f1ede2', '#d6a21c', 'racer', 'PANDA', { numColor: '#ffffff', roofBg: '#1c3f94' }),
        toyota: L('#a81c22', '#f1ede2', '#d6a21c', 'spear', 'PANDA', { numColor: '#a81c22', roofBg: '#f1ede2' }),
        dodge: L('#e2650f', '#16181b', '#f1ede2', 'racer', 'PANDA', { numColor: '#ffffff', roofBg: '#e2650f' }),
      };
      S.liveries = [
        L('#4aa3df', '#d4311f', '#f1ede2', 'twotone', 'OIL TREAT'), L('#f1ede2', '#a81c22', '#16181b', 'twotone', 'GARAGE'), L('#c4261d', '#f1ede2', '#16181b', 'spear', 'COLA'), L('#1d1f22', '#d6a21c', '#f1ede2', 'racer', 'MUFFLERS'),
        L('#d6a21c', '#1d1f22', '#f1ede2', 'spear', 'SPARK PLUG'), L('#1f6b3a', '#f1ede2', '#d6a21c', 'racer', 'LUMBER'), L('#f1ede2', '#1c3f94', '#c4261d', 'spear', 'BEARINGS'), L('#6b3a1e', '#e8c98a', '#f1ede2', 'twotone', 'COFFEE'),
        L('#e2650f', '#f1ede2', '#1c3f94', 'racer', 'TRUCKING'), L('#1c3f94', '#d6a21c', '#f1ede2', 'twotone', 'HARDWARE'), L('#8fbf3f', '#1f6b3a', '#f1ede2', 'spear', 'SEED CO'), L('#a81c22', '#d6a21c', '#f1ede2', 'plain', 'DINER'),
        L('#f1ede2', '#1f6b3a', '#d6a21c', 'racer', 'RADIATORS'), L('#2f7f86', '#f1ede2', '#e2650f', 'twotone', 'BOATS'), L('#b9bec5', '#c4261d', '#16181b', 'racer', 'STEEL'), L('#f2c230', '#c4261d', '#16181b', 'plain', 'GAS & GO'),
      ];
      // Two cars everyone remembers get colours in their spirit
      const who = { 43: L('#4aa3df', '#d4311f', '#f1ede2', 'twotone', 'OIL TREAT'), 21: L('#f1ede2', '#a81c22', '#d6a21c', 'twotone', 'GARAGE', { roofBg: '#a81c22' }) };
      for (const c of S.grid) if (who[c.number]) c.livery = who[c.number];
    }
