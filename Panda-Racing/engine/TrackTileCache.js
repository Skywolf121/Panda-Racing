/**
 * engine/TrackTileCache.js
 * Zero-Flash, Zero-Stutter Multi-LOD Tile Pyramid + Overview Fallback
 */
(function (global) {
  'use strict';

  const Panda = (global.PandaEngine = global.PandaEngine || {});
  const TILE_PX = 512;
  const TILE_LEVELS = [2, 4, 8, 12, 16, 22];
  const OV_RES = 1.25;

  class TrackTileCache {
    constructor(compiledTrack, renderer) {
      this.compiled = compiledTrack;
      this.renderer = renderer;
      this.tiles = new Map();
      this.overview = null;
      this.tileClock = 0;
      this.assetVersion = Panda.AssetFactory ? Panda.AssetFactory.version : 0;
    }

    clear() {
      for (const entry of this.tiles.values()) entry.c.width = 0;
      this.tiles.clear();
      if (this.overview) { this.overview.width = 0; this.overview = null; }
      this.assetVersion = Panda.AssetFactory ? Panda.AssetFactory.version : 0;
    }

    _syncAssets() {
      const curVer = Panda.AssetFactory ? Panda.AssetFactory.version : 0;
      if (curVer !== this.assetVersion) {
        this.assetVersion = curVer;
        for (const entry of this.tiles.values()) entry.c.width = 0;
        this.tiles.clear();
        this.overview = null;
        this._ensureOverview();
      }
    }

    _ensureOverview() {
      if (this.overview) return this.overview;
      const comp = this.compiled;
      const c = document.createElement('canvas');
      c.width = Math.round(comp.hx * 2 * OV_RES);
      c.height = Math.round(comp.hy * 2 * OV_RES);
      const g = c.getContext('2d', { alpha: false });
      g.scale(OV_RES, OV_RES);
      g.translate(comp.hx, comp.hy);
      this.renderer.renderWorldRect(g, comp, { x0: -comp.hx, y0: -comp.hy, x1: comp.hx, y1: comp.hy }, OV_RES);
      this.overview = c;
      return c;
    }

    _getTile(res, ix, iy, make) {
      const k = res + '|' + ix + '|' + iy;
      let t = this.tiles.get(k);
      if (!t && make) {
        const c = document.createElement('canvas');
        c.width = c.height = TILE_PX + 2;
        const g = c.getContext('2d', { alpha: false });
        const m = TILE_PX / res, e = 1 / res;
        const x0 = ix * m, y0 = iy * m;
        g.setTransform(res, 0, 0, res, 1 - x0 * res, 1 - y0 * res);
        this.renderer.renderWorldRect(g, this.compiled, { x0: x0 - e, y0: y0 - e, x1: x0 + m + e, y1: y0 + m + e }, res);
        t = { c, used: 0 };
        this.tiles.set(k, t);
      }
      if (t) t.used = this.tileClock;
      return t;
    }

    renderVisible(ctx, view, player) {
      this._syncAssets();
      const ov = this._ensureOverview();
      this.tileClock++;

      const comp = this.compiled;
      const PX_M = comp.pxPerMeter;
      const X = comp.hx * PX_M, Y = comp.hy * PX_M;
      const grassCol = (comp.def.palette && comp.def.palette.grass) || comp.meta.infieldColor || '#557f3e';

      ctx.fillStyle = grassCol;
      ctx.fillRect(-X * 3, -Y * 3, X * 6, Y * 6);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const need = view.camZoom * PX_M * dpr;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';

      if (need < 1.6 || view.mapViewMode) {
        ctx.drawImage(ov, -X, -Y, X * 2, Y * 2);
        return;
      }

      let res = TILE_LEVELS[TILE_LEVELS.length - 1];
      for (let i = 0; i < TILE_LEVELS.length; i++) {
        if (TILE_LEVELS[i] >= need * 0.72) { res = TILE_LEVELS[i]; break; }
      }

      const m = TILE_PX / res;
      const cs = Math.cos(view.camAngle), sn = Math.sin(view.camAngle);
      const w = view.w, h = view.h, camZoom = view.camZoom, camScreenY = view.camScreenY;

      const cover = (cx, cy) => {
        const xs = [], ys = [];
        const corners = [
          [-w / 2, -h * camScreenY],
          [w / 2, -h * camScreenY],
          [w / 2, h * (1 - camScreenY)],
          [-w / 2, h * (1 - camScreenY)],
        ];
        for (let i = 0; i < 4; i++) {
          const ux = corners[i][0] / camZoom, uy = corners[i][1] / camZoom;
          xs.push((cx + ux * cs - uy * sn) / PX_M);
          ys.push((cy + ux * sn + uy * cs) / PX_M);
        }
        const out = [];
        const hw = w / 2 / camZoom / PX_M + m * 0.71;
        const top = (h * camScreenY) / camZoom / PX_M + m * 0.71;
        const bot = (h * (1 - camScreenY)) / camZoom / PX_M + m * 0.71;
        const ix0 = Math.floor(Math.min(...xs) / m), ix1 = Math.floor(Math.max(...xs) / m);
        const iy0 = Math.floor(Math.min(...ys) / m), iy1 = Math.floor(Math.max(...ys) / m);
        for (let ix = ix0; ix <= ix1; ix++) {
          for (let iy = iy0; iy <= iy1; iy++) {
            const dx = (ix + 0.5) * m - cx / PX_M, dy = (iy + 0.5) * m - cy / PX_M;
            const a = dx * cs + dy * sn, b = -dx * sn + dy * cs;
            if (Math.abs(a) < hw && b > -top && b < bot) out.push([ix, iy]);
          }
        }
        return out;
      };

      const vis = cover(view.camX, view.camY);
      const missing = [];
      for (let i = 0; i < vis.length; i++) {
        if (!this.tiles.has(res + '|' + vis[i][0] + '|' + vis[i][1])) missing.push(vis[i]);
      }

      const t0 = performance.now(), budget = 6.5;
      for (let i = 0; i < missing.length; i++) {
        if (performance.now() - t0 > budget) break;
        this._getTile(res, missing[i][0], missing[i][1], true);
      }

      let anyStillMissing = false;
      for (let i = 0; i < vis.length; i++) {
        if (!this.tiles.has(res + '|' + vis[i][0] + '|' + vis[i][1])) { anyStillMissing = true; break; }
      }
      if (anyStillMissing) ctx.drawImage(ov, -X, -Y, X * 2, Y * 2);

      const S = m * PX_M, e = S / TILE_PX;
      for (let i = 0; i < vis.length; i++) {
        const t = this._getTile(res, vis[i][0], vis[i][1], false);
        if (t) ctx.drawImage(t.c, vis[i][0] * S - e, vis[i][1] * S - e, S + 2 * e, S + 2 * e);
      }

      if (player && performance.now() - t0 < 3.0) {
        const vx = player.vx || 0, vy = player.vy || 0;
        for (const la of [0.35, 0.80]) {
          const ahead = cover(view.camX + vx * la, view.camY + vy * la);
          for (let i = 0; i < ahead.length; i++) {
            if (performance.now() - t0 > 4.5) break;
            this._getTile(res, ahead[i][0], ahead[i][1], true);
          }
        }
      }

      const cap = w > 900 ? 220 : 110;
      if (this.tiles.size > cap) {
        const old = [...this.tiles.entries()].sort((p, q) => p[1].used - q[1].used);
        const toDrop = old.length - cap + 20;
        for (let i = 0; i < toDrop; i++) {
          if (old[i][1].used === this.tileClock) break;
          old[i][1].c.width = 0;
          this.tiles.delete(old[i][0]);
        }
      }
    }
  }

  Panda.TrackTileCache = TrackTileCache;
})(window);
