// =========================================================================
    // 8C. TIRE WEAR, BLOWOUTS AND CRASH DAMAGE (player's car)
    // player.tires 0-100, player.flat null | 'RF' | 'RR', player.damage 0-100
    // =========================================================================
    const WEAR = {
      worn: 35,              // tire % where the grip starts to fall away
      popPerSec: 0.045,      // chance per second that a 0% tire pops on a straight; about triple in a turn
      limp: 34 * PX_M,       // top speed on a popped tire (76 mph)
      crawl: 9 * PX_M,       // top speed at 100% damage (20 mph)
      wallHit: 13, carHit: 15, // m/s straight into the wall / into a car before anything breaks
      perMs: 2.0, maxHit: 60,  // damage % per m/s over the limit, and the most one hit can do
      slow: 0.45,            // share of top speed lost at 100% damage
      repairPerPct: 0.07,    // extra seconds in the pits per 1% damage
    };
    const tirePill = document.getElementById('tire-pill'), dmgPill = document.getElementById('dmg-pill'), pillFix = document.getElementById('pill-fix');
    let warnedFuel = 100, crewMsg = '', crewMsgT = 0, hitCooldown = 0, warnedTires = 100, stratBefore = null;

    function crewSay(text, sec = 3) { crewMsg = text; crewMsgT = sec; }
    /** 0 = tires fine, 1 = no traction left */
    function tractionLost() { return player.flat ? 0.3 : Math.max(0, (WEAR.worn - player.tires) / WEAR.worn); }
    function tireGripNow() { return (0.76 + (player.tires / 100) * 0.24) * (1 - 0.45 * tractionLost()); }
    function damageSpeed() { return 1 - WEAR.slow * getActiveSeries().durability.speedLossMult * player.damage / 100; }

    function resetDamage() { crewMsg = ''; crewMsgT = 0; hitCooldown = 0; warnedTires = 100; stratBefore = null; updateDamagePills(); }

    function popTire(cornering) {
      player.flat = Math.random() < 0.7 ? 'RF' : 'RR'; player.tires = 0; warnedTires = 0; player.popKick = 0.9;
      sfx.playPop(); spawnSmoke(player.x, player.y, player.vx, player.vy, 8); spawnSparks(player.x, player.y, 14);
      crewSay('TIRE BLEW! PIT NOW', 5);
      if (C3.ready) C3.shake = 1;
    }

    /** A hit with this much speed going straight into it (m/s). Rubbing and light taps do nothing. */
    function takeHit(ms, limit, scale = 1, lose = 0, side = 1) {
      const _dur = getActiveSeries().durability;
      const effLimit = limit * (limit === WEAR.wallHit ? _dur.wallHitMult : _dur.carHitMult);
      if (racePhase !== 'racing' || raceElapsed < 4.5 || hitCooldown > 0 || ms <= effLimit) return;
      const d = Math.min(scale < 1 ? 12 : WEAR.maxHit, (4 + (ms - effLimit) * WEAR.perMs) * scale * _dur.damageScale);
      hitCooldown = 1.2; player.damage = Math.min(100, player.damage + d); player.speed *= 1 - lose; if (d >= 22) startSpin(side);
      sfx.playCrash(Math.min(1, d / 45)); spawnSparks(player.x, player.y, 24); spawnSmoke(player.x, player.y, player.vx, player.vy, 5);
      C3.shake = 1;
      crewSay(player.damage >= 100 ? 'CAR IS WRECKED' : player.damage > 60 ? 'HEAVY DAMAGE, PIT NOW' : player.damage > 25 ? 'DAMAGE, PIT FOR REPAIRS' : 'LIGHT DAMAGE, KEEP GOING', 3.5);
    }
    function takeCarHit(other, ms) {
      if (player.flat) return;                                  // no piling on while limping home
      const h = player.heading - player.spinOff, fx = Math.sin(h), fy = -Math.cos(h), dx = other.x - player.x, dy = other.y - player.y;
      const f = (dx * fx + dy * fy) / PX_M, side = dx * -fy + dy * fx > 0 ? 1 : -1;
      if (f < -1.5) { takeHit(ms, WEAR.carHit * 2, 0.4); return; }     // a shove from behind is racing, not a crash
      takeHit(ms, WEAR.carHit, 1, Math.min(0.14, 0.03 + (ms - WEAR.carHit) * 0.004), side);
    }

    // ---- Contact: stock cars lean on each other and on the wall without losing much ----
    const BUMP = {
      once: 0.0022, onceMax: 0.03,   // share of speed lost when two cars first touch, per m/s of closing speed
      rub: 0.012, wallRub: 0.03,     // share lost per second while leaning on a car / on the wall
      kick: 0.0016, kickMax: 0.016,  // how far a touch can turn the car (rad)
      hook: 10.5, slam: 16.5,            // m/s sideways into another car's rear corner / door before it spins
      spinTime: 2.3, spinAngle: 1.75, spinDrag: 0.62,
    };
    let raceDt = 0;
    /** Car-to-car contact that is not a wreck. side: +1 / -1 = which way it leans the nose */
    function rubCar(c, ms, side) {
      if (!(c.rubT > 0)) {
        c.speed *= 1 - Math.min(BUMP.onceMax, Math.max(0, ms) * BUMP.once); c.heading -= side * Math.min(BUMP.kickMax, Math.max(0, ms) * BUMP.kick);
        if (c.isPlayer) C3.shake = Math.min(0.6, (C3.shake || 0) + Math.max(0, ms) * 0.03);
      } else c.speed *= 1 - BUMP.rub * raceDt;
      c.rubT = 0.35;
    }
    /** The player leaning on the outer wall */
    function rubWall(ms, off) {
      if (!(player.wallT > 0) && ms > 0.8) { player.speed -= player.speed * (1 - Math.cos(off)) + ms * 0.18 * PX_M; C3.shake = Math.min(0.8, (C3.shake || 0) + ms * 0.04); }
      else player.speed *= 1 - BUMP.wallRub * raceDt;
      player.wallT = 0.35; player.slide = Math.min(0, player.slide);
    }
    function tickContact(dt) { raceDt = dt; for (const c of cars) if (c.rubT > 0) c.rubT -= dt; if (player.wallT > 0) player.wallT -= dt; if (pitState !== 'track') endSpin(); }

    // ---- Turned sideways: the only thing that kills a lot of speed ----
    function startSpin(side) {
      if (player.spin || pitState !== 'track' || player.speed < 25 * PX_M) return;
      player.spin = { t: 0, a: BUMP.spinAngle * (side < 0 ? 1 : -1) }; crewSay('HANG ON!', 2);
    }
    function endSpin() { if (player.spinOff) player.heading -= player.spinOff; player.spinOff = 0; player.spin = null; }
    /** Physics runs along the direction of travel; the body's extra angle is taken off before and put back after */
    function spinBegin() { player.heading -= player.spinOff; player.spinOff = 0; player.spinV = player.speed; }
    function spinEnd(dt) {
      const q = player.spin; if (!q) return;
      q.t += dt; const u = q.t / BUMP.spinTime; if (u >= 1) { player.spin = null; return; }
      player.spinOff = q.a * Math.sin(Math.PI * Math.pow(u, 0.8)); player.heading += player.spinOff;
      player.speed = Math.min(player.speed, player.spinV * Math.exp(-BUMP.spinDrag * Math.abs(Math.sin(player.spinOff)) * dt));
      if (Math.random() < 0.6) spawnSmoke(player.x, player.y, player.vx, player.vy, 1);
    }

    /** Runs every frame while driving under green. yaw = how fast the car is turning (rad/s). */
    function updateTires(dt, yaw) {
      const lost = tractionLost(), ms = player.speed / PX_M;
      // Worn tires slide toward the outside of the turn
      const want = Math.max(-5, Math.min(5, -yaw * ms * 0.24 * lost)) * PX_M;
      player.slide += (want - player.slide) * Math.min(1, dt * 3.5);
      player.x += Math.cos(player.heading) * player.slide * dt; player.y += Math.sin(player.heading) * player.slide * dt;
      if (lost > 0.25 && Math.abs(player.slide) > PX_M && Math.random() < 0.25) spawnSmoke(player.x, player.y, player.vx, player.vy, 1);
      if (player.flat) {
        if (player.popKick > 0) player.popKick -= dt;
        player.heading += (player.popKick > 0 ? 0.05 : 0.03) * Math.min(1, ms / 15) * dt;     // pulls toward the flat
        const fl = player.flat === 'RF' ? 30 : -30, s = Math.sin(player.heading), k = Math.cos(player.heading);
        if (ms > 6 && Math.random() < 0.3) spawnSparks(player.x + s * fl + k * 18, player.y - k * fl + s * 18, 2);
        player.flap = (player.flap || 0) + ms * dt; if (player.flap > 6.6) { player.flap = 0; sfx.playFlap(); C3.shake = Math.max(C3.shake || 0, 0.22); }
      } else if (player.tires <= 0 && ms > 25) {
        if (Math.random() < WEAR.popPerSec * (Math.abs(yaw) > 0.12 ? 3 : 1) * dt) popTire();
      }
      if (player.damage > 45 && Math.random() < player.damage / 100 * 0.35) spawnSmoke(player.x + Math.sin(player.heading) * 40, player.y - Math.cos(player.heading) * 40, player.vx, player.vy, 1, 'dark');
    }

    function updateDamagePills() {
      const t = !player ? '' : player.flat ? 'FLAT ' + player.flat : player.tires <= 0 ? 'NO GRIP' : player.tires < WEAR.worn ? 'TIRES WORN' : '';
      if (tirePill.textContent !== t) { tirePill.textContent = t; tirePill.style.display = t ? 'inline-block' : 'none'; tirePill.classList.toggle('bad', t !== 'TIRES WORN'); }
      const d = player && player.damage >= 1 ? `DAMAGE ${Math.round(player.damage)}%` : '';
      if (dmgPill.textContent !== d) { dmgPill.textContent = d; dmgPill.style.display = d ? 'inline-block' : 'none'; dmgPill.classList.toggle('bad', player && player.damage > 25); }
    }
    function updateDamage(dt) {
      if (hitCooldown > 0) hitCooldown -= dt;
      if (crewMsgT > 0) crewMsgT -= dt;
      for (const [at, text] of [[WEAR.worn, 'TIRES ARE WORN'], [15, 'TIRES ALMOST GONE'], [0.01, 'NO GRIP, TIRE MAY BLOW']])
        if (player.tires < at && warnedTires >= at) crewSay(text, 3.5);
      warnedTires = player.tires; updateDamagePills();
      if (player.fuel < 22 && warnedFuel >= 22) crewSay('FUEL LOW, PIT THIS LAP', 4);
      if (player.fuel <= 0 && warnedFuel > 0) crewSay('OUT OF FUEL, PIT NOW', 4);
      warnedFuel = player.fuel;
    }

    // ---- Pit stop: a flat is always changed, damage is always repaired ----
    function pitServiceStart() {
      if (player.flat && pitStrategy === 'fuel') { stratBefore = 'fuel'; pitStrategy = '2tires'; }
      pillFix.style.display = player.damage >= 1 ? '' : 'none'; pillFix.className = 'crew-pill active';
      const tow = towExtra; towExtra = 0; return player.damage * WEAR.repairPerPct + tow;
    }
    function pitServiceDone() {
      if (stratBefore) { pitStrategy = stratBefore; stratBefore = null; }
      if (player.tires > 0) player.flat = null;
      player.damage = 0; player.slide = 0; player.water = WATER.base; pillFix.style.display = 'none';
    }

    // ---- Looks ----
    /** Crumpled nose and scrapes on the top-down car */
    function drawDents(ctx, k) {
      const d = player.damage / 100; if (d < 0.08) return;
      ctx.save(); ctx.scale(k, k); ctx.fillStyle = `rgba(20,22,26,${0.45 + d * 0.45})`; const n = 3 + d * 11;
      ctx.beginPath(); ctx.moveTo(-19, -46); for (let i = 0; i <= 6; i++) ctx.lineTo(-19 + i * 6.3, -46 + n * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.3 + 0.6)))); ctx.lineTo(19, -46); ctx.fill();
      ctx.strokeStyle = `rgba(210,214,220,${0.35 + d * 0.4})`; ctx.lineWidth = 1.1; ctx.beginPath();
      for (let i = 0; i < 2 + d * 6; i++) { const y = -34 + i * 11; ctx.moveTo(19.5, y); ctx.lineTo(18.2 - (i % 2), y + 7); } ctx.stroke(); ctx.restore();
    }
    function buildCracks(root) {
      const T = THREE, mk = new MeshMaker(); mk.quad([-0.78, 0.881, -0.65], [0.78, 0.881, -0.65], [0.54, 1.257, 0.012], [-0.54, 1.257, 0.012], [1, 1, 1], null, [0, 0, 1]);
      const tex = canvasTex(1024, 512, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.lineCap = 'round'; const R = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
        const cx = w * 0.63, cy = h * 0.60; let q = 1;
        for (let i = 0; i < 15; i++) { let a = i / 15 * 6.283 + R(q++) * 0.3, x = cx, y = cy; const L = 5 + R(q++) * 7; g.lineWidth = 2.2; g.strokeStyle = 'rgba(235,242,250,0.8)'; g.beginPath(); g.moveTo(x, y);
          for (let j = 0; j < L; j++) { a += (R(q++) - 0.5) * 0.6; x += Math.cos(a) * 24; y += Math.sin(a) * 20; g.lineTo(x, y); } g.stroke(); }
        g.lineWidth = 1.4; g.strokeStyle = 'rgba(235,242,250,0.55)'; for (const r of [16, 34, 58]) { g.beginPath(); for (let i = 0; i <= 15; i++) { const a = i / 15 * 6.283, rr = r * (0.8 + R(i % 15 + r) * 0.4); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); }
        g.fillStyle = 'rgba(240,246,252,0.55)'; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
      }, false);
      C3.cracks = new T.Mesh(mk.geo(), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, map: tex })); C3.cracks.visible = false; root.add(C3.cracks);
    }
    /** The car sits down on the flat corner, and heavy damage cracks the windshield */
    function flatTilt(M) {
      if (!player.flat || pitState === 'servicing') return;
      const m = C3.fm = C3.fm || new THREE.Matrix4(), e = C3.fe = C3.fe || new THREE.Euler(); e.set(player.flat === 'RF' ? -0.014 : 0.014, 0, -0.035); M.multiply(m.makeRotationFromEuler(e));
    }

    