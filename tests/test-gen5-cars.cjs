// node tests/test-gen5-cars.cjs [index.html]   Drives a Gen 5 and a Next Gen race and checks that each era gets its own cars
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }), bad = [];
  p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') bad.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { window.__q = []; window.requestAnimationFrame = (f) => { window.__q.push(f); return 1; }; });
  await p.goto('file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
  const run = (ser, make, track) => p.evaluate(([ser, make, track]) => {
    selectedSeries = ser; selectedCar = make; selectedTrack = track; syncSeriesUI(); fieldSize = 40; timeOfDay = 'day'; startType = 'rolling'; lastTime = 0; window.T0 = window.T0 || 0; cameraMode = 'chase3d'; startRace();
    const step = () => { T0 += 1000 / 60; const q = __q; __q = []; q.forEach((f) => f(T0)); };
    for (const cam of ['chase3d', 'cockpit', 'chase', 'north']) { cameraMode = cam; for (let i = 0; i < 6; i++) step(); }
    cameraMode = 'chase'; for (let i = 0; i < 700; i++) step();                       // 12 s of racing
    cameraMode = 'cockpit'; step(); step();
    // every edge of the body shell must be shared by two triangles: an open edge would be a hole
    const holes = Object.fromEntries(['chevy', 'ford', 'toyota', 'dodge'].map((m) => { const g = carBodyGeo(m), P = g.attributes.position, ix = g.index.array, id = (i) => [0, 1, 2].map((k) => Math.round(P.array[i * 3 + k] * 1e4)).join(), E = new Map();
      for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const a = id(ix[i + k]), c = id(ix[i + (k + 1) % 3]); if (a !== c) { const e = a < c ? a + '|' + c : c + '|' + a; E.set(e, (E.get(e) || 0) + 1); } }
      
      // the cabin and the spoiler are separate pieces whose lower edges sit inside the body, so those edges do not count
      const aft = carSpec().spoiler ? 2.3 : 1.95; return [m, [...E].filter(([e, n]) => n === 1 && e.split('|').every((v) => { const [x, y, z] = v.split(',').map((t) => t / 1e4); return z < aft && !(y > 0.75 && Math.abs(x) < 0.86 && z > -1.3); })).length]; }));
    const bb = (g) => { g.computeBoundingBox(); const q = g.boundingBox; return ['x', 'y', 'z'].map((k) => +(q.max[k] - q.min[k]).toFixed(2)); };
    return { ser, make, track, model: CAR_ART[carModel(make)].name, field: cars.reduce((o, c) => (o[c.make] = (o[c.make] || 0) + 1, o), {}), unique: new Set(cars.map((c) => c.number)).size, size: bb(carBodyGeo(make)), halfL: +OBB_HALF_L.toFixed(1), holes, mph: Math.round(cars.reduce((s, c) => s + c.speed, 0) / cars.length / PX_M * 2.237), nan: cars.some((c) => !Number.isFinite(c.x + c.speed)) };
  }, [ser, make, track]);
  const out = []; for (const a of [['gen5', 'chevy', 'daytona'], ['modern', 'dodge', 'daytona'], ['gen5', 'dodge', 'pocono']]) { const r = await run(...a); out.push(r); console.log(JSON.stringify(r)); }
  const ok = !bad.length && out[0].model === 'IMPALA' && out[1].model === 'CHARGER' && out[0].field.dodge === 2 && out[1].field.dodge === 1 && out.every((r) => !r.nan && r.mph > 40 && Object.values(r.holes).every((n) => n === 0));
  console.log(bad.length ? bad : 'no page errors', ok ? 'PASS' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1);
})();
