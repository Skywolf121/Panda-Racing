/**
 * engine/SurfaceHistory.js
 * Persistent Tire Rubber, Braking/Spinout Skids, Dirt Drags & Weather-Ready Hook
 */
const SurfaceHistory = (() => {
  const TILE_WORLD = 1024;
  const SCALE = 0.5;
  const TILE_PX = Math.round(TILE_WORLD * SCALE);
  const tiles = new Map();
  let tick = 0;

  function clear() {
    for (const entry of tiles.values()) entry.canvas.width = 0;
    tiles.clear();
    tick = 0;
  }

  function getOrCreateTile(tx, ty) {
    const key = tx + ',' + ty;
    let entry = tiles.get(key);
    if (entry) { entry.lastUsed = tick; return entry; }
    const maxTiles = window.innerWidth > 900 ? 110 : 52;
    if (tiles.size >= maxTiles) {
      let oldestKey = null, oldestTick = Infinity;
      for (const [k, v] of tiles.entries()) {
        if (v.lastUsed < oldestTick && v.lastUsed < tick) { oldestTick = v.lastUsed; oldestKey = k; }
      }
      if (oldestKey !== null) { tiles.get(oldestKey).canvas.width = 0; tiles.delete(oldestKey); }
    }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = TILE_PX;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    entry = { tx, ty, canvas, ctx, lastUsed: tick };
    tiles.set(key, entry);
    return entry;
  }

  function stampSegment(x1, y1, x2, y2, widthWorld, strokeStyle) {
    const pad = widthWorld + 4;
    const minTx = Math.floor((Math.min(x1, x2) - pad) / TILE_WORLD);
    const maxTx = Math.floor((Math.max(x1, x2) + pad) / TILE_WORLD);
    const minTy = Math.floor((Math.min(y1, y2) - pad) / TILE_WORLD);
    const maxTy = Math.floor((Math.max(y1, y2) + pad) / TILE_WORLD);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const tile = getOrCreateTile(tx, ty);
        const ox = tx * TILE_WORLD, oy = ty * TILE_WORLD, g = tile.ctx;
        g.strokeStyle = strokeStyle;
        g.lineWidth = Math.max(1.2, widthWorld * SCALE);
        g.beginPath();
        g.moveTo((x1 - ox) * SCALE, (y1 - oy) * SCALE);
        g.lineTo((x2 - ox) * SCALE, (y2 - oy) * SCALE);
        g.stroke();
      }
    }
  }

  function stampWheelPair(x1, y1, x2, y2, heading, axleHalfW, widthW, alpha, kind) {
    if (alpha <= 0.004) return;
    const rx = Math.cos(heading) * axleHalfW, ry = Math.sin(heading) * axleHalfW;
    const color = kind === 'dirt'
      ? `rgba(74, 68, 44, ${Math.min(0.42, alpha).toFixed(3)})`
      : kind === 'groove'
      ? `rgba(10, 12, 16, ${Math.min(0.14, alpha).toFixed(3)})`
      : `rgba(9, 11, 15, ${Math.min(0.55, alpha).toFixed(3)})`;
    stampSegment(x1 - rx, y1 - ry, x2 - rx, y2 - ry, widthW, color);
    stampSegment(x1 + rx, y1 + ry, x2 + rx, y2 + ry, widthW, color);
  }

  function stampCarMotion(car, prevX, prevY, overGrip, isSpinning, onGrass, dt, topSpeedPx) {
    const dist = Math.hypot(car.x - prevX, car.y - prevY);
    if (dist < 1.2 || dist > 260) return;
    const heading = car.heading + (car.slipAngle || 0) * 0.25;
    const spdNorm = car.speed / Math.max(1, topSpeedPx || 1770);

    if (onGrass) car.dirtTimer = 1.8;
    else if (car.dirtTimer > 0) car.dirtTimer = Math.max(0, car.dirtTimer - dt);

    if (isSpinning && car.speed > 75) {
      stampWheelPair(prevX, prevY, car.x, car.y, heading, 15.5, 6.2, Math.min(0.48, 0.24 + spdNorm * 0.24), 'rubber');
      return;
    }
    if (car.dirtTimer > 0 && !onGrass) {
      stampWheelPair(prevX, prevY, car.x, car.y, heading, 15.0, 5.8, (car.dirtTimer / 1.8) * 0.26, 'dirt');
    }
    if (overGrip > 0.08) {
      stampWheelPair(prevX, prevY, car.x, car.y, heading, 15.5, 5.4, Math.min(0.44, 0.13 + overGrip * 0.30), 'rubber');
      return;
    }
    if (!onGrass && spdNorm > 0.62 && Math.abs(car.currentBankDeg || 0) >= 14) {
      stampWheelPair(prevX, prevY, car.x, car.y, heading, 15.5, 6.4, car.isPlayer ? 0.024 : 0.011, 'groove');
    }
  }

  function renderVisible(ctx, w, h, cx, cy, zoom, angle, screenY, isMap) {
    tick++;
    if (tiles.size === 0 || isMap) return;
    const cs = Math.cos(angle), sn = Math.sin(angle);
    const xs = [], ys = [];
    for (const [sx, sy] of [[-w / 2, -h * screenY], [w / 2, -h * screenY], [w / 2, h * (1 - screenY)], [-w / 2, h * (1 - screenY)]]) {
      const ux = sx / zoom, uy = sy / zoom;
      xs.push(cx + ux * cs - uy * sn);
      ys.push(cy + ux * sn + uy * cs);
    }
    const minTx = Math.floor(Math.min(...xs) / TILE_WORLD), maxTx = Math.floor(Math.max(...xs) / TILE_WORLD);
    const minTy = Math.floor(Math.min(...ys) / TILE_WORLD), maxTy = Math.floor(Math.max(...ys) / TILE_WORLD);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const entry = tiles.get(tx + ',' + ty);
        if (!entry) continue;
        entry.lastUsed = tick;
        ctx.drawImage(entry.canvas, tx * TILE_WORLD, ty * TILE_WORLD, TILE_WORLD, TILE_WORLD);
      }
    }
  }

  return { clear, stampCarMotion, renderVisible, weather: { wetness: 0 }, setWeatherState(s) { if (s && typeof s.wetness === 'number') this.weather.wetness = Math.max(0, Math.min(1, s.wetness)); } };
})();
