/**
 * engine/TimeTrial.js
 * All-Series Time Trial Mode — Drive ANY car/series on ANY track & layout solo!
 *
 * - Stores personal best lap times in localStorage per `series|track|layout`
 * - Tracks live current lap, last lap, best lap & delta
 * - Renders a clean floating timing strip (#tt-hud) during Time Trial sessions
 */
let timeTrialMode = false;

const TimeTrial = (() => {
  const STORAGE_KEY = 'pandaTimeTrialBests';
  let bests = {};
  try { bests = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch (_) { bests = {}; }

  let lapStartTime = 0;
  let lastLapTime = null;
  let sessionBest = null;
  let lastDelta = null;
  let newBestTimer = 0;

  function keyFor(serId, trkId, layId) {
    return `${serId || selectedSeries}|${trkId || selectedTrack}|${layId || trackLayout}`;
  }

  function getBest(serId, trkId, layId) {
    const v = bests[keyFor(serId, trkId, layId)];
    return typeof v === 'number' && v > 0 ? v : null;
  }

  function formatTime(sec) {
    if (sec === null || sec === undefined || !Number.isFinite(sec) || sec <= 0) return '--:--.--';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const cs = Math.floor((sec * 100) % 100);
    return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  function formatDelta(d) {
    if (d === null || d === undefined || !Number.isFinite(d)) return '';
    return `${d <= 0 ? '' : '+'}${d.toFixed(2)}s`;
  }

  function resetSession() {
    lapStartTime = 0;
    lastLapTime = null;
    sessionBest = getBest();
    lastDelta = null;
    newBestTimer = 0;
    const el = document.getElementById('tt-hud');
    if (el) el.style.display = timeTrialMode ? 'flex' : 'none';
    updateHud(0);
  }

  function onGreenFlag(elapsed) {
    lapStartTime = elapsed || 0;
  }

  function onLapComplete(elapsed) {
    if (!timeTrialMode) return;
    const lapTime = elapsed - lapStartTime;
    lapStartTime = elapsed;
    if (lapTime < 8) return; // ignore impossible/reset crossings

    const prevBest = sessionBest;
    lastLapTime = lapTime;
    if (prevBest !== null) {
      lastDelta = lapTime - prevBest;
    } else {
      lastDelta = null;
    }

    if (sessionBest === null || lapTime < sessionBest) {
      sessionBest = lapTime;
      const k = keyFor();
      if (!bests[k] || lapTime < bests[k]) {
        bests[k] = +lapTime.toFixed(3);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bests)); } catch (_) {}
      }
      newBestTimer = 3.2;
      if (typeof crewSay === 'function') crewSay(`NEW BEST LAP ${formatTime(lapTime)}!`, 3.2);
    }
  }

  function updateHud(dt) {
    const root = document.getElementById('tt-hud');
    if (!root) return;
    if (!timeTrialMode || !raceActive) {
      root.style.display = 'none';
      return;
    }
    root.style.display = 'flex';
    if (newBestTimer > 0) newBestTimer = Math.max(0, newBestTimer - dt);

    const cur = racePhase === 'racing' ? Math.max(0, raceElapsed - lapStartTime) : 0;
    const curEl = document.getElementById('tt-cur');
    const lastEl = document.getElementById('tt-last');
    const bestEl = document.getElementById('tt-best');
    const deltaEl = document.getElementById('tt-delta');

    if (curEl) curEl.textContent = formatTime(cur);
    if (lastEl) lastEl.textContent = formatTime(lastLapTime);
    if (bestEl) bestEl.textContent = formatTime(sessionBest);
    if (deltaEl) {
      if (newBestTimer > 0) {
        deltaEl.textContent = 'NEW BEST!';
        deltaEl.className = 'tt-delta fast';
      } else if (lastDelta !== null) {
        deltaEl.textContent = formatDelta(lastDelta);
        deltaEl.className = 'tt-delta ' + (lastDelta <= 0 ? 'fast' : 'slow');
      } else {
        deltaEl.textContent = 'SOLO';
        deltaEl.className = 'tt-delta';
      }
    }
  }

  return {
    getBest,
    formatTime,
    resetSession,
    onGreenFlag,
    onLapComplete,
    updateHud,
  };
})();
