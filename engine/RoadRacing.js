/**
 * engine/RoadRacing.js
 * Road racing: steering, tires, wear, contact, damage and drivers for series with `road: {...}` in SeriesConfig.
 * The oval series never enter this file; every hook in the engine asks roadRacing() first.
 *
 * One rule set for everyone: the player and the computer drivers run the same car on the same tires.
 * Units here are metres, seconds, kilograms and radians. World positions (c.x, c.y) and c.speed stay in world px.
 *
 * Per car: u (forward speed), vLat (sideways, + = right), yaw (turn rate, + = right), wearF / wearR (tire left, 0-100),
 *          pedal (+1 full throttle .. -1 full brake), slipF / slipR (slip angles), lat (metres right of the centreline).
 */
    const roadRacing = () => !!getActiveSeries().road;

    const ROAD = {
      // ---- car (series can override any of these in its `road` block) ----
      mass: 1090, inertia: 1420, a: 1.09, b: 1.22, cg: 0.44,      // centre of gravity to front / rear axle, and its height
      power: 127000, drag: 0.47, roll: 170, engineBrake: 900,     // W at the wheels, N per (m/s)^2, N, N
      lock: 0.62,                                                  // most the front wheels can turn
      mu: 1.58, muFront: 0.985, muGrass: 0.42,                     // slicks; the front lets go a touch before the rear
      tireB: 16.4, tireC: 1.45,                                    // grip peaks at 6.6 degrees of slip, then fades
      brakeBias: 0.80, brakeMax: 0.92,
      calmGrip: 0.82, calmBrake: 0.66, push: 1.0,                             // automatic pedals: share of the tires' grip they plan corners and braking with, so there is some left for steering
      over: [1.05, 0.14],                                          // driving faster than the calm speed by this much lets the steering slide the front, fully after another 14%
      // ---- hands: how far a key or stick asks the front tires to bite. 1 = everything they have ----
      wheelIn: 1.9, wheelGrow: 1.8, wheelOut: 6.5, bite: [0.30, 0.95],
      help: {                                                      // same setting as in the oval series
        high:   { hold: 0.80, settle: 0.34, road: 0.60, align: 1.1, keep: 0.30, caster: 1.0, save: 1.0, hands: 3.6, most: 0.98 },   // road: how much of the corner the car takes by itself
        normal: { hold: 0.86, settle: 0.34, road: 0.30, align: 0.5, keep: 0.12, caster: 1.0, save: 0.7, hands: 2.8, most: 1.25 },  // most: hardest the front can be pushed (over 1 = it washes out)
                                                                      // save: catches a slide before it becomes a spin
        off:    { hold: 0.94, settle: 0.15, road: 0, align: 0, keep: 0, caster: 0.85, save: 0.15, hands: 1.2, most: 1.6 },
      },
      // ---- wear: percent per second ----
      wearRoll: 0.013, wearSlide: 0.034, wearPower: 1.7, wearLoad: 20000,
      wornGrip: 0.13, cliff: 30, cliffGrip: 0.34,                  // grip lost evenly over a tire's life, and the drop at the end of it
      fuel: 0.055,
      // ---- hits, m/s straight into the thing ----
      scuff: 3, break: 7, scuffPer: 0.9, breakPer: 4.4,            // under scuff nothing happens; over break it hurts quickly
      wallMore: 1.15, bounce: 0.18, rub: 0.22,
      pace: { slow: 0.75, normal: 0.9, full: 1 },                  // these cars are 80 mph slower than a stock car, so time runs closer to real
    };
    const roadCar = () => ROAD_NOW;
    let ROAD_NOW = ROAD;
    const GR = 9.81, NODE = 3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

    // =========================================================================
    // THE LINE: shortest-bend path inside the white lines, and how fast each part of the road can be driven
    // =========================================================================
    /** ROADLINE.e = metres right of centre for the best line; v[k] = speed profile (m/s) on the line and on parallel lanes */
    let ROADLINE = null;
    function buildRoadLine() {
      const S = spline, N = S.length, X = S.map((p) => p.x / PX_M), Y = S.map((p) => p.y / PX_M), nx = S.map((p) => p.nx), ny = S.map((p) => p.ny), room = S.map((p) => Math.max(0.6, p.hw / PX_M - 1.35));
      let e = new Float64Array(N);
      // relax a bending spring, coarse steps first so long corners get their full width
      for (const [step, rounds] of [[16, 160], [8, 160], [4, 200], [2, 160], [1, 60]]) {
        for (let r = 0; r < rounds; r++) for (let i = r % step; i < N; i += step) {
          const P = (k) => { const j = (i + k * step + 8 * N) % N; return [X[j] + nx[j] * e[j], Y[j] + ny[j] * e[j]]; };
          const [a, b, c, d] = [P(-2), P(-1), P(1), P(2)], tx = (4 * (b[0] + c[0]) - a[0] - d[0]) / 6, ty = (4 * (b[1] + c[1]) - a[1] - d[1]) / 6;
          const want = (tx - X[i]) * nx[i] + (ty - Y[i]) * ny[i]; e[i] = clamp(e[i] + (want - e[i]) * 0.9, -room[i], room[i]);
        }
        if (step > 1) for (let i = 0; i < N; i += step) for (let k = 1; k < step; k++) { const j = (i + k) % N, q = (i + step) % N; e[j] = clamp(e[i] + (e[q] - e[i]) * k / step, -room[j], room[j]); }
      }
      for (let r = 0; r < 6; r++) e = e.map((v, i) => clamp((e[(i - 1 + N) % N] + 2 * v + e[(i + 1) % N]) / 4, -room[i], room[i]));
      const C0 = roadCar(), lane = (off) => {
        const px = X.map((x, i) => x + nx[i] * off(i)), py = Y.map((y, i) => y + ny[i] * off(i)), W = 3, K = new Float64Array(N), D = new Float64Array(N);
        for (let i = 0; i < N; i++) { const a = (i - W + N) % N, b = (i + W) % N, x1 = px[i] - px[a], y1 = py[i] - py[a], x2 = px[b] - px[i], y2 = py[b] - py[i], l1 = Math.hypot(x1, y1), l2 = Math.hypot(x2, y2); K[i] = 2 * (x1 * y2 - y1 * x2) / (l1 * l2 * Math.hypot(px[b] - px[a], py[b] - py[a]) || 1); D[i] = Math.hypot(px[(i + 1) % N] - px[i], py[(i + 1) % N] - py[i]); }
        return { K, D, v: speedProfile(K, D), calm: speedProfile(K, D, C0.calmGrip, C0.calmBrake) };
      };
      const best = lane((i) => e[i]), lanes = [-1, 0, 1].map((k) => lane((i) => k * room[i]));
      // where the road gets narrower, drivers close up into fewer lanes well before it does
      const merge = room.map((q, i) => { let m = q; for (let k = 1; k < 40; k++) m = Math.min(m, room[(i + k) % N] + Math.max(0, k - 14) * 0.09); return Math.min(q, Math.max(m, Math.abs(e[i]) + 0.05)); });
      ROADLINE = { e, room, merge, K: best.K, D: best.D, v: best.v, calm: best.calm, lanes, lap: best.D.reduce((s, d, i) => s + d / best.v[i], 0) };
    }
    /** Corner speed from bend and banking, then work back from each corner for braking and forward for power */
    function speedProfile(K, D, gripK = 0.94, brakeK = 0.84) {
      const C = roadCar(), N = K.length, v = new Float64Array(N), mu = C.mu * gripK;
      for (let i = 0; i < N; i++) { const t = Math.tan(spline[i].bankDeg * Math.PI / 180), help = K[i] < 0 ? t : -t; v[i] = Math.min(C.vCap || 86, Math.sqrt(GR * Math.max(0.3, (mu + help) / Math.max(0.35, 1 - mu * help * 0.55)) / Math.max(1e-6, Math.abs(K[i])))); }
      const spare = (i) => { const q = v[i] * v[i] * Math.abs(K[i]) / (GR * mu * (1 + Math.tan(spline[i].bankDeg * Math.PI / 180))); return Math.sqrt(Math.max(0.05, 1 - Math.min(1, q) ** 2)); };
      for (let pass = 0; pass < 2; pass++) for (let i = N - 1; i >= 0; i--) { const n = (i + 1) % N; v[i] = Math.min(v[i], Math.sqrt(v[n] * v[n] + 2 * D[i] * (GR * mu * brakeK * spare(n) + C.drag * v[n] * v[n] / C.mass))); }
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) { const n = (i + 1) % N, F = Math.min(C.power / Math.max(8, v[i]), C.mass * GR * 0.62) * spare(i) - C.drag * v[i] * v[i] - C.roll; v[n] = Math.min(v[n], Math.sqrt(Math.max(25, v[i] * v[i] + 2 * D[i] * F / C.mass))); }
      return v;
    }
    /** Speed the road allows at node i when driving `at` metres right of centre */
    function paceAt(i, at, v = 'v') {
      const L = ROADLINE, r = L.room[i], k = clamp(at / r, -1, 1), a = L.lanes[1][v][i], b = L.lanes[k < 0 ? 0 : 2][v][i], lane = a + (b - a) * Math.abs(k), off = clamp(Math.abs(at - L.e[i]) / 1.6, 0, 1);
      return L[v][i] + (Math.min(lane, L[v][i]) - L[v][i]) * off;
    }

    // =========================================================================
    // THE CAR: front and rear tires, each with its own slip, load and wear
    // =========================================================================
    /** Side force of a tire as a share of its grip, by slip angle: rises, peaks near 6.6 degrees, then slides */
    const tireCurve = (al) => Math.sin(roadCar().tireC * Math.atan(roadCar().tireB * al));
    /** Slip angle that gives a wanted share of the grip; past 1 the tire is simply pushed too far */
    function slipFor(q) { const C = roadCar(), a = Math.abs(q), m = Math.min(a, 0.985); return Math.sign(q) * (Math.tan(Math.asin(m) / C.tireC) / C.tireB + Math.max(0, a - 0.985) * 0.34); }
    const wornGrip = (t) => { const C = roadCar(); return 1 - C.wornGrip * (1 - t / 100) - C.cliffGrip * Math.max(0, (C.cliff - t) / C.cliff); };

    function readyCar(c) {
      if (c.u !== undefined) return;
      c.u = c.speed / PX_M; c.vLat = 0; c.yaw = 0; c.pedal = 0; c.axf = 0; c.wearF = c.wearR = c.tires; c.seenTires = c.tires; c.slipF = c.slipR = 0; c.damage = c.damage || 0; c.wheel = c.wheel || 0; c.useF = c.useR = 0; c.pull = 0; c.offT = 0; c.hitT = 0; c.gas = 0;
    }
    const onGrassAt = (x, y, i) => { if (surfaceAt(x * PX_M, y * PX_M) !== 2) return false; const n = spline[i]; return Math.abs((x * PX_M - n.x) * n.nx + (y * PX_M - n.y) * n.ny) > n.hw + 0.9 * PX_M; };

    /** Moves one car for dt. bite: share of front grip asked for (+ = right). pedal: -1..1. H: steering help */
    function stepCar(c, bite, pedal, dt, H) {
      const C = roadCar(), L = C.a + C.b, W = C.mass * GR, node = spline[c.splineIdx], subs = Math.max(2, Math.ceil(dt / 0.0045)), h = dt / subs;
      if (c.speed !== c.sentSpeed) c.u = c.speed / PX_M;                      // somebody else changed the speed (pit road, reset)
      if (c.tires > c.seenTires + 0.5) { const up = c.tires - c.seenTires; c.wearF = Math.min(100, c.wearF + up); c.wearR = Math.min(100, c.wearR + up); if (c.tires >= 100) c.wearF = c.wearR = 100; }
      let x = c.x / PX_M, y = c.y / PX_M;
      const s0 = Math.sin(c.heading), k0 = Math.cos(c.heading), gF = onGrassAt(x + s0 * C.a, y - k0 * C.a, c.splineIdx), gR = onGrassAt(x - s0 * C.b, y + k0 * C.b, c.splineIdx);
      const nLat = (c.x - node.x) * node.nx + (c.y - node.y) * node.ny, bank = Math.abs(nLat) < node.hw + 3 * PX_M ? node.bankDeg * Math.PI / 180 : 0, sinB = Math.sin(bank), cosB = Math.cos(bank);
      const hurt = c.damage / 100, tow = 1 - 0.30 * (c.towStrength || 0) - 0.04 * (c.pushedStrength || 0), flat = c.flat ? 0.55 : 1;
      let usedF = 0, usedR = 0, slideF = 0, slideR = 0;
      for (let n = 0; n < subs; n++) {
        const s = Math.sin(c.heading), k = Math.cos(c.heading), u = c.u, v = c.vLat, r = c.yaw, uu = Math.max(3.5, Math.abs(u));
        // weight moves forward under braking and back under power, and banking presses the car down
        const alongN = s * node.nx - k * node.ny, rightN = k * node.nx + s * node.ny, press = cosB + Math.abs(u * r) * sinB / GR * (r * -rightN > 0 ? 1 : -1);
        const shift = C.mass * c.axf * C.cg / L, Nf = Math.max(300, W * C.b / L * press - shift), Nr = Math.max(300, W * C.a / L * press + shift), ls = (N, N0) => 1 - 0.07 * (N / N0 - 1);
        const Gf = Nf * (gF ? C.muGrass : C.mu * C.muFront * ls(Nf, W * C.b / L)) * wornGrip(c.wearF) * (1 - 0.16 * hurt) * (c.flat && c.flat[1] === 'F' ? 0.6 : 1), Gr = Nr * (gR ? C.muGrass : C.mu * ls(Nr, W * C.a / L)) * wornGrip(c.wearR) * (1 - 0.10 * hurt) * (c.flat && c.flat[1] === 'R' ? 0.6 : 1);
        const dirF = Math.atan2(v + C.a * r, uu), dirR = Math.atan2(v - C.b * r, uu);
        // steering: the wheels are turned from the way the car is really travelling, so letting go points them into a slide
        // the hands also expect a certain turn rate; if the car swings round faster than that, they take some lock off again
        const downhill = -GR * sinB * cosB, expect = clamp((clamp(bite, -0.97, 0.97) * (Gf + Gr) / C.mass + downhill * rightN) / uu, -2.2, 2.2), calm = C.a * (expect - r) / uu * H.hands;
        const delta = clamp(slipFor(bite) + dirF * H.caster + calm + c.pull * hurt * 0.035, -C.lock, C.lock), aF = delta - dirF, aR = -dirR;
        // pedals
        const gas = Math.max(0, pedal), br = Math.max(0, -pedal); let Fxf = 0, Fxr = 0;
        const drive = Math.min(C.power * (1 - 0.40 * hurt) * flat / Math.max(6, u), W * 0.75) * gas * (player === c && c.fuel <= 0 ? 0.25 : 1); Fxr += drive - (gas < 0.05 && u > 3 ? C.engineBrake : 0);
        const B = br * C.brakeMax * C.mu * W * (gF || gR ? 0.6 : 1); if (u > 0.3) { Fxf -= B * C.brakeBias; Fxr -= B * (1 - C.brakeBias); }
        // a tire has one budget for turning, braking and driving
        const capF = clamp(Fxf / Gf, -0.985, 0.985), capR = clamp(Fxr / Gr, -0.985, 0.985), leftF = Math.sqrt(1 - capF * capF), leftR = Math.sqrt(1 - capR * capR); Fxf = capF * Gf; Fxr = capR * Gr;
        const Fyf = Gf * tireCurve(aF) * leftF; let Fyr = Gr * tireCurve(aR) * leftR;
        const cd = Math.cos(delta), sd = Math.sin(delta), air = C.drag * tow * (1 + 0.25 * hurt) * u * Math.abs(u) + (C.roll + (gF ? 750 : 0) + (gR ? 750 : 0) + (c.flat ? 900 : 0)) * Math.sign(u);
        const ax = (Fxr + Fxf * cd - Fyf * sd - air) / C.mass + downhill * alongN, ay = (Fyf * cd + Fxf * sd + Fyr) / C.mass + downhill * rightN;
        let turn = (C.a * (Fyf * cd + Fxf * sd) - C.b * Fyr) / C.inertia;
        if (H.save) { const b = Math.atan2(v, uu), over = Math.max(0, Math.abs(b) - 0.10); if (over) turn += Math.sign(b) * over * 26 * H.save - r * Math.min(1, over * 5) * 3.2 * H.save; }
        c.u += (ax + v * r) * h; c.vLat += (ay - u * r) * h; c.yaw += turn * h; c.axf += (ax - c.axf) * Math.min(1, h * 9);
        if (Math.abs(c.u) < 2.5) { const q = Math.exp(-h * 12); c.vLat *= q; c.yaw += (c.u * Math.tan(delta) / L - c.yaw) * (1 - q); if (br > 0.05 && Math.abs(c.u) < 0.4) c.u = 0; }
        c.yaw = clamp(c.yaw, -4.5, 4.5); c.heading += c.yaw * h; x += (s * c.u + k * c.vLat) * h; y += (-k * c.u + s * c.vLat) * h;
        if (n === subs - 1) { c.slipF = aF; c.slipR = aR; c.delta = delta; c.latG = ay / GR; }
        usedF += Math.hypot(Fyf, Fxf) / Gf / subs; usedR += Math.hypot(Fyr, Fxr) / Gr / subs;
        slideF += gF ? 0 : (Math.abs(Fyf * Math.sin(aF)) * u + Math.max(0, Math.abs(capF) - 0.86) * Gf * u * 0.35) / subs; slideR += gR ? 0 : (Math.abs(Fyr * Math.sin(aR)) * u + Math.max(0, Math.abs(capR) - 0.86) * Gr * u * 0.35) / subs;
      }
      c.x = x * PX_M; c.y = y * PX_M; c.useF = usedF; c.useR = usedR; c.grass = gF || gR;
      c.speed = c.sentSpeed = Math.max(0, c.u) * PX_M; const s = Math.sin(c.heading), k = Math.cos(c.heading); c.vx = (s * c.u + k * c.vLat) * PX_M; c.vy = (-k * c.u + s * c.vLat) * PX_M;
      // wear follows the heat made by sliding: smooth laps cost little, scrubbing the front or hanging the tail out costs a lot
      const wear = (P) => (C.wearRoll * clamp(c.u / 20, 0, 1) + C.wearSlide * Math.pow(Math.max(0, P) / C.wearLoad, C.wearPower)) * dt;
      c.wearF = Math.max(0, c.wearF - Math.min(0.03, wear(slideF))); c.wearR = Math.max(0, c.wearR - Math.min(0.03, wear(slideR))); c.tires = c.seenTires = Math.min(c.wearF, c.wearR);
      if (c.hitT > 0) c.hitT -= dt; c.slipAngle = 0;
    }

    // =========================================================================
    // THE PLAYER
    // =========================================================================
    /** Keys wind the wheel on progressively; letting go unwinds it quickly */
    function roadWheel(raw, dt) {
      const C = roadCar(), w = player.wheel, back = !raw || Math.sign(raw) !== Math.sign(w), d = raw - w, r = (back ? C.wheelOut : C.wheelIn + C.wheelGrow * Math.abs(w)) * dt;
      return (player.wheel = w + clamp(d, -r, r));
    }
    /** What the road itself asks of the front tires just ahead (share of grip, + = right) */
    function roadAsks(c) {
      const C = roadCar(), N = spline.length, i = (c.splineIdx + Math.round(c.u * 0.13 / NODE)) % N, p = spline[i], k = (ROADLINE.K[i] + p.curvature * PX_M) / 2, bank = Math.sin(p.bankDeg * Math.PI / 180) * GR;
      return (c.u * c.u * k + bank * Math.min(1, c.u / 12)) / (GR * C.mu * (1 + Math.tan(p.bankDeg * Math.PI / 180) * 0.8));
    }
    function roadPlayer(dt, steer) {
      const c = player, C = roadCar(), H = C.help[settings.help], n = spline[c.splineIdx], w = clamp(Math.abs(steer), 0, 1); readyCar(c);
      c.lat = ((c.x - n.x) * n.nx + (c.y - n.y) * n.ny) / PX_M;
      const up = keys.has('w') || keys.has('arrowup'), down = keys.has('s') || keys.has('arrowdown');
      let bite = Math.sign(steer) * (C.bite[0] * w + C.bite[1] * w * w) * settings.steer;
      const near = Math.abs(c.lat) < n.hw / PX_M + 4, ahead = spline[(c.splineIdx + Math.round(c.u * 0.18 / NODE)) % spline.length], err = angleDiff(ahead.heading, c.heading + Math.atan2(c.vLat, Math.max(3, c.u)));
      if (near && Math.abs(err) < 0.8) { const against = steer * err < 0 ? 1 - 0.8 * w : 1; bite += roadAsks(c) * H.road * against + clamp(err * H.align, -H.keep, H.keep) * against; }
      // at a sensible speed a held key turns as hard as the tires can grip and no harder; only driving too fast for the corner slides the front
      const calm = paceAt((c.splineIdx + 1) % spline.length, c.lat, 'calm') * Math.sqrt(wornGrip(c.tires)), over = clamp((c.u / calm - C.over[0]) / C.over[1], 0, 1), most = (H.hold + (H.most - H.hold) * over) * (1 - (down ? 0 : H.settle) * Math.max(0, -c.pedal)); bite = clamp(bite, -most, most);
      // pedals: auto drives to the speed this bit of road allows; W pushes past it, S always brakes
      let want;
      if (settings.pedals === 'manual') want = down ? -1 : up ? 1 : 0;
      else if (down) want = -1;
      else {
        const i = (c.splineIdx + 1 + Math.round(c.u * 0.10 / NODE)) % spline.length, v = (up ? paceAt(i, c.lat) * C.push : paceAt(i, c.lat, 'calm')) * Math.sqrt(wornGrip(c.tires)) * (1 - 0.12 * c.damage / 100);
        want = clamp((v - c.u) * 0.55, -1, 1); const slip = Math.max(0, Math.max(Math.abs(c.slipF) - 0.15, Math.abs(c.slipR) - 0.15)); if (want > 0) want *= 1 - Math.min(0.7, slip * 5); else want *= brakeEase(c);
      }
      // tires that are busy turning have less left for the pedals
      if (!down && settings.pedals !== 'manual') { const left = Math.sqrt(1 - Math.min(0.95, Math.abs(bite)) ** 2); want = clamp(want, -Math.max(0.2, left) * (up ? 1 : 1 - clamp((Math.abs(c.slipR) - 0.065) * 16, 0, 0.85)), Math.max(up ? 0.5 : 0.25, Math.min(1, left * 1.35))); }
      want = pedalLimits(c, want); if (c.grass && want > 0) want = Math.min(want, 0.7);
      c.pedal += clamp(want - c.pedal, -dt * 6, dt * (c.pedal < 0 ? 9 : 5));
      const p = c.pedal < 0 && settings.help !== 'off' ? c.pedal * (1 - 0.45 * w * w) : c.pedal;       // the foot eases off the brake while the car is turned in
      const ox = c.x, oy = c.y; stepCar(c, bite, p, dt, H); roadMarks(c, ox, oy, dt);
      c.fuel = Math.max(0, c.fuel - C.fuel * (0.35 + 0.65 * Math.max(0, c.pedal)) * dt); c.water = WATER.base + 6 * Math.max(0, c.pedal);
      // wedged against something: say how to get out, then have the marshals do it
      c.offT = c.u < 1.5 && racePhase === 'racing' && raceElapsed > 5 && !(down && !c.grass) ? c.offT + dt : 0; if (c.offT > 1.2 && crewMsgT <= 0) crewSay('PRESS R TO GET BACK ON TRACK', 2); if (c.offT > 4) resetPlayerToTrack();
      // what the driver feels: which end is letting go
      const f = Math.abs(c.slipF), r = Math.abs(c.slipR), slow = c.u < 6; c.balance = (c.balance || 0) + ((slow ? 0 : r > 0.145 && r > f * 0.8 ? 1 : f > 0.140 ? -1 : 0) - (c.balance || 0)) * Math.min(1, dt * 7);
      c.gripLoad = Math.max(c.useF, Math.min(1.4, Math.max(f, r) / 0.13)) * (slow ? 0.4 : 1);
      if (c.tires <= 0 && !c.flat && c.u > 20 && Math.random() < 0.05 * dt) popTire();
      if (c.damage > 45 && Math.random() < c.damage / 100 * 0.35) spawnSmoke(c.x + Math.sin(c.heading) * 36, c.y - Math.cos(c.heading) * 36, c.vx, c.vy, 1, 'dark');
    }
    /** Ease off the brake when the back starts to step out */
    const brakeEase = (c) => 1 - clamp((Math.abs(c.slipR) - 0.085) * 9, 0, 0.8);
    /** Limits that hold whatever the driver does: pit road, a flat, a wreck */
    function pedalLimits(c, want) {
      const cap = c.damage >= 100 ? WEAR.crawl : c.flat ? WEAR.limp * 0.75 : 0; if (cap && c.speed > cap) want = Math.min(want, -0.25);
      const X = c.x / PX_M, Y = c.y / PX_M; if (X > PIT.entryX && X <= PIT.x0 && Y > PIT.entryY && c.lat * PX_M < -(spline[c.splineIdx].hw + PIT.entryLat * PX_M)) { const v = Math.sqrt((PIT_SPEED / PX_M) ** 2 + 2 * 8 * (PIT.x0 - X)); if (c.u > v) want = -1; }
      return want;
    }
    /** Rubber on the road, smoke and dust */
    function roadMarks(c, ox, oy, dt) {
      const slide = c.u < 6 ? 0 : clamp(Math.max(Math.abs(c.slipF) - 0.15, Math.abs(c.slipR) - 0.13) * 4 + Math.max(0, -c.pedal - 0.9) * 1.2, 0, 1); c.squeal = slide;
      SurfaceHistory.stampCarMotion(c, ox, oy, slide, false, c.grass, dt, BASE_TOP_SPEED);
      if (c.grass && c.u > 9 && Math.random() < 0.5) spawnSmoke(c.x - Math.sin(c.heading) * 26, c.y + Math.cos(c.heading) * 26, c.vx, c.vy, 1, 'dust');
      else if (slide > 0.45 && Math.random() < slide * 0.6) { const f = Math.abs(c.slipF) > Math.abs(c.slipR) ? 22 : -22; spawnSmoke(c.x + Math.sin(c.heading) * f, c.y - Math.cos(c.heading) * f, c.vx, c.vy, 1); }
    }

    // =========================================================================
    // THE DRIVERS: best line when alone; give room, stay out of trouble and look for a way past when not
    // =========================================================================
    const PASS = { wide: 1.95, room: 2.35, roomYou: 2.6, look: 55, len: 4.05 };   // metres
    /** Which way the next real corner goes, within `dist` metres: -1 left, +1 right, 0 none */
    function nextCorner(i, dist) { for (let k = 0; k < dist / NODE; k += 2) { const q = ROADLINE.K[(i + k) % spline.length]; if (Math.abs(q) > 1 / 130) return Math.sign(q); } return 0; }
    /** Metres that o is ahead of c along the road */
    function gapAhead(c, o) { const n = spline[c.splineIdx], N = spline.length; let d = (o.splineIdx - c.splineIdx + N) % N; if (d > N / 2) d -= N; if (Math.abs(d) < 14) { const m = spline[(c.splineIdx + (d >> 1) + N) % N], tx = m.ny, ty = -m.nx; return ((o.x - c.x) * tx + (o.y - c.y) * ty) / PX_M; } return d * NODE; }

    function roadField(dt) {
      for (const c of cars) { readyCar(c); const n = spline[c.splineIdx], was = c.lat; c.lat = ((c.x - n.x) * n.nx + (c.y - n.y) * n.ny) / PX_M; if (was !== undefined && dt > 0) c.latV = (c.latV || 0) * 0.8 + clamp((c.lat - was) / dt, -8, 8) * 0.2; }
      for (const c of cars) if ((!c.isPlayer || chiefOn) && !c.pit) { if (racePhase === 'standing_hold') { c.speed = c.u = 0; c.vx = c.vy = 0; continue; } driveAI(c, dt); }
    }
    function driveAI(c, dt) {
      const C = roadCar(), N = spline.length, i = c.splineIdx, R = ROADLINE; if (c.skill === undefined) { c.skill = clamp(0.958 + ((c.aiSkill || 1) - 1) * 2.6, 0.93, 0.985); c.dev = c.lat - R.e[i]; c.nerve = 0.85 + Math.random() * 0.3; c.passT = 0; c.errT = 8 + Math.random() * 40; c.err = 0; }
      const pace = racePhase !== 'racing', room = R.merge[(i + 2) % N];
      let lo = -room, hi = room, cap = 99, mates = 99, goal = pace ? c.baseLane / PX_M : R.e[(i + 3) % N] + c.err, block = null, blockGap = 99, push = 0;
      // a hairpin ahead: the field folds up into a line there, so watch every lane, look further and leave more space
      let slowest = 99, slowAt = 0, crowd = 0; for (let k = 2; k < 58; k += 3) { const q = R.v[(i + k) % N]; if (q < slowest) { slowest = q; slowAt = k; } } const tight = !pace && slowest < 13, wide = tight ? 3.1 : PASS.wide + 0.25, look = tight ? 125 : PASS.look;
      for (const o of cars) {
        if (o === c || o.isPlayer && pitState !== 'track' || o.pit) continue; const dx = o.x - c.x, dy = o.y - c.y; if (dx * dx + dy * dy > ((look + 15) * PX_M) ** 2) continue;
        const ds = gapAhead(c, o); if (ds < -11 || ds > look) continue;
        const you = o.isPlayer, oe = o.lat + clamp((o.latV || 0) * (you ? 0.45 : 0.25), -1.6, 1.6), de = oe - c.lat, nose = ds - PASS.len, gain = c.u - o.u;
        // beside me, or about to be: that strip of road is taken
        const wing = PASS.len + 0.5 + Math.max(0, (ds > 0 ? gain : -gain) * 0.45);
        if (Math.abs(ds) < PASS.len || Math.abs(ds) < wing && Math.abs(de) > 1.5) { const need = you ? PASS.roomYou : PASS.room; mates = Math.min(mates, o.u); if (o.lat < c.lat) lo = Math.max(lo, oe + need); else hi = Math.min(hi, oe - need); }
        if (tight && ds > 0) crowd++;
        if (tight && nose > 0) cap = Math.min(cap, Math.sqrt(o.u * o.u + 12 * nose) + 1.5);   // nobody dives into a queue, whatever lane it is in
        if (ds > 0 && nose < blockGap && Math.abs(de) < (nose < (tight ? 0 : 3) ? 1.85 : wide)) { block = o; blockGap = nose; }
      }
      const corner = Math.abs(R.K[(i + 5) % N]) > 1 / 130;
      if (block && !pace) { // somebody is in the way: is there a way past?
        const o = block, ou = Math.max(0, o.u + Math.min(0, o.axf) * 0.35), gain = c.u - o.u, you = o.isPlayer, need = you ? PASS.roomYou : PASS.room, inside = nextCorner(i, 170), stuck = o.u < c.u * 0.7;
        c.passT -= dt;
        if (c.passT <= 0 || c.passOn !== o) { // pick a side: the inside of the next corner if it is open, else whichever has more road
          let best = 0, score = -1e9;
          for (const sd of [-1, 1]) { const at = o.lat + sd * need; if (Math.abs(at) > room + 0.25) continue; let q = 2 - Math.abs(at - c.lat) * 0.5 - Math.abs(at - R.e[(i + 8) % N]) * 0.25 + (sd === inside ? 1.6 : 0);
            for (const p of cars) if (p !== c && p !== o && Math.abs(p.lat - at) < 1.9) { const d = gapAhead(c, p); if (d > -7 && d < blockGap + 12) q -= 4; } if (q > score) { score = q; best = sd; } }
          c.passSide = score > -1.5 ? best : 0; c.passOn = o; c.passT = 1.1 + Math.random() * 0.8;
        }
        const go = stuck || blockGap < 4 + Math.max(0, gain) * 2.2 + 5 * c.nerve;
        if (c.passSide && go && (!corner || stuck || blockGap < 1.5) && (!tight || stuck)) { goal = o.lat + (o.latV || 0) * 0.3 + c.passSide * need; push = 1; }
        // until there is room beside it, never arrive faster than can be braked away
        const beside = Math.abs(o.lat - c.lat) > (you ? 2.05 : 1.95) && (!tight || o.u < 2.5 && c.u < 9), slowing = R.v[(i + Math.round(c.u * 1.3 / NODE)) % N] < c.u * 0.88, keep = (you ? 0.9 : 0.5) + (slowing ? (tight ? 0.20 : c.lap === 1 ? 0.16 : 0.10) : corner ? 0.05 : 0.025) * c.u; if (!beside) cap = Math.min(cap, Math.sqrt(Math.max(0, ou * ou + 2 * (corner ? 3.5 : 5.5) * Math.max(0, blockGap - keep)))); if (!beside && blockGap < keep) cap = Math.min(cap, ou - Math.min(blockGap < 1 ? 5 : 2.5, (keep - blockGap) * 1.2));   // ease off to open the gap; stamping on the brakes would only start a pile-up behind
      } else { c.passOn = null; c.passT = 0; }
      if (lo > hi) { const m = (lo + hi) / 2; lo = hi = clamp(m, -room, room); cap = Math.min(cap, Math.max(5, c.u - 0.6, mates - 3)); }     // squeezed from both sides: back out of it
      goal = clamp(clamp(goal, lo, hi), -room - 0.2, room + 0.2);
      // mistakes: now and then a driver runs a little wide or brakes a touch late
      c.errT -= dt; if (c.errT <= 0) { c.err = c.err ? 0 : (Math.random() - 0.5) * 2.2; c.errT = c.err ? 2.5 : 12 + Math.random() * 45; }
      const slew = (goal === lo || goal === hi || push ? 4.2 : 2.6) * dt, wantDev = goal - R.e[(i + 3) % N]; c.dev += clamp(wantDev - c.dev, -slew, slew);
      // aim at the road ahead
      const Ld = clamp(4.5 + c.u * 0.30, 5, 20), j = (i + Math.round(Ld / NODE)) % N, f = spline[j], at = clamp((pace ? 0 : R.e[j]) + (pace ? c.baseLane / PX_M : c.dev), -R.room[j] - 0.2, R.room[j] + 0.2), gx = f.x / PX_M + f.nx * at - c.x / PX_M, gy = f.y / PX_M + f.ny * at - c.y / PX_M;
      const way = c.heading + Math.atan2(c.vLat, Math.max(3, c.u)), eta = angleDiff(Math.atan2(gx, -gy), way), d = Math.hypot(gx, gy), here = spline[i], bank = Math.sin(here.bankDeg * Math.PI / 180) * GR;
      const bite = clamp((2 * c.u * c.u * Math.sin(clamp(eta, -1.5, 1.5)) / Math.max(4, d) + bank * Math.min(1, c.u / 12)) / (GR * C.mu * wornGrip(c.wearF) * (1 + Math.tan(here.bankDeg * Math.PI / 180) * 0.8)) + (c.u < 8 ? eta * 1.2 : 0), -1.15, 1.15);
      // speed
      let v = pace ? PACE_SPEED / PX_M : Math.min(paceAt((i + 1 + Math.round(c.u * 0.06 / NODE)) % N, c.lat) * c.skill, paceAt((i + 1) % N, c.lat)) * Math.sqrt(wornGrip(c.tires)) * (1 - 0.16 * c.damage / 100) * (c.err ? 1.008 : 1);
      if (crowd) v = Math.min(v, Math.sqrt(slowest * slowest * 1.2 + 2 * 8 * Math.max(0, slowAt * NODE - 4 - Math.min(48, crowd * 3.6))));   // in traffic, brake early and gently, for the end of the queue and not for the corner
      if (c.grass) v = Math.min(v, 20); if (Math.abs(eta) > 0.6) v = Math.min(v, 11); v = Math.min(v, Math.max(0, cap), chiefCap(c));
      let want = clamp((v - c.u) * (v > c.u ? 1.6 : 0.8), -1, 1); if (pace) want = clamp((v - c.u) * 0.4, -0.5, 0.5); const wild = Math.max(0, Math.abs(c.slipR) - 0.16); if (want > 0) want *= 1 - Math.min(0.9, wild * 6); else want *= brakeEase(c);
      c.pedal += clamp(want - c.pedal, -dt * 8, dt * 6);
      const ox = c.x, oy = c.y; stepCar(c, bite, c.pedal, dt, C.help.high); roadMarks(c, ox, oy, dt);
      // stuck in a wall or facing the wrong way for a while: the marshals set the car back on the road, behind the traffic
      c.offT = racePhase === 'racing' && raceElapsed > 5 && c.u < 2.5 ? c.offT + dt : Math.max(0, c.offT - dt * 2); if (c.offT > 4.5) roadRescue(c);
    }
    function roadRescue(c) {
      const n = spline[c.splineIdx]; if (cars.some((o) => o !== c && Math.hypot(o.x - n.x, o.y - n.y) < 12 * PX_M)) return;
      const e = ROADLINE.e[c.splineIdx]; c.x = n.x + n.nx * e * PX_M; c.y = n.y + n.ny * e * PX_M; c.heading = n.heading; c.u = 8; c.speed = c.sentSpeed = 8 * PX_M; c.vLat = c.yaw = 0; c.dev = 0; c.offT = 0; c.safeX = undefined; c.ovalIdx = undefined;
    }

    // =========================================================================
    // CONTACT: cars keep their weight and speed, so a nudge moves you and a hit turns you around
    // =========================================================================
    /** Damage from a hit. A small bump costs nothing, a solid knock a few percent, a crash a lot */
    function roadHit(c, ms, wall) {
      const C = roadCar(); if (racePhase !== 'racing' || raceElapsed < 2 || c.hitT > 0) return; const q = ms * (wall ? C.wallMore : 1); if (q <= C.scuff) return;
      let d = Math.min(q - C.scuff, C.break - C.scuff) * C.scuffPer; if (q > C.break) d += (q - C.break) * C.breakPer; c.hitT = 0.7; c.damage = Math.min(c.isPlayer ? 100 : 70, c.damage + d); if (!c.pull || d > 10) c.pull = Math.random() < 0.5 ? -1 : 1;
      if (!c.isPlayer) return; sfx.playCrash(clamp(d / 40, 0.12, 1)); C3.shake = clamp(d / 12, 0.35, 1); spawnSparks(c.x, c.y, 8 + Math.min(20, d)); if (d > 8) spawnSmoke(c.x, c.y, c.vx, c.vy, 5);
      if (d > 32 && !c.flat && Math.random() < 0.4) { popTire(); return; }
      crewSay(c.damage >= 100 ? 'CAR IS WRECKED' : c.damage > 60 ? 'HEAVY DAMAGE, PIT NOW' : c.damage > 25 ? 'DAMAGE, PIT FOR REPAIRS' : d < 4 ? 'JUST A SCRATCH' : 'LIGHT DAMAGE, KEEP GOING', 3);
    }
    /** Shove at a point on the car: P newton-seconds along (nx, ny), rx, ry from the middle of the car in metres */
    function shove(c, nx, ny, P, rx, ry) {
      const C = roadCar(), s = Math.sin(c.heading), k = Math.cos(c.heading); c.u += (nx * s - ny * k) * P / C.mass; c.vLat += (nx * k + ny * s) * P / C.mass; c.yaw = clamp(c.yaw + (rx * ny - ry * nx) * P / (C.inertia * 1.5), -4, 4); syncCar(c);
    }
    function syncCar(c) { const s = Math.sin(c.heading), k = Math.cos(c.heading); c.speed = c.sentSpeed = Math.max(0, c.u) * PX_M; c.vx = (s * c.u + k * c.vLat) * PX_M; c.vy = (-k * c.u + s * c.vLat) * PX_M; }
    const pointV = (c, rx, ry) => [c.vx / PX_M - c.yaw * ry, c.vy / PX_M + c.yaw * rx];
    function roadContacts() {
      const C = roadCar(), HL = OBB_HALF_L, HW = OBB_HALF_W, reach = (2 * Math.hypot(HL, HW)) ** 2;
      const corners = (c) => { const s = Math.sin(c.heading), k = Math.cos(c.heading); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, r]) => [c.x + s * HL * f + k * HW * r, c.y - k * HL * f + s * HW * r]); };
      const inside = (c, p) => { const s = Math.sin(c.heading), k = Math.cos(c.heading), dx = p[0] - c.x, dy = p[1] - c.y; return Math.abs(dx * s - dy * k) <= HL + 1 && Math.abs(dx * k + dy * s) <= HW + 1; };
      for (let it = 0; it < 3; it++) for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i], b = cars[j], dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy > reach || (a.isPlayer || b.isPlayer) && pitState !== 'track' || a.pit || b.pit) continue;
        const hit = testOBB(a, b); if (!hit) continue; const p = hit.overlap * 0.505; a.x -= hit.nx * p; a.y -= hit.ny * p; b.x += hit.nx * p; b.y += hit.ny * p;
        if (it || racePhase === 'standing_hold') continue; readyCar(a); readyCar(b);
        const at = [...corners(a).filter((q) => inside(b, q)), ...corners(b).filter((q) => inside(a, q))], m = at.length ? [at.reduce((s, q) => s + q[0], 0) / at.length, at.reduce((s, q) => s + q[1], 0) / at.length] : [(a.x + b.x) / 2, (a.y + b.y) / 2];
        const ra = [(m[0] - a.x) / PX_M, (m[1] - a.y) / PX_M], rb = [(m[0] - b.x) / PX_M, (m[1] - b.y) / PX_M], va = pointV(a, ...ra), vb = pointV(b, ...rb), rel = (va[0] - vb[0]) * hit.nx + (va[1] - vb[1]) * hit.ny;
        if (rel <= 0) continue; const ca = ra[0] * hit.ny - ra[1] * hit.nx, cb = rb[0] * hit.ny - rb[1] * hit.nx, I = C.inertia * 1.5, P = (1 + C.bounce) * rel / (2 / C.mass + ca * ca / I + cb * cb / I), tx = -hit.ny, ty = hit.nx, side = (va[0] - vb[0]) * tx + (va[1] - vb[1]) * ty, Q = clamp(side * C.mass * 0.25, -P * C.rub, P * C.rub);
        shove(a, -hit.nx, -hit.ny, P, ...ra); shove(b, hit.nx, hit.ny, P, ...rb); shove(a, -tx, -ty, Q, ...ra); shove(b, tx, ty, Q, ...rb);
        roadHit(a, rel, false); roadHit(b, rel, false); a.rubT = b.rubT = 0.3;
        if (a.isPlayer || b.isPlayer) { if (rel > 0.8) { sfx.playBump(clamp(rel / 9, 0.12, 1), false); C3.shake = Math.max(C3.shake || 0, clamp(rel * 0.07, 0, 0.6)); } if (rel > 2) spawnSparks(...m, 4); } else if (rel > 3) spawnSparks(...m, 3);
      }
      for (const c of cars) roadWalls(c);
    }
    /** Hit something that does not move. n points away from the wall */
    function wallHit(c, nx, ny, rx, ry) {
      const C = roadCar(), v = pointV(c, rx, ry), into = -(v[0] * nx + v[1] * ny); if (into <= 0) return; const arm = rx * ny - ry * nx, P = (1 + C.bounce) * into / (1 / C.mass + arm * arm / (C.inertia * 1.5)), tx = -ny, ty = nx, along = v[0] * tx + v[1] * ty;
      shove(c, nx, ny, P, rx, ry); shove(c, -tx, -ty, clamp(along * C.mass * 0.3, -P * C.rub, P * C.rub), rx, ry); roadHit(c, into, true);
      if (into > 1.2) { spawnSparks(c.x + rx * PX_M, c.y + ry * PX_M, c.isPlayer ? 5 : 2); if (c.isPlayer) { sfx.playBump(clamp(into / 8, 0.15, 1), false); C3.shake = Math.max(C3.shake || 0, clamp(into * 0.08, 0, 0.8)); } }
    }
    function roadWalls(c) {
      if (c.isPlayer && pitState !== 'track') return; readyCar(c); const HL = OBB_HALF_L, HW = OBB_HALF_W, s = Math.sin(c.heading), k = Math.cos(c.heading);
      // the outer wall stands at a measured distance all the way round
      c.ovalIdx = nearestIndexOn(ovalSpline, c.x, c.y, c.ovalIdx === undefined ? -1 : c.ovalIdx); const o = ovalSpline[c.ovalIdx], lat = (c.x - o.x) * o.nx + (c.y - o.y) * o.ny;
      const on = s * o.nx - k * o.ny, rn = k * o.nx + s * o.ny, half = Math.abs(on) * HL + Math.abs(rn) * HW, pen = lat + half - o.hw + 2;
      if (pen > 0) { c.x -= o.nx * pen; c.y -= o.ny * pen; const f = Math.sign(on) * Math.min(1, Math.abs(on) * 6) * HL / PX_M, r = Math.sign(rn) * HW / PX_M; wallHit(c, -o.nx, -o.ny, s * f + k * r, -k * f + s * r); }
      if (!surfMask) return;
      // infield walls, tyre barriers, buildings and the lake: look at the four corners
      if (lat > -o.hw - 60 && lat < o.hw + 60) { c.safeX = c.x; c.safeY = c.y; return; }
      for (const [f, r] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0]]) {
        const ox = s * HL * f + k * HW * r, oy = -k * HL * f + s * HW * r, X = c.x + ox, Y = c.y + oy; if (surfaceAt(X, Y) !== 0) continue;
        let nx = 0, ny = 0; for (let a = 0; a < 12; a++) { const q = a / 12 * 6.2832, d = 1.6 * PX_M; if (surfaceAt(X + Math.cos(q) * d, Y + Math.sin(q) * d) !== 0) { nx += Math.cos(q); ny += Math.sin(q); } }
        let L = Math.hypot(nx, ny); if (L < 0.3) { nx = -ox; ny = -oy; L = Math.hypot(nx, ny) || 1; } nx /= L; ny /= L;
        let out = 0; while (out < 60 && surfaceAt(X + nx * out, Y + ny * out) === 0) out += 3; c.x += nx * out; c.y += ny * out; wallHit(c, nx, ny, ox / PX_M, oy / PX_M);
      }
      if (surfaceAt(c.x, c.y) === 0 && c.safeX !== undefined) { c.x = c.safeX; c.y = c.safeY; c.u *= 0.3; c.vLat = 0; syncCar(c); c.stuckT = (c.stuckT || 0) + 1; if (c.stuckT > 60) { if (c.isPlayer) resetPlayerToTrack(); else c.offT = 9; c.stuckT = 0; } } else { c.safeX = c.x; c.safeY = c.y; c.stuckT = 0; }
    }

    /** Badge in the corner of the screen: which end of the car is sliding */
    function roadBadge() {
      const b = player.balance || 0, t = player.grass ? 'OFF TRACK' : b > 0.5 ? 'OVERSTEER' : b < -0.5 ? 'UNDERSTEER' : player.towStrength > 0.2 ? 'SLIPSTREAM' : player.useF > 0.93 || player.useR > 0.93 ? 'AT THE LIMIT' : 'GRIP';
      if (aeroBadge.textContent !== t) aeroBadge.textContent = t; const k = t === 'OVERSTEER' || t === 'OFF TRACK' ? 'bumpdraft' : t === 'UNDERSTEER' ? 'slingshot' : t === 'SLIPSTREAM' ? 'draft' : ''; if (aeroBadge.className !== k) aeroBadge.className = k;
    }

    /** Gear and engine speed for the sequential box (mph in) */
    function roadGear(mph) {
      const cuts = getActiveSeries().gears, red = getActiveSeries().redline; let g = 1; while (mph > cuts[g]) g++;
      const top = g === cuts.length - 1 ? (getActiveSeries().topGearMph || 136) : cuts[g]; return { gear: g, rpm: clamp(red * mph / top, 1100, red) };
    }
