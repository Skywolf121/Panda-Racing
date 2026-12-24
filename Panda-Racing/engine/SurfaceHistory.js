/**
 * engine/SurfaceHistory.js
 * Persistent Tire Rubber, Braking Marks, Spinout Skids, Dirt Drags & Weather-Ready Hook
 */
(function (global) {
  'use strict';

  const Panda = (global.PandaEngine = global.PandaEngine || {});

  class SurfaceHistory {
    constructor(opts) {
      const o = opts || {};
      this.tileWorld = o.tileWorld || 1024;
      this.scale = o.scale || 0.5;
      this.tilePx = Math.round(this.tileWorld * this.scale);
      this.tiles = new Map();
      this.tick = 0;
      this.weather = { wetness: 0 };
    }

    clear() {
      for (const entry of this.tiles.values()) entry.canvas.width = 0;
      this.tiles.clear();
      this.tick = 0;
    }

    setWeatherState(state) {
      if (state && typeof state.wetness === 'number') {
        this.weather.wetness = Math.max(0, Math.min(1, state.wetness));
      }
    }

    _getOrCreateTile(tx, ty) {
      const key = `${tx},${ty}`;
      let entry = this.tiles.get(key);
      if (entry) { entry.lastUsed = this.tick; return entry; }

      const maxTiles = window.innerWidth > 900 ? 110 : 52;
      if (this.tiles.size >= maxTiles) {
        let oldestKey = null, oldestTick = Infinity;
        for (const [k, v] of this.tiles.entries()) {
          if (v.lastUsed < oldestTick && v.lastUsed < this.tick) {
            oldestTick = v.lastUsed;
            oldestKey = k;
          }
        }
        if (oldestKey !== null) {
          this.tiles.get(oldestKey).canvas.width = 0;
          this.tiles.delete(oldestKey);
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = this.tilePx;
      canvas.height = this.tilePx;
      const ctx = canvas.getContext('2d');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      entry = { tx, ty, canvas, ctx, lastUsed: this.tick };
      this.tiles.set(key, entry);
      return entry;
    }

    _stampSegment(x1, y1, x2, y2, widthWorld, strokeStyle) {
      const tw = this.tileWorld, pad = widthWorld + 4, sc = this.scale;
      const minTx = Math.floor((Math.min(x1, x2) - pad) / tw);
      const maxTx = Math.floor((Math.max(x1, x2) + pad) / tw);
      const minTy = Math.floor((Math.min(y1, y2) - pad) / tw);
      const maxTy = Math.floor((Math.max(y1, y2) + pad) / tw);

      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          const tile = this._getOrCreateTile(tx, ty);
          const ox = tx * tw, oy = ty * tw, g = tile.ctx;
          g.strokeStyle = strokeStyle;
          g.lineWidth = Math.max(1.2, widthWorld * sc);
          g.beginPath();
          g.moveTo((x1 - ox) * sc, (y1 - oy) * sc);
          g.lineTo((x2 - ox) * sc, (y2 - oy) * sc);
          g.stroke();
        }
      }
    }

    stampWheelPair(x1, y1, x2, y2, heading, axleHalfWidth, widthWorld, alpha, kind) {
      if (alpha <= 0.004) return;
      const rx = Math.cos(heading) * axleHalfWidth;
      const ry = Math.sin(heading) * axleHalfWidth;
      let color;
      if (kind === 'dirt') color = `rgba(74, 68, 44, ${Math.min(0.42, alpha).toFixed(3)})`;
      else if (kind === 'groove') color = `rgba(10, 12, 16, ${Math.min(0.16, alpha).toFixed(3)})`;
      else color = `rgba(9, 11, 15, ${Math.min(0.56, alpha).toFixed(3)})`;

      this._stampSegment(x1 - rx, y1 - ry, x2 - rx, y2 - ry, widthWorld, color);
      this._stampSegment(x1 + rx, y1 + ry, x2 + rx, y2 + ry, widthWorld, color);
    }

    stampCarMotion(car, prevX, prevY, overGrip, isSpinning, surfaceType, dt, topSpeedPx) {
      const dist = Math.hypot(car.x - prevX, car.y - prevY);
      if (dist < 1.2 || dist > 260) return;

      const heading = car.heading + (car.slipAngle || 0) * 0.25;
      const spdNorm = car.speed / Math.max(1, topSpeedPx || 1770);

      if (surfaceType === 'grass') car.dirtTimer = 1.9;
      else if (car.dirtTimer > 0) car.dirtTimer = Math.max(0, car.dirtTimer - dt);

      if (isSpinning && car.speed > 75) {
        const intensity = Math.min(0.48, 0.24 + spdNorm * 0.24);
        this.stampWheelPair(prevX, prevY, car.x, car.y, heading, 15.5, 6.2, intensity, 'rubber');
        return;
      }

      if (car.dirtTimer > 0 && surfaceType !== 'grass') {
        const dirtAlpha = (car.dirtTimer / 1.9) * 0.26;
        this.stampWheelPair(prevX, prevY, car.x, car.y, heading, 15.0, 5.8, dirtAlpha, 'dirt');
      }

      if (overGrip > 0.08) {
        const scrubAlpha = Math.min(0.44, 0.13 + overGrip * 0.30);
        this.stampWheelPair(prevX, prevY, car.x, car.y, heading, 15.5, 5.4, scrubAlpha, 'rubber');
        return;
      }

      if (surfaceType === 'asphalt' && spdNorm > 0.62 && Math.abs(car.currentBankDeg || 0) >= 14) {
        const grooveAlpha = car.isPlayer ? 0.026 : 0.012;
        this.stampWheelPair(prevX, prevY, car.x, car.y, heading, 15.5, 6.4, grooveAlpha, 'groove');
      }
    }

    renderVisible(ctx, view) {
      this.tick++;
      if (this.tiles.size === 0 || view.mapViewMode) return;

      const tw = this.tileWorld;
      const cs = Math.cos(view.camAngle), sn = Math.sin(view.camAngle);
      const w = view.w, h = view.h, camZoom = view.camZoom, camScreenY = view.camScreenY;
      const xs = [], ys = [];
      const corners = [
        [-w / 2, -h * camScreenY],
        [w / 2, -h * camScreenY],
        [w / 2, h * (1 - camScreenY)],
        [-w / 2, h * (1 - camScreenY)],
      ];
      for (let i = 0; i < 4; i++) {
        const ux = corners[i][0] / camZoom, uy = corners[i][1] / camZoom;
        xs.push(view.camX + ux * cs - uy * sn);
        ys.push(view.camY + ux * sn + uy * cs);
      }

      const minTx = Math.floor(Math.min(...xs) / tw), maxTx = Math.floor(Math.max(...xs) / tw);
      const minTy = Math.floor(Math.min(...ys) / tw), maxTy = Math.floor(Math.max(...ys) / tw);

      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          const entry = this.tiles.get(`${tx},${ty}`);
          if (!entry) continue;
          entry.lastUsed = this.tick;
          ctx.drawImage(entry.canvas, tx * tw, ty * tw, tw, tw);
        }
      }
    }
  }

  Panda.SurfaceHistory = SurfaceHistory;
})(window);
