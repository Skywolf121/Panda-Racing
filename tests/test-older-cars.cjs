// node tests/test-older-cars.cjs [index.html]   Races the late 90s and the 70s cars on both ovals and checks that each class gets its own cars
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async ([ser, make, track, names]) => {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }), bad = [];
    p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') bad.push(m.text().slice(0, 300)); });
    await p.addInitScript(() => { window.__q = []; window.requestAnimationFrame = (f) => { window.__q.push(f); return 1; }; });
    await p.goto('file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
    const r = await p.evaluate(([ser, make, track]) => {
      selectedSeries = ser; selectedCar = make; selectedTrack = track; syncSeriesUI(); fieldSize = 40; timeOfDay = 'day'; startType = 'rolling'; lastTime = 0; let T0 = 0; cameraMode = 'chase3d'; startRace();
      const step = () => { T0 += 1000 / 60; const q = __q; __q = []; q.forEach((f) => f(T0)); };
      for (const cam of ['chase3d', 'cockpit', 'chase', 'north']) { cameraMode = cam; for (let i = 0; i < 6; i++) step(); }
      cameraMode = 'chase'; for (let i = 0; i < 700; i++) step();
      cameraMode = 'cockpit'; step(); step();
      const makes = ['chevy', 'ford', 'toyota', 'dodge'];
      // body shell: no open edges (cabin and spoiler are separate pieces that sit in the deck), nothing inside out
      const shell = Object.fromEntries(makes.map((m) => { const g = carBodyGeo(m), P = g.attributes.position.array, ix = g.index.array, id = (i) => [0, 1, 2].map((k) => Math.round(P[i * 3 + k] * 1e4)).join(), E = new Map(); let vol = 0;
        for (let i = 0; i < ix.length; i += 3) { const [a, c, d] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => P[ix[i + k] * 3 + j])); vol += (a[0] * (c[1] * d[2] - c[2] * d[1]) - a[1] * (c[0] * d[2] - c[2] * d[0]) + a[2] * (c[0] * d[1] - c[1] * d[0])) / 6;
          for (let k = 0; k < 3; k++) { const u = id(ix[i + k]), v = id(ix[i + (k + 1) % 3]); if (u !== v) E.set(u + '|' + v, (E.get(u + '|' + v) || 0) + 1); } }
        // every edge must be walked once in each direction
        const holes = [...E].filter(([e, n]) => { const [u, v] = e.split('|'); return n !== (E.get(v + '|' + u) || 0) && ![u, v].every((q) => { const [x, y, z] = q.split(',').map((t) => t / 1e4); return y > 0.72 && Math.abs(x) < 0.87 && z > -1.3; }); }).length;
        return [m, { holes, vol: +vol.toFixed(1) }]; }));
      const g = carBodyGeo(make); g.computeBoundingBox(); const q = g.boundingBox;
      return { names: makes.map((m) => CAR_ART[carModel(m)].name), field: cars.reduce((o, c) => (o[c.make] = (o[c.make] || 0) + 1, o), {}), unique: new Set(cars.map((c) => c.number)).size, size: ['x', 'y', 'z'].map((k) => +(q.max[k] - q.min[k]).toFixed(2)), want: getActiveSeries().carLengthM, shell, wheel: C3.stockWheel.visible, mph: Math.round(cars.reduce((s, c) => s + c.speed, 0) / cars.length / PX_M * 2.237), nan: cars.some((c) => !Number.isFinite(c.x + c.speed)) };
    }, [ser, make, track]);
    await p.close(); const ok = !bad.length && r.names.join() === names && !r.nan && r.mph > 40 && r.unique === 40 && Math.abs(r.size[2] - r.want) < 0.12 && Object.values(r.shell).every((s) => s.holes === 0 && s.vol > 5);
    console.log(ok ? 'PASS' : 'FAIL', ser, make, track, JSON.stringify(r), bad); return ok;
  };
  const G4 = 'MONTE CARLO,TAURUS,GRAND PRIX,THUNDERBIRD', C70 = 'LAGUNA,TORINO,MONTEGO,CHARGER';
  const res = await Promise.all([['gen4', 'chevy', 'daytona', G4], ['gen4', 'dodge', 'pocono', G4], ['classic70s', 'toyota', 'daytona', C70], ['classic70s', 'dodge', 'pocono', C70]].map(run));
  await b.close(); console.log(res.every(Boolean) ? 'ALL PASS' : 'FAILED'); process.exit(res.every(Boolean) ? 0 : 1);
})();
