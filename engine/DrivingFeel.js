// =========================================================================
    // 8D. DRIVING FEEL, WATER TEMPERATURE, PIT STALL PATHS, SETTINGS
    // =========================================================================
    const DRIVE = {
      pace: { slow: 0.62, normal: 0.75, full: 1 },  // how fast the race really runs; the speedometer always shows race speed
      help: {                                        // steering help from the settings panel
        // release = how much of the self-centering lets go at full wheel
        high: { bank: 1.0, flat: 0.95, align: 2.0, release: 0.45 },
        normal: { bank: 0.97, flat: 0.8, align: 1.6, release: 0.8 },
        off: { bank: 0.78, flat: 0, align: 0, release: 0 },
      },
      latAccel: 15,      // m/s2 of turning, times the steering curve below
      curve: [0.8, 1.15], // small wheel angles turn a little, big ones a lot: c0 * w + c1 * w * w
      maxYaw: 1.25,      // rad/s at low speed
      wheelIn: 1.5, wheelGrow: 1.7, wheelOut: 4.5,   // a held key turns the wheel faster and faster; let go and it comes back
      yawLag: 6,         // higher = the car answers the wheel sooner
    };
    const WATER = {
      base: 190, max: 285, warn: 245, hot: 265,   // degrees F
      heat: 2.1, cool: 1.85,    // degrees per second right behind a car / in clean air
      near: 7, far: 19.6,       // m between car centres: full heat inside near, clean air past far (3 open car lengths)
      farHeat: 0.45,            // share of the heat still picked up right at the edge of far
      width: 2,                 // m, car width
      aiOut: [234, 252],        // a computer driver looks for clean air somewhere in this range, and goes back in at aiBack
      aiBack: 212,
    };
    const settings = { volume: 0.8, help: 'normal', pace: 'normal', steer: 1, shade: 'high', pedals: 'auto' };
    try { const o = JSON.parse(localStorage.getItem('apexSettings') || '{}'); if (['high', 'low', 'off'].includes(o.shade)) settings.shade = o.shade; if (o.volume >= 0 && o.volume <= 1) settings.volume = o.volume; if (o.steer >= 0.5 && o.steer <= 1.5) settings.steer = o.steer; if (DRIVE.help[o.help]) settings.help = o.help; if (DRIVE.pace[o.pace]) settings.pace = o.pace; if (o.pedals === 'manual') settings.pedals = 'manual'; } catch (_) {}
    let realDt = 0;

    /** Hands on the wheel: keys build up steering instead of snapping to it */
    function turnWheel(raw, dt) {
      const w = player.wheel, back = !raw || (w && Math.sign(raw) !== Math.sign(w)), d = raw - w, r = (back ? DRIVE.wheelOut : DRIVE.wheelIn + DRIVE.wheelGrow * Math.abs(w)) * dt;
      player.wheel = w + Math.max(-r, Math.min(r, d)); return player.wheel;
    }
    /** Yaw rate (rad/s) from the wheel, the banking and the self-centering front end */
    function steerYaw(steer, node, latOff, grip, lost, over, dt) { return _steerYawBase(steer, node, latOff, grip, lost, over, dt) * getActiveSeries().weightTurnMult; }
    function _steerYawBase(steer, node, latOff, grip, lost, over, dt) {
      const h = DRIVE.help[settings.help], v = Math.max(1, player.speed / PX_M), n = spline.length;
      const near = Math.abs(latOff) < node.hw + 14 * PX_M, ahead = spline[(player.splineIdx + Math.round(v * 0.12 / 3)) % n];
      const w = Math.min(1, Math.abs(steer)), curve = Math.sign(steer) * (DRIVE.curve[0] * w + DRIVE.curve[1] * w * w);
      const most = DRIVE.maxYaw, turn = Math.max(-most, Math.min(most, curve * settings.steer * DRIVE.latAccel / v));
      let want = turn * grip * (1 - Math.min(0.45, over * 0.42)) * Math.min(1, v / 8);
      if (near) {
        want += ahead.curvature * player.speed * (ahead.bankDeg > 6 ? h.bank : h.flat) * (1 - 0.3 * lost);
        const err = angleDiff(ahead.heading, player.heading);      // the front end wants to run straight down the road,
        // so a tap straightens out by itself; the further the wheel is turned, the more it lets go
        if (Math.abs(err) < 0.7) want += err * h.align * (1 - h.release * w * w) * Math.min(1, v / 15);
      }
      player.yaw += (want - player.yaw) * Math.min(1, dt * DRIVE.yawLag);
      return player.yaw;
    }

    // ---- Water temperature: no clean air behind another car ----
    let warnedWater = 0;
    const sideOf = (c) => { const n = spline[c.splineIdx]; return ((c.x - n.x) * n.nx + (c.y - n.y) * n.ny) / PX_M; };
    /** Heating (+) or cooling (-) of a car's water in degrees per second, from the car ahead of it.
     *  Half the nose out of line, or 3 open car lengths ahead, is clean air. */
    function waterRate(car) {
      const fx = Math.sin(car.heading), fy = -Math.cos(car.heading), mine = sideOf(car); let best = -WATER.cool;
      car.airCar = null;
      for (const c of cars) {
        if (c === car || c.pit) continue;
        const dx = (c.x - car.x) / PX_M, dy = (c.y - car.y) / PX_M; if (dx * dx + dy * dy > WATER.far * WATER.far || dx * fx + dy * fy < 3) continue;
        const covered = Math.max(0, Math.min(1, (0.5 - Math.abs(sideOf(c) - mine) / WATER.width) / 0.3)); if (!covered) continue;
        const close = Math.min(1, (WATER.far - Math.hypot(dx, dy)) / (WATER.far - WATER.near));
        const rate = WATER.heat * (WATER.farHeat + (1 - WATER.farHeat) * close) * covered - WATER.cool * (1 - covered);
        if (rate > best) { best = rate; car.airCar = c; }
      }
      return best;
    }
    let waterTurn = 0;
    /** Every car runs a temperature. Computer drivers pull half a car out of line to cool down, or drop back if there is no room */
    function updateFieldWater(dt) {
      waterTurn = (waterTurn + 1) % 4;
      cars.forEach((c, i) => {
        if (c === player && !chiefOn || c.spinTimer > 0 || c.pit) return;
        if (c.water === undefined) { c.water = WATER.base + Math.random() * 25; c.leanAt = undefined; c.coolAt = WATER.aiOut[0] + Math.random() * (WATER.aiOut[1] - WATER.aiOut[0]); c.damage = 0; }
        if (i % 4 === waterTurn || c.heatRate === undefined) c.heatRate = waterRate(c);
        c.water = Math.max(WATER.base, Math.min(WATER.max, c.water + c.heatRate * dt));
        if (!c.cooling && c.water > c.coolAt) c.cooling = Math.sign(c.aiLaneOffset || c.baseLane || 1);
        else if (c.cooling && c.water < WATER.aiBack) c.cooling = 0;
        if (c.water >= WATER.hot) { c.damage = Math.min(60, c.damage + (0.6 + (c.water - WATER.hot) * 0.12) * dt); if (Math.random() < 0.12) spawnSmoke(c.x, c.y, c.vx, c.vy, 1, 'steam'); }
      });
    }
    /** Lane and pace while a computer driver is cooling the engine */
    function coolLane(ai, lane, room) {
      if (!ai.cooling) return lane;
      const other = ai.airCar; if (!other) return ai.aiLaneOffset;
      const at = sideOf(other) * PX_M, out = at + ai.cooling * 27; if (Math.abs(out) > room + 6) { ai.cooling = -ai.cooling; return at + ai.cooling * 27; }   // wall in the way: use the other side
      return out;
    }
    function heatPace(ai) { return (ai.cooling && ai.airCar && ai.heatRate > 0 ? 0.975 - 0.075 * Math.min(1, Math.max(0, (ai.water - 245) / 20)) : 1) * (1 - (chiefOn ? 0.16 : 0.45) * (ai.damage || 0) / 100); }
    function updateWater(dt) {
      player.water = Math.max(WATER.base, Math.min(WATER.max, player.water + waterRate(player) * dt));
      const level = player.water >= WATER.hot ? 2 : player.water >= WATER.warn ? 1 : 0;
      if (level > warnedWater) crewSay(level === 2 ? 'ENGINE OVERHEATING' : 'WATER IS HOT, GET CLEAN AIR', 4);
      warnedWater = level ? Math.max(level, player.water < WATER.hot - 6 ? 1 : level) : player.water < WATER.warn - 6 ? 0 : warnedWater;
      if (level === 2) player.damage = Math.min(100, player.damage + (0.6 + (player.water - WATER.hot) * 0.12) * dt);
    }
    function waterColor() { return player.water >= WATER.hot ? '#ef4444' : player.water >= WATER.warn ? '#f59e0b' : '#38bdf8'; }

    // ---- Pit stall: drive in and out on a curve, nose first ----
    let pitPath = null, towExtra = 0;
    const PIT_IN = 46 * PX_M, PIT_OUT = 36 * PX_M;
    function startPitPath(x1, y1) { pitPath = { x0: player.x, y0: player.y, x1, y1 }; }
    function followPitPath(dt) {
      const p = pitPath, L = Math.max(1, p.x1 - p.x0); player.x = Math.min(p.x1, player.x + player.speed * Math.cos(player.heading - Math.PI / 2) * dt);
      const u = Math.max(0, Math.min(1, (player.x - p.x0) / L)); player.y = p.y0 + (p.y1 - p.y0) * u * u * (3 - 2 * u);
      const want = Math.PI / 2 + Math.atan((p.y1 - p.y0) / L * 6 * u * (1 - u));
      player.heading += angleDiff(want, player.heading) * Math.min(1, dt * 12); player.yaw = 0; player.slide = 0;
      return u;
    }
    /** Wrecked car: the tow truck brings it to the stall. The lap is lost. */
    function towToPits() {
      if (!player || chiefOn || player.damage < 100 || pitState !== 'track' || racePhase !== 'racing') return;
      const t = TRACKS[selectedTrack]; player.x = t.pitStallX - 2 * PX_M; player.y = t.pitLaneY - 44; player.heading = Math.PI / 2; player.speed = 6 * PX_M;
      player.halfway = false; player.splineIdx = nearestIndexOn(spline, player.x, player.y, -1); player.ovalIdx = undefined;
      towExtra = 10; startPitPath(t.pitStallX, t.pitLaneY - 44); pitState = 'entering_stall';
    }

    // ---- HUD and settings panel ----
    const waterPill = document.getElementById('water-pill'), towBtn = document.getElementById('tow-btn'), setPanel = document.getElementById('settings-panel');
    function updateDriveHud() {
      const t = `WATER ${Math.round(player.water)}°`; if (waterPill.textContent !== t) { waterPill.textContent = t; waterPill.style.color = waterColor(); }
      const show = player.damage >= 100 && pitState === 'track' ? 'block' : 'none'; if (towBtn.style.display !== show) towBtn.style.display = show;
    }
    function resetDriving() { warnedWater = 0; pitPath = null; towExtra = 0; }
    function settingsOpen() { return setPanel.classList.contains('open'); }
    function syncSettings(save = true) {
      sfx.setVolume(settings.volume); document.getElementById('vol-slider').value = Math.round(settings.volume * 100); document.getElementById('vol-num').textContent = Math.round(settings.volume * 100) + '%';
      document.getElementById('steer-slider').value = Math.round(settings.steer * 100); document.getElementById('steer-num').textContent = Math.round(settings.steer * 100) + '%';
      for (const b of setPanel.querySelectorAll('[data-set]')) b.classList.toggle('selected', settings[b.dataset.set] === b.dataset.val);
      if (save) try { localStorage.setItem('apexSettings', JSON.stringify(settings)); } catch (_) {}
    }
    function toggleSettings(on = !settingsOpen()) { setPanel.classList.toggle('open', on); if (on) sfx.init(); }
    document.getElementById('vol-slider').addEventListener('input', (e) => { settings.volume = e.target.value / 100; if (sfx.muted) muteBtn.click(); syncSettings(); });
    document.getElementById('steer-slider').addEventListener('input', (e) => { settings.steer = e.target.value / 100; syncSettings(); });
    for (const b of setPanel.querySelectorAll('[data-set]')) b.addEventListener('click', () => { settings[b.dataset.set] = b.dataset.val; if (b.dataset.set === 'shade') C3.autoLow = false; syncSettings(); });
    for (const id of ['set-btn', 'menu-set-btn', 'set-close']) document.getElementById(id).addEventListener('click', () => toggleSettings(id === 'set-close' ? false : undefined));
    towBtn.addEventListener('click', towToPits);
    window.addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (k === 'escape') toggleSettings(raceActive || settingsOpen() ? undefined : false); if (k === 't') towToPits(); });
    syncSettings(false);

    