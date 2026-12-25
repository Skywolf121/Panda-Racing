// Pit chief job: the menu, the booth, the calls and the crew. node tests/test-pit-chief.cjs [path to index.html]   (needs playwright)
const { chromium } = require('playwright'), path = require('path');
const page_ = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1200, height: 760 } }), errors = []; let bad = 0;
  const ok = (name, good, info = '') => { console.log(`${good ? 'PASS' : 'FAIL'}  ${name}${info !== '' ? '  ' + info : ''}`); if (!good) bad++; };
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'warning' && /WebGL:/.test(m.text())) errors.push(m.text()); });
  await p.addInitScript(() => { window.__q = []; window.requestAnimationFrame = (f) => { window.__q.push(f); return 1; }; }); await p.goto(page_);
  await p.evaluate(() => {
    window.T0 = 0; window.steps = (n) => { for (let i = 0; i < n && raceActive !== null; i++) { T0 += 1000 / 60; const q = __q; __q = []; q.forEach((f) => f(T0)); } }; steps(1);
    const real = renderBooth; window.quick = (on) => { renderBooth = on ? () => {} : real; };       // skip the slow software pictures while time runs
    window.until = (test, most = 60 * 400) => { let i = 0; for (; i < most && !test(); i++) steps(1); return i < most; };
  });
  const click = (id) => p.evaluate((q) => document.querySelector(q).click(), id);

  // menu
  await click('#btn-disc-oval'); await click('#btn-series-modern'); await click('[data-job="chief"]');
  let r = await p.evaluate(() => [job, raceLaps, [...document.querySelectorAll('#lap-choices .choice-btn')].map((q) => q.textContent).join(), document.getElementById('start-btn').textContent]);
  ok('pit chief can be chosen, with longer races', r[0] === 'chief' && r[1] === 10 && r[2] === '10,20,30', r.join(' | '));
  await p.evaluate(() => pickSeries('mx5')); r = await p.evaluate(() => [job, raceLaps]); ok('road series keeps the job with its own laps', r[0] === 'chief' && r[1] === 6, r.join());
  await p.evaluate(() => { pickSeries('modern'); setJob('driver'); }); r = await p.evaluate(() => [raceLaps, document.querySelector('#lap-choices .choice-btn').textContent]); ok('going back to driver brings the old laps back', r[0] === 8 && r[1] === '5', r.join());
  await p.evaluate(() => { setJob('chief'); fieldSize = 12; settings.pace = 'full'; settings.shade = 'low'; }); await click('#start-btn');

  // booth
  await p.evaluate(() => steps(8)); r = await p.evaluate(() => [C3.failed, BOOTH.built, BOOTH.screens.length, BOOTH.cams.filter((c) => c.name.startsWith('TURN')).length, document.body.classList.contains('chief'), document.body.classList.contains('in-car')]);
  ok('the booth is built with its screens and turn cameras', !r[0] && r[1] && r[2] === 8 && r[3] === 4 && r[4] && !r[5], r.join());
  r = await p.evaluate(() => { const o = BOOTH.screens[1], v = new THREE.Vector3(0, 0, 0); o.G.localToWorld(v); v.project(BOOTH.cam); return [(v.x + 1) / 2 * BOOTH.box.w, (1 - v.y) / 2 * BOOTH.box.h]; });
  await p.mouse.click(r[0], r[1]); r = await p.evaluate(() => BOOTH.open); ok('clicking a monitor leans in to it', r === 1, r);
  const cam0 = await p.evaluate(() => BOOTH.pick[1]); await click('#chief-next'); r = await p.evaluate((c) => { steps(3); return BOOTH.pick[1] === c + 1 && BOOTH.screens[1].shown === c + 1; }, cam0); ok('the camera button changes the picture', r);
  await p.keyboard.press('0'); r = await p.evaluate(() => BOOTH.open); ok('key 0 goes back to the window', r === -1, r);

  // the driver follows calls, and the crew does exactly what was ordered
  await p.evaluate(() => { quick(true); until(() => raceElapsed > 2); }); r = await p.evaluate(() => { const x = player.x, l = player.lap; steps(120); return [player.speed / PX_M, Math.hypot(player.x - x, player.y) > 100]; }); ok('the computer drives your car', r[0] > 60 && r[1], r[0].toFixed(0) + ' m/s');
  await click('[data-tires="left"]'); await click('[data-fuel="none"]'); await p.keyboard.press('b');
  r = await p.evaluate(() => [chief.box, chief.order.tires.LF, chief.order.tires.RF, chief.order.fuel]); ok('the desk sets the order and B calls the car in', r.join() === 'true,true,false,none', r.join());
  r = await p.evaluate(() => { const came = until(() => player.pit && player.pit.phase === 'serve'); const st = TRACKS[selectedTrack], miss = Math.hypot(player.x - st.pitStallX, player.y - (st.pitLaneY - 44)) / PX_M; const before = [...player.t4], fuel = player.fuel, sides = new Set(); until(() => { if (carJackLift > 0.5) sides.add(carJackSide); return !player.pit || player.pit.phase !== 'serve'; }); return { came, miss, before, after: [...player.t4], fuel, fuel2: player.fuel, sides: [...sides], t: player.stopTime, stops: player.stops, box: chief.box }; });
  ok('the driver came in and the call was cleared', r.came && r.stops === 1 && !r.box);
  ok('the car stopped in its own box', r.miss < 0.4, r.miss.toFixed(2) + ' m off');
  ok('left side only: LF and LR are new, RF and RR are not', r.after[0] === 100 && r.after[2] === 100 && r.after[1] === r.before[1] && r.after[3] === r.before[3] && r.before[1] < 97, r.after.map((v) => v.toFixed(0)).join('/'));
  ok('no fuel means no fuel', r.fuel === r.fuel2, r.fuel.toFixed(1)); ok('only the left side was jacked up', r.sides.join() === '-1', r.sides.join());
  r = await p.evaluate(() => { const back = until(() => !player.pit); steps(300); return [back, player.speed / PX_M, pitState]; }); ok('the car joins the race again at speed', r[0] && r[1] > 60 && r[2] === 'track', r[1].toFixed(0) + ' m/s');
  await p.evaluate(() => { chiefCommand('tires', 'none'); chiefCommand('tire', 'RF'); chiefCommand('fuel', 'half'); player.fuel = 30; player.damage = 20; chiefCommand('fix', false); chiefCommand('box', true); });
  r = await p.evaluate(() => { until(() => player.pit && player.pit.phase === 'serve'); const f = player.fuel, d = player.damage; until(() => !player.pit || player.pit.phase !== 'serve'); return [player.t4.map((v) => v === 100).join(), player.fuel - f, d, player.damage]; });
  ok('one tire, half a tank, leave the damage', r[0] === 'false,true,false,false' && Math.abs(r[1] - 50) < 0.01 && r[2] === r[3] && r[2] >= 20, r.join(' '));
  r = await p.evaluate(() => { until(() => !player.pit); chiefCommand('box', true); steps(10); chiefCommand('box', false); const s = player.stops, l = player.lap; until(() => player.lap > l || !raceActive); return [player.stops - s, chief.radio.some((m) => m.text === 'Staying out.')]; }); ok('a cancelled call keeps the car out', r[0] === 0 && r[1], r.join());
  r = await p.evaluate(() => { const c = player; c.t4[1] = 0; let n = 0; const M = Math.random; Math.random = () => 0; until(() => c.flat, 600); Math.random = M; const flat = c.flat; chiefCommand('tires', 'none'); until(() => c.pit && c.pit.phase === 'out', 60 * 600); return [flat, c.flat, c.t4[1] > 95]; }); ok('a blown tire: the driver comes in alone and it is changed', r[0] === 'RF' && r[1] === null && r[2], r.join());
  r = await p.evaluate(() => { until(() => !player.pit); player.damage = 100; const tow = until(() => player.pit, 60 * 20); until(() => player.pit && player.pit.phase === 'out'); return [tow, player.damage]; }); ok('a wrecked car is towed in and repaired', r[0] && r[1] === 0, r.join());

  // rivals and the finish
  r = await p.evaluate(() => { raceLaps = 12; until(() => !raceActive, 60 * 1500); return [raceActive, document.getElementById('status-banner').textContent, cars.filter((c) => !c.isPlayer && c.stops > 0).length, cars.length - 1, cars.filter((c) => !Number.isFinite(c.x + c.fuel + c.tires)).length]; });
  ok('the race finishes and the other cars made stops too', !r[0] && /FINISHED/.test(r[1]) && r[2] === r[3] && !r[4], `${r[2]} of ${r[3]} stopped`);

  // and driving yourself still works afterwards
  await p.evaluate(() => { setJob('driver'); cameraMode = 'cockpit'; quick(false); }); await click('#start-btn'); r = await p.evaluate(() => { steps(4); return [document.body.classList.contains('chief'), document.body.classList.contains('in-car'), chiefOn, cars.some((c) => c.pit)]; }); ok('the driver job still opens in the car', r.join() === 'false,true,false,false', r.join());
  ok('no errors', !errors.length, errors.slice(0, 3).join(' | ')); console.log(bad ? `${bad} FAILED` : 'ALL PASS'); await b.close(); process.exit(bad ? 1 : 0);
})();
