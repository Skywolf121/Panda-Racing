// =========================================================================
    // 3. 2026 NASCAR CUP SERIES GRID (36 CHARTERED + 4 OPEN ENTRIES) & TRACKS
    // =========================================================================
    const CAR_LEN = 96;
    let OBB_HALF_W = 20.0;                       // set in startRace(): the MX-5 is narrower
    let OBB_HALF_L = 45.5;                       // set in startRace(): Gen 5 cars are 31 cm longer
    let BASE_TOP_SPEED = 90.3 * 19.6;   // 202 mph at 19.6 px per metre

    // Authentic 2026 NASCAR Cup Series car numbers & manufacturers
    const GRID_2026 = [
      { number: '11', make: 'toyota', skill: 1.016 }, // Denny Hamlin
      { number: '5',  make: 'chevy',  skill: 1.016 }, // Kyle Larson
      { number: '12', make: 'ford',   skill: 1.015 }, // Ryan Blaney
      { number: '20', make: 'toyota', skill: 1.015 }, // Christopher Bell
      { number: '45', make: 'toyota', skill: 1.014 }, // Tyler Reddick
      { number: '24', make: 'chevy',  skill: 1.014 }, // William Byron
      { number: '22', make: 'ford',   skill: 1.013 }, // Joey Logano
      { number: '19', make: 'toyota', skill: 1.013 }, // Chase Briscoe
      { number: '9',  make: 'chevy',  skill: 1.012 }, // Chase Elliott
      { number: '1',  make: 'chevy',  skill: 1.011 }, // Ross Chastain
      { number: '54', make: 'toyota', skill: 1.010 }, // Ty Gibbs
      { number: '23', make: 'toyota', skill: 1.009 }, // Bubba Wallace
      { number: '6',  make: 'ford',   skill: 1.009 }, // Brad Keselowski
      { number: '17', make: 'ford',   skill: 1.008 }, // Chris Buescher
      { number: '48', make: 'chevy',  skill: 1.008 }, // Alex Bowman
      { number: '2',  make: 'ford',   skill: 1.007 }, // Austin Cindric
      { number: '60', make: 'ford',   skill: 1.007 }, // Ryan Preece
      { number: '88', make: 'chevy',  skill: 1.006 }, // Connor Zilisch
      { number: '97', make: 'chevy',  skill: 1.005 }, // Shane van Gisbergen
      { number: '77', make: 'chevy',  skill: 1.005 }, // Carson Hocevar
      { number: '21', make: 'ford',   skill: 1.004 }, // Josh Berry
      { number: '7',  make: 'chevy',  skill: 1.004 }, // Daniel Suarez
      { number: '3',  make: 'chevy',  skill: 1.003 }, // Austin Dillon
      { number: '8',  make: 'chevy',  skill: 1.003 }, // RCR #8
      { number: '71', make: 'chevy',  skill: 1.002 }, // Michael McDowell
      { number: '34', make: 'ford',   skill: 1.001 }, // Todd Gilliland
      { number: '38', make: 'ford',   skill: 1.001 }, // Zane Smith
      { number: '4',  make: 'ford',   skill: 1.000 }, // Noah Gragson
      { number: '47', make: 'chevy',  skill: 1.000 }, // Ricky Stenhouse Jr.
      { number: '16', make: 'chevy',  skill: 0.999 }, // AJ Allmendinger
      { number: '43', make: 'toyota', skill: 0.999 }, // Erik Jones
      { number: '42', make: 'toyota', skill: 0.998 }, // John Hunter Nemechek
      { number: '41', make: 'chevy',  skill: 0.997 }, // Cole Custer
      { number: '35', make: 'toyota', skill: 0.996 }, // Riley Herbst
      { number: '10', make: 'chevy',  skill: 0.995 }, // Ty Dillon
      { number: '51', make: 'chevy',  skill: 0.993 }, // Cody Ware
      // Open entries for 40-car full field
      { number: '67', make: 'toyota', skill: 1.006 }, // Corey Heim
      { number: '84', make: 'toyota', skill: 1.004 }, // Jimmie Johnson
      { number: '62', make: 'chevy',  skill: 0.996 }, // Beard Motorsports
      { number: '99', make: 'ford',   skill: 0.998 }, // RFK Open #99
    ];

    // Every Daytona dimension comes from the survey data; pit numbers are PIT metres * 19.6
    const TRACKS = {
      daytona: {
        id: 'daytona',
        name: 'Daytona International Speedway',
        status: 'active',
        topSpeedMph: 202,
        infieldColor: '#5a743e',
        pitLaneY: PIT.stallY * PX_M + 44,
        pitStallX: (PIT.boxX1 - PIT.boxLen / 2) * PX_M,
        miniMapScale: 0.00372,
      },
      talladega: {
        id: 'talladega',
        name: 'Talladega Superspeedway (Under Maintenance)',
        status: 'maintenance',
        trackWidth: 520,
        topSpeedMph: 208,
        infieldColor: '#477235',
        pitEntryY: 2140,
        pitLaneY: 1820,
        pitStallX: 1320,
        pitHalfW: 1700,
        miniMapScale: 0.0074,
      },
      pocono: {
        id: 'pocono',
        name: 'Pocono Raceway',
        status: 'active',
        topSpeedMph: 202,
        infieldColor: '#5a743e',
        get pitLaneY() { return PIT.stallY * PX_M + 44; },
        get pitStallX() { return (PIT.boxX1 - PIT.boxLen / 2) * PX_M; },
        miniMapScale: 0.0036,
      },
    };

    const TOD_MODES = ['day', 'sunset', 'night'];

    function angleDiff(target, current) {
      let d = target - current;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

    function smoothstep(t) {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    }

    /** Oval centreline: midway between the outer wall and the double yellow line, measured banking */
    function finishSpline(out) {
      const N = out.length;
      for (let i = 0; i < N; i++) {
        const curr = out[i], next = out[(i + 1) % N];
        const tx = next.x - curr.x, ty = next.y - curr.y, d = Math.hypot(tx, ty) || 1;
        curr.heading = Math.atan2(tx, -ty);
        curr.nx = -ty / d; curr.ny = tx / d;       // always points to the driver's right
        curr.segDist = d;
      }
      const raw = out.map((p, i) => angleDiff(out[(i + 2) % N].heading, out[(i - 2 + N) % N].heading) / (4 * p.segDist));
      for (let i = 0; i < N; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += raw[(i + k + N) % N]; out[i].curvature = s / 5; }
      return out;
    }
    function buildExactDaytonaSpline() {
      return finishSpline(DAY.oval.map(([x, y, w, b]) => ({ x: x * PX_M, y: y * PX_M, hw: w * PX_M / 2, bankDeg: b, infield: false, vMax: BASE_TOP_SPEED * 1.1 })));
    }
    /** 3.56-mile sports car course: tri-oval, infield Turns 1-6, both bankings, backstretch bus stop */
    function buildDaytonaRoadCourse() {
      const out = finishSpline(DAY.road.map(([x, y, w, b, f]) => ({ x: x * PX_M, y: y * PX_M, hw: w * PX_M / 2, bankDeg: b, infield: f === 1, vMax: 0 })));
      const N = out.length, G = 9.81 * PX_M;
      for (const p of out) {
        const mu = 1.35, t = Math.tan(p.bankDeg * Math.PI / 180), lat = G * (mu + t) / Math.max(0.2, 1 - mu * t * 0.6);
        p.vMax = Math.min(BASE_TOP_SPEED * 1.1, Math.sqrt(lat / Math.max(1e-7, Math.abs(p.curvature))));
      }
      const brake = 1.55 * G;                       // brake early enough for the next corner
      for (let pass = 0; pass < 2; pass++) for (let i = N - 1; i >= 0; i--) {
        const n = out[(i + 1) % N]; out[i].vMax = Math.min(out[i].vMax, Math.sqrt(n.vMax * n.vMax + 2 * brake * out[i].segDist));
      }
      return out;
    }
    let ovalSpline = [];
    let trackLayout = 'oval';   // 'oval' | 'road'
    function buildTrackSplineFor(track) {
      loadTrack(track.id);
      ovalSpline = buildExactDaytonaSpline();
      if (DAY.id === 'pocono') limitCornerSpeeds(ovalSpline);
      return trackLayout === 'road' ? buildDaytonaRoadCourse() : ovalSpline;
    }
    /** Move a speed toward its target with real-world acceleration and braking limits */
    function approachSpeed(v, target, rate, dt, up = 15, down = 24) {
      const dv = (target - v) * Math.min(1, dt * rate);
      return v + Math.max(-down * PX_M * dt, Math.min(up * PX_M * dt, dv));
    }
    const PIT_SPEED = 24.6 * PX_M;     // 55 mph
    const PACE_SPEED = 33.5 * PX_M;    // 75 mph
    const GRASS_SPEED = 27 * PX_M;


    // =========================================================================
    // 4. GAME STATE & MENU NAVIGATION
    // =========================================================================
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    const lightCanvas = document.createElement('canvas');
    const lctx = lightCanvas.getContext('2d');
    const LIGHT_SCALE = 0.5;

    let selectedTrack = 'daytona';
    let selectedCar = 'chevy';
    let startType = 'rolling';
    let cameraMode = 'cockpit'; // 'cockpit' | 'chase3d' | 'chase' | 'north'
    let mapViewMode = false;
    let fieldSize = 36;
    let raceLaps = 8;
    let timeOfDay = 'night';
    let pitStrategy = '4tires';
    let raceActive = false;

    let racePhase = 'racing';
    let startTimer = 0;
    let standingGoDelay = 4.5;
    let lastBeepStep = -1;
    let greenBannerTimer = 0;
    let raceElapsed = 0;

    let spline = [];
    let stadiumLights = [];
    let cars = [];
    let player = null;
    let skidMarks = [];
    let sparks = [];
    let smokePuffs = [];
    let camX = 0, camY = 0, camAngle = Math.PI / 2, camZoom = 0.42, camScreenY = 0.66;

    // Smooth Pit Stop State Machine
    let pitState = 'track'; // 'track' | 'pitlane' | 'entering_stall' | 'servicing' | 'exiting_stall'
    let pitTimer = 0;
    let pitDuration = 4.6;
    let stallCooldown = 0;
    let stallExitTimer = 0;
    let carJackLift = 0, carJackSide = 1;   // side on the jack: 1 right, -1 left
    let playedGunSteps = new Set();

    // DOM elements
    const raceHudRoot = document.getElementById('race-hud-root');
    const hudPos = document.getElementById('hud-pos');
    const hudLap = document.getElementById('hud-lap');
    const hudMph = document.getElementById('hud-mph');
    const barTires = document.getElementById('bar-tires');
    const barFuel = document.getElementById('bar-fuel');
    const txtTires = document.getElementById('txt-tires');
    const txtFuel = document.getElementById('txt-fuel');
    const aeroBadge = document.getElementById('aero-badge');
    const draftBar = document.getElementById('draft-bar');
    const bankPill = document.getElementById('bank-pill');
    const startGantry = document.getElementById('start-gantry');
    const gantryText = document.getElementById('gantry-text');
    const pitCard = document.getElementById('pit-card');
    const pitTitle = document.getElementById('pit-title');
    const pitProgWrap = document.getElementById('pit-progress-wrap');
    const pitProgFill = document.getElementById('pit-progress-fill');
    const pitPills = document.getElementById('pit-pills');
    const menuOverlay = document.getElementById('menu-overlay');
    const menuBreadcrumb = document.getElementById('menu-breadcrumb');
    const statusBanner = document.getElementById('status-banner');
    const previewCanvas = document.getElementById('preview-canvas');
    const pctx = previewCanvas.getContext('2d');
    const showcaseModel = document.getElementById('showcase-model');
    const camBtn = document.getElementById('cam-btn');
    const mapBtn = document.getElementById('map-btn');
    const todBtn = document.getElementById('tod-btn');
    const muteBtn = document.getElementById('mute-btn');

    function showMenuScreen(screenId, breadcrumbHtml) {
      document.querySelectorAll('.menu-screen').forEach((s) => s.classList.remove('active'));
      document.getElementById(screenId).classList.add('active');
      menuBreadcrumb.innerHTML = breadcrumbHtml;
    }

    function bindLayoutChoices() { bindChoiceGroup('#layout-choices', 'layout', (v) => { trackLayout = v; }); }
    document.getElementById('btn-disc-oval').addEventListener('click', () => {
      showMenuScreen('screen-oval-series', 'DISCIPLINES / <b>OVAL SERIES</b>');
    });
    document.getElementById('btn-back-disciplines').addEventListener('click', () => {
      showMenuScreen('screen-disciplines', '<b>DISCIPLINES</b>');
    });
    /** Race setup page of the chosen series, with its own path at the top */
    function showRaceSetup() {
      const road = !!getActiveSeries().road, name = { gen5: '2010s GEN 5', mx5: 'MAZDA MX-5 CUP' }[selectedSeries] || 'MODERN';
      showMenuScreen('screen-race-setup', `DISCIPLINES / ${road ? 'ROAD' : 'OVAL'} / <b>${name} SETUP</b>`);
    }
    /**
     * Choose a series. Oval and road racing each keep their own layout, grid size, laps and lighting,
     * so trying a road race does not change how your oval races were set up.
     */
    const SETUP = { now: 'oval', oval: { layout: 'oval', field: 36, laps: 8, tod: 'night', grids: [20, 36, 40], lapSet: [5, 8, 15] }, road: { layout: 'road', field: 20, laps: 3, tod: 'day', grids: [12, 20, 30], lapSet: [3, 5, 8] } };
    function pickSeries(id) {
      selectedSeries = id; const ser = getActiveSeries(), kind = ser.road ? 'road' : 'oval', select = (group, attr, v) => document.querySelectorAll(`#${group} .choice-btn`).forEach((b) => b.classList.toggle('selected', b.dataset[attr] === String(v)));
      if (kind !== SETUP.now) {
        Object.assign(SETUP[SETUP.now], { layout: trackLayout, field: fieldSize, laps: raceLaps, tod: timeOfDay }); SETUP.now = kind;
        const s = SETUP[kind]; trackLayout = s.layout; fieldSize = s.field; raceLaps = s.laps; timeOfDay = s.tod;
        document.querySelectorAll('#grid-choices .choice-btn').forEach((b, i) => { b.dataset.grid = b.textContent = s.grids[i]; }); document.querySelectorAll('#lap-choices .choice-btn').forEach((b, i) => { b.dataset.laps = b.textContent = s.lapSet[i]; });
        select('grid-choices', 'grid', fieldSize); select('lap-choices', 'laps', raceLaps); select('layout-choices', 'layout', trackLayout); select('tod-choices', 'tod', timeOfDay); syncTodUI();
        document.getElementById('layout-block').style.display = ser.road ? 'none' : ''; document.getElementById('car-title').textContent = ser.road ? 'Paint Scheme' : 'Manufacturer';
      }
      document.querySelectorAll('#car-choices .choice-btn').forEach((b) => { const t = b.dataset.stock = b.dataset.stock || b.innerHTML, l = ser.buttons && ser.buttons[b.dataset.car]; b.innerHTML = l ? `${l[0]}<small>${l[1]}</small>` : t; });
      syncSeriesUI(); showRaceSetup();
    }
    function syncSeriesUI() {
      const ser = getActiveSeries();
      const sEl = document.getElementById('showcase-series');
      const spEl = document.getElementById('showcase-spec');
      if (sEl) sEl.textContent = ser.label;
      if (showcaseModel) showcaseModel.textContent = (ser.models && ser.models[selectedCar]) || CAR_NAMES[selectedCar];
      if (spEl) spEl.textContent = ser.specLine;
      renderPreviewCar();
    }
    document.getElementById('btn-series-modern').addEventListener('click', () => {
      pickSeries('modern');
    });
    document.getElementById('btn-series-gen5').addEventListener('click', () => {
      pickSeries('gen5');
    });
    document.getElementById('btn-series-mx5').addEventListener('click', () => {
      pickSeries('mx5');
    });
    document.getElementById('btn-disc-road').addEventListener('click', () => {
      showMenuScreen('screen-road-series', 'DISCIPLINES / <b>ROAD SERIES</b>');
    });
    document.getElementById('btn-back-road').addEventListener('click', () => {
      showMenuScreen('screen-disciplines', '<b>DISCIPLINES</b>');
    });
    bindLayoutChoices();
    document.getElementById('btn-back-series').addEventListener('click', () => {
      const road = !!getActiveSeries().road;
      showMenuScreen(road ? 'screen-road-series' : 'screen-oval-series', `DISCIPLINES / <b>${road ? 'ROAD' : 'OVAL'} SERIES</b>`);
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lightCanvas.width = Math.max(1, Math.floor(window.innerWidth * LIGHT_SCALE));
      lightCanvas.height = Math.max(1, Math.floor(window.innerHeight * LIGHT_SCALE));
    }
    window.addEventListener('resize', resize);
    resize();

    // Controls: Left = Left, Right = Right ALWAYS
    let steerInput = 0;
    const keys = new Set();
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      keys.add(k);
      if (k === 'r' && raceActive && player && racePhase === 'racing' && pitState === 'track') resetPlayerToTrack();
      if (k === 'c' && raceActive && !e.repeat) nextCamera();
      if (k === 'm' && raceActive) { mapViewMode = !mapViewMode; mapBtn.classList.toggle('active-mode', mapViewMode); }
    });
    window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

    const zone = document.getElementById('thumbstick-zone');
    const puck = document.getElementById('thumbstick-puck');
    let activePointer = null;

    function updateStick(e) {
      const rect = zone.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const maxR = 48;
      const clamped = Math.min(Math.hypot(dx, dy), maxR);
      const ang = Math.atan2(dy, dx);
      const px = Math.cos(ang) * clamped;
      const py = Math.sin(ang) * clamped;
      puck.style.transform = `translate(${px}px, ${py}px)`;
      steerInput = px / maxR;
    }

    zone.addEventListener('pointerdown', (e) => {
      sfx.init();
      activePointer = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      updateStick(e);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === activePointer) updateStick(e);
    });
    function resetStick() {
      activePointer = null;
      steerInput = 0;
      puck.style.transform = 'translate(0px, 0px)';
      zone.style.borderColor = 'rgba(56, 189, 248, 0.8)';
    }
    zone.addEventListener('pointerup', resetStick);
    zone.addEventListener('pointercancel', resetStick);

    // Sync UI helpers
    function syncTodUI() {
      todBtn.textContent = timeOfDay.toUpperCase();
      document.querySelectorAll('#tod-choices .choice-btn').forEach((b) => {
        b.classList.toggle('selected', b.dataset.tod === timeOfDay);
      });
    }
    function syncCamUI() {
      camBtn.textContent = { cockpit: 'IN-CAR', chase3d: '3RD PERSON', chase: 'CHASE', north: 'NORTH' }[cameraMode] || 'CHASE';
      camBtn.classList.toggle('active-mode', cameraMode !== 'north');
      document.querySelectorAll('#cam-choices .choice-btn').forEach((b) => {
        b.classList.toggle('selected', b.dataset.cam === cameraMode);
      });
    }

    function bindChoiceGroup(selector, attr, cb) {
      document.querySelectorAll(`${selector} .choice-btn`).forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          document.querySelectorAll(`${selector} .choice-btn`).forEach((b) => b.classList.remove('selected'));
          btn.classList.add('selected');
          cb(btn.dataset[attr]);
        });
      });
    }

    bindChoiceGroup('#track-choices', 'track', (v) => {
      selectedTrack = v; const p = v === 'pocono', small = (k) => document.querySelector(`#layout-choices [data-layout="${k}"] small`);
      document.getElementById('layout-title').textContent = p ? 'Pocono Layout' : 'Daytona Layout';
      small('oval').textContent = p ? '2.50 mi • 3 turns: 14°, 8°, 6°' : '2.50 mi • 31° banking';
      small('road').textContent = p ? '2.5 mi • Turns 1 + 2, then infield' : '3.56 mi • infield + bus stop';
    });
    bindChoiceGroup('#start-choices', 'start', (v) => { startType = v; });
    bindChoiceGroup('#cam-choices', 'cam', (v) => { cameraMode = v; syncCamUI(); });
    bindChoiceGroup('#grid-choices', 'grid', (v) => { fieldSize = parseInt(v, 10); });
    bindChoiceGroup('#lap-choices', 'laps', (v) => { raceLaps = parseInt(v, 10); });
    bindChoiceGroup('#tod-choices', 'tod', (v) => { timeOfDay = v; syncTodUI(); });
    bindChoiceGroup('#car-choices', 'car', (v) => {
      selectedCar = v;
      renderPreviewCar();
      syncSeriesUI();
    });

    function nextCamera() {
      mapViewMode = false;
      mapBtn.classList.remove('active-mode');
      cameraMode = { cockpit: 'chase3d', chase3d: 'chase', chase: 'north', north: C3.failed ? 'chase' : 'cockpit' }[cameraMode] || 'chase';
      syncCamUI();
    }
    camBtn.addEventListener('click', nextCamera);
    mapBtn.addEventListener('click', () => {
      mapViewMode = !mapViewMode;
      mapBtn.classList.toggle('active-mode', mapViewMode);
    });

    todBtn.addEventListener('click', () => {
      const idx = (TOD_MODES.indexOf(timeOfDay) + 1) % TOD_MODES.length;
      timeOfDay = TOD_MODES[idx];
      syncTodUI();
    });

    muteBtn.addEventListener('click', () => {
      sfx.init();
      sfx.setMuted(!sfx.muted);
      muteBtn.textContent = sfx.muted ? 'MUTE' : 'SFX';
      muteBtn.classList.toggle('muted', sfx.muted);
    });

    document.querySelectorAll('#pit-controls .pit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#pit-controls .pit-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        pitStrategy = btn.dataset.strat;
      });
    });

    document.getElementById('garage-btn').addEventListener('click', () => {
      raceActive = false;
      sfx.update(false, 0, 0, 0, 'track', 'racing');
      statusBanner.style.display = 'none';
      raceHudRoot.style.display = 'none';
      showRaceSetup();
      menuOverlay.style.display = 'flex';
    });

    function setGantryLeds(states) {
      for (let i = 0; i < 5; i++) {
        const el = document.getElementById(`led-${i}`);
        el.className = 'gantry-led' + (states[i] ? ' ' + states[i] : '');
      }
    }

    let resetDamagePending = false;
    let viewZoom = 1;                            // mouse wheel or + / - in the overhead views
    function zoomView(k) { viewZoom = Math.max(0.6, Math.min(3, viewZoom * k)); }
    window.addEventListener('wheel', (e) => { if (raceActive && (cameraMode !== 'cockpit' && cameraMode !== 'chase3d') && !settingsOpen()) zoomView(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: true });
    window.addEventListener('keydown', (e) => { if (raceActive && (cameraMode !== 'cockpit' && cameraMode !== 'chase3d')) { if (e.key === '=' || e.key === '+') zoomView(1.15); if (e.key === '-') zoomView(1 / 1.15); } });
    function startRace() {
      sfx.init();
      if (!TRACKS[selectedTrack] || TRACKS[selectedTrack].status !== 'active') selectedTrack = 'daytona';
      const track = TRACKS[selectedTrack];
      spline = buildTrackSplineFor(track);
      stadiumLights = buildLights();
      BASE_TOP_SPEED = 90.3 * PX_M * getActiveSeries().topSpeedMult;
      OBB_HALF_L = 45.5 * (getActiveSeries().carLengthM || 4.92) / 4.92; OBB_HALF_W = 20 * (getActiveSeries().carWidthM || 1.98) / 1.98;
      if (roadRacing()) { ROAD_NOW = { ...ROAD, ...getActiveSeries().road }; buildRoadLine(); }
      SurfaceHistory.clear();
      skidMarks = [];
      sparks = [];
      smokePuffs = [];
      pitState = 'track';
      pitTimer = 0;
      stallCooldown = 0;
      stallExitTimer = 0;
      carJackLift = 0;
      mapViewMode = false;
      mapBtn.classList.remove('active-mode');
      camZoom = 0.42;
      cars = [];

      startTimer = 0;
      lastBeepStep = -1;
      greenBannerTimer = 0;
      raceElapsed = 0;
      if (startType === 'rolling') {
        racePhase = 'rolling_pace';
      } else {
        racePhase = 'standing_hold';
        standingGoDelay = 3.85 + Math.random() * 0.85;
      }

      const grid = getActiveSeries().grid || GRID_2026, paints = getActiveSeries().liveries || AI_LIVERIES;
      const aiCount = Math.min(grid.length, fieldSize - 1);
      const baseGridOffset = startType === 'rolling' ? 46 : 3;
      const rowSpacing = 3; // 9 m per row (nodes are 3 m apart)
      const initSpeed = startType === 'rolling' ? PACE_SPEED : 0;

      resetDamagePending = true;
      // Player starts mid-pack so you immediately get thrilling pack racing!
      const playerGridSlot = Math.min(aiCount, Math.floor(fieldSize * 0.48));
      let aiIdx = 0;

      for (let slot = 0; slot < fieldSize; slot++) {
        const row = Math.floor(slot / 2);
        const startIdx = (spline.length - baseGridOffset - row * rowSpacing + spline.length * 2) % spline.length;
        const lane = slot % 2 === 0 ? -42 : 42;
        const f = spline[startIdx];

        if (slot === playerGridSlot) {
          player = {
            isPlayer: true,
            make: selectedCar,
            number: '26',
            livery: playerLivery(selectedCar),
            x: f.x + f.nx * lane,
            y: f.y + f.ny * lane,
            heading: f.heading,
            speed: initSpeed,
            slipAngle: 0,
            tires: 100,
            fuel: 100,
            lap: 1,
            splineIdx: startIdx,
            totalProgress: -row * rowSpacing - (slot % 2) * 0.2,
            towStrength: 0,
            pushedStrength: 0,
            sideDraftGain: 0,
            sideDraftDrag: 0,
            slingshotCharge: 0,
            bumpBoost: 0,
            beingPushedTimer: 0,
            pushingTimer: 0,
            aeroMode: 'clean',
            gripLoad: 0,
            currentBankDeg: f.bankDeg,
            vx: Math.sin(f.heading) * initSpeed,
            vy: -Math.cos(f.heading) * initSpeed,
            angVel: 0,
            spinTimer: 0,
            recoverTimer: 0,
            packDensity: 0,
            trainTow: 0,
            contactDragTimer: 0,
            damage: 0, flat: null, slide: 0, spin: null, spinOff: 0, rubT: 0, wallT: 0, wheel: 0, yaw: 0, water: WATER.base,
          };
          cars.push(player);
        } else {
          const driver = grid[aiIdx % grid.length];
          aiIdx++;
          cars.push({
            isPlayer: false,
            make: driver.make,
            number: driver.number,
            livery: paints[(aiIdx - 1) % paints.length],
            x: f.x + f.nx * lane,
            y: f.y + f.ny * lane,
            heading: f.heading,
            speed: initSpeed,
            slipAngle: 0,
            tires: 100,
            fuel: 100,
            lap: 1,
            splineIdx: startIdx,
            totalProgress: -row * rowSpacing - (slot % 2) * 0.2,
            baseLane: lane,
            aiLaneOffset: lane,
            aiSkill: 1 + (driver.skill - 1) * 0.52,
            towStrength: 0,
            pushedStrength: 0,
            sideDraftGain: 0,
            sideDraftDrag: 0,
            slingshotCharge: 0,
            bumpBoost: 0,
            beingPushedTimer: 0,
            pushingTimer: 0,
            aeroMode: 'clean',
            vx: Math.sin(f.heading) * initSpeed,
            vy: -Math.cos(f.heading) * initSpeed,
            angVel: 0,
            spinTimer: 0,
            recoverTimer: 0,
            packDensity: 0,
            trainTow: 0,
            contactDragTimer: 0,
          });
        }
      }

      camX = player.x;
      camY = player.y;
      camAngle = cameraMode !== 'north' ? player.heading : 0;
      camScreenY = cameraMode !== 'north' ? 0.66 : 0.50;

      menuOverlay.style.display = 'none';
      statusBanner.style.display = 'none';
      raceHudRoot.style.display = 'block';
      pitCard.style.display = 'none';
      startGantry.style.display = 'flex';
      setGantryLeds([null, null, null, null, null]);
      raceActive = true;
    }

    document.getElementById('start-btn').addEventListener('click', startRace);

    function updateStartSequence(dt) {
      if (racePhase === 'standing_hold') {
        startTimer += dt;
        const litCount = Math.min(5, Math.floor(startTimer / 0.65) + 1);
        if (litCount > lastBeepStep && litCount <= 5) {
          lastBeepStep = litCount;
          sfx.playBeep(false);
        }
        const leds = [];
        for (let i = 0; i < 5; i++) leds.push(i < litCount ? 'red' : null);
        setGantryLeds(leds);
        gantryText.textContent = litCount < 5 ? 'STANDING START — HOLD BRAKES' : 'WAIT FOR LIGHTS OUT...';

        if (startTimer >= standingGoDelay) {
          racePhase = 'racing';
          greenBannerTimer = 1.6;
          setGantryLeds(['green', 'green', 'green', 'green', 'green']);
          gantryText.textContent = 'LIGHTS OUT — GO! GO! GO!';
          sfx.playBeep(true);
        }
      } else if (racePhase === 'rolling_pace') {
        startTimer += dt;
        if (startTimer < 1.4) {
          setGantryLeds(['amber', 'amber', 'amber', 'amber', 'amber']);
          gantryText.textContent = 'ROLLING START — HOLD 75 MPH';
        } else if (startTimer < 3.8) {
          const rem = Math.ceil(3.8 - startTimer);
          if (rem !== lastBeepStep) {
            lastBeepStep = rem;
            sfx.playBeep(false);
          }
          const lit = 4 - rem;
          setGantryLeds([
            lit >= 1 ? 'amber' : null,
            lit >= 2 ? 'amber' : null,
            lit >= 3 ? 'amber' : null,
            lit >= 2 ? 'amber' : null,
            lit >= 1 ? 'amber' : null,
          ]);
          gantryText.textContent = `RESTART ZONE — GREEN IN ${rem}...`;
        } else {
          racePhase = 'racing';
          greenBannerTimer = 1.6;
          setGantryLeds(['green', 'green', 'green', 'green', 'green']);
          gantryText.textContent = 'GREEN FLAG! GO! GO! GO!';
          sfx.playBeep(true);
        }
      } else {
        raceElapsed += dt;
        if (greenBannerTimer > 0) {
          greenBannerTimer -= dt;
          if (greenBannerTimer <= 0) startGantry.style.display = 'none';
        }
      }
    }

    // =========================================================================
    // 5. PACK AERODYNAMICS + BUMP DRAFTING
    // =========================================================================
    function computePackAerodynamics(dt) {
      for (const c of cars) {
        c.towStrength = 0;
        c.trainTow = 0;
        c.pushedStrength = 0;
        c.sideDraftGain = 0;
        c.sideDraftDrag = 0;
        c.bumpBoost = Math.max(0, c.bumpBoost - 1.15 * dt);
        c.beingPushedTimer = Math.max(0, c.beingPushedTimer - dt);
        c.pushingTimer = Math.max(0, c.pushingTimer - dt);
        c.contactDragTimer = Math.max(0, c.contactDragTimer - dt);
      }

      if (racePhase !== 'racing') return;

      for (let i = 0; i < cars.length; i++) {
        const a = cars[i];
        if ((a.isPlayer && pitState !== 'track') || a.spinTimer > 0) continue;
        const afx = Math.sin(a.heading), afy = -Math.cos(a.heading);
        const arx = Math.cos(a.heading), ary = Math.sin(a.heading);
        let aheadInWake = 0;

        for (let j = 0; j < cars.length; j++) {
          if (i === j) continue;
          const b = cars[j];
          if ((b.isPlayer && pitState !== 'track') || b.spinTimer > 0) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 700 * 700 || d2 < 80) continue;

          const fwd = dx * afx + dy * afy;
          const lat = Math.abs(dx * arx + dy * ary);

          // Extended superspeedway wake (~6.5 car lengths) so packs stay together naturally
          if (fwd > 70 && fwd < 680 && lat < 58) {
            const distNorm = 1 - (fwd - 70) / 610;
            const latNorm = 1 - lat / 58;
            const tow = Math.pow(distNorm, 0.85) * Math.pow(latNorm, 0.75);
            if (tow > a.towStrength) a.towStrength = tow;
            if (tow > 0.18) aheadInWake++;

            if (fwd < 185 && lat < 36) {
              const pushVal = (1 - (fwd - 70) / 115) * (1 - lat / 36);
              if (pushVal > b.pushedStrength) b.pushedStrength = pushVal;
            }
          }

          if (fwd > 12 && fwd < 90 && lat >= 36 && lat <= 92) {
            const sd = 1 - (lat - 36) / 56;
            if (sd > a.sideDraftGain) a.sideDraftGain = sd;
            if (sd > b.sideDraftDrag) b.sideDraftDrag = sd;
          }
        }
        // Multi-car drafting line bonus (2+ cars ahead in your lane builds a steady pack pull)
        if (aheadInWake >= 2) {
          a.trainTow = Math.min(1, (aheadInWake - 1) * 0.45);
        }
      }

      for (const c of cars) {
        if (c.towStrength > 0.16 || c.pushingTimer > 0) {
          c.slingshotCharge = Math.min(1, c.slingshotCharge + Math.max(c.towStrength, 0.45) * 0.45 * dt);
        } else {
          c.slingshotCharge = Math.max(0, c.slingshotCharge - 0.52 * dt);
        }

        if (c.pushingTimer > 0 || c.bumpBoost > 0.35) c.aeroMode = 'bumpdraft';
        else if (c.sideDraftGain > 0.25) c.aeroMode = 'sidedraft';
        else if (c.towStrength > 0.16) c.aeroMode = 'draft';
        else if (c.slingshotCharge > 0.22) c.aeroMode = 'slingshot';
        else if (c.pushedStrength > 0.25) c.aeroMode = 'tandem';
        else c.aeroMode = 'clean';
      }
    }

    function getAeroSpeedMultiplier(c) {
      // Realistic superspeedway drafting: strong enough to reel in the pack from 6 car lengths,
      // smooth enough to never feel like an arcade turbo boost
      const aeroK = getActiveSeries().aeroDraftMult;
      let mult = 0.946 + (1 - aeroK) * 0.018;
      mult += c.towStrength * 0.068 * aeroK;
      mult += c.trainTow * 0.018 * aeroK;
      mult += c.pushedStrength * 0.026 * aeroK;
      mult += c.bumpBoost * 0.030 * aeroK;
      if (c.towStrength < 0.18 && c.slingshotCharge > 0.05) {
        mult += c.slingshotCharge * 0.026 * aeroK;
      }
      mult += c.sideDraftGain * 0.016 * aeroK;
      mult -= c.sideDraftDrag * 0.028 * aeroK;
      if (c.contactDragTimer > 0) {
        mult -= 0.048 * Math.min(1, c.contactDragTimer);
      }
      return mult;
    }

    // =========================================================================
    // 6. ZERO-CLIPPING OBB SAT COLLISION SOLVER
    // =========================================================================
    function spawnSparks(x, y, count = 6) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 180;
        sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.16 + Math.random() * 0.20,
          maxLife: 0.36,
        });
      }
      if (sparks.length > 90) sparks.splice(0, sparks.length - 90);
    }

    function testOBB(a, b) {
      const afx = Math.sin(a.heading), afy = -Math.cos(a.heading);
      const arx = Math.cos(a.heading), ary = Math.sin(a.heading);
      const bfx = Math.sin(b.heading), bfy = -Math.cos(b.heading);
      const brx = Math.cos(b.heading), bry = Math.sin(b.heading);
      const tx = b.x - a.x, ty = b.y - a.y;

      const axes = [[arx, ary], [afx, afy], [brx, bry], [bfx, bfy]];
      let minOverlap = Infinity, bestNx = 0, bestNy = 0;

      for (let k = 0; k < 4; k++) {
        const ax = axes[k][0], ay = axes[k][1];
        const dist = Math.abs(tx * ax + ty * ay);
        const rA = Math.abs(arx * ax + ary * ay) * OBB_HALF_W + Math.abs(afx * ax + afy * ay) * OBB_HALF_L;
        const rB = Math.abs(brx * ax + bry * ay) * OBB_HALF_W + Math.abs(bfx * ax + bfy * ay) * OBB_HALF_L;
        const overlap = rA + rB - dist;
        if (overlap <= 0) return null;
        if (overlap < minOverlap) {
          minOverlap = overlap;
          const sign = (tx * ax + ty * ay) < 0 ? -1 : 1;
          bestNx = ax * sign;
          bestNy = ay * sign;
        }
      }
      return { overlap: minOverlap, nx: bestNx, ny: bestNy };
    }

    function spawnSmoke(x, y, vx = 0, vy = 0, count = 2, kind = 'tire') {   // kind: tire, dust, dark, steam
      for (let i = 0; i < count; i++) {
        smokePuffs.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 18,
          vx: vx * 0.12 + (Math.random() - 0.5) * 24,
          vy: vy * 0.12 + (Math.random() - 0.5) * 24,
          radius: 9 + Math.random() * 9,
          life: 1.0 + Math.random() * 0.8, maxLife: 1.8,
          kind, v: Math.random() * 3 | 0, spin: Math.random() * 6.283,
        });
      }
      if (smokePuffs.length > 260) smokePuffs.splice(0, smokePuffs.length - 260);
    }

    /** The outer wall is hit where it really stands: measured half-width from the centreline, all the way round */
    function clampCarToWall(c, track, playSfx = false) {
      if (c.isPlayer && (pitState === 'servicing' || pitState === 'entering_stall')) return;
      c.ovalIdx = trackLayout === 'oval' && !c.isPlayer ? c.splineIdx : nearestIndexOn(ovalSpline, c.x, c.y, c.ovalIdx === undefined ? -1 : c.ovalIdx);
      const sp = ovalSpline[c.ovalIdx];
      const lat = (c.x - sp.x) * sp.nx + (c.y - sp.y) * sp.ny;
      const pen = lat - (sp.hw - OBB_HALF_W - 3);
      if (pen > 0) {
        c.x -= sp.nx * pen; c.y -= sp.ny * pen;
        if (c.spinTimer > 0) {
          // Reflect outward velocity off SAFER barrier realistically during a spin
          const vn = c.vx * sp.nx + c.vy * sp.ny;
          if (vn > 0) {
            c.vx -= 1.38 * vn * sp.nx; c.vy -= 1.38 * vn * sp.ny;
            c.vx *= 0.78; c.vy *= 0.78; c.angVel *= 0.65;
          }
          if (pen > 1.5) spawnSparks(c.x + sp.nx * 16, c.y + sp.ny * 16, 6);
        } else {
          // Scrape along the wall and get turned parallel to it
          const off = angleDiff(sp.heading, c.heading - (c.spinOff || 0));
          if (c.isPlayer) {
            const into = off < 0 ? c.speed / PX_M * Math.sin(Math.min(1.57, -off)) : 0;
            takeHit(into, WEAR.wallHit);
            rubWall(into, Math.min(1.57, Math.abs(off)));
          } else c.speed *= 1 - Math.min(0.10, 0.006 + Math.abs(Math.sin(off)) * 0.25);
          if (off < 0 && off > -1.6) c.heading += off * 0.22;
          if (playSfx && pen > 2.0) { spawnSparks(c.x + sp.nx * 20, c.y + sp.ny * 20, 4); sfx.playBump(0.45, false); }
        }
      }
      if (!c.isPlayer) {
        // Computer cars stay on the course (oval cars may dip onto the apron)
        const s = spline[c.splineIdx], l = (c.x - s.x) * s.nx + (c.y - s.y) * s.ny;
        const inn = -(s.hw + (trackLayout === 'oval' ? 70 : 24)), outl = s.hw + 24;
        const e = l < inn ? l - inn : (trackLayout === 'road' && l > outl ? l - outl : 0);
        if (e) { c.x -= s.nx * e; c.y -= s.ny * e; if (c.spinTimer > 0) { c.vx *= 0.9; c.vy *= 0.9; } }
        return;
      }
      if (!surfMask) return;
      // Player: infield walls, buildings and the lake are solid
      const fx = Math.sin(c.heading) * 40, fy = -Math.cos(c.heading) * 40;
      const blocked = (x, y) => surfaceAt(x, y) === 0 || surfaceAt(x + fx, y + fy) === 0;
      const onOval = lat > -sp.hw - 60 && lat < sp.hw + 60;
      if (!onOval && blocked(c.x, c.y) && c.safeX !== undefined) {
        const tx = c.x, ty = c.y;
        let into = 1;
        if (!blocked(tx, c.safeY)) { c.y = c.safeY; into = Math.abs(Math.cos(c.heading)); }
        else if (!blocked(c.safeX, ty)) { c.x = c.safeX; into = Math.abs(Math.sin(c.heading)); }
        else { c.x = c.safeX; c.y = c.safeY; }
        takeHit(c.speed / PX_M * into, WEAR.wallHit);
        if (playSfx) {
          if (c.speed > 160) { spawnSparks(c.x + fx, c.y + fy, 6); sfx.playBump(0.6, false); }
          c.speed *= 1 - 0.14 * into; c.stuckT = (c.stuckT || 0) + 1;
        }
        if (c.stuckT > 80) resetPlayerToTrack();
      } else { c.safeX = c.x; c.safeY = c.y; c.stuckT = 0; }
    }

    /** Put the player back on the racing line (R key, or automatically when wedged) */
    function resetPlayerToTrack() {
      const s = spline[player.splineIdx];
      player.x = s.x; player.y = s.y; player.heading = s.heading; player.speed = Math.min(PACE_SPEED, s.vMax); player.slide = 0; player.wheel = 0; player.yaw = 0; player.spin = null; player.spinOff = 0;
      player.vLat = 0; player.offT = 0; player.pedal = 0;
      if (roadRacing()) { const e = ROADLINE.e[player.splineIdx] * PX_M; player.x += s.nx * e; player.y += s.ny * e; player.speed = Math.min(player.speed, 12 * PX_M); }
      player.safeX = player.x; player.safeY = player.y; player.stuckT = 0; player.ovalIdx = undefined; pitState = 'track';
    }

    function triggerCarSpin(target, pushNx, pushNy, lateralForce, yawSign, torqueScale) {
      if (target.isPlayer) return;
      const curVx = target.spinTimer > 0 ? target.vx : Math.sin(target.heading) * target.speed;
      const curVy = target.spinTimer > 0 ? target.vy : -Math.cos(target.heading) * target.speed;
      target.vx = curVx + pushNx * lateralForce;
      target.vy = curVy + pushNy * lateralForce;
      // Realistic stock-car yaw rate (fishtail / 180-360° loop, NOT a wild spinning top)
      target.angVel = Math.max(-3.6, Math.min(3.6, target.angVel * 0.5 + yawSign * torqueScale));
      target.spinTimer = Math.max(target.spinTimer, 1.35 + Math.random() * 0.45);
      target.recoverTimer = 1.6;
      target.bumpBoost = 0;
      target.beingPushedTimer = 0;
      spawnSmoke(target.x, target.y, target.vx, target.vy, 4);
    }

    function resolveCarCollisions(track) {
      if (roadRacing()) return roadContacts();
      for (const c of cars) c.packDensity = 0;
      for (let i = 0; i < cars.length; i++) {
        for (let j = i + 1; j < cars.length; j++) {
          const dx = cars[j].x - cars[i].x, dy = cars[j].y - cars[i].y;
          if (dx * dx + dy * dy < 150 * 150) {
            cars[i].packDensity++;
            cars[j].packDensity++;
          }
        }
      }

      const startGraceActive = raceElapsed < 4.5;

      for (let iter = 0; iter < 4; iter++) {
        for (let i = 0; i < cars.length; i++) {
          const a = cars[i];
          if (a.isPlayer && pitState !== 'track') continue;

          for (let j = i + 1; j < cars.length; j++) {
            const b = cars[j];
            if (b.isPlayer && pitState !== 'track') continue;

            const bdx = b.x - a.x, bdy = b.y - a.y;
            if (bdx * bdx + bdy * bdy > 116 * 116) continue;

            const hit = testOBB(a, b);
            if (!hit) continue;

            const push = hit.overlap * 0.505;
            a.x -= hit.nx * push;
            a.y -= hit.ny * push;
            b.x += hit.nx * push;
            b.y += hit.ny * push;

            if (iter === 0 && racePhase === 'racing') {
              const afx = Math.sin(a.heading), afy = -Math.cos(a.heading);
              const bfx = Math.sin(b.heading), bfy = -Math.cos(b.heading);
              const headingAlign = afx * bfx + afy * bfy;
              const fwdDot = hit.nx * afx + hit.ny * afy;
              const involvesPlayer = a.isPlayer || b.isPlayer;

              const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
              const closingSpeed = -(rvx * hit.nx + rvy * hit.ny);
              if (involvesPlayer) takeCarHit(a.isPlayer ? b : a, closingSpeed / PX_M);

              if (Math.abs(fwdDot) > 0.78 && headingAlign > 0.92 && a.spinTimer <= 0 && b.spinTimer <= 0) {
                // Smooth, realistic bump draft
                const pusher = fwdDot > 0 ? a : b;
                const pushed = fwdDot > 0 ? b : a;
                const combinedPace = Math.max(pusher.speed, pushed.speed);
                if (DAY.id === 'pocono') shoveCar(pusher, pushed);
                else if (pushed.isPlayer && (pushed.flat || pushed.damage > 25)) {
                  pusher.speed = pushed.speed;             // a hurt car cannot be shoved back up to race speed
                } else {
                  pushed.speed = Math.min(BASE_TOP_SPEED * 1.055, combinedPace + 11);
                  pusher.speed = Math.min(BASE_TOP_SPEED * 1.045, Math.max(pusher.speed * 0.996, combinedPace + 2));
                }
                pushed.bumpBoost = 0.85;
                pusher.bumpBoost = Math.max(pusher.bumpBoost, 0.55);
                pushed.beingPushedTimer = 0.75;
                pusher.pushingTimer = 0.55;
                pusher.slingshotCharge = Math.min(1, pusher.slingshotCharge + 0.12);
                if (involvesPlayer) sfx.playBump(0.42, true);
              } else {
                const mx = (a.x + b.x) * 0.5;
                const my = (a.y + b.y) * 0.5;

                const longOffsetA = (mx - a.x) * afx + (my - a.y) * afy;
                const longOffsetB = (mx - b.x) * bfx + (my - b.y) * bfy;
                const sideA = hit.nx * (-afy) + hit.ny * afx;
                const sideB = (-hit.nx) * (-bfy) + (-hit.ny) * bfx;

                // Only trigger realistic spins AFTER the opening 4.5s launch window,
                // never on gentle AI-on-AI pack rubbing, and always with momentum/control cost to the striker!
                const checkSpin = (striker, victim, nxToVictim, nyToVictim, victimSide, victimLongOff) => {
                  if (victim.isPlayer || startGraceActive) return false;
                  if (victim.spinTimer > 0) {
                    victim.vx += nxToVictim * Math.max(20, closingSpeed * 0.45);
                    victim.vy += nyToVictim * Math.max(20, closingSpeed * 0.45);
                    return true;
                  }

                  // AI-on-AI stays clean unless there is an extreme T-bone / wreck impact
                  if (!striker.isPlayer) {
                    if (closingSpeed > BUMP.slam * PX_M && victim.packDensity <= 1) {
                      const yawDir = victimSide >= 0 ? -1 : 1;
                      triggerCarSpin(victim, nxToVictim, nyToVictim, 110, yawDir, 2.2);
                      return true;
                    }
                    return false;
                  }

                  // Player bashing or hooking a solo/exposed car
                  const isSoloOrExposed = victim.packDensity <= 2;
                  const leaning = raceElapsed - (victim.leanAt === undefined ? -9 : victim.leanAt) < 0.5;   // already door to door: pushing on it is not a hit
                  victim.leanAt = raceElapsed;
                  const isQuarterHook = victimLongOff < -1.3 * PX_M;
                  const hardDoorSlam = closingSpeed > BUMP.slam * PX_M;
                  const deliberateHook = isQuarterHook && closingSpeed > BUMP.hook * PX_M;

                  if (isSoloOrExposed && !leaning && (hardDoorSlam || deliberateHook)) {
                    const lever = isQuarterHook ? -1 : 1;
                    const yawDir = (victimSide >= 0 ? 1 : -1) * lever;
                    const latImpulse = Math.min(185, 85 + Math.max(0, closingSpeed) * 1.1);
                    const spinRate = 2.0 + Math.min(1.5, closingSpeed * 0.018 + (isQuarterHook ? 0.65 : 0.25));
                    triggerCarSpin(victim, nxToVictim, nyToVictim, latImpulse, yawDir, spinRate);

                    // Realistic risk/consequence: wrecking another car scrubs YOUR momentum,
                    // kicks your steering, wears your tires, and causes temporary aero/fender drag!
                    striker.speed *= 0.97;
                    striker.heading += (victimSide >= 0 ? 1 : -1) * 0.02;
                    striker.slipAngle = (victimSide >= 0 ? 0.65 : -0.65);
                    striker.tires = Math.max(0, striker.tires - 1.2);
                    striker.contactDragTimer = Math.min(3.0, striker.contactDragTimer + 0.5);
                    return true;
                  }
                  return false;
                };

                if (involvesPlayer && Math.abs(fwdDot) > 0.5 && closingSpeed > 0) {
                  const back = fwdDot > 0 ? a : b, front = fwdDot > 0 ? b : a, dv = Math.max(0, back.speed - front.speed);
                  if (!(front.rubT > 0)) { back.speed -= Math.min(dv * 0.25, back.speed * 0.1); front.speed += dv * 0.5; front.rubT = 0.35; }
                }
                const spunB = checkSpin(a, b, hit.nx, hit.ny, sideB, longOffsetB);
                const spunA = checkSpin(b, a, -hit.nx, -hit.ny, sideA, longOffsetA);

                if (!spunA) {
                  if (involvesPlayer) rubCar(a, closingSpeed / PX_M, sideA);
                  else { a.speed *= DAY.id === 'pocono' ? 0.9995 : 0.994; a.heading -= sideA * 0.012; }
                }
                if (!spunB) {
                  if (involvesPlayer) rubCar(b, closingSpeed / PX_M, sideB);
                  else { b.speed *= DAY.id === 'pocono' ? 0.9995 : 0.994; b.heading -= sideB * 0.012; }
                }

                if (spunA || spunB || hit.overlap > 1.4) {
                  spawnSparks(mx, my, (spunA || spunB) ? 10 : (involvesPlayer ? 6 : 2));
                  if (involvesPlayer) sfx.playBump(Math.min(1, (spunA || spunB) ? 0.92 : hit.overlap / 6), false);
                }
              }
            }
          }
        }
        for (const c of cars) clampCarToWall(c, track, iter === 0 && c.isPlayer);
      }
    }

    function nearestIndexOn(line, x, y, hint) {
      const n = line.length, span = hint < 0 ? n >> 1 : 40;
      let bestIdx = Math.max(0, hint), bestDist = Infinity;
      for (let off = -span; off <= span; off++) {
        const idx = (Math.max(0, hint) + off + n) % n;
        const dx = line[idx].x - x, dy = line[idx].y - y, d = dx * dx + dy * dy;
        if (d < bestDist) { bestDist = d; bestIdx = idx; }
      }
      // Lost the line (cut across the infield): search all of it
      if (hint >= 0 && bestDist > (110 * PX_M) ** 2) return nearestIndexOn(line, x, y, -1);
      return bestIdx;
    }
    function nearestSplineIndex(x, y, hint) { return nearestIndexOn(spline, x, y, hint); }

    // =========================================================================
    // 7. FLUID CHOREOGRAPHED PIT STOP SYSTEM & NEVER-STUCK EXIT LAUNCH
    // =========================================================================
    function evalPath(p, keys) {
      if (p <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
      for (let i = 0; i < keys.length - 1; i++) {
        const k0 = keys[i], k1 = keys[i + 1];
        if (p <= k1[0]) {
          const u = smoothstep((p - k0[0]) / Math.max(0.0001, k1[0] - k0[0]));
          return { x: k0[1] + (k1[1] - k0[1]) * u, y: k0[2] + (k1[2] - k0[2]) * u };
        }
      }
      const last = keys[keys.length - 1];
      return { x: last[1], y: last[2] };
    }

    function updatePitLogic(track, dt) {
      if (racePhase !== 'racing') return;
      if (stallCooldown > 0) stallCooldown -= dt;

      const pmx = player.x / PX_M, pmy = player.y / PX_M;
      const inPitRect = pmx > PIT.x0 && pmx < PIT.x1 && pmy > PIT.boxY0 - 1 && pmy < PIT.edgeY + 0.5;
      const stallX = track.pitStallX;
      const stallY = track.pitLaneY - 44;

      // 1. Smooth roll-in alignment into Stall #1
      if (pitState === 'entering_stall') {
        const left = Math.max(0, stallX - player.x);
        player.speed = Math.max(26, Math.min(player.speed, Math.sqrt(2 * 9 * PX_M * left)));
        followPitPath(dt);
        carJackLift = 0;

        pitCard.style.display = 'flex';
        pitCard.classList.remove('go');
        pitTitle.textContent = 'PULLING INTO STALL #1...';
        pitProgWrap.style.display = 'none';
        pitPills.style.display = 'none';

        if (stallX - player.x < 2) {
          player.x = stallX;
          player.y = stallY;
          player.heading = Math.PI / 2;
          player.speed = 0;
          pitState = 'servicing';
          pitTimer = 0;
          playedGunSteps.clear();
          const repairTime = pitServiceStart();
          const _pTimes = getActiveSeries().pitTimes;
          pitDuration = _pTimes[pitStrategy] || 4.8;
          pitDuration += repairTime;
        }
        return;
      }

      // 2. Fluid Choreographed Pit Service
      if (pitState === 'servicing') {
        pitTimer += realDt;
        player.speed = 0;
        const p = Math.min(1, pitTimer / pitDuration);

        // Compute smooth jack lift (car rises when jack drops on RS and LS!)
        let targetLift = 0;
        if (pitStrategy === '4tires') {
          if (p > 0.16 && p < 0.44) targetLift = 1;
          else if (p > 0.56 && p < 0.84) targetLift = 1;
        } else if (pitStrategy === '2tires') {
          if (p > 0.18 && p < 0.78) targetLift = 1;
        }
        carJackSide = pitStrategy === '4tires' && p > 0.5 ? -1 : 1;
        carJackLift += (targetLift - carJackLift) * Math.min(1, realDt * 11);

        // Trigger realistic wheel-gun audio bursts & sparks at the exact moment changers hit lugs
        const gunEvents = pitStrategy === '4tires'
          ? [['fr', 0.22, 26, 28], ['rr', 0.32, -26, 28], ['fl', 0.62, 26, -28], ['rl', 0.74, -26, -28]]
          : pitStrategy === '2tires'
          ? [['fr', 0.28, 26, 28], ['rr', 0.52, -26, 28]]
          : [];
        for (const [id, tTrig, dx, dy] of gunEvents) {
          if (p >= tTrig && !playedGunSteps.has(id)) {
            playedGunSteps.add(id);
            sfx.playWheelGun();
            spawnSparks(player.x + dx, player.y + dy, 4);
          }
        }

        // Update broadcast pit progress UI
        pitCard.style.display = 'flex';
        pitCard.classList.remove('go');
        pitTitle.textContent = `PIT SERVICE (${pitStrategy.toUpperCase()}) • ${pitTimer.toFixed(1)}s`;
        pitProgWrap.style.display = 'block';
        pitProgFill.style.width = `${Math.round(p * 100)}%`;
        pitPills.style.display = 'flex';

        const pillRS = document.getElementById('pill-rs');
        const pillLS = document.getElementById('pill-ls');
        const pillFuel = document.getElementById('pill-fuel');
        pillRS.className = 'crew-pill';
        pillLS.className = 'crew-pill';
        pillFuel.className = 'crew-pill';

        if (pitStrategy === '4tires') {
          if (p >= 0.44) pillRS.classList.add('done');
          else if (p >= 0.14) pillRS.classList.add('active');
          if (p >= 0.84) pillLS.classList.add('done');
          else if (p >= 0.54) pillLS.classList.add('active');
          if (p >= 0.86) pillFuel.classList.add('done');
          else if (p >= 0.15) pillFuel.classList.add('active');
        } else if (pitStrategy === '2tires') {
          if (p >= 0.78) pillRS.classList.add('done');
          else if (p >= 0.18) pillRS.classList.add('active');
          pillLS.textContent = 'SKIP LS';
          if (p >= 0.82) pillFuel.classList.add('done');
          else if (p >= 0.18) pillFuel.classList.add('active');
        } else {
          pillRS.textContent = 'SKIP RS';
          pillLS.textContent = 'SKIP LS';
          if (p >= 0.84) pillFuel.classList.add('done');
          else if (p >= 0.18) pillFuel.classList.add('active');
        }
        if (pitStrategy === '4tires') { pillRS.textContent = 'RIGHT SIDE'; pillLS.textContent = 'LEFT SIDE'; }
        else if (pitStrategy === '2tires') { pillRS.textContent = 'RIGHT SIDE'; }

        if (pitTimer >= pitDuration) {
          if (pitStrategy === '4tires') player.tires = 100;
          else if (pitStrategy === '2tires') player.tires = Math.min(100, player.tires + 55);
          player.fuel = 100;
          pitServiceDone();
          carJackLift = 0;
          pitState = 'exiting_stall';
          startPitPath(stallX + PIT_OUT, (PIT.laneY - 3) * PX_M);
          stallCooldown = 9.0; // Guaranteed never to re-catch Stall #1 on exit!
          pitCard.classList.add('go');
          pitTitle.textContent = `GREEN LIGHT — GO! (${pitDuration.toFixed(1)}s STOP)`;
          pitProgWrap.style.display = 'none';
          pitPills.style.display = 'none';
        }
        return;
      }

      // 3. Clean Stall Exit Launch (Fixes getting stuck in pit stall!)
      if (pitState === 'exiting_stall') {
        // Pull out nose first on a curve, up to pit road speed
        player.speed = approachSpeed(player.speed, PIT_SPEED, 2.2, dt, 6.5);
        if (player.speed < PIT_SPEED * 0.55 && Math.random() < 0.7) spawnSmoke(player.x - Math.sin(player.heading) * 34, player.y + Math.cos(player.heading) * 34, 0, 0, 1);   // rear tires spin on the way out
        if (followPitPath(dt) >= 1) {
          pitState = 'pitlane';
        }
        return;
      }

      // 4. Driving on Pit Road (55 MPH limiter, full steering control)
      if (inPitRect) {
        pitState = 'pitlane';
        pitCard.style.display = 'flex';
        pitProgWrap.style.display = 'none';
        pitPills.style.display = 'none';
        if (stallCooldown <= 0) {
          pitCard.classList.remove('go');
          pitTitle.textContent = 'PIT ROAD (55 MPH) — PULL INTO YELLOW STALL #1';
        } else {
          pitCard.classList.add('go');
          pitTitle.textContent = 'PIT EXIT — STAY LOW, BLEND ONTO THE TRACK';
        }

        if (stallX - player.x < PIT_IN && stallX - player.x > -60 && stallCooldown <= 0) {
          if (player.x > stallX - 40) player.x = stallX - 40;
          startPitPath(stallX, stallY);
          pitState = 'entering_stall';
        }
        return;
      }

      // 5. Back on Racing Surface
      pitState = 'track';
      carJackLift = 0;
      pitCard.style.display = 'none';
    }

    