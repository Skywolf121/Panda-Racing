/**
 * engine/GameApp.js
 * Panda-Racing v0.3.0 — True-Scale 2.5D Racing Engine
 *
 * - 100% track-agnostic physics, solid-mask collision & arbitrary-angle pit system
 * - Zero-flash, zero-stutter Multi-LOD Tile Pyramid (`TrackTileCache`)
 * - Persistent tire rubber, braking/spinout marks & dirt drags (`SurfaceHistory`)
 * - Dual Camera System:
 *     Style:  TUNG (tighter Tung GT3 framing + look-ahead) vs V16 (classic wide) [V]
 *     Follow: ROTATE (follows heading) vs FIXED (North-Up, no rotation)          [C]
 *     MAP:    Full-complex overhead map with landmark labels                     [M]
 *     3D:     Overhead 2.5D Start/Finish gantry & stadium light masts
 *     Reset:  Return car to racing line cleanly                                  [R]
 */
(function (global) {
  'use strict';

  const Panda = global.PandaEngine;
  const sfx = Panda.sfx;
  const CarRenderer = Panda.CarRenderer;
  const TrackRuntime = Panda.TrackRuntime;
  const TrackRenderer = Panda.TrackRenderer;
  const TrackTileCache = Panda.TrackTileCache;
  const SurfaceHistory = Panda.SurfaceHistory;
  const TrackRegistry = Panda.TrackRegistry;
  const AssetFactory = Panda.AssetFactory;
  const Proj = Panda.Projection25D;
  const DamageSystem = Panda.DamageSystem;

  const { CAR_NAMES, PLAYER_LIVERIES, AI_LIVERIES } = CarRenderer;
  const TOD_MODES = ['day', 'sunset', 'night'];

  function angleDiff(target, current) {
    let d = target - current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  const CAR_LEN = 96;
  const OBB_HALF_W = 20.0;
  const OBB_HALF_L = 45.5;

  // Dynamic true-scale speed constants updated per compiled track (default 19.6 px/m)
  let PX_M = 19.6;
  let BASE_TOP_SPEED = 90.3 * PX_M; // 202 mph
  let PIT_SPEED = 24.6 * PX_M;      // 55 mph
  let PACE_SPEED = 33.5 * PX_M;     // 75 mph
  let GRASS_SPEED = 27.0 * PX_M;

  function approachSpeed(v, target, rate, dt, up = 15, down = 24) {
    const dv = (target - v) * Math.min(1, dt * rate);
    return v + Math.max(-down * PX_M * dt, Math.min(up * PX_M * dt, dv));
  }

  const GRID_2026 = [
    { number: '11', make: 'toyota', skill: 1.016 },
    { number: '5',  make: 'chevy',  skill: 1.016 },
    { number: '12', make: 'ford',   skill: 1.015 },
    { number: '20', make: 'toyota', skill: 1.015 },
    { number: '45', make: 'toyota', skill: 1.014 },
    { number: '24', make: 'chevy',  skill: 1.014 },
    { number: '22', make: 'ford',   skill: 1.013 },
    { number: '19', make: 'toyota', skill: 1.013 },
    { number: '9',  make: 'chevy',  skill: 1.012 },
    { number: '1',  make: 'chevy',  skill: 1.011 },
    { number: '54', make: 'toyota', skill: 1.010 },
    { number: '23', make: 'toyota', skill: 1.009 },
    { number: '6',  make: 'ford',   skill: 1.009 },
    { number: '17', make: 'ford',   skill: 1.008 },
    { number: '48', make: 'chevy',  skill: 1.008 },
    { number: '2',  make: 'ford',   skill: 1.007 },
    { number: '60', make: 'ford',   skill: 1.007 },
    { number: '88', make: 'chevy',  skill: 1.006 },
    { number: '97', make: 'chevy',  skill: 1.005 },
    { number: '77', make: 'chevy',  skill: 1.005 },
    { number: '21', make: 'ford',   skill: 1.004 },
    { number: '7',  make: 'chevy',  skill: 1.004 },
    { number: '3',  make: 'chevy',  skill: 1.003 },
    { number: '8',  make: 'chevy',  skill: 1.003 },
    { number: '71', make: 'chevy',  skill: 1.002 },
    { number: '34', make: 'ford',   skill: 1.001 },
    { number: '38', make: 'ford',   skill: 1.001 },
    { number: '4',  make: 'ford',   skill: 1.000 },
    { number: '47', make: 'chevy',  skill: 1.000 },
    { number: '16', make: 'chevy',  skill: 0.999 },
    { number: '43', make: 'toyota', skill: 0.999 },
    { number: '42', make: 'toyota', skill: 0.998 },
    { number: '41', make: 'chevy',  skill: 0.997 },
    { number: '35', make: 'toyota', skill: 0.996 },
    { number: '10', make: 'chevy',  skill: 0.995 },
    { number: '51', make: 'chevy',  skill: 0.993 },
    { number: '67', make: 'toyota', skill: 1.006 },
    { number: '84', make: 'toyota', skill: 1.004 },
    { number: '62', make: 'chevy',  skill: 0.996 },
    { number: '99', make: 'ford',   skill: 0.998 },
  ];

  // Track Framework v2.1 runtime instances (cached across restarts for instant reloads!)
  const compiledCache = new Map();
  let compiledTrack = null;
  let tileCache = null;
  const surfaceHistory = new SurfaceHistory({ tileWorld: 1024, scale: 0.5 });
  let enable3D = true;

  function getActiveMeta() {
    if (compiledTrack) return compiledTrack.meta;
    const def = TrackRegistry.getActive(selectedTrack).getDefinition();
    return def ? def.meta : {
      id: 'daytona', name: 'Daytona International Speedway',
      topSpeedMph: 202, topSpeedMps: 90.3, infieldColor: '#557f3e', miniMapScale: 0.00372, pxPerMeter: 19.6,
    };
  }

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lctx = lightCanvas.getContext('2d');
  const LIGHT_SCALE = 0.5;

  let selectedTrack = 'daytona';
  let selectedCar = 'chevy';
  let startType = 'rolling';
  let cameraStyle = 'tung'; // 'tung' | 'v16'
  let cameraMode = 'chase'; // 'chase' (follow + rotate) | 'fixed' (follow without rotation)
  let mapViewMode = false;
  let fieldSize = 36;
  let raceLaps = 8;
  let timeOfDay = 'day';
  let pitStrategy = '4tires';
  let raceActive = false;

  let racePhase = 'racing';
  let startTimer = 0;
  let standingGoDelay = 4.5;
  let lastBeepStep = -1;
  let greenBannerTimer = 0;
  let raceElapsed = 0;

  let spline = [];
  let ovalSpline = [];
  let stadiumLights = [];
  let cars = [];
  let player = null;
  let sparks = [];
  let smokePuffs = [];
  let debrisFlecks = [];

  let camX = 0, camY = 0, camAngle = Math.PI / 2, camZoom = 0.52, camScreenY = 0.63;

  // Pit Stop State Machine
  let pitState = 'track';
  let pitTimer = 0;
  let pitDuration = 4.6;
  let stallCooldown = 0;
  let stallExitTimer = 0;
  let carJackLift = 0;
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

  const camStyleBtn = document.getElementById('cam-style-btn');
  const camBtn = document.getElementById('cam-btn');
  const mapBtn = document.getElementById('map-btn');
  const btn3D = document.getElementById('btn-3d');
  const todBtn = document.getElementById('tod-btn');
  const muteBtn = document.getElementById('mute-btn');

  function showMenuScreen(screenId, breadcrumbHtml) {
    document.querySelectorAll('.menu-screen').forEach((s) => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    menuBreadcrumb.innerHTML = breadcrumbHtml;
  }

  document.getElementById('btn-disc-oval').addEventListener('click', () => {
    showMenuScreen('screen-oval-series', 'DISCIPLINES / <b>OVAL SERIES</b>');
  });
  document.getElementById('btn-back-disciplines').addEventListener('click', () => {
    showMenuScreen('screen-disciplines', '<b>DISCIPLINES</b>');
  });
  document.getElementById('btn-series-modern').addEventListener('click', () => {
    showMenuScreen('screen-race-setup', 'DISCIPLINES / OVAL / <b>MODERN SETUP</b>');
  });
  document.getElementById('btn-back-series').addEventListener('click', () => {
    showMenuScreen('screen-oval-series', 'DISCIPLINES / <b>OVAL SERIES</b>');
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

  function resetPlayerToTrack() {
    if (!player || !spline.length) return;
    const s = spline[player.splineIdx];
    player.x = s.x; player.y = s.y; player.heading = s.heading;
    player.speed = Math.min(PACE_SPEED, s.vMax);
    player.safeX = s.x; player.safeY = s.y; player.stuckT = 0; player.ovalIdx = undefined;
    pitState = 'track';
  }

  // Controls & Hotkeys
  let steerInput = 0;
  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if (!raceActive) return;
    if (k === 'm') {
      mapViewMode = !mapViewMode;
      mapBtn.classList.toggle('active-mode', mapViewMode);
    } else if (k === 'c') {
      mapViewMode = false;
      mapBtn.classList.remove('active-mode');
      cameraMode = cameraMode === 'chase' ? 'fixed' : 'chase';
      syncCamUI();
    } else if (k === 'v') {
      cameraStyle = cameraStyle === 'tung' ? 'v16' : 'tung';
      syncCamStyleUI();
    } else if (k === 'r') {
      resetPlayerToTrack();
    }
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

  // Sync UI Helpers
  function syncTodUI() {
    todBtn.textContent = timeOfDay.toUpperCase();
    document.querySelectorAll('#tod-choices .choice-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.tod === timeOfDay);
    });
  }
  function syncCamStyleUI() {
    camStyleBtn.textContent = cameraStyle === 'tung' ? 'TUNG' : 'V16';
    camStyleBtn.classList.toggle('active-mode', cameraStyle === 'tung');
    document.querySelectorAll('#cam-style-choices .choice-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.camstyle === cameraStyle);
    });
  }
  function syncCamUI() {
    camBtn.textContent = cameraMode === 'chase' ? 'ROTATE' : 'FIXED';
    camBtn.classList.toggle('active-mode', cameraMode === 'chase');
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

  bindChoiceGroup('#track-choices', 'track', (v) => { selectedTrack = v; });
  bindChoiceGroup('#start-choices', 'start', (v) => { startType = v; });
  bindChoiceGroup('#cam-style-choices', 'camstyle', (v) => { cameraStyle = v; syncCamStyleUI(); });
  bindChoiceGroup('#cam-choices', 'cam', (v) => { cameraMode = v; syncCamUI(); });
  bindChoiceGroup('#grid-choices', 'grid', (v) => { fieldSize = parseInt(v, 10); });
  bindChoiceGroup('#lap-choices', 'laps', (v) => { raceLaps = parseInt(v, 10); });
  bindChoiceGroup('#tod-choices', 'tod', (v) => { timeOfDay = v; syncTodUI(); });
  bindChoiceGroup('#car-choices', 'car', (v) => {
    selectedCar = v;
    CarRenderer.renderPreviewCar(pctx, previewCanvas, selectedCar);
    showcaseModel.textContent = CAR_NAMES[selectedCar];
  });

  camStyleBtn.addEventListener('click', () => {
    mapViewMode = false;
    mapBtn.classList.remove('active-mode');
    cameraStyle = cameraStyle === 'tung' ? 'v16' : 'tung';
    syncCamStyleUI();
  });
  camBtn.addEventListener('click', () => {
    mapViewMode = false;
    mapBtn.classList.remove('active-mode');
    cameraMode = cameraMode === 'chase' ? 'fixed' : 'chase';
    syncCamUI();
  });
  mapBtn.addEventListener('click', () => {
    mapViewMode = !mapViewMode;
    mapBtn.classList.toggle('active-mode', mapViewMode);
  });
  btn3D.addEventListener('click', () => {
    enable3D = !enable3D;
    btn3D.classList.toggle('active-mode', enable3D);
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
    showMenuScreen('screen-race-setup', 'DISCIPLINES / OVAL / <b>MODERN SETUP</b>');
    menuOverlay.style.display = 'flex';
  });

  function setGantryLeds(states) {
    for (let i = 0; i < 5; i++) {
      const el = document.getElementById(`led-${i}`);
      el.className = 'gantry-led' + (states[i] ? ' ' + states[i] : '');
    }
  }

  function loadTrackBundle(trackId) {
    const entry = TrackRegistry.getActive(trackId);
    const cacheKey = entry.id + '|oval';
    if (!compiledCache.has(cacheKey)) {
      const compiled = TrackRuntime.compile(entry.getDefinition(), entry.getScene(), 'oval');
      const cache = new TrackTileCache(compiled, TrackRenderer);
      compiledCache.set(cacheKey, { compiled, cache });
    }
    return compiledCache.get(cacheKey);
  }

  function startRace() {
    sfx.init();
    const entry = TrackRegistry.getActive(selectedTrack);
    selectedTrack = entry.id;
    const bundle = loadTrackBundle(selectedTrack);
    compiledTrack = bundle.compiled;
    tileCache = bundle.cache;

    // Update true-scale physics speeds from track definition
    PX_M = compiledTrack.pxPerMeter;
    BASE_TOP_SPEED = (compiledTrack.meta.topSpeedMps || 90.3) * PX_M;
    PIT_SPEED = 24.6 * PX_M;
    PACE_SPEED = 33.5 * PX_M;
    GRASS_SPEED = 27.0 * PX_M;

    // Fresh rubber layer for each race!
    surfaceHistory.clear();

    spline = compiledTrack.spline;
    ovalSpline = compiledTrack.ovalSpline;
    stadiumLights = compiledTrack.stadiumLights;
    sparks = [];
    smokePuffs = [];
    debrisFlecks = [];
    pitState = 'track';
    pitTimer = 0;
    stallCooldown = 0;
    stallExitTimer = 0;
    carJackLift = 0;
    mapViewMode = false;
    mapBtn.classList.remove('active-mode');
    camZoom = cameraStyle === 'tung' ? 0.54 : 0.42;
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

    const aiCount = Math.min(GRID_2026.length, fieldSize - 1);
    const baseGridOffset = startType === 'rolling' ? 46 : 3;
    const rowSpacing = 3; // 9 m per row (nodes ~3 m apart)
    const initSpeed = startType === 'rolling' ? PACE_SPEED : 0;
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
          livery: PLAYER_LIVERIES[selectedCar],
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
          towStrength: 0, pushedStrength: 0, sideDraftGain: 0, sideDraftDrag: 0,
          slingshotCharge: 0, bumpBoost: 0, beingPushedTimer: 0, pushingTimer: 0,
          aeroMode: 'clean', gripLoad: 0, currentBankDeg: f.bankDeg,
          vx: Math.sin(f.heading) * initSpeed,
          vy: -Math.cos(f.heading) * initSpeed,
          angVel: 0, spinTimer: 0, recoverTimer: 0,
          packDensity: 0, trainTow: 0, contactDragTimer: 0, dirtTimer: 0,
          halfway: false, crossed: false,
          damage: 0, flat: null, slide: 0, popKick: 0, flap: 0,
        };
        cars.push(player);
      } else {
        const driver = GRID_2026[aiIdx % GRID_2026.length];
        aiIdx++;
        cars.push({
          isPlayer: false,
          make: driver.make,
          number: driver.number,
          livery: AI_LIVERIES[(aiIdx - 1) % AI_LIVERIES.length],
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
          towStrength: 0, pushedStrength: 0, sideDraftGain: 0, sideDraftDrag: 0,
          slingshotCharge: 0, bumpBoost: 0, beingPushedTimer: 0, pushingTimer: 0,
          aeroMode: 'clean', currentBankDeg: f.bankDeg,
          vx: Math.sin(f.heading) * initSpeed,
          vy: -Math.cos(f.heading) * initSpeed,
          angVel: 0, spinTimer: 0, recoverTimer: 0,
          packDensity: 0, trainTow: 0, contactDragTimer: 0, dirtTimer: 0,
          halfway: false, crossed: false,
        });
      }
    }

    camX = player.x;
    camY = player.y;
    camAngle = cameraMode === 'chase' ? player.heading : 0;
    camScreenY = cameraMode === 'chase' ? (cameraStyle === 'tung' ? 0.63 : 0.66) : 0.50;

    menuOverlay.style.display = 'none';
    statusBanner.style.display = 'none';
    raceHudRoot.style.display = 'block';
    pitCard.style.display = 'none';
    startGantry.style.display = 'flex';
    setGantryLeds([null, null, null, null, null]);
    DamageSystem.reset(player);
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

  // ===========================================================================
  // PACK AERODYNAMICS + BUMP DRAFTING
  // ===========================================================================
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

        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 700 * 700 || d2 < 80) continue;

        const fwd = dx * afx + dy * afy;
        const lat = Math.abs(dx * arx + dy * ary);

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
      if (aheadInWake >= 2) a.trainTow = Math.min(1, (aheadInWake - 1) * 0.45);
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
    let mult = 0.946;
    mult += c.towStrength * 0.068;
    mult += c.trainTow * 0.018;
    mult += c.pushedStrength * 0.026;
    mult += c.bumpBoost * 0.030;
    if (c.towStrength < 0.18 && c.slingshotCharge > 0.05) mult += c.slingshotCharge * 0.026;
    mult += c.sideDraftGain * 0.016;
    mult -= c.sideDraftDrag * 0.028;
    if (c.contactDragTimer > 0) mult -= 0.048 * Math.min(1, c.contactDragTimer);
    return mult;
  }

  // ===========================================================================
  // ZERO-CLIPPING OBB SAT COLLISIONS + TRUE-SCALE WALL & SOLID-MASK CLAMPING
  // ===========================================================================
  function spawnSparks(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2, spd = 70 + Math.random() * 180;
      sparks.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.16 + Math.random() * 0.20, maxLife: 0.36 });
    }
    if (sparks.length > 90) sparks.splice(0, sparks.length - 90);
  }

  function spawnSmoke(x, y, vx = 0, vy = 0, count = 2) {
    for (let i = 0; i < count; i++) {
      smokePuffs.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: vx * 0.12 + (Math.random() - 0.5) * 24,
        vy: vy * 0.12 + (Math.random() - 0.5) * 24,
        radius: 10 + Math.random() * 8,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
      });
    }
    if (smokePuffs.length > 130) smokePuffs.splice(0, smokePuffs.length - 130);
  }

  function spawnDebris(x, y, vx, vy, color, count = 2) {
    for (let i = 0; i < count; i++) {
      debrisFlecks.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: -vx * 0.18 + (Math.random() - 0.5) * 65,
        vy: -vy * 0.18 + (Math.random() - 0.5) * 65,
        size: 2.5 + Math.random() * 2.5,
        color,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.50,
      });
    }
    if (debrisFlecks.length > 120) debrisFlecks.splice(0, debrisFlecks.length - 120);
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

  function clampCarToWall(c, playSfx = false) {
    if (c.isPlayer && (pitState === 'servicing' || pitState === 'entering_stall')) return;
    if (!compiledTrack || !ovalSpline.length) return;

    c.ovalIdx = !c.isPlayer
      ? c.splineIdx
      : compiledTrack.nearestIndexOn(ovalSpline, c.x, c.y, c.ovalIdx === undefined ? -1 : c.ovalIdx);

    const sp = ovalSpline[c.ovalIdx];
    const lat = (c.x - sp.x) * sp.nx + (c.y - sp.y) * sp.ny;
    const pen = lat - (sp.hw - OBB_HALF_W - 3);
    if (pen > 0) {
      c.x -= sp.nx * pen;
      c.y -= sp.ny * pen;
      if (c.spinTimer > 0) {
        const vn = c.vx * sp.nx + c.vy * sp.ny;
        if (vn > 0) {
          c.vx -= 1.38 * vn * sp.nx; c.vy -= 1.38 * vn * sp.ny;
          c.vx *= 0.78; c.vy *= 0.78; c.angVel *= 0.65;
        }
        if (pen > 1.5) spawnSparks(c.x + sp.nx * 16, c.y + sp.ny * 16, 6);
      } else {
        const off = angleDiff(sp.heading, c.heading);
        if (c.isPlayer && off < 0) {
          DamageSystem.takeWallHit(c, (c.speed / PX_M) * Math.sin(Math.min(1.57, -off)), racePhase, raceElapsed, { spawnSparks, spawnSmoke });
        }
        c.speed *= 1 - Math.min(0.10, 0.006 + Math.abs(Math.sin(off)) * 0.25);
        if (off < 0 && off > -1.6) c.heading += off * 0.22;
        if (playSfx && pen > 2.0) {
          spawnSparks(c.x + sp.nx * 20, c.y + sp.ny * 20, 4);
          sfx.playBump(0.45, false);
        }
      }
    }

    if (!c.isPlayer) {
      const s = spline[c.splineIdx];
      const l = (c.x - s.x) * s.nx + (c.y - s.y) * s.ny;
      const inn = -(s.hw + 70);
      if (l < inn) {
        const e = l - inn;
        c.x -= s.nx * e; c.y -= s.ny * e;
        if (c.spinTimer > 0) { c.vx *= 0.9; c.vy *= 0.9; }
      }
      return;
    }

    // Player: 1-metre solid mask (infield walls, buildings, Lake Lloyd)
    const fx = Math.sin(c.heading) * 40, fy = -Math.cos(c.heading) * 40;
    const blocked = (x, y) => compiledTrack.surfaceAt(x, y) === 0 || compiledTrack.surfaceAt(x + fx, y + fy) === 0;
    const onOval = lat > -sp.hw - 60 && lat < sp.hw + 60;
    if (!onOval && blocked(c.x, c.y) && c.safeX !== undefined) {
      const tx = c.x, ty = c.y;
      if (!blocked(tx, c.safeY)) c.y = c.safeY;
      else if (!blocked(c.safeX, ty)) c.x = c.safeX;
      else { c.x = c.safeX; c.y = c.safeY; }
      if (playSfx) {
        const into = (!blocked(tx, c.safeY)) ? Math.abs(Math.cos(c.heading)) : (!blocked(c.safeX, ty)) ? Math.abs(Math.sin(c.heading)) : 1;
        DamageSystem.takeWallHit(c, (c.speed / PX_M) * into, racePhase, raceElapsed, { spawnSparks, spawnSmoke });
        if (c.speed > 160) { spawnSparks(c.x + fx, c.y + fy, 6); sfx.playBump(0.6, false); }
        c.speed *= 0.86;
        c.stuckT = (c.stuckT || 0) + 1;
      }
      if (c.stuckT > 80) resetPlayerToTrack();
    } else {
      c.safeX = c.x; c.safeY = c.y; c.stuckT = 0;
    }
  }

  function triggerCarSpin(target, pushNx, pushNy, lateralForce, yawSign, torqueScale) {
    if (target.isPlayer) return;
    const curVx = target.spinTimer > 0 ? target.vx : Math.sin(target.heading) * target.speed;
    const curVy = target.spinTimer > 0 ? target.vy : -Math.cos(target.heading) * target.speed;
    target.vx = curVx + pushNx * lateralForce;
    target.vy = curVy + pushNy * lateralForce;
    target.angVel = Math.max(-3.6, Math.min(3.6, target.angVel * 0.5 + yawSign * torqueScale));
    target.spinTimer = Math.max(target.spinTimer, 1.35 + Math.random() * 0.45);
    target.recoverTimer = 1.6;
    target.bumpBoost = 0;
    target.beingPushedTimer = 0;
    spawnSmoke(target.x, target.y, target.vx, target.vy, 4);
  }

  function resolveCarCollisions() {
    for (const c of cars) c.packDensity = 0;
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        const dx = cars[j].x - cars[i].x, dy = cars[j].y - cars[i].y;
        if (dx * dx + dy * dy < 150 * 150) { cars[i].packDensity++; cars[j].packDensity++; }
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
          a.x -= hit.nx * push; a.y -= hit.ny * push;
          b.x += hit.nx * push; b.y += hit.ny * push;

          if (iter === 0 && racePhase === 'racing') {
            const afx = Math.sin(a.heading), afy = -Math.cos(a.heading);
            const bfx = Math.sin(b.heading), bfy = -Math.cos(b.heading);
            const headingAlign = afx * bfx + afy * bfy;
            const fwdDot = hit.nx * afx + hit.ny * afy;
            const involvesPlayer = a.isPlayer || b.isPlayer;
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
            const closingSpeed = -(rvx * hit.nx + rvy * hit.ny);

            if (Math.abs(fwdDot) > 0.78 && headingAlign > 0.92 && a.spinTimer <= 0 && b.spinTimer <= 0) {
              const pusher = fwdDot > 0 ? a : b;
              const pushed = fwdDot > 0 ? b : a;
              const combinedPace = Math.max(pusher.speed, pushed.speed);
              pushed.speed = Math.min(BASE_TOP_SPEED * 1.055, combinedPace + 22);
              pusher.speed = Math.min(BASE_TOP_SPEED * 1.045, Math.max(pusher.speed * 0.996, combinedPace + 4));
              pushed.bumpBoost = 0.85;
              pusher.bumpBoost = Math.max(pusher.bumpBoost, 0.55);
              pushed.beingPushedTimer = 0.75;
              pusher.pushingTimer = 0.55;
              pusher.slingshotCharge = Math.min(1, pusher.slingshotCharge + 0.12);
              if (involvesPlayer) sfx.playBump(0.42, true);
            } else {
              const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
              const longOffsetA = (mx - a.x) * afx + (my - a.y) * afy;
              const longOffsetB = (mx - b.x) * bfx + (my - b.y) * bfy;
              const sideA = hit.nx * (-afy) + hit.ny * afx;
              const sideB = (-hit.nx) * (-bfy) + (-hit.ny) * bfx;

              const checkSpin = (striker, victim, nxToVictim, nyToVictim, victimSide, victimLongOff) => {
                if (victim.isPlayer || startGraceActive) return false;
                if (victim.spinTimer > 0) {
                  victim.vx += nxToVictim * Math.max(25, closingSpeed * 0.45);
                  victim.vy += nyToVictim * Math.max(25, closingSpeed * 0.45);
                  return true;
                }
                if (!striker.isPlayer) {
                  if (closingSpeed > 220 && victim.packDensity <= 1) {
                    triggerCarSpin(victim, nxToVictim, nyToVictim, 160, victimSide >= 0 ? -1 : 1, 2.2);
                    return true;
                  }
                  return false;
                }
                const isSoloOrExposed = victim.packDensity <= 2;
                const isQuarterHook = victimLongOff < -10;
                const hardDoorSlam = closingSpeed > 75 || hit.overlap > 4.8;
                const deliberateHook = isQuarterHook && (closingSpeed > 45 || hit.overlap > 3.2);

                if (isSoloOrExposed && (hardDoorSlam || deliberateHook)) {
                  const lever = isQuarterHook ? -1 : 1;
                  const yawDir = (victimSide >= 0 ? 1 : -1) * lever;
                  const latImpulse = Math.min(260, 110 + Math.max(0, closingSpeed) * 0.9);
                  const spinRate = 2.0 + Math.min(1.5, closingSpeed * 0.012 + (isQuarterHook ? 0.65 : 0.25));
                  triggerCarSpin(victim, nxToVictim, nyToVictim, latImpulse, yawDir, spinRate);
                  striker.speed *= 0.86;
                  striker.heading += (victimSide >= 0 ? 1 : -1) * 0.14;
                  striker.slipAngle = (victimSide >= 0 ? 0.65 : -0.65);
                  striker.tires = Math.max(10, striker.tires - 3.8);
                  striker.contactDragTimer = Math.min(3.0, striker.contactDragTimer + 2.2);
                  return true;
                }
                return false;
              };

              const spunB = checkSpin(a, b, hit.nx, hit.ny, sideB, longOffsetB);
              const spunA = checkSpin(b, a, -hit.nx, -hit.ny, sideA, longOffsetA);

              if (!spunA) {
                a.speed *= (involvesPlayer && closingSpeed > 40) ? 0.965 : 0.994;
                a.heading -= sideA * (involvesPlayer ? 0.022 : 0.012);
                if (a.isPlayer && closingSpeed > 45) a.contactDragTimer = Math.max(a.contactDragTimer, 0.9);
              }
              if (!spunB) {
                b.speed *= (involvesPlayer && closingSpeed > 40) ? 0.965 : 0.994;
                b.heading -= sideB * (involvesPlayer ? 0.022 : 0.012);
                if (b.isPlayer && closingSpeed > 45) b.contactDragTimer = Math.max(b.contactDragTimer, 0.9);
              }

              if (involvesPlayer) {
                DamageSystem.takeCarHit(player, a.isPlayer ? b : a, closingSpeed / PX_M, racePhase, raceElapsed, { spawnSparks, spawnSmoke });
              }
              if (spunA || spunB || hit.overlap > 1.4) {
                spawnSparks(mx, my, (spunA || spunB) ? 10 : (involvesPlayer ? 6 : 2));
                if (involvesPlayer) sfx.playBump(Math.min(1, (spunA || spunB) ? 0.92 : hit.overlap / 6), false);
              }
            }
          }
        }
      }
      for (const c of cars) clampCarToWall(c, iter === 0 && c.isPlayer);
    }
  }

  // ===========================================================================
  // TRACK-AGNOSTIC PIT STOP STATE MACHINE
  // ===========================================================================
  function updatePitLogic(dt) {
    if (racePhase !== 'racing' || !compiledTrack || !compiledTrack.pit) return;
    if (stallCooldown > 0) stallCooldown -= dt;

    const pq = compiledTrack.queryPit(player.x, player.y);
    const stall = pq.playerStall;
    if (!stall) return;

    if (pitState === 'entering_stall') {
      player.x += (stall.x - player.x) * Math.min(1, dt * 7.5);
      player.y += (stall.y - player.y) * Math.min(1, dt * 7.5);
      player.heading += angleDiff(stall.heading, player.heading) * Math.min(1, dt * 9.0);
      player.speed += (0 - player.speed) * Math.min(1, dt * 8.0);
      carJackLift = 0;

      pitCard.style.display = 'flex';
      pitCard.classList.remove('go');
      pitTitle.textContent = 'PULLING INTO STALL #1...';
      pitProgWrap.style.display = 'none';
      pitPills.style.display = 'none';

      if (Math.hypot(player.x - stall.x, player.y - stall.y) < 4.5 && player.speed < 30) {
        player.x = stall.x; player.y = stall.y; player.heading = stall.heading; player.speed = 0;
        pitState = 'servicing'; pitTimer = 0; playedGunSteps.clear();
        const pitInfo = DamageSystem.pitServiceStart(player, pitStrategy);
        pitStrategy = pitInfo.effectiveStrategy;
        pitDuration = (pitStrategy === '4tires' ? 4.8 : pitStrategy === '2tires' ? 2.9 : 2.0) + pitInfo.extraTime;
      }
      return;
    }

    if (pitState === 'servicing') {
      pitTimer += dt;
      player.speed = 0;
      const p = Math.min(1, pitTimer / pitDuration);

      let targetLift = 0;
      if (pitStrategy === '4tires') { if ((p > 0.16 && p < 0.44) || (p > 0.56 && p < 0.84)) targetLift = 1; }
      else if (pitStrategy === '2tires') { if (p > 0.18 && p < 0.78) targetLift = 1; }
      carJackLift += (targetLift - carJackLift) * Math.min(1, dt * 14);

      const cosR = Math.cos(stall.rot), sinR = Math.sin(stall.rot);
      const gunEvents = pitStrategy === '4tires'
        ? [['fr', 0.22, 26, 28], ['rr', 0.32, -26, 28], ['fl', 0.62, 26, -28], ['rl', 0.74, -26, -28]]
        : pitStrategy === '2tires' ? [['fr', 0.28, 26, 28], ['rr', 0.52, -26, 28]] : [];
      for (const [id, tTrig, lx, ly] of gunEvents) {
        if (p >= tTrig && !playedGunSteps.has(id)) {
          playedGunSteps.add(id);
          sfx.playWheelGun();
          spawnSparks(player.x + lx * cosR - ly * sinR, player.y + lx * sinR + ly * cosR, 4);
        }
      }

      pitCard.style.display = 'flex';
      pitCard.classList.remove('go');
      pitTitle.textContent = `PIT SERVICE (${pitStrategy.toUpperCase()}) • ${pitTimer.toFixed(1)}s`;
      pitProgWrap.style.display = 'block';
      pitProgFill.style.width = `${Math.round(p * 100)}%`;
      pitPills.style.display = 'flex';

      const pillRS = document.getElementById('pill-rs');
      const pillLS = document.getElementById('pill-ls');
      const pillFuel = document.getElementById('pill-fuel');
      pillRS.className = 'crew-pill'; pillLS.className = 'crew-pill'; pillFuel.className = 'crew-pill';

      if (pitStrategy === '4tires') {
        pillRS.textContent = 'RIGHT SIDE'; pillLS.textContent = 'LEFT SIDE';
        if (p >= 0.44) pillRS.classList.add('done'); else if (p >= 0.14) pillRS.classList.add('active');
        if (p >= 0.84) pillLS.classList.add('done'); else if (p >= 0.54) pillLS.classList.add('active');
        if (p >= 0.86) pillFuel.classList.add('done'); else if (p >= 0.15) pillFuel.classList.add('active');
      } else if (pitStrategy === '2tires') {
        pillRS.textContent = 'RIGHT SIDE'; pillLS.textContent = 'SKIP LS';
        if (p >= 0.78) pillRS.classList.add('done'); else if (p >= 0.18) pillRS.classList.add('active');
        if (p >= 0.82) pillFuel.classList.add('done'); else if (p >= 0.18) pillFuel.classList.add('active');
      } else {
        pillRS.textContent = 'SKIP RS'; pillLS.textContent = 'SKIP LS';
        if (p >= 0.84) pillFuel.classList.add('done'); else if (p >= 0.18) pillFuel.classList.add('active');
      }

      DamageSystem.pitServiceProgress(p);
      if (pitTimer >= pitDuration) {
        if (pitStrategy === '4tires') player.tires = 100;
        else if (pitStrategy === '2tires') player.tires = Math.min(100, player.tires + 55);
        player.fuel = 100;
        pitStrategy = DamageSystem.pitServiceDone(player, pitStrategy);
        carJackLift = 0;
        pitState = 'exiting_stall';
        stallExitTimer = 0.75;
        stallCooldown = 9.0;
        pitCard.classList.add('go');
        pitTitle.textContent = `GREEN LIGHT — GO! (${pitDuration.toFixed(1)}s STOP)`;
        pitProgWrap.style.display = 'none';
        pitPills.style.display = 'none';
      }
      return;
    }

    if (pitState === 'exiting_stall') {
      stallExitTimer -= dt;
      player.speed = approachSpeed(player.speed, PIT_SPEED, 4.5, dt);
      player.y += (pq.pit.laneTargetY - player.y) * Math.min(1, dt * 2.5);
      player.heading += angleDiff(pq.pit.heading, player.heading) * Math.min(1, dt * 3.0);
      if (stallExitTimer <= 0) pitState = 'pitlane';
      return;
    }

    if (pq.inPitLane) {
      pitState = 'pitlane';
      pitCard.style.display = 'flex';
      pitProgWrap.style.display = 'none';
      pitPills.style.display = 'none';
      if (stallCooldown <= 0) {
        pitCard.classList.remove('go');
        pitTitle.textContent = `PIT ROAD (${pq.speedLimitMph} MPH) — PULL INTO YELLOW STALL #1`;
      } else {
        pitCard.classList.add('go');
        pitTitle.textContent = 'PIT EXIT — STAY LOW, BLEND ONTO THE TRACK';
      }
      if (Math.hypot(player.x - stall.x, player.y - stall.y) < 150 && stallCooldown <= 0) {
        pitState = 'entering_stall';
      }
      return;
    }

    pitState = 'track';
    carJackLift = 0;
    pitCard.style.display = 'none';
  }

  function drawTurnAndGripLine(steer, bankAssistSteer, gripLoad) {
    if (pitState === 'servicing' || pitState === 'entering_stall') return;
    const steps = 18, segLen = 18, pts = [];
    let px = player.x + Math.sin(player.heading) * (CAR_LEN * 0.56);
    let py = player.y - Math.cos(player.heading) * (CAR_LEN * 0.56);
    let ph = player.heading;
    const totalSteerCurve = steer * 0.048 + bankAssistSteer * 0.036;
    pts.push({ x: px, y: py });
    for (let i = 1; i <= steps; i++) {
      ph += totalSteerCurve;
      px += Math.sin(ph) * segLen;
      py -= Math.cos(ph) * segLen;
      pts.push({ x: px, y: py });
    }

    const rgb = gripLoad > 1.0 ? '239, 68, 68' : gripLoad > 0.78 ? '245, 158, 11' : '56, 189, 248';
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < steps; i++) {
      const t = i / steps, fade = Math.pow(1 - t, 1.55);
      const p0 = pts[i], p1 = pts[i + 1];
      ctx.strokeStyle = `rgba(${rgb}, ${(fade * (gripLoad > 1.0 ? 0.28 : 0.16)).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, (1 - t) * 12);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      ctx.strokeStyle = `rgba(${rgb}, ${(fade * 0.72).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, (1 - t) * 4.5);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    ctx.restore();
  }

  function applyDynamicLighting(w, h) {
    if (timeOfDay === 'day') return;
    const lw = lightCanvas.width, lh = lightCanvas.height;

    lctx.save();
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = timeOfDay === 'night' ? 'rgb(20, 26, 44)' : 'rgb(232, 162, 122)';
    lctx.fillRect(0, 0, lw, lh);

    lctx.translate(lw * 0.5, lh * camScreenY);
    lctx.scale(camZoom * LIGHT_SCALE, camZoom * LIGHT_SCALE);
    lctx.rotate(-camAngle);
    lctx.translate(-camX, -camY);

    lctx.globalCompositeOperation = 'lighter';
    const cullDist = Math.hypot(w, h) / camZoom + 750;
    const poolStrength = timeOfDay === 'night' ? 0.98 : 0.36;

    for (const lt of stadiumLights) {
      if (Math.hypot(lt.poolX - camX, lt.poolY - camY) > cullDist) continue;
      const g = lctx.createRadialGradient(lt.poolX, lt.poolY, 24, lt.poolX, lt.poolY, lt.radius);
      if (lt.isPit) {
        g.addColorStop(0, `rgba(255, 248, 225, ${poolStrength})`);
        g.addColorStop(0.55, `rgba(255, 232, 180, ${poolStrength * 0.58})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        g.addColorStop(0, `rgba(245, 250, 255, ${poolStrength})`);
        g.addColorStop(0.48, `rgba(220, 236, 255, ${poolStrength * 0.56})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      lctx.fillStyle = g;
      lctx.beginPath(); lctx.arc(lt.poolX, lt.poolY, lt.radius, 0, Math.PI * 2); lctx.fill();
    }
    lctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(lightCanvas, 0, 0, w, h);
    ctx.restore();

    ctx.save();
    ctx.translate(w * 0.5, h * camScreenY);
    ctx.scale(camZoom, camZoom);
    ctx.rotate(-camAngle);
    ctx.translate(-camX, -camY);
    ctx.globalCompositeOperation = 'lighter';

    for (const lt of stadiumLights) {
      if (lt.hidden || Math.hypot(lt.poleX - camX, lt.poleY - camY) > cullDist) continue;
      const r = lt.isPit ? 26 : 44;
      const bg = ctx.createRadialGradient(lt.poleX, lt.poleY, 2, lt.poleX, lt.poleY, r);
      bg.addColorStop(0, timeOfDay === 'night' ? 'rgba(255, 253, 235, 0.95)' : 'rgba(255, 220, 150, 0.45)');
      bg.addColorStop(1, 'rgba(255, 242, 190, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(lt.poleX, lt.poleY, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(w, h, dt) {
    if (smokePuffs.length === 0 && sparks.length === 0 && debrisFlecks.length === 0) return;

    ctx.save();
    ctx.translate(w * 0.5, h * camScreenY);
    ctx.scale(camZoom, camZoom);
    ctx.rotate(-camAngle);
    ctx.translate(-camX, -camY);

    for (let i = debrisFlecks.length - 1; i >= 0; i--) {
      const f = debrisFlecks[i];
      f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt;
      if (f.life <= 0) { debrisFlecks.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillRect(f.x, f.y, f.size, f.size);
    }
    ctx.globalAlpha = 1;

    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const s = smokePuffs[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.radius += 26 * dt; s.life -= dt;
      if (s.life <= 0) { smokePuffs.splice(i, 1); continue; }
      const alpha = Math.max(0, (s.life / s.maxLife) * 0.42);
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2); ctx.fill();
    }

    if (sparks.length > 0) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.strokeStyle = `rgba(255, 195, 70, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawMiniMap(w, h) {
    if (spline.length === 0) return;
    const mapW = 132, mapH = 74;
    const mx = 12, my = h - 202 - mapH;
    const scale = getActiveMeta().miniMapScale || 0.00372;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 18, 30, 0.85)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(mx, my, mapW, mapH, 10); ctx.fill(); ctx.stroke();

    ctx.translate(mx + mapW * 0.5, my + mapH * 0.5);

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(spline[0].x * scale, spline[0].y * scale);
    for (let i = 4; i < spline.length; i += 4) ctx.lineTo(spline[i].x * scale, spline[i].y * scale);
    ctx.closePath();
    ctx.stroke();

    for (const c of cars) {
      if (c.isPlayer) continue;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.beginPath(); ctx.arc(c.x * scale, c.y * scale, 1.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(player.x * scale, player.y * scale, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ===========================================================================
  // MAIN 60 FPS GAME LOOP
  // ===========================================================================
  let lastTime = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    const track = getActiveMeta();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = track.infieldColor || '#557f3e';
    ctx.fillRect(0, 0, w, h);

    if (raceActive && player && compiledTrack) {
      let steer = steerInput;
      if (keys.has('a') || keys.has('arrowleft')) steer = -0.82;
      if (keys.has('d') || keys.has('arrowright')) steer = 0.82;

      updateStartSequence(dt);
      updatePitLogic(dt);
      computePackAerodynamics(dt);

      const tq = compiledTrack.queryTrack(player.x, player.y, player.splineIdx);
      const spNode = tq.node;
      const bankDeg = (pitState === 'track' && tq.onBank) ? spNode.bankDeg : 0;
      const onGrass = tq.onGrass;
      const bankRad = (bankDeg * Math.PI) / 180;
      const tanBank = Math.tan(bankRad);
      player.currentBankDeg = bankDeg;

      const tireGrip = DamageSystem.tireGripNow(player);
      const effectiveGripLimit = 0.62 * tireGrip * (1 + tanBank * 1.45);
      const gripLoad = Math.abs(steer) / effectiveGripLimit;
      const overGrip = Math.max(0, gripLoad - 1.0);
      player.gripLoad = gripLoad;

      const bankCurveRate = (pitState === 'track' && racePhase === 'racing' && bankDeg > 6)
        ? spNode.curvature * player.speed * Math.min(0.78, tanBank * 1.15)
        : 0;

      zone.style.borderColor =
        gripLoad > 1.0  ? 'rgba(239, 68, 68, 0.95)' :
        gripLoad > 0.78 ? 'rgba(245, 158, 11, 0.92)' :
                          'rgba(56, 189, 248, 0.8)';

      let packProximity = 0;

      if (pitState !== 'servicing' && pitState !== 'entering_stall') {
        for (const other of cars) {
          if (other === player) continue;
          const dist = Math.hypot(other.x - player.x, other.y - player.y);
          if (dist < 260) packProximity = Math.max(packProximity, 1 - dist / 260);
        }

        const oldX = player.x, oldY = player.y;

        if (racePhase === 'standing_hold') {
          player.speed = 0; player.slipAngle = 0;
        } else if (racePhase === 'rolling_pace') {
          player.speed = approachSpeed(player.speed, PACE_SPEED, 4, dt);
          player.heading += (steer * 1.15 + spNode.curvature * player.speed * 0.75) * dt;
          player.slipAngle = 0;
          player.x += Math.sin(player.heading) * player.speed * dt;
          player.y -= Math.cos(player.heading) * player.speed * dt;
        } else if (pitState === 'exiting_stall') {
          player.x += Math.sin(player.heading) * player.speed * dt;
          player.y -= Math.cos(player.heading) * player.speed * dt;
          player.slipAngle = 0;
        } else if (pitState === 'pitlane') {
          player.speed = approachSpeed(player.speed, PIT_SPEED, 3.8, dt, 15, 30);
          player.heading += steer * 1.48 * dt;
          player.slipAngle = 0;
          player.x += Math.sin(player.heading) * player.speed * dt;
          player.y -= Math.cos(player.heading) * player.speed * dt;
        } else {
          const fuelFactor = player.fuel <= 0 ? 0.45 : 1.0;
          const aeroMult = getAeroSpeedMultiplier(player);
          const baseMax = BASE_TOP_SPEED * fuelFactor * aeroMult * DamageSystem.damageSpeed(player);
          const scrubPenalty = overGrip * (292 / (1 + tanBank * 1.6));
          let targetSpeed = (baseMax - scrubPenalty) * (0.86 + tireGrip * 0.14);
          if (player.flat) targetSpeed = Math.min(targetSpeed, DamageSystem.limpSpeedPx(PX_M));

          // Smooth auto-braking on pit approach if car drops low onto the pit-entry apron
          const pq = compiledTrack.queryPit(player.x, player.y);
          if (pq.inApproach && tq.latOut < -(spNode.hw + 5 * PX_M)) {
            targetSpeed = Math.min(targetSpeed, Math.sqrt(PIT_SPEED * PIT_SPEED + 2 * 15 * PX_M * pq.distToPitEntryPx));
          }
          if (onGrass) targetSpeed = Math.min(targetSpeed, GRASS_SPEED);
          if (keys.has('s') || keys.has('arrowdown')) targetSpeed = 0;

          player.speed = approachSpeed(player.speed, targetSpeed, 2.4, dt, 15, onGrass ? 16 : 26);

          const speedScale = Math.min(1, player.speed / 260) * (1 - 0.40 * Math.max(0, Math.min(1, (player.speed - 700) / 1070)));
          const turnRate = (onGrass ? 1.0 : 1.48) * tireGrip * (1 - Math.min(0.45, overGrip * 0.42)) * speedScale;
          const yawNow = steer * turnRate + bankCurveRate;
          player.heading += yawNow * dt;
          player.slipAngle = steer * Math.min(1, overGrip) * 0.8;

          player.x += Math.sin(player.heading) * player.speed * dt;
          player.y -= Math.cos(player.heading) * player.speed * dt;
          DamageSystem.updateTires(player, dt, yawNow, PX_M, { spawnSparks, spawnSmoke });

          // Persistent Tire Rubber, Pack Grooves & Off-Track Dirt Drag!
          surfaceHistory.stampCarMotion(player, oldX, oldY, overGrip, false, tq.surface, dt, BASE_TOP_SPEED);

          if (onGrass && player.speed > 200) {
            spawnDebris(player.x, player.y, player.vx, player.vy, '#4d6b3c', 2);
            if (Math.random() < 0.35) spawnSmoke(player.x, player.y, player.vx, player.vy, 1);
          } else if (overGrip > 0.32 && Math.random() < 0.35) {
            spawnSmoke(player.x, player.y, player.vx, player.vy, 1);
          }

          const bankTireProtection = 1 / (1 + tanBank * 1.35);
          const fuelSave = (player.towStrength > 0.25 || player.pushingTimer > 0) ? 0.7 : 1.0;
          player.tires = Math.max(0, player.tires - (0.28 + overGrip * 1.75 * bankTireProtection) * dt);
          player.fuel = Math.max(0, player.fuel - 0.55 * fuelSave * dt);
        }
        player.vx = Math.sin(player.heading) * player.speed;
        player.vy = -Math.cos(player.heading) * player.speed;
      } else {
        player.vx = 0; player.vy = 0;
      }

      // Update AI Cars + Persistent AI Tire Rubber & Spinout Marks
      for (const ai of cars) {
        if (ai.isPlayer) continue;
        if (racePhase === 'standing_hold') { ai.speed = 0; ai.vx = 0; ai.vy = 0; continue; }

        const oldX = ai.x, oldY = ai.y;
        const aiNode = spline[ai.splineIdx];
        ai.currentBankDeg = aiNode.bankDeg;

        if (ai.spinTimer > 0) {
          ai.spinTimer -= dt;
          ai.x += ai.vx * dt; ai.y += ai.vy * dt; ai.heading += ai.angVel * dt;
          const drag = Math.pow(0.24, dt);
          ai.vx *= drag; ai.vy *= drag; ai.angVel *= Math.pow(0.18, dt);
          ai.speed = Math.hypot(ai.vx, ai.vy);

          surfaceHistory.stampCarMotion(ai, oldX, oldY, 1.0, true, 'asphalt', dt, BASE_TOP_SPEED);
          if (ai.speed > 75 && Math.random() < 0.45) spawnSmoke(ai.x, ai.y, ai.vx, ai.vy, 1);
          if (ai.speed < 85 && Math.abs(ai.angVel) < 0.6) ai.spinTimer = 0;
          continue;
        }

        if (ai.recoverTimer > 0) ai.recoverTimer -= dt;

        if (racePhase === 'racing') {
          let laneNudge = 0;
          if (ai.beingPushedTimer <= 0) {
            for (const other of cars) {
              if (other === ai) continue;
              const dx = other.x - ai.x, dy = other.y - ai.y;
              if (dx * dx + dy * dy > 160 * 160) continue;
              const dist = Math.hypot(dx, dy) || 1;
              const fwd = (dx * Math.sin(ai.heading) + dy * (-Math.cos(ai.heading))) / dist;
              if (fwd > 0.78) { laneNudge = ai.aiLaneOffset > 0 ? -84 : 84; break; }
            }
          }
          const room = Math.max(8, aiNode.hw - 34);
          const desiredLane = Math.max(-room, Math.min(room, ai.baseLane + laneNudge));
          ai.aiLaneOffset += (desiredLane - ai.aiLaneOffset) * Math.min(1, dt * 1.8);
        }

        const targetIdx = (ai.splineIdx + 2 + Math.round((ai.speed * 0.26) / (3 * PX_M))) % spline.length;
        const tf = spline[targetIdx];
        const goalX = tf.x + tf.nx * ai.aiLaneOffset;
        const goalY = tf.y + tf.ny * ai.aiLaneOffset;

        const desired = Math.atan2(goalX - ai.x, -(goalY - ai.y));
        const diff = angleDiff(desired, ai.heading);
        const maxTurn = ai.recoverTimer > 0 ? 3.4 : 2.6;
        ai.heading += Math.max(-maxTurn * dt, Math.min(maxTurn * dt, diff * 4.4 * dt));

        const aiTargetSpeed = racePhase === 'rolling_pace'
          ? PACE_SPEED
          : Math.min((BASE_TOP_SPEED - 30) * ai.aiSkill * getAeroSpeedMultiplier(ai), spline[(ai.splineIdx + 2) % spline.length].vMax);
        const accelRate = ai.recoverTimer > 0 ? 1.1 : 2.1;
        ai.speed = approachSpeed(ai.speed, aiTargetSpeed, accelRate + 0.3, dt, 15, 26);
        ai.vx = Math.sin(ai.heading) * ai.speed;
        ai.vy = -Math.cos(ai.heading) * ai.speed;
        ai.x += ai.vx * dt;
        ai.y += ai.vy * dt;

        if (racePhase === 'racing') {
          surfaceHistory.stampCarMotion(ai, oldX, oldY, 0, false, 'asphalt', dt, BASE_TOP_SPEED);
        }
      }

      resolveCarCollisions();

      // Update Laps & Progress
      for (const c of cars) {
        const prev = c.splineIdx;
        c.splineIdx = compiledTrack.nearestSplineIndex(c.x, c.y, c.splineIdx);
        if (c.splineIdx > spline.length * 0.42 && c.splineIdx < spline.length * 0.58) c.halfway = true;
        if (
          racePhase === 'racing' &&
          prev > spline.length * 0.8 &&
          c.splineIdx < spline.length * 0.2 &&
          (c.lap === 0 || c.halfway || (c.lap === 1 && !c.crossed))
        ) {
          const first = c.lap === 1 && !c.crossed && !c.halfway;
          c.crossed = true;
          c.halfway = false;
          if (first) continue;
          c.lap++;
          if (c.isPlayer && c.lap > raceLaps) {
            const sortedEnd = [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
            const finalPos = sortedEnd.indexOf(player) + 1;
            raceActive = false;
            sfx.update(false, 0, 0, 0, 'track', 'racing');
            startGantry.style.display = 'none';
            raceHudRoot.style.display = 'none';
            statusBanner.textContent = `CHECKERED FLAG • FINISHED P${finalPos}/${cars.length} AT ${track.name.toUpperCase()}`;
            statusBanner.style.display = 'block';
            showMenuScreen('screen-race-setup', 'DISCIPLINES / OVAL / <b>MODERN SETUP</b>');
            menuOverlay.style.display = 'flex';
          }
        }
        const adjustedIdx = (c.lap === 1 && !c.halfway && c.splineIdx > spline.length * 0.65)
          ? c.splineIdx - spline.length
          : c.splineIdx;
        c.totalProgress = (c.lap - 1) * spline.length + adjustedIdx;
      }

      DamageSystem.update(dt, player, cars, PX_M, pitState, racePhase, mapViewMode);
      sfx.update(raceActive, Math.min(1.18, player.speed / BASE_TOP_SPEED), overGrip, packProximity, pitState, racePhase);

      // =======================================================================
      // DUAL CAMERA SYSTEM (Tuned to true 19.6 px/m scale):
      //   Style:  'tung' (tighter Tung GT3 framing + smooth look-ahead) vs 'v16' (classic wide)
      //   Follow: 'chase' (WITH rotation) vs 'fixed' (WITHOUT rotation / North-Up)
      //   MAP:    Full-complex overview with auto-portrait orientation & landmark labels
      // =======================================================================
      const inPitZoom = (pitState === 'servicing' || pitState === 'entering_stall');
      const b = compiledTrack.bounds;
      const portrait = h > w;
      const fitMapZoom = Math.min(
        ((portrait ? h : w) * 0.98) / b.fitW,
        ((portrait ? w : h) * 0.98) / b.fitH
      );

      const isTung = (cameraStyle === 'tung');
      const isRotating = (cameraMode === 'chase');
      const speedNorm = Math.min(1.05, player.speed / BASE_TOP_SPEED);

      const baseDriveZoom = isTung
        ? (isRotating ? 0.54 : 0.50)
        : (isRotating ? 0.42 : 0.38);
      const dynamicDriveZoom = isTung ? (baseDriveZoom - speedNorm * 0.05) : baseDriveZoom;

      const targetZoom = mapViewMode ? fitMapZoom : (inPitZoom ? 1.25 : dynamicDriveZoom);
      const targetAngle = (mapViewMode && portrait)
        ? Math.PI / 2
        : ((mapViewMode || inPitZoom || !isRotating) ? 0 : player.heading);
      const targetScreenY = (mapViewMode || inPitZoom || !isRotating) ? 0.50 : (isTung ? 0.63 : 0.66);

      let lookAheadDist = 0;
      if (!mapViewMode && !inPitZoom && isTung) {
        lookAheadDist = (isRotating ? 68 : 150) * speedNorm;
      }
      const targetCamX = mapViewMode ? b.centerX : (player.x + Math.sin(player.heading) * lookAheadDist);
      const targetCamY = mapViewMode ? b.centerY : (player.y - Math.cos(player.heading) * lookAheadDist);

      camZoom += (targetZoom - camZoom) * Math.min(1, dt * 5.0);
      camAngle += angleDiff(targetAngle, camAngle) * Math.min(1, dt * 7.5);
      camScreenY += (targetScreenY - camScreenY) * Math.min(1, dt * 5.5);
      camX += (targetCamX - camX) * Math.min(1, dt * (mapViewMode ? 6.5 : 22));
      camY += (targetCamY - camY) * Math.min(1, dt * (mapViewMode ? 6.5 : 22));

      const shMag = DamageSystem.shake > 0 ? DamageSystem.shake * 7.5 : 0;
      const shX = shMag ? (Math.random() - 0.5) * 2 * shMag : 0;
      const shY = shMag ? (Math.random() - 0.5) * 2 * shMag : 0;
      ctx.save();
      ctx.translate(w * 0.5 + shX, h * camScreenY + shY);
      ctx.scale(camZoom, camZoom);
      ctx.rotate(-camAngle);
      ctx.translate(-camX, -camY);

      Proj.setCamera(camX, camY, camZoom, enable3D, mapViewMode, cameraStyle);
      const viewState = { w, h, camX, camY, camZoom, camAngle, camScreenY, mapViewMode };

      // PASS 1: Zero-flash Multi-LOD Baked Ground Tiles + Persistent Rubber/Dirt Layer
      tileCache.renderVisible(ctx, viewState, player);
      surfaceHistory.renderVisible(ctx, viewState);
      TrackRenderer.renderMapLabels(ctx, compiledTrack, viewState);
      if (!mapViewMode) drawTurnAndGripLine(steer, bankCurveRate, gripLoad);

      // PASS 2: 36-40 Hand-Illustrated Cars + Track-Agnostic Pit Crew
      const carCull = Math.hypot(w, h) / camZoom + 180;
      const carRenderState = { carJackLift, timeOfDay, pitState, camAngle };
      for (const c of cars) {
        if (c.isPlayer) continue;
        if (Math.hypot(c.x - camX, c.y - camY) > carCull) continue;
        CarRenderer.drawCar(ctx, c, carRenderState);
      }
      CarRenderer.drawCar(ctx, player, carRenderState);
      const stallPose = compiledTrack.pit ? compiledTrack.pit.playerStall : null;
      CarRenderer.drawFluidPitCrew(ctx, stallPose, pitState, pitTimer, pitDuration, pitStrategy);

      // PASS 3 (ABOVE CARS): 2.5D Overhead Start/Finish Gantry & Stadium Floodlight Masts
      TrackRenderer.renderOverheadPass(ctx, compiledTrack, viewState, timeOfDay);
      ctx.restore();

      applyDynamicLighting(w, h);
      drawParticles(w, h, dt);
      drawMiniMap(w, h);

      // Broadcast Telemetry Updates
      const sorted = [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
      hudPos.textContent = `P${sorted.indexOf(player) + 1}/${cars.length}`;
      hudLap.textContent = `${Math.min(player.lap, raceLaps)}/${raceLaps}`;
      hudMph.textContent = `${Math.round((player.speed / BASE_TOP_SPEED) * track.topSpeedMph)}`;
      const tPct = Math.round(player.tires);
      const fPct = Math.round(player.fuel);
      barTires.style.width = `${tPct}%`;
      txtTires.textContent = `${tPct}%`;
      barTires.style.background = tPct > 50 ? '#22c55e' : tPct > 25 ? '#f59e0b' : '#ef4444';
      barFuel.style.width = `${fPct}%`;
      txtFuel.textContent = `${fPct}%`;

      bankPill.textContent = `BANK ${Math.round(player.currentBankDeg)}°`;
      draftBar.style.width = `${Math.round(player.slingshotCharge * 100)}%`;
      aeroBadge.className = '';
      if (player.aeroMode === 'bumpdraft') {
        aeroBadge.classList.add('bumpdraft'); aeroBadge.textContent = 'BUMP DRAFT';
      } else if (player.aeroMode === 'draft') {
        aeroBadge.classList.add('draft'); aeroBadge.textContent = 'SLIPSTREAM';
      } else if (player.aeroMode === 'slingshot') {
        aeroBadge.classList.add('slingshot'); aeroBadge.textContent = 'MOMENTUM';
      } else if (player.aeroMode === 'sidedraft') {
        aeroBadge.classList.add('sidedraft'); aeroBadge.textContent = 'SIDE DRAFT';
      } else if (player.aeroMode === 'tandem') {
        aeroBadge.classList.add('tandem'); aeroBadge.textContent = 'TANDEM PUSH';
      } else {
        aeroBadge.textContent = 'CLEAN AIR';
      }
    }
  }

  // Boot v0.2.0 Modular Engine
  AssetFactory.loadAll(ctx);
  CarRenderer.renderPreviewCar(pctx, previewCanvas, selectedCar);
  showcaseModel.textContent = CAR_NAMES[selectedCar];
  syncTodUI();
  syncCamStyleUI();
  syncCamUI();
  requestAnimationFrame(frame);
})(window);
