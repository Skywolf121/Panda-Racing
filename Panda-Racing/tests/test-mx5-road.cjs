// Road racing with the MX-5 Cup car: menu, handling, tire wear, contact damage, the field and a pit stop.
// node tests/test-mx5-road.cjs        (needs playwright; takes about 20 seconds)
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 320, height: 200 } }); let bad = 0;
  const ok = (name, pass, info) => { if (!pass) bad++; console.log(pass ? 'PASS' : 'FAIL', name, info === undefined ? '' : JSON.stringify(info)); };
  p.on('pageerror', (e) => ok('page error', false, e.message));
  await p.addInitScript(() => { window.__q = []; window.requestAnimationFrame = (f) => { window.__q.push(f); return 1; }; });
  await p.goto('file://' + path.join(__dirname, '..', 'index.html'));

  // the menu: road and oval keep their own setup
  const state = () => p.evaluate(() => [selectedSeries, trackLayout, fieldSize, raceLaps, timeOfDay].join()), click = (id) => p.evaluate((i) => document.getElementById(i).click(), id);
  const before = await state(); await click('btn-disc-road'); await click('btn-series-mx5'); const road = await state(); await click('btn-back-series'); await click('btn-back-road'); await click('btn-disc-oval'); await click('btn-series-modern');
  ok('road setup', road === 'mx5,road,20,3,day', road); ok('oval setup comes back', (await state()) === before, await state());

  await p.evaluate(() => {
    window.T0 = 0; window.step = (n = 1) => { while (n--) { T0 += 1000 / 60; const q = __q; __q = []; q.forEach((f) => f(T0)); } };
    drawTrack = drawCar = drawMiniMap = drawSmokePuffs = drawSparks = applyDynamicLighting = () => {}; SurfaceHistory.stampCarMotion = () => {};
    window.race = (trk, n) => { pickSeries('mx5'); selectedTrack = trk; fieldSize = n; raceLaps = 99; cameraMode = 'chase'; settings.pace = 'full'; settings.help = 'normal'; settings.steer = 1; lastTime = 0; startRace(); };
  });

  // handling on a wide open pad, straight from the car model
  const pad = await p.evaluate(() => {
    race('daytona', 2); const run = (bite, pedal, secs, u) => { const c = { x: 0, y: 0, heading: 0, speed: u * PX_M, tires: 100, fuel: 100, damage: 0, splineIdx: 0, isPlayer: false }, s = surfaceAt, n = spline[0].bankDeg; surfaceAt = () => 1; spline[0].bankDeg = 0; readyCar(c); c.sentSpeed = c.speed; let F = 0, R = 0; for (let i = 0; i < secs * 60; i++) { c.splineIdx = 0; stepCar(c, bite, typeof pedal === 'function' ? pedal(i / 60) : pedal, 1 / 60, roadCar().help.off); F = Math.max(F, Math.abs(c.slipF)); R = Math.max(R, Math.abs(c.slipR)); } surfaceAt = s; spline[0].bankDeg = n; return { F: +(F * 57.3).toFixed(1), R: +(R * 57.3).toFixed(1), wear: +(200 - c.wearF - c.wearR).toFixed(2) }; };
    return { smooth: run(0.75, 0.2, 4, 26), greedy: run(1.25, 0.6, 4, 26), lift: run(0.95, (t) => (t < 1.5 ? 0.5 : -0.5), 3, 30) };
  });
  ok('smooth driving holds the road', pad.smooth.F < 8 && pad.smooth.R < 8, pad.smooth); ok('too much steering: the front slides', pad.greedy.F > pad.greedy.R + 2, pad.greedy); ok('braking in the corner: the rear steps out', pad.lift.R > pad.lift.F, pad.lift); ok('sliding wears tires faster', pad.greedy.wear > pad.smooth.wear * 2, [pad.smooth.wear, pad.greedy.wear]);

  // somebody at a keyboard, keys fully down or fully up and a slow reaction: with automatic pedals the car must not slide its way round
  const keysLap = await p.evaluate(() => { race('daytona', 1); cars.splice(0, cars.length, player); settings.pace = 'normal'; const seen = []; let held = '', t = 0, slides = 0, was = false, slid = 0, all = 0;
    for (let i = 0; i < 185 * 60; i++) { step(); const c = player; if (racePhase !== 'racing') continue; const s = spline[(c.splineIdx + Math.round((8 + c.u * 0.8) / 3)) % spline.length], e = ROADLINE.e[spline.indexOf(s)] * PX_M * 0.6; seen.push(angleDiff(Math.atan2(s.x + s.nx * e - c.x, -(s.y + s.ny * e - c.y)), c.heading)); const eta = seen.length > 10 ? seen.shift() : 0; t -= 1 / 60;
      if (t <= 0) { const lim = held ? 0.02 : 0.055, k = eta > lim ? 'd' : eta < -lim ? 'a' : ''; if (k !== held) { held = k; t = k ? 0.17 : 0.09; keys.delete('a'); keys.delete('d'); if (k) keys.add(k); } }
      const now = c.u > 8 && Math.max(Math.abs(c.slipF), Math.abs(c.slipR)) > 0.13; all++; if (now) { slid++; if (!was) slides++; } was = now; }
    keys.delete('a'); keys.delete('d'); return { slides, share: +(100 * slid / all).toFixed(1), lap: player.lap, damage: Math.round(player.damage) }; });
  ok('held keys and automatic pedals: no sliding', keysLap.slides < 12 && keysLap.share < 2 && keysLap.lap >= 2 && keysLap.damage < 5, keysLap);

  // contact: a nudge is free, a real crash is not
  const hits = await p.evaluate(() => [2, 5, 10, 20].map((ms) => { race('daytona', 2); step(); racePhase = 'racing'; raceElapsed = 10; player.damage = 0; player.hitT = 0; roadHit(player, ms, false); return +player.damage.toFixed(1); }));
  ok('damage at 4, 11, 22 and 45 mph contact', hits[0] === 0 && hits[1] < 4 && hits[2] > 8 && hits[3] > 45, hits);

  // the field races by itself
  for (const [trk, secs, best] of [['daytona', 160, 145], ['pocono', 115, 104]]) {
    const r = await p.evaluate(([trk, secs]) => { race(trk, 12); roadPlayer = (dt) => { readyCar(player); const n = spline[player.splineIdx]; player.lat = ((player.x - n.x) * n.nx + (player.y - n.y) * n.ny) / PX_M; player.aiSkill = 1; driveAI(player, dt); }; let grass = 0, seen = 0; const t = {}; for (let i = 0; i < secs * 60; i++) { step(); for (const c of cars) { seen++; if (c.grass) grass++; if (c.lap === 2 && !t[c.number]) t[c.number] = raceElapsed; } } return { crossed: Object.keys(t).length, first: +Math.min(...Object.values(t)).toFixed(1), grass: +(100 * grass / seen).toFixed(2), bad: cars.some((c) => !Number.isFinite(c.x + c.y + c.u)) }; }, [trk, secs]);
    ok(trk + ' field laps cleanly', r.crossed === 12 && r.first < best && r.grass < 1 && !r.bad, r);
  }

  // a stop for four tires puts fresh ones on
  for (const trk of ['daytona', 'pocono']) {
    const r = await p.evaluate((trk) => { race(trk, 4); step(); racePhase = 'racing'; const k = TRACKS[trk]; pitStrategy = '4tires'; player.tires = player.seenTires = 45; player.wearF = 45; player.wearR = 55; player.fuel = 30; player.x = k.pitStallX - 6 * PX_M; player.y = k.pitLaneY - 44; player.heading = Math.PI / 2; player.speed = 60; pitState = 'entering_stall'; startPitPath(k.pitStallX, k.pitLaneY - 44); let i = 0; for (; i < 3000 && pitState !== 'track'; i++) step(); return { state: pitState, secs: i / 60 | 0, F: Math.round(player.wearF), R: Math.round(player.wearR), fuel: Math.round(player.fuel) }; }, trk);
    ok(trk + ' pit stop', r.state === 'track' && r.F > 90 && r.R > 90 && r.fuel > 60, r);
  }
  console.log(bad ? bad + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(bad ? 1 : 0);
})();
