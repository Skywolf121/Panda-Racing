    // =========================================================================
    // THE PIT CHIEF JOB: a computer driver races your car, you call the stops and tell the crew what to do.
    // Everything here is switched off while job === 'driver', so driving the car yourself is not affected.
    //   chiefCommand(...)  every order the chief can give (the booth's buttons use nothing else)
    //   chiefView()        everything the chief can see about the car
    // Those two are the only links between the booth and the race, so the booth can later run on another computer.
    // =========================================================================
    const CORNERS = ['LF', 'RF', 'LR', 'RR'];
    const CHIEF = {
      oval: { fuel: 18, tire: 9.0, corner: [0.84, 1.24, 0.80, 1.12], stop: 2, lead: 100, merge: 170, apron: 2.2, topSpeed: 72 },
      road: { fuel: 22, tire: 7.5, corner: [1, 1, 1, 1], stop: 1, lead: 46, merge: 26, apron: 0, topSpeed: 40 },
      // fuel, tire: % used per lap. corner: share of the wear on LF RF LR RR. stop: stretches the crew's times.
      // lead: nodes (3 m) before pit road where a driver peels off. merge: nodes after pit road before joining the race again
      draftSaves: 0.22,        // share of the fuel saved in a strong draft
      worn: [0.018, 0.055, 32],// share of speed lost from new to old, then more once a tire is under 32%
      laps: { oval: [10, 20, 30], road: [6, 10, 15] }, startLaps: { oval: 10, road: 6 },
      in: 27, out: 25,         // metres of curve into and out of the stall
      brake: 13, stopBrake: 7, launch: 6.5,
      towTime: 12,
    };
    let job = 'driver', chiefOn = false;
    const chief = { box: false, order: null, serving: null, radio: [], clock: 0, speed: 1, warned: {}, late: false };
    const newOrder = () => ({ tires: { LF: true, RF: true, LR: true, RR: true }, fuel: 'full', fix: true });
    chief.order = newOrder();
    const chiefNumbers = () => (roadRacing() ? CHIEF.road : CHIEF.oval);
    const smooth01 = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

    // ---- The choice in race setup ----
    const driverLaps = {};
    function setJob(to) {
      if (to === job) return; const kind = getActiveSeries().road ? 'road' : 'oval', btns = [...document.querySelectorAll('#lap-choices .choice-btn')], set = to === 'chief' ? CHIEF.laps[kind] : SETUP[kind].lapSet;
      const was = raceLaps; raceLaps = to === 'chief' ? chief['laps_' + kind] || CHIEF.startLaps[kind] : driverLaps[kind] || SETUP[kind].laps; if (to === 'chief') driverLaps[kind] = was; else chief['laps_' + kind] = was;
      job = to; btns.forEach((b, i) => { b.dataset.laps = b.textContent = set[i]; b.classList.toggle('selected', set[i] === raceLaps); });
      document.querySelectorAll('#job-choices .choice-btn').forEach((b) => b.classList.toggle('selected', b.dataset.job === to));
      document.getElementById('cam-block').style.display = to === 'chief' ? 'none' : ''; document.getElementById('start-btn').textContent = to === 'chief' ? 'GO TO THE BOOTH' : 'START RACE';
    }
    document.querySelectorAll('#job-choices .choice-btn').forEach((b) => b.addEventListener('click', () => setJob(b.dataset.job)));

    /** Called at the end of startRace() */
    function startChief() {
      if (job !== 'chief') return;
      Object.assign(chief, { box: false, order: newOrder(), serving: null, radio: [], clock: 0, warned: {}, late: false, slow: [], pass: [], route: null });
      const spots = []; for (let s = 0; s < PIT.stalls; s++) { const x = PIT.boxX0 + (s + 0.5) * PIT.boxLen; if (Math.abs(x - TRACKS[selectedTrack].pitStallX / PX_M) > PIT.boxLen * 0.8) spots.push(x); }
      cars.forEach((c, i) => {
        const r = Math.random(); Object.assign(c, { t4: [100, 100, 100, 100], pit: null, stops: 0, lastStop: 0, burn: c.isPlayer ? 1 : 0.94 + r * 0.12, nerveFuel: 1.1 + Math.random() ** 2 * 1.9, lapAt: 0, lastLap: 0, bestLap: 0, seenLap: 1, chiefDamage: 0, askedLap: 0, stint: 0, touchAt: -9, usedLap: 0, fuelAt: undefined, hitT: 0 });
        if (c.isPlayer) { c.baseLane = c.aiLaneOffset = i % 2 ? 42 : -42; c.aiSkill = 1.0045; c.stallX = TRACKS[selectedTrack].pitStallX / PX_M; } else c.stallX = spots[(i * 7 + 3) % spots.length];
      });
      // two cars may not share a stall
      const used = new Set(); for (const c of cars) if (!c.isPlayer) { let k = spots.indexOf(c.stallX); while (used.has(k)) k = (k + 1) % spots.length; used.add(k); c.stallX = spots[k]; }
      chief.route = pitRoute(); say('chief', `Radio check. ${raceLaps} laps today, and I have the whole car on my screens.`); say('driver', 'Loud and clear. Tell me when you want me in.'); boothStart();
    }

    // ---- Radio ----
    function say(who, text, alarm = false) { chief.radio.push({ who, text, lap: player ? Math.min(player.lap, raceLaps) : 1, alarm, n: (chief.radioN = (chief.radioN || 0) + 1) }); if (chief.radio.length > 40) chief.radio.shift(); if (who === 'driver') sfx.playBeep(false); }
    function once(key, who, text, alarm) { if (chief.warned[key]) return; chief.warned[key] = true; say(who, text, alarm); }

    // ---- Orders ----
    const tireCount = (o) => CORNERS.filter((k) => o.tires[k]).length;
    function tireWords(o) {
      const t = CORNERS.filter((k) => o.tires[k]).join(' '); return { '': 'no tires', 'LF RF LR RR': 'four tires', 'LF LR': 'left side tires', 'RF RR': 'right side tires', 'LF RF': 'front tires', 'LR RR': 'rear tires' }[t] || t.replace(/ /g, ', ') + (tireCount(o) > 1 ? ' tires' : ' tire');
    }
    const fuelWords = (o) => ({ none: 'no fuel', half: 'half a tank', full: 'fill it up' }[o.fuel]);
    const orderWords = (o) => `${tireWords(o)}, ${fuelWords(o)}${o.fix && player.damage >= 1 ? ', fix the damage' : ''}`;
    function chiefCommand(cmd, value) {
      const o = chief.order;
      if (cmd === 'box') {
        if (player.pit) return; chief.box = !!value; chief.late = false;
        if (chief.box) { say('chief', `Box this lap: ${orderWords(o)}.`); say('driver', toPitEntry(player) < 4 ? 'Copy, but I am already past pit entry. I will be in next time by.' : 'Copy that, boxing this lap.'); }
        else { say('chief', 'Stay out, stay out.'); say('driver', 'Staying out.'); }
      }
      if (cmd === 'tire') o.tires[value] = !o.tires[value];
      if (cmd === 'tires') for (const k of CORNERS) o.tires[k] = value === 'all' || value === 'left' && k[0] === 'L' || value === 'right' && k[0] === 'R';
      if (cmd === 'fuel') o.fuel = value;
      if (cmd === 'fix') o.fix = !!value;
      if (cmd === 'speed') chief.speed = value;
    }
    /** The crew's timetable for an order, in seconds. The right side is done first, then the left, while the fuel goes in */
    function crewPlan(o, c) {
      const T = getActiveSeries().pitTimes, k = chiefNumbers().stop, need = (100 - c.fuel) / 100, add = o.fuel === 'full' ? need : o.fuel === 'half' ? Math.min(0.5, need) : 0;
      const R = CORNERS.filter((q) => q[0] === 'R' && o.tires[q]).length, L = CORNERS.filter((q) => q[0] === 'L' && o.tires[q]).length, side = (n) => (n === 2 ? 1 : 0.72);
      const one = T['2tires'] * k, both = T['4tires'] * k; let r = null, l = null, end = 0;
      if (R && L) { const a = both * 0.5 * side(R), b = both * 0.5 * side(L); r = [0, a]; l = [a, a + b]; end = a + b; } else if (R) { r = [0, one * side(R)]; end = r[1]; } else if (L) { l = [0, one * 0.92 * side(L)]; end = l[1]; }
      const fuel = add > 0.005 ? T.fuel * k * (0.3 + 0.7 * add) : 0, body = Math.max(end, fuel), fix = o.fix ? c.damage * WEAR.repairPerPct * k : 0;
      return { r, l, fuel, add, fix, total: Math.max(1.2 * k, body) + fix };
    }

    // =========================================================================
    // PIT ROAD: every car, yours too, follows the painted lane. q = place along the race line in nodes, lat = metres right of it
    // =========================================================================
    function pitRoute() {
      const N = spline.length, C = chiefNumbers(), at = (i) => spline[((i % N) + N) % N];
      let near = 0, best = 1e9; const mx = (PIT.x0 + PIT.x1) / 2; for (let i = 0; i < N; i++) { const d = Math.hypot(at(i).x / PX_M - mx, at(i).y / PX_M - PIT.laneY); if (d < best) { best = d; near = i; } }
      const lane = (i) => { const s = at(i), l = (PIT.laneY - s.y / PX_M) / s.ny; return [l, s.x / PX_M + s.nx * l]; };
      let q0 = near, q1 = near; while (lane(q0 - 1)[1] > PIT.x0) q0--; while (lane(q1 + 1)[1] < PIT.x1) q1++;
      const edge = (i) => -(at(i).hw / PX_M) + (C.apron ? -C.apron : 2), a = q0 - C.lead, z = q1 + C.merge + 260, L = [], bIn = Math.min(42, C.lead - 4), bOut = roadRacing() ? 24 : 34;
      for (let i = a; i <= z; i++) L.push(i < q0 - bIn ? edge(i) : i < q0 ? edge(i) + (lane(q0)[0] - edge(i)) * smooth01((i - q0 + bIn) / bIn) : i <= q1 ? lane(i)[0] : edge(i) + (lane(q1)[0] - edge(i)) * (1 - smooth01((i - q1) / bOut)));
      for (let k = 0; k < 5; k++) for (let i = 1; i < L.length - 1; i++) if (i + a < q0 + 2 || i + a > q1 - 2) L[i] = (L[i - 1] + 2 * L[i] + L[i + 1]) / 4;
      // the race line may run at an angle to pit road, so a stall is found on the line of stalls and not on the lane
      const stallY = TRACKS[selectedTrack].pitLaneY / PX_M - 44 / PX_M, box = (i) => { const s = at(i), l = (stallY - s.y / PX_M) / s.ny; return [l, s.x / PX_M + s.nx * l]; };
      const nose = (x) => { let i = q0 - 20; while (box(i + 1)[1] < x) i++; const u = box(i)[1], v = box(i + 1)[1]; return i + (x - u) / (v - u); };
      const side = (q) => { const i = Math.floor(q), u = q - i, k = i - a; return lerp(box(i)[0], box(i + 1)[0], u) - lerp(L[k], L[k + 1], u); };
      return { N, a, q0, q1, z, L, at, nose, side, qm: q1 + C.merge, wrap: ((a % N) + N) % N, vp: PIT_SPEED / PX_M };
    }
    const lerp = (a, b, u) => a + (b - a) * u;
    function routePoint(R, q, off) {
      const i = Math.floor(q), u = q - i, p = R.at(i), n = R.at(i + 1), k = Math.max(0, Math.min(R.L.length - 2, i - R.a)), lat = lerp(R.L[k], R.L[k + 1], u) + off;
      return [lerp(p.x, n.x, u) / PX_M + lerp(p.nx, n.nx, u) * lat, lerp(p.y, n.y, u) / PX_M + lerp(p.ny, n.ny, u) * lat, lat];
    }
    /** Nodes until a car reaches the place where it has to turn in */
    function toPitEntry(c) { const R = chief.route; return (R.wrap - c.splineIdx + R.N) % R.N; }

    function startPit(c, order) {
      const R = chief.route, s = spline[c.splineIdx], lat = ((c.x - s.x) * s.nx + (c.y - s.y) * s.ny) / PX_M, q = R.a + (c.splineIdx - R.wrap + R.N) % R.N;
      c.pit = { phase: 'in', q, d0: lat - R.L[Math.max(0, q - R.a)], qa: q, stall: R.nose(c.stallX), side: R.side(R.nose(c.stallX)), m: 0, order, t: 0, lapIn: c.lap }; c.vLat = c.yaw = 0; c.slide = 0; c.cooling = 0;
      if (c.isPlayer) { endSpin(); once('in' + c.lap, 'driver', 'Coming in now.'); }
    }
    function stallOff(R, p, q) {
      const d = (p.stall - q) * 3; if (p.phase === 'in') return p.side * smooth01(1 - d / CHIEF.in); if (p.phase === 'serve') return p.side; return p.phase === 'out' ? p.side * (1 - smooth01(-d / CHIEF.out)) : 0;
    }
    /** Sideways place on the route. d0 is where the car was when it turned in, m is how far it has moved back up onto the track */
    const pitOff = (R, p, q) => p.d0 * (1 - smooth01((q - p.qa) / (roadRacing() ? 26 : 46))) + stallOff(R, p, q) + p.m;

    function pitCar(c, dt) {
      const R = chief.route, p = c.pit, C = chiefNumbers(), v = c.speed / PX_M;
      if (p.phase === 'serve') { c.speed = 0; serveCar(c, dt); }
      else {
        const dq0 = (R.q0 - p.q) * 3; let want;
        if (p.q < R.q0) want = Math.min(Math.max(R.vp, v), Math.sqrt(R.vp ** 2 + 2 * CHIEF.brake * dq0), roadRacing() ? ROADLINE.v[((Math.floor(p.q) % R.N) + R.N) % R.N] : 99);
        else if (p.q <= R.q1) want = R.vp;
        else want = Math.min(C.topSpeed, roadRacing() ? ROADLINE.v[((Math.floor(p.q) % R.N) + R.N) % R.N] * 0.9 : R.at(Math.floor(p.q) + 6).vMax / PX_M * 0.86 || 99);
        if (c.fuel <= 0 || c.flat) want = Math.min(want, 22);
        const left = (p.stall - p.q) * 3; if (p.phase === 'in' && left < 70) want = Math.min(want, Math.max(1.4, Math.sqrt(2 * CHIEF.stopBrake * Math.max(0, left - 0.3))));
        const off = pitOff(R, p, p.q);
        for (const o of cars) if (o !== c && o.pit && o.pit.phase !== 'serve') { const gap = (o.pit.q - p.q) * 3; if ((gap > 0 || gap === 0 && o.stallX > c.stallX) && gap < 32 && (p.q < R.q0 + 8 || Math.abs(pitOff(R, o.pit, o.pit.q) - off) < (o.pit.phase === 'out' ? 7 : 2.4))) want = Math.min(want, Math.max(0, o.speed / PX_M + (gap - 7.5) * 1.2)); }
        const nv = v < want ? Math.min(want, v + Math.min(p.q > R.q1 ? pullAccel(c.speed) : CHIEF.launch, 9) * dt) : Math.max(want, v - CHIEF.brake * 1.5 * dt); c.speed = nv * PX_M;
        const A = routePoint(R, p.q, off), B = routePoint(R, p.q + 0.5, pitOff(R, p, p.q + 0.5)); p.q += nv * dt * 0.5 / Math.max(0.2, Math.hypot(B[0] - A[0], B[1] - A[1]));
        if (p.phase === 'in' && p.stall - p.q < 0.12) { p.q = p.stall; p.phase = 'serve'; startServe(c); }
        if (p.phase === 'out' && (p.q - p.stall) * 3 > CHIEF.out) p.phase = 'lane';
        if (p.phase === 'lane' && p.q > R.qm) mergeCar(c, dt);
        if (!c.pit) return;
      }
      const off = pitOff(R, p, p.q), A = routePoint(R, p.q, off), B = routePoint(R, p.q + 0.4, pitOff(R, p, p.q + 0.4)), h = Math.atan2(B[0] - A[0], -(B[1] - A[1]));
      c.x = A[0] * PX_M; c.y = A[1] * PX_M; c.lat = roadRacing() ? A[2] : A[2] * PX_M; c.heading = p.phase === 'serve' ? Math.PI / 2 : c.heading + angleDiff(h, c.heading) * Math.min(1, dt * 14);
      c.vx = Math.sin(c.heading) * c.speed; c.vy = -Math.cos(c.heading) * c.speed; c.slipAngle = 0;
      if (p.phase === 'out' && v > 0.5 && v < 11 && Math.random() < 0.35) spawnSmoke(c.x - Math.sin(c.heading) * 34, c.y + Math.cos(c.heading) * 34, 0, 0, 1);
    }
    /** Back onto the track: wait on the inside until there is a gap, then ease over */
    function mergeCar(c, dt) {
      const R = chief.route, p = c.pit, C = chiefNumbers(), goal = C.apron ? C.apron + 2 : 0; let clear = true;
      if (goal && p.m === 0) for (const o of cars) { if (o === c || o.pit) continue; const d = gapNodes(c, o) * 3, l = sideOf(o), e = -(spline[o.splineIdx].hw / PX_M); if (d < 12 && d > -14 - Math.max(0, o.speed - c.speed) / PX_M * 1.6 && l < e + 5.5) { clear = false; break; } }
      if (clear || p.m > 0 || p.q > R.z - 40) p.m = Math.min(goal, p.m + dt * 3.2);
      if (p.m < goal) return;
      const lat = routePoint(R, p.q, p.m)[2]; c.pit = null; c.aiLaneOffset = lat * PX_M; c.lat = roadRacing() ? lat : lat * PX_M; c.vLat = c.yaw = 0; c.sentSpeed = undefined; c.recoverTimer = 0; c.passT = 0; c.offT = 0; c.safeX = undefined; c.ovalIdx = undefined;
      if (ROADLINE && roadRacing()) c.dev = lat - ROADLINE.e[c.splineIdx];
      if (c.isPlayer) { pitState = 'track'; say('driver', `Back on the track${raceLaps - c.lap > 0 ? `, ${raceLaps - c.lap + 1} laps to run` : ', last lap'}.`); }
    }
    function gapNodes(c, o) { const N = spline.length; let d = (o.splineIdx - c.splineIdx + N) % N; return d > N / 2 ? d - N : d; }

    function startServe(c) {
      const p = c.pit; if (c.isPlayer) { p.order = JSON.parse(JSON.stringify(chief.order)); chief.box = false; }
      if (c.flat && !p.order.tires[c.flat]) { p.order.tires[c.flat] = true; if (c.isPlayer) say('crew', `Changing the flat ${CORNER_NAME[c.flat]} too.`); }
      p.plan = crewPlan(p.order, c); p.plan.total += p.tow || 0; p.t = 0; p.fuel0 = c.fuel; p.damage0 = c.damage; p.done = {}; p.guns = {};
      if (c.isPlayer) { chief.serving = p; pitDuration = p.plan.total; say('crew', `${orderWords(p.order)}. Going to work.`.replace(/^./, (q) => q.toUpperCase())); }
    }
    const CORNER_NAME = { LF: 'left front', RF: 'right front', LR: 'left rear', RR: 'right rear' };
    function newTire(c, k) { c.t4[CORNERS.indexOf(k)] = 100; if (c.flat === k) c.flat = null; tiresToCar(c); }
    function serveCar(c, dt) {
      const p = c.pit, P = p.plan; p.t += dt;
      for (const [seg, s] of [[P.r, 'R'], [P.l, 'L']]) if (seg) for (const [k, at] of [['F', 0.45], ['R', 0.72]]) if (p.order.tires[s + k]) {
        const when = seg[0] + (seg[1] - seg[0]) * at; if (p.t >= when && !p.done[s + k]) { p.done[s + k] = 1; newTire(c, s + k); if (c.isPlayer || C3.ready) spawnSparks(c.x + (k === 'F' ? 26 : -26), c.y + (s === 'R' ? 28 : -28), 4); if (c.isPlayer) sfx.playWheelGun(); }
      }
      if (P.fuel) c.fuel = Math.min(100, p.fuel0 + P.add * 100 * Math.max(0, Math.min(1, (p.t - P.fuel * 0.15) / (P.fuel * 0.85))));
      if (P.fix) { const body = P.total - P.fix - (p.tow || 0); c.damage = p.damage0 * (1 - Math.max(0, Math.min(1, (p.t - body) / P.fix))); }
      if (c.isPlayer) { pitTimer = p.t; }
      if (p.t < P.total) return;
      // do not pull out in front of somebody driving by
      const R = chief.route; if (p.t < P.total + 5 && cars.some((o) => o !== c && o.pit && o.pit.phase !== 'serve' && (p.stall - o.pit.q) * 3 > -9 && (p.stall - o.pit.q) * 3 < (o.pit.phase === 'in' && o.pit.stall < p.stall ? 0 : 44))) return;
      if (P.fuel) c.fuel = Math.min(100, p.fuel0 + P.add * 100); if (P.fix) { c.damage = 0; c.pull = 0; } c.water = WATER.base; c.slide = 0; p.phase = 'out'; c.stops++; c.lastStop = c.lap; c.stint = c.lap; c.stopTime = p.t;
      if (c.isPlayer) { chief.serving = null; chief.lastStop = { t: p.t, words: orderWords(p.order), lap: c.lap }; for (const k of ['fuel', 'low', 'tires', 'dry', 'flat', 'water', 'hurt']) chief.warned[k] = false; chief.askLow = 0; say('crew', `Go, go, go! ${p.t.toFixed(1)} second stop.${p.t > P.total + 1 ? ' Had to hold it for traffic.' : ''}`); }
    }
    /** How a car stands on the jack while it is being serviced: { lift 0..1, side 1 right / -1 left } */
    function jackOf(c) {
      const p = c.pit; if (!p || p.phase !== 'serve') return { lift: 0, side: 1 };
      for (const [seg, side] of [[p.plan.r, 1], [p.plan.l, -1]]) if (seg) { const u = (p.t - seg[0]) / (seg[1] - seg[0]); if (u > 0 && u < 1) return { lift: smooth01((u - 0.24) * 12) * smooth01((0.92 - u) * 14), side }; }
      return { lift: 0, side: 1 };
    }
    /** Where the crew stands around a car at time t: list of { x, y, a, c, t } in world pixels, like drawCrewMember() */
    function crewAround(c, out) {
      const p = c.pit; if (!p || !p.plan || p.phase !== 'serve') return; const P = p.plan, o = p.order, wall = -68, add = (keys, suit, tool) => {
        keys.sort((a, b) => a[0] - b[0]); const now = evalPath(p.t, keys), nx = evalPath(p.t + 0.08, keys), dx = nx.x - now.x, dy = nx.y - now.y;
        out.push({ x: c.x + now.x, y: c.y + now.y, a: Math.hypot(dx, dy) > 0.5 ? Math.atan2(dx, -dy) : now.y > 0 ? 0 : Math.PI, c: suit, t: tool });
      };
      // a walk around the nose or the tail: home, over the wall, along the car, and back
      const trip = (homeX, stops, end) => { const k = [[0, homeX, wall]]; let last = -1; for (const [a, b, x, y] of stops) { const d = b - a, sgn = homeX >= 0 ? 62 : -62; if (Math.sign(y) !== last) k.push([a + d * 0.12, sgn, y > 0 ? -8 : 8]); k.push([a + d * 0.24, x, y], [b - d * 0.03, x, y]); last = Math.sign(y); } if (last > 0) k.push([end + 0.5, homeX >= 0 ? 62 : -62, -8]); k.push([end + 1.1, homeX, wall]); return k; };
      const segs = [[P.r, 30, 'R'], [P.l, -30, 'L']].filter((s) => s[0]);
      if (segs.length) {
        const end = segs[segs.length - 1][0][1], who = (k) => segs.filter((s) => o.tires[s[2] + k]);
        for (const [k, x, home] of [['F', 26, 32], ['R', -26, -32]]) { const w = who(k); if (w.length) add(trip(home, w.map(([s, y]) => [s[0], s[1], x, y]), end), '#f97316', 'gun'); }
        add(trip(6, segs.map(([s, y]) => [s[0], s[1], 0, y * 1.07]), end), '#ef4444', 'jack'); add(trip(48, segs.map(([s, y]) => [s[0], s[1], 40, y * 1.33]), end), '#eab308', 'tire');
      }
      if (P.fuel) add([[0, -48, wall], [P.fuel * 0.15, -36, -30], [P.fuel, -36, -30], [P.fuel + 0.9, -48, wall]], '#0ea5e9', 'fuel');
      if (P.fix) { const a = P.total - P.fix - (p.tow || 0); add([[Math.max(0, a - 1), 20, wall], [a + 0.1, 54, -6], [a + P.fix - 0.2, 54, 6], [a + P.fix + 0.6, 20, wall]], '#f8fafc', 'gun'); }
    }

    // =========================================================================
    // WEAR AND FUEL, tire by tire, for every car in the race
    // =========================================================================
    /** The single tire numbers the rest of the game uses, worked out from the four corners */
    function tiresToCar(c) {
      const [a, b, d, e] = c.t4;
      if (roadRacing()) { c.wearF = (a + b) / 2; c.wearR = (d + e) / 2; c.tires = c.seenTires = Math.min(c.wearF, c.wearR); c.rawF = c.wearF; c.rawR = c.wearR; }
      else c.tires = Math.min(a, b, d, e) * 0.5 + (a + b + d + e) * 0.125;
    }
    function useCar(c, dt) {
      const C = chiefNumbers(), lap = spline.length * 3 * PX_M, part = c.speed * dt / lap, road = roadRacing();
      const tow = c.towStrength > 0.25 || c.pushingTimer > 0 ? 1 - CHIEF.draftSaves : 1; c.fuel = Math.max(0, c.fuel - C.fuel * c.burn * tow * part);
      const base = C.tire * part; let F = base, B = base, side = 0;
      if (road) { F += Math.max(0, (c.rawF === undefined ? 100 : c.rawF) - c.wearF); B += Math.max(0, (c.rawR === undefined ? 100 : c.rawR) - c.wearR); side = Math.max(-0.45, Math.min(0.45, (c.latG || 0) * -0.42)); }   // + = weight on the right tires
      const hurt = 1 + (c.damage || 0) / 100; [F * (1 - side), F * (1 + side), B * (1 - side), B * (1 + side)].forEach((w, i) => { c.t4[i] = Math.max(0, c.t4[i] - w * C.corner[i] * hurt); }); tiresToCar(c);
      const worst = c.t4.indexOf(Math.min(...c.t4));
      if (!c.flat && c.t4[worst] <= 0 && c.speed > 25 * PX_M && Math.random() < WEAR.popPerSec * 1.6 * dt) { if (c.isPlayer) { popTire(); c.flat = CORNERS[worst]; } else { c.flat = CORNERS[worst]; spawnSmoke(c.x, c.y, c.vx, c.vy, 8); } c.t4[worst] = 0; tiresToCar(c); }
    }
    /** Pace of an oval car with these tires, this fuel and this damage. 1 while you drive the car yourself */
    function chiefPace(c) {
      if (!chiefOn || racePhase !== 'racing') return 1; const W = CHIEF.worn; let k = 1 - W[0] * (1 - c.tires / 100) - W[1] * Math.max(0, (W[2] - Math.min(...c.t4)) / W[2]);
      if (c.flat) k = Math.min(k, 0.38); if (c.fuel <= 0) k = Math.min(k, 0.42); if (c.damage >= 100) k = Math.min(k, 0.1); return k;
    }
    /** Highest speed in m/s of a road car that is in trouble */
    function chiefCap(c) { return !chiefOn ? 99 : c.damage >= 100 ? 5 : c.fuel <= 0 ? 13 : c.flat ? 18 : 99; }

    /** Two computer cars run into each other on an oval. Rubbing is free, a real knock hurts both */
    function chiefHit(a, b, ms) {
      const fresh = !(chief.clock - a.touchAt < 0.6) || !(chief.clock - b.touchAt < 0.6); a.touchAt = b.touchAt = chief.clock;     // cars leaning on each other do not count as a hit
      if (racePhase !== 'racing' || raceElapsed < 4.5 || ms < 10 || !fresh) return;
      for (const c of [a, b]) { if (c.hitT > 0) continue; c.hitT = 4; c.damage = Math.min(100, (c.damage || 0) + Math.min(24, (ms - 9) * (0.5 + Math.random() * 1.1)) * getActiveSeries().durability.damageScale); }
    }
    /** The nearest slow car in this lane, or the player's car if there is none (ovalDriver checks the distance again) */
    function slowCarAhead(ai, lane) {
      let best = player, bd = 61; for (const o of chief.slow) { if (o === ai || o.pit) continue; const d = (o.splineIdx - ai.splineIdx + spline.length) % spline.length; if (d < bd && o.speed < ai.speed - 6 * PX_M && Math.abs(lane - o.lat) < 66) { bd = d; best = o; } } return best;
    }

    // ---- What the other teams do ----
    const lapsLeft = (c) => raceLaps - c.totalProgress / spline.length;
    const fuelLaps = (c) => c.fuel / Math.max(chiefNumbers().fuel * c.burn * (c.isPlayer ? 0.92 : 0.99), c.usedLap || chiefNumbers().fuel * c.burn);     // judged by the thirstiest recent lap, to be safe
    function rivalOrder(c) {
      const left = lapsLeft(c), can = fuelLaps(c), worst = Math.min(...c.t4), last = left <= 100 / chiefNumbers().fuel, late = left < 1.2;
      const must = c.flat || c.fuel <= 0 || can < Math.min(left + 0.06, 1.1) || !late && worst < 7 || !late && c.damage > 45, plan = can < left + 0.06 && !late && can < c.nerveFuel;
      if (!must && !plan) return null;
      const all = worst < 62 && left > 3 || worst < 35, two = !all && worst < 85 && left > 1.5, tires = { LF: all, RF: all || two, LR: all, RR: all || two };
      return { tires, fuel: last && left * chiefNumbers().fuel * 1.1 < c.fuel + 45 ? 'half' : 'full', fix: true };
    }
    /** Every car decides once a lap, at the pit entry */
    function pitCalls(c) {
      const R = chief.route, d = (c.splineIdx - R.wrap + R.N) % R.N; if (c.pit || d > 9 || c.askedLap === c.lap || c.spinTimer > 0 || c.lap === 1 && !c.halfway || c.isPlayer && c.damage >= 100) return;
      if (c.speed < 5 * PX_M) return; c.askedLap = c.lap;
      if (!c.isPlayer) { const o = rivalOrder(c); if (o) startPit(c, o); return; }
      if (chief.box) startPit(c, chief.order); else if (c.flat || c.fuel <= 0) { say('driver', c.flat ? 'I have to bring it in, this tire is gone.' : 'Out of gas, I am coming in.', true); startPit(c, chief.order); }
    }

    // ---- What your driver notices and says ----
    function driverTalk(dt) {
      const c = player, left = lapsLeft(c), can = fuelLaps(c), worst = Math.min(...c.t4), k = CORNERS[c.t4.indexOf(worst)];
      if (raceElapsed > 0.5) once('green', 'driver', 'Green flag, here we go!');
      if (c.lap === raceLaps && c.lap > 1) once('last', 'driver', 'Last lap!');
      if (c.pit) return;
      if (c.flat) once('flat', 'driver', `Tire down! ${CORNER_NAME[c.flat]} is gone!`.replace('! l', '! L').replace('! r', '! R'), true);
      if (c.fuel <= 0) once('dry', 'driver', 'It just shut off, I am out of gas!', true);
      else if (can < 1.25 && can < left && !chief.box) once('low', 'driver', 'Fuel light is on. I need to come in this lap.', true);
      else if (can < 2.1 && can < left && !chief.box) once('fuel', 'driver', 'Getting low on fuel. When do you want me in?');
      if (worst < 26 && !c.flat) once('tires', 'driver', roadRacing() ? 'I am sliding around out here, the tires are going away.' : `${k[0] === 'R' ? 'Right side' : 'Left side'} tires are about done, I am losing speed.`);
      if (c.water > WATER.warn) once('water', 'driver', 'Running hot. I am looking for clean air.');
      if (c.damage > c.chiefDamage + 6) say('driver', c.damage > 60 ? 'Hard hit! The car is hurt bad.' : c.damage > 25 ? 'We took a hit, it is not driving right.' : 'Got into somebody. How does it look?', true); c.chiefDamage = c.damage;
      if (c.damage >= 100) { chief.wreckT = (chief.wreckT || 0) + dt; once('hurt', 'driver', 'It will not drive. I need a tow.', true); if (chief.wreckT > 6) towIn(); } else chief.wreckT = 0;
    }
    /** The tow truck brings a wrecked car to its stall. The lap is lost */
    function towIn() {
      const c = player, R = chief.route; chief.wreckT = 0; endSpin(); startPit(c, chief.order); chief.order.fix = true; Object.assign(c.pit, { q: R.nose(c.stallX) - 5, qa: R.a - 99, d0: 0, tow: CHIEF.towTime }); c.speed = 6 * PX_M; c.halfway = false;
      c.splineIdx = ((Math.round(c.pit.q) % R.N) + R.N) % R.N; say('crew', 'The tow truck has it. We will put it back together.');
    }

    // =========================================================================
    // THE RACE, seen from the booth
    // =========================================================================
    function chiefStep(track, dt) {
      const road = roadRacing(); updateStartSequence(realDt); computePackAerodynamics(dt);
      if (resetDamagePending) { resetDamagePending = false; resetDamage(); resetDriving(); }
      if (racePhase === 'racing' && !road) updateFieldWater(dt);
      tickContact(dt); if (hitCooldown > 0) hitCooldown -= dt; if (crewMsgT > 0) crewMsgT -= dt;
      if (racePhase === 'racing') { chief.clock += dt; for (const c of cars) pitCalls(c); }
      if (!road) {
        chief.slow = []; let fast = 0; for (const c of cars) { if (c.hitT > 0) c.hitT -= dt; if (!c.pit) { const n = spline[c.splineIdx]; c.lat = (c.x - n.x) * n.nx + (c.y - n.y) * n.ny; fast = Math.max(fast, c.speed); } }
        for (const c of cars) if (!c.pit && c.speed < fast * 0.86) chief.slow.push(c);
      }
      if (road) roadField(dt); else for (const c of cars) if (!c.pit) { if (c === player && racePhase === 'racing') { spinBegin(); ovalDriver(c, dt); spinEnd(dt); } else ovalDriver(c, dt); }
      if (racePhase === 'racing') for (const c of cars) { if (c.pit) pitCar(c, dt); if (!c.pit || c.pit.phase !== 'serve') useCar(c, dt); }
      const p = player.pit; pitState = !p ? 'track' : p.phase === 'serve' ? 'servicing' : p.phase === 'out' ? 'exiting_stall' : 'pitlane'; const J = jackOf(player); carJackLift = J.lift; carJackSide = J.side;
      if (player.flat && !p) { const s = Math.sin(player.heading), k = Math.cos(player.heading), f = player.flat[1] === 'F' ? 30 : -30, r = player.flat[0] === 'R' ? 18 : -18; if (Math.random() < 0.3) spawnSparks(player.x + s * f + k * r, player.y - k * f + s * r, 2); }
      resolveCarCollisions(track); countLaps(track); if (!raceActive) return;
      if (racePhase === 'racing') { timeCars(); driverTalk(dt); }
    }
    /** Lap times and gaps. chief.pass[k] is when the first car reached that bit of the race */
    function timeCars() {
      for (const c of cars) {
        const k = Math.max(0, Math.floor(c.totalProgress / 8)); if (chief.pass[k] === undefined) chief.pass[k] = chief.clock; c.gap = chief.clock - chief.pass[k];
        if (c.lap !== c.seenLap) { c.seenLap = c.lap; c.lastLap = chief.clock - c.lapAt; if (c.lap > 2 || c.lapAt) c.bestLap = c.bestLap ? Math.min(c.bestLap, c.lastLap) : c.lastLap; c.lapAt = chief.clock; if (c.fuelAt !== undefined && c.stops === c.stopsAt) c.usedLap = c.fuelAt - c.fuel; c.fuelAt = c.fuel; c.stopsAt = c.stops; }
      }
    }
    /** Everything on the chief's screens */
    function chiefView() {
      const C = chiefNumbers(), order = [...cars].sort((a, b) => b.totalProgress - a.totalProgress), c = player, lead = order[0], pos = order.indexOf(c) + 1, can = fuelLaps(c), left = Math.max(0, lapsLeft(c));
      const R = chief.route, pace = c.lastLap || lead.lastLap || spline.length * 3 / (BASE_TOP_SPEED / PX_M * (roadRacing() ? 0.6 : 0.88)), plan = crewPlan(chief.order, c), loss = (R.q1 - R.q0) * 3 / R.vp - (R.q1 - R.q0) / R.N * pace + 7 + plan.total;
      const rows = order.map((o, i) => ({ car: o, pos: i + 1, number: o.number, make: o.make, me: o === c, down: Math.floor((lead.totalProgress - o.totalProgress) / spline.length), gap: o.gap || 0, last: o.lastLap, stops: o.stops, lastStop: o.lastStop, state: o.pit ? (o.pit.phase === 'serve' ? 'STALL' : o.pit.phase === 'in' ? 'PIT IN' : 'PIT OUT') : o.flat ? 'FLAT' : o.fuel <= 0 ? 'NO FUEL' : o.spinTimer > 0 || o.spin ? 'SPIN' : '' }));
      const after = rows.filter((r) => !r.me && r.down <= rows[pos - 1].down && !r.car.pit && r.gap < rows[pos - 1].gap + loss).length + 1;
      return { rows, pos, lap: Math.min(c.lap, raceLaps), laps: raceLaps, number: c.number, tires: [...c.t4], flat: c.flat, fuel: c.fuel, fuelLaps: can, lapsLeft: left, boxBy: can >= left ? 0 : Math.max(c.lap, Math.min(raceLaps, c.lap + Math.floor(can + c.splineIdx / R.N) - 1)), damage: c.damage, water: c.water, mph: c.speed / BASE_TOP_SPEED * TRACKS[selectedTrack].topSpeedMph * getActiveSeries().topSpeedMult, last: c.lastLap, best: c.bestLap, stint: c.lap - (c.stint || 1), stops: c.stops,
        plan, after, loss, state: rows[pos - 1].state, toEntry: toPitEntry(c) * 3 / Math.max(20, c.speed / PX_M), service: c.pit && c.pit.phase === 'serve' ? c.pit : null, inPit: !!c.pit };
    }
