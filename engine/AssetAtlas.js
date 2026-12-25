    // =========================================================================
    // 1. HIGH-DPI TUNG-STYLE ASSET ATLAS (512px SEAMLESS TILES & PROP SPRITES)
    // =========================================================================
    const CAR_NAMES = {
      chevy: "Chevy Camaro ZL1",
      ford: "Ford Mustang Dark Horse",
      toyota: "Toyota Camry XSE",
      dodge: "Dodge Charger Concept",
    };

    const PLAYER_LIVERIES = {
      chevy:  { primary: '#0b5ed7', secondary: '#f59e0b', accent: '#f8fafc', numColor: '#0f172a', roofBg: '#f8fafc', pattern: 'tiger', sponsor: 'PANDA' },
      ford:   { primary: '#c81e1e', secondary: '#18181b', accent: '#38bdf8', numColor: '#ffffff', roofBg: '#c81e1e', pattern: 'wedge', sponsor: 'PANDA' },
      toyota: { primary: '#f1f5f9', secondary: '#e11d48', accent: '#18181b', numColor: '#e11d48', roofBg: '#f8fafc', pattern: 'factory', sponsor: 'PANDA' },
      dodge:  { primary: '#ea580c', secondary: '#18181b', accent: '#facc15', numColor: '#facc15', roofBg: '#18181b', pattern: 'stripes', sponsor: 'PANDA' },
    };

    const AI_LIVERIES = [
      { primary: '#f8fafc', secondary: '#6d28d9', accent: '#f97316', pattern: 'wedge',   sponsor: 'FED' },
      { primary: '#1d4ed8', secondary: '#f8fafc', accent: '#ef4444', pattern: 'factory', sponsor: 'HEND' },
      { primary: '#eab308', secondary: '#dc2626', accent: '#18181b', pattern: 'stripes', sponsor: 'MEN' },
      { primary: '#dc2626', secondary: '#facc15', accent: '#18181b', pattern: 'tiger',   sponsor: 'DEW' },
      { primary: '#18181b', secondary: '#22c55e', accent: '#f8fafc', pattern: 'tiger',   sponsor: 'MNST' },
      { primary: '#f8fafc', secondary: '#0284c7', accent: '#ef4444', pattern: 'wedge',   sponsor: 'AXAL' },
      { primary: '#facc15', secondary: '#b91c1c', accent: '#f8fafc', pattern: 'factory', sponsor: 'PENZ' },
      { primary: '#ea580c', secondary: '#18181b', accent: '#f8fafc', pattern: 'wedge',   sponsor: 'BASS' },
      { primary: '#1d4ed8', secondary: '#facc15', accent: '#f8fafc', pattern: 'stripes', sponsor: 'NAPA' },
      { primary: '#0f172a', secondary: '#06b6d4', accent: '#f8fafc', pattern: 'tiger',   sponsor: 'TRK' },
      { primary: '#15803d', secondary: '#f8fafc', accent: '#facc15', pattern: 'factory', sponsor: 'INT' },
      { primary: '#be123c', secondary: '#f8fafc', accent: '#18181b', pattern: 'wedge',   sponsor: '23XI' },
      { primary: '#0369a1', secondary: '#f8fafc', accent: '#f97316', pattern: 'stripes', sponsor: 'RFK' },
      { primary: '#f8fafc', secondary: '#16a34a', accent: '#eab308', pattern: 'tiger',   sponsor: 'FAST' },
      { primary: '#312e81', secondary: '#38bdf8', accent: '#f8fafc', pattern: 'wedge',   sponsor: 'ALLY' },
      { primary: '#27272a', secondary: '#ef4444', accent: '#facc15', pattern: 'factory', sponsor: 'RCR' },
    ];

    // 6-color rainbow pit box accents (Red, Orange, Yellow, Green, Blue, Purple)
    const RAINBOW_PIT_COLORS = [
      { line: '#ef4444', soft: 'rgba(239, 68, 68, 0.16)',  bay: '#dc2626' },
      { line: '#f97316', soft: 'rgba(249, 115, 22, 0.16)', bay: '#ea580c' },
      { line: '#eab308', soft: 'rgba(234, 179, 8, 0.17)',  bay: '#ca8a04' },
      { line: '#22c55e', soft: 'rgba(34, 197, 94, 0.16)',  bay: '#16a34a' },
      { line: '#3b82f6', soft: 'rgba(59, 130, 246, 0.16)', bay: '#2563eb' },
      { line: '#a855f7', soft: 'rgba(168, 85, 247, 0.16)', bay: '#9333ea' },
    ];

    const CAR_SPRITE_CACHE = new Map();

    // Daytona scene: outlines, buildings, parking and the 1 m driving grid. Plain numbers, no pictures (see README)
    // DAYTONA_SCENE_JSON loaded from tracks/daytona.scene.js
    // Pocono scene, same format, measured from the 2019 survey
    // POCONO_SCENE_JSON loaded from tracks/pocono.scene.js

    // High-DPI Modular Architectural Asset Atlas (zero blurry full-map PNGs)
    const TRACK_ASSETS = {
      patterns: {},
      sprites: {},
      ready: false,
    };

    // Deterministic fast PRNG for crisp repeatable multi-octave procedural textures
    function makeRng(seed) {
      let s = seed >>> 0;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    }

    function buildStylizedPatterns() {
      const makeTile = (size, drawFn) => {
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        drawFn(c.getContext('2d'), size);
        return ctx.createPattern(c, 'repeat');
      };

      // 1. 512x512 High-Detail Tung Racing Matte Graphite Racing Asphalt
      TRACK_ASSETS.patterns.asphaltTrack = makeTile(512, (g, s) => {
        const rnd = makeRng(104729);
        g.fillStyle = '#2d3138';
        g.fillRect(0, 0, s, s);
        // Subtle seamless asphalt paving passes
        for (let y = 0; y < s; y += 64) {
          g.fillStyle = (y % 128 === 0) ? 'rgba(255,255,255,0.016)' : 'rgba(0,0,0,0.018)';
          g.fillRect(0, y, s, 64);
          g.fillStyle = 'rgba(0,0,0,0.05)';
          g.fillRect(0, y, s, 1);
        }
        // Soft large-scale weathered patches
        for (let i = 0; i < 42; i++) {
          const x = rnd() * s, y = rnd() * s, r = 18 + rnd() * 44;
          g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.024)';
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
        // Fine sharp stone aggregate micro-grain
        for (let i = 0; i < 4800; i++) {
          const x = Math.floor(rnd() * s), y = Math.floor(rnd() * s);
          const bright = rnd();
          g.fillStyle = bright > 0.62 ? 'rgba(255,255,255,0.036)' : bright < 0.38 ? 'rgba(0,0,0,0.072)' : 'rgba(148,163,184,0.025)';
          g.fillRect(x, y, bright > 0.9 ? 2 : 1, bright > 0.9 ? 2 : 1);
        }
      });

      // 2. 256x256 Concrete-Asphalt Pit Road & Flat Inner Apron (brushed concrete seams)
      TRACK_ASSETS.patterns.asphaltApron = makeTile(256, (g, s) => {
        const rnd = makeRng(22307);
        g.fillStyle = '#3c414b';
        g.fillRect(0, 0, s, s);
        g.strokeStyle = 'rgba(0, 0, 0, 0.08)';
        g.lineWidth = 1;
        for (let i = 0; i < s; i += 64) {
          g.beginPath(); g.moveTo(0, i + 0.5); g.lineTo(s, i + 0.5); g.stroke();
          g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, s); g.stroke();
        }
        for (let i = 0; i < 1600; i++) {
          const x = Math.floor(rnd() * s), y = Math.floor(rnd() * s);
          g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.055)';
          g.fillRect(x, y, 2, 1);
        }
      });

      // 3. 256x256 Dark Low-Wear Infield Road Course Tarmac (Rolex 24 Endurance Surface)
      TRACK_ASSETS.patterns.asphaltRoad = makeTile(256, (g, s) => {
        const rnd = makeRng(39119);
        g.fillStyle = '#31363f';
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 1500; i++) {
          const x = Math.floor(rnd() * s), y = Math.floor(rnd() * s);
          g.fillStyle = rnd() > 0.55 ? 'rgba(255,255,255,0.026)' : 'rgba(0,0,0,0.06)';
          g.fillRect(x, y, 1.5, 1.5);
        }
      });

      // 4. 256x256 Architectural Concrete-Gray Paddock & Parking Apron
      TRACK_ASSETS.patterns.asphaltPaddock = makeTile(256, (g, s) => {
        const rnd = makeRng(51407);
        g.fillStyle = '#5a626e';
        g.fillRect(0, 0, s, s);
        g.strokeStyle = 'rgba(0, 0, 0, 0.06)';
        g.lineWidth = 1;
        for (let i = 0; i < s; i += 64) {
          g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke();
          g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke();
        }
        for (let i = 0; i < 1200; i++) {
          g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.045)';
          g.fillRect(Math.floor(rnd() * s), Math.floor(rnd() * s), 2, 2);
        }
      });

      // 5. 512x512 Manicured Florida Bermuda Grass (soft organic semi-realistic turf, zero harsh stripes)
      TRACK_ASSETS.patterns.turfDaytona = makeTile(512, (g, s) => {
        const rnd = makeRng(77123);
        g.fillStyle = '#476b3b';
        g.fillRect(0, 0, s, s);
        // Subtle mowed bands
        for (let x = 0; x < s; x += 64) {
          g.fillStyle = (x % 128 === 0) ? 'rgba(255,255,255,0.022)' : 'rgba(12,28,12,0.022)';
          g.fillRect(x, 0, 64, s);
        }
        // Soft natural Florida soil/turf tonal variation
        for (let i = 0; i < 36; i++) {
          const x = rnd() * s, y = rnd() * s, r = 24 + rnd() * 58;
          g.fillStyle = rnd() > 0.45 ? 'rgba(130, 160, 82, 0.04)' : 'rgba(26, 48, 22, 0.045)';
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
        // Fine grass blade micro-texture
        for (let i = 0; i < 3600; i++) {
          const x = Math.floor(rnd() * s), y = Math.floor(rnd() * s);
          g.fillStyle = rnd() > 0.5 ? 'rgba(195,220,140,0.04)' : 'rgba(15,35,14,0.055)';
          g.fillRect(x, y, 2, 1);
        }
      });

      // 6. 256x256 Crisp Stadium-Mowed Tri-Oval Frontstretch Grass Stripes
      TRACK_ASSETS.patterns.turfTriOval = makeTile(256, (g, s) => {
        const rnd = makeRng(88411);
        g.fillStyle = '#3f7634';
        g.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 32) {
          g.fillStyle = (y % 64 === 0) ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.055)';
          g.fillRect(0, y, s, 32);
        }
        for (let i = 0; i < 1200; i++) {
          g.fillStyle = rnd() > 0.5 ? 'rgba(210,240,160,0.04)' : 'rgba(10,30,12,0.05)';
          g.fillRect(Math.floor(rnd() * s), Math.floor(rnd() * s), 2, 1);
        }
      });

      // 7. 512x512 Lake Lloyd Deep Turquoise-Teal Water with Wind Ripples
      TRACK_ASSETS.patterns.waterLake = makeTile(512, (g, s) => {
        const rnd = makeRng(99371);
        const wg = g.createLinearGradient(0, 0, 0, s);
        wg.addColorStop(0.0, '#195467');
        wg.addColorStop(0.5, '#20657a');
        wg.addColorStop(1.0, '#195467');
        g.fillStyle = wg;
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 24; i++) {
          const x = rnd() * s, y = rnd() * s, r = 35 + rnd() * 75;
          g.fillStyle = rnd() > 0.5 ? 'rgba(56, 189, 248, 0.03)' : 'rgba(8, 28, 38, 0.04)';
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
        // Subtle wind-ripple specular highlights
        g.fillStyle = 'rgba(224, 242, 254, 0.07)';
        for (let i = 0; i < 95; i++) {
          g.fillRect(rnd() * s, rnd() * s, 24 + rnd() * 48, 1.5);
        }
      });

      // --- HIGH-DPI PRE-RENDERED ARCHITECTURAL SPRITE ATLAS ---

      // A. Crisp High-DPI Daytona Tri-Oval Grass Logo + 4-Flag Emblem (900x340)
      const emblem = document.createElement('canvas');
      emblem.width = 900; emblem.height = 340;
      const eg = emblem.getContext('2d');
      eg.save();
      eg.translate(450, 170);
      // Iconic 4-flag colorful Daytona emblem above text
      const flags = [
        { x: -72, y: -62, col: '#dc2626', rot: -0.14 },
        { x: -24, y: -74, col: '#22c55e', rot: -0.05 },
        { x: 24,  y: -74, col: '#eab308', rot: 0.05 },
        { x: 72,  y: -62, col: '#0284c7', rot: 0.14 },
      ];
      for (const fl of flags) {
        eg.save();
        eg.translate(fl.x, fl.y);
        eg.rotate(fl.rot);
        eg.fillStyle = fl.col;
        eg.beginPath();
        eg.moveTo(-24, -18); eg.quadraticCurveTo(0, -26, 24, -14);
        eg.lineTo(20, 18); eg.quadraticCurveTo(0, 10, -24, 18);
        eg.closePath();
        eg.fill();
        eg.strokeStyle = 'rgba(255,255,255,0.45)';
        eg.lineWidth = 2;
        eg.stroke();
        eg.restore();
      }
      // Checkered wave ribbon under flags
      for (let i = -5; i <= 4; i++) {
        eg.fillStyle = (i % 2 === 0) ? '#f8fafc' : '#18181b';
        eg.fillRect(i * 18, -36, 18, 12);
        eg.fillStyle = (i % 2 !== 0) ? '#f8fafc' : '#18181b';
        eg.fillRect(i * 18, -24, 18, 12);
      }
      // Crisp italic-skewed painted white "DAYTONA" lettering
      eg.save();
      eg.transform(1, 0, -0.14, 1, 0, 56);
      eg.font = '900 132px system-ui';
      eg.textAlign = 'center';
      eg.textBaseline = 'middle';
      eg.fillStyle = 'rgba(10, 22, 10, 0.28)';
      eg.fillText('DAYTONA', 4, 6);
      eg.fillStyle = 'rgba(248, 250, 252, 0.94)';
      eg.fillText('DAYTONA', 0, 0);
      eg.restore();
      eg.restore();
      TRACK_ASSETS.sprites.daytonaEmblem = emblem;

      // B. High-DPI NASCAR Pit Wall War-Wagon / Command Box Sprites (6 Rainbow Colorways!)
      TRACK_ASSETS.sprites.pitBoxes = RAINBOW_PIT_COLORS.map((rb) => {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 72;
        const g = c.getContext('2d');
        // Shadow
        g.fillStyle = 'rgba(0, 0, 0, 0.34)';
        g.fillRect(10, 10, 110, 52);
        // Pit bay concrete floor pad
        g.fillStyle = '#252a34';
        g.fillRect(6, 6, 116, 56);
        g.strokeStyle = rb.line;
        g.lineWidth = 2;
        g.strokeRect(7, 7, 114, 54);
        // Main Pit War-Wagon / Telemetry Cart (left side)
        g.fillStyle = '#1e2430';
        g.fillRect(14, 14, 54, 28);
        g.fillStyle = rb.line;
        g.fillRect(14, 14, 54, 6);
        // Dual crew chief monitor hoods + pit canopy umbrella
        g.fillStyle = '#334155';
        g.fillRect(19, 23, 18, 13);
        g.fillRect(42, 23, 18, 13);
        g.fillStyle = '#38bdf8';
        g.fillRect(21, 25, 14, 4);
        g.fillRect(44, 25, 14, 4);
        // Stacked Goodyear slicks rack (right side, 4 tires with matching rainbow rim rings)
        for (let t = 0; t < 4; t++) {
          const tx = 80 + t * 11;
          g.fillStyle = '#111827';
          g.beginPath(); g.arc(tx, 26, 5.2, 0, Math.PI * 2); g.fill();
          g.strokeStyle = rb.line; g.lineWidth = 1.3;
          g.beginPath(); g.arc(tx, 26, 2.7, 0, Math.PI * 2); g.stroke();
        }
        // Twin nitrogen tanks + fuel dump cans
        g.fillStyle = '#e2e8f0';
        g.beginPath(); g.arc(82, 46, 4.2, 0, Math.PI * 2); g.arc(93, 46, 4.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#dc2626';
        g.beginPath(); g.arc(106, 46, 4.5, 0, Math.PI * 2); g.fill();
        // Pit wall LED indicator bar along bottom edge
        g.fillStyle = rb.line;
        g.fillRect(20, 56, 88, 4);
        return c;
      });

      // C. High-DPI Infield Ferris Wheel Sprite (Lake Lloyd South Shore, 256x256)
      const fw = document.createElement('canvas');
      fw.width = 256; fw.height = 256;
      const fg = fw.getContext('2d');
      fg.translate(128, 128);
      // Ground shadow
      fg.fillStyle = 'rgba(0,0,0,0.28)';
      fg.beginPath(); fg.arc(16, 18, 92, 0, Math.PI * 2); fg.fill();
      // A-frame support legs
      fg.strokeStyle = '#cbd5e1'; fg.lineWidth = 8;
      fg.beginPath(); fg.moveTo(-42, 46); fg.lineTo(0, 0); fg.lineTo(42, 46); fg.stroke();
      // Outer steel wheel rings
      fg.strokeStyle = '#f8fafc'; fg.lineWidth = 5;
      fg.beginPath(); fg.arc(0, 0, 86, 0, Math.PI * 2); fg.stroke();
      fg.strokeStyle = '#38bdf8'; fg.lineWidth = 2.5;
      fg.beginPath(); fg.arc(0, 0, 62, 0, Math.PI * 2); fg.stroke();
      // 16 radial spokes & colorful gondola pods
      const podCols = ['#ef4444', '#facc15', '#38bdf8', '#22c55e'];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        fg.strokeStyle = 'rgba(226, 232, 240, 0.7)'; fg.lineWidth = 2;
        fg.beginPath(); fg.moveTo(0, 0); fg.lineTo(Math.cos(a) * 86, Math.sin(a) * 86); fg.stroke();
        fg.fillStyle = podCols[i % 4];
        fg.beginPath(); fg.arc(Math.cos(a) * 86, Math.sin(a) * 86, 7.5, 0, Math.PI * 2); fg.fill();
        fg.strokeStyle = '#0f172a'; fg.lineWidth = 1.5; fg.stroke();
      }
      fg.fillStyle = '#facc15';
      fg.beginPath(); fg.arc(0, 0, 14, 0, Math.PI * 2); fg.fill();
      TRACK_ASSETS.sprites.ferrisWheel = fw;

      // D. High-DPI Florida Sabal Palm & Oak Canopy Sprites
      const palm = document.createElement('canvas');
      palm.width = 128; palm.height = 128;
      const pg = palm.getContext('2d');
      pg.translate(64, 64);
      pg.fillStyle = 'rgba(0, 0, 0, 0.22)';
      pg.beginPath(); pg.arc(7, 9, 40, 0, Math.PI * 2); pg.fill();
      for (let i = 0; i < 7; i++) {
        pg.save();
        pg.rotate((i / 7) * Math.PI * 2 + 0.15);
        const frg = pg.createLinearGradient(0, 0, 44, 0);
        frg.addColorStop(0, '#2a5525');
        frg.addColorStop(0.55, '#478436');
        frg.addColorStop(1, '#6aa34c');
        pg.fillStyle = frg;
        pg.beginPath();
        pg.moveTo(0, 0); pg.quadraticCurveTo(21, -12, 44, 0); pg.quadraticCurveTo(21, 12, 0, 0);
        pg.fill();
        pg.strokeStyle = 'rgba(255,255,255,0.16)'; pg.lineWidth = 1.3;
        pg.beginPath(); pg.moveTo(2, 0); pg.lineTo(40, 0); pg.stroke();
        pg.restore();
      }
      pg.fillStyle = '#2d4716';
      pg.beginPath(); pg.arc(0, 0, 5.5, 0, Math.PI * 2); pg.fill();
      TRACK_ASSETS.sprites.palm = palm;

      // E. High-DPI Realistic RV & Motorhome Fleet (8 detailed variants with roof ACs & windshields)
      const rvDefs = [
        ['#f8fafc', '#b91c1c', 50, 20], ['#e2e8f0', '#1d4ed8', 46, 19],
        ['#f1f5f9', '#d97706', 54, 21], ['#e7e5e4', '#15803d', 44, 18],
        ['#f8fafc', '#334155', 52, 20], ['#fefce8', '#7c3aed', 48, 19],
        ['#e2e8f0', '#0369a1', 42, 18], ['#f1f5f9', '#dc2626', 56, 21],
      ];
      TRACK_ASSETS.sprites.rvs = rvDefs.map(([body, stripe, rw, rh]) => {
        const c = document.createElement('canvas');
        c.width = 76; c.height = 40;
        const g = c.getContext('2d');
        g.translate(38, 20);
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.beginPath(); g.roundRect(-rw / 2 + 4, -rh / 2 + 5, rw, rh, 3); g.fill();
        g.fillStyle = body;
        g.beginPath(); g.roundRect(-rw / 2, -rh / 2, rw, rh, 3); g.fill();
        g.strokeStyle = 'rgba(15,23,42,0.35)'; g.lineWidth = 1; g.stroke();
        g.fillStyle = stripe;
        g.fillRect(-rw / 2 + 3, -2.5, rw - 12, 5);
        // Panoramic windshield
        g.fillStyle = '#1e293b';
        g.fillRect(rw / 2 - 8, -rh / 2 + 2.5, 5.5, rh - 5);
        // Roof AC pods & solar panel
        g.fillStyle = '#cbd5e1';
        g.fillRect(-rw * 0.24, -4.5, 9, 9);
        g.fillRect(rw * 0.06, -4, 7, 8);
        g.fillStyle = '#1e3a5f';
        g.fillRect(-rw * 0.42, -5, 7, 10);
        return c;
      });

      // F. High-DPI NASCAR Cup Series 53-ft Team Hauler Atlas (10 team liveries)
      const haulerCols = ['#b91c1c', '#1d4ed8', '#eab308', '#15803d', '#6d28d9', '#0284c7', '#ea580c', '#18181b', '#e11d48', '#0d9488'];
      TRACK_ASSETS.sprites.haulers = haulerCols.map((col) => {
        const c = document.createElement('canvas');
        c.width = 136; c.height = 46;
        const g = c.getContext('2d');
        g.translate(68, 23);
        g.fillStyle = 'rgba(0,0,0,0.34)';
        g.beginPath(); g.roundRect(-54 + 5, -12 + 6, 108, 24, 2); g.fill();
        // 53-ft trailer body with subtle brushed metallic shading
        const tg = g.createLinearGradient(0, -12, 0, 12);
        tg.addColorStop(0, col); tg.addColorStop(0.55, col); tg.addColorStop(1, '#181c24');
        g.fillStyle = tg;
        g.fillRect(-54, -12, 80, 24);
        g.fillStyle = 'rgba(248,250,252,0.88)';
        g.fillRect(-50, -3.5, 72, 7);
        // Roof observation deck hatch & AC unit
        g.fillStyle = '#cbd5e1';
        g.fillRect(-46, -8, 12, 16);
        g.fillRect(6, -5, 10, 10);
        // Tractor sleeper cab
        g.fillStyle = '#f1f5f9';
        g.beginPath(); g.roundRect(28, -10.5, 24, 21, 3); g.fill();
        g.fillStyle = '#0f172a';
        g.fillRect(42, -7.5, 6.5, 15);
        g.fillStyle = col;
        g.fillRect(30, -8, 8, 16);
        return c;
      });

      // G. Compact Parked Fan Car Sprites (for realistic parking lots & campgrounds)
      const fanCols = ['#e2e8f0', '#94a3b8', '#334155', '#1d4ed8', '#b91c1c', '#18181b', '#ca8a04', '#475569'];
      TRACK_ASSETS.sprites.fanCars = fanCols.map((col) => {
        const c = document.createElement('canvas');
        c.width = 32; c.height = 18;
        const g = c.getContext('2d');
        g.translate(16, 9);
        g.fillStyle = 'rgba(0,0,0,0.26)';
        g.beginPath(); g.roundRect(-10 + 2, -5 + 2.5, 20, 10, 2.5); g.fill();
        g.fillStyle = col;
        g.beginPath(); g.roundRect(-10, -5, 20, 10, 2.5); g.fill();
        g.fillStyle = '#0f172a';
        g.fillRect(2, -3.5, 4, 7);
        g.fillRect(-6, -3.5, 3, 7);
        return c;
      });

      TRACK_ASSETS.ready = true;
    }

    