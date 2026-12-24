/**
 * engine/TrackRuntime.js
 * 100% Track-Agnostic True-Scale Circuit Compiler & Spatial Physics Runtime
 */
(function (global) {
  'use strict';

  const Panda = (global.PandaEngine = global.PandaEngine || {});

  function angleDiff(target, current) {
    let d = target - current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function decodeRing(a, from) {
    let X = a[from], Y = a[from + 1];
    let x0 = X / 100, x1 = x0, y0 = Y / 100, y1 = y0;
    const pts = [[x0, y0]];
    for (let i = from + 2; i < a.length; i += 2) {
      X += a[i]; Y += a[i + 1];
      const x = X / 100, y = Y / 100;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      pts.push([x, y]);
    }
    return { pts, x0, x1, y0, y1 };
  }

  function nodeLine(src, off) {
    const n = src.length, out = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = src[(i - 1 + n) % n], b = src[(i + 1) % n];
      const tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1;
      const o = typeof off === 'function' ? off(src[i], i) : off;
      out[i] = [src[i][0] - (ty / d) * o, src[i][1] + (tx / d) * o];
    }
    return out;
  }

  function finishSpline(out) {
    const N = out.length;
    for (let i = 0; i < N; i++) {
      const curr = out[i], next = out[(i + 1) % N];
      const tx = next.x - curr.x, ty = next.y - curr.y;
      const d = Math.hypot(tx, ty) || 1;
      curr.heading = Math.atan2(tx, -ty);
      curr.nx = -ty / d;
      curr.ny = tx / d;
      curr.segDist = d;
    }
    const raw = out.map((p, i) => angleDiff(out[(i + 2) % N].heading, out[(i - 2 + N) % N].heading) / (4 * p.segDist));
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let k = -2; k <= 2; k++) s += raw[(i + k + N) % N];
      out[i].curvature = s / 5;
    }
    return out;
  }

  function buildRoadKerbs(roadNodes) {
    if (!roadNodes || roadNodes.length < 12) return [];
    const n = roadNodes.length;
    const k = new Array(n).fill(0);
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = roadNodes[(i - 4 + n) % n], b = roadNodes[i], c = roadNodes[(i + 4) % n];
      const h0 = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const h1 = Math.atan2(c[1] - b[1], c[0] - b[0]);
      let d = h1 - h0;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      k[i] = roadNodes[i][4] ? d / 12 : 0;
    }
    const bend = (i) => Math.abs(k[(i + n) % n]) >= 1 / 85;
    for (let i = 0; i < n; i++) {
      if (!bend(i)) continue;
      let run = 1;
      for (let j = i - 1; bend(j) && run < 6; j--) run++;
      for (let j = i + 1; bend(j) && run < 6; j++) run++;
      if (run < 6) continue;
      const s = Math.sign(k[i]);
      const a = roadNodes[i], b = roadNodes[(i + 1) % n];
      const tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1;
      const nx = (-ty / d) * s, ny = (tx / d) * s;
      const e0 = a[2] / 2 - 0.9, e1 = a[2] / 2 + 0.25;
      out.push({
        i,
        q: [
          [a[0] + nx * e0, a[1] + ny * e0],
          [b[0] + nx * e0, b[1] + ny * e0],
          [b[0] + nx * e1, b[1] + ny * e1],
          [a[0] + nx * e1, a[1] + ny * e1],
        ],
      });
    }
    return out;
  }

  class CompiledSceneTrack {
    constructor(def, scene, layoutId) {
      this.def = def;
      this.scene = scene;
      this.id = def.meta.id;
      this.meta = def.meta;
      this.layoutId = layoutId || def.meta.defaultLayout || 'oval';
      this.pxPerMeter = def.meta.pxPerMeter || 19.6;

      const PX_M = this.pxPerMeter;
      const hx = scene.hx, hy = scene.hy;
      this.hx = hx;
      this.hy = hy;
      this.maskW = hx * 2;
      this.maskH = hy * 2;

      this.surfMask = null;
      if (scene.mask) {
        const arr = new Uint8Array(this.maskW * this.maskH);
        let at = 0;
        const parts = scene.mask.split(',');
        for (let i = 0; i < parts.length; i++) {
          const run = parts[i];
          const n = parseInt(run.slice(0, -1), 36);
          const ch = run[run.length - 1];
          arr.fill(ch === 'x' ? 0 : ch === 'y' ? 1 : 2, at, at + n);
          at += n;
        }
        this.surfMask = arr;
      }

      const ringsOf = (k) => (scene[k] || []).map((r) => decodeRing(r, 0));
      this.layers = {
        hwy:   ringsOf('hwy'),
        hwyc:  ringsOf('hwyc'),
        light: ringsOf('light'),
        dark:  ringsOf('dark'),
        run:   ringsOf('run'),
        track: ringsOf('track'),
        beds:  ringsOf('beds'),
        water: ringsOf('water'),
        walls: (scene.walls || []).map((r) => { const o = decodeRing(r, 1); o.kind = r[0]; return o; }),
        buildings: (scene.bld || []).map(([x, y, l, w, a, h, st]) => {
          const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
          const ex = (Math.abs(l * c) + Math.abs(w * s)) / 2;
          const ey = (Math.abs(l * s) + Math.abs(w * c)) / 2;
          return { x, y, l, w, a, h, st, x0: x - ex, x1: x + ex, y0: y - ey, y1: y + ey };
        }),
      };

      const ovSrc = scene.oval || [];
      this.ovWallLine  = ovSrc.length ? nodeLine(ovSrc, (p) => p[2] / 2) : [];
      this.ovYelLine   = ovSrc.length ? nodeLine(ovSrc, (p) => -p[2] / 2) : [];
      this.ovAprLine   = (ovSrc.length && scene.apr) ? nodeLine(ovSrc, (p, i) => -p[2] / 2 - scene.apr[i]) : [];
      this.wallMidLine = ovSrc.length ? nodeLine(ovSrc, (p) => p[2] / 2 + 0.45) : [];
      this.fenceLine   = ovSrc.length ? nodeLine(ovSrc, (p) => p[2] / 2 + 1.15) : [];
      this.faceLine    = ovSrc.length ? nodeLine(ovSrc, (p) => p[2] / 2 + 0.06) : [];
      this.roadKerbs   = buildRoadKerbs(scene.road);

      const baseTopPx = (def.meta.topSpeedMps || 90.3) * PX_M;
      this.ovalSpline = finishSpline(
        ovSrc.map(([x, y, w, b]) => ({
          x: x * PX_M, y: y * PX_M, hw: (w * PX_M) / 2,
          bankDeg: b, infield: false, vMax: baseTopPx * 1.1,
        }))
      );

      this.roadSpline = [];
      if (scene.road && scene.road.length) {
        const rs = finishSpline(
          scene.road.map(([x, y, w, b, f]) => ({
            x: x * PX_M, y: y * PX_M, hw: (w * PX_M) / 2,
            bankDeg: b, infield: f === 1, vMax: 0,
          }))
        );
        const N = rs.length, G = 9.81 * PX_M;
        for (const p of rs) {
          const mu = 1.75, t = Math.tan((p.bankDeg * Math.PI) / 180);
          const lat = (G * (mu + t)) / Math.max(0.2, 1 - mu * t * 0.6);
          p.vMax = Math.min(baseTopPx * 1.1, Math.sqrt(lat / Math.max(1e-7, Math.abs(p.curvature))));
        }
        const brake = 1.55 * G;
        for (let pass = 0; pass < 2; pass++) {
          for (let i = N - 1; i >= 0; i--) {
            const nxt = rs[(i + 1) % N];
            rs[i].vMax = Math.min(rs[i].vMax, Math.sqrt(nxt.vMax * nxt.vMax + 2 * brake * rs[i].segDist));
          }
        }
        this.roadSpline = rs;
      }

      this.spline = (this.layoutId === 'road' && this.roadSpline.length) ? this.roadSpline : this.ovalSpline;
      this.pit = this._compilePit(def.pitRoad, PX_M);

      const mapBox = def.meta.mapFitMeters || { w: hx * 2, h: hy * 2, centerX: 0, centerY: 0 };
      this.bounds = {
        minX: -hx * PX_M, maxX: hx * PX_M,
        minY: -hy * PX_M, maxY: hy * PX_M,
        w: hx * 2 * PX_M, h: hy * 2 * PX_M,
        fitW: mapBox.w * PX_M, fitH: mapBox.h * PX_M,
        centerX: (mapBox.centerX || 0) * PX_M,
        centerY: (mapBox.centerY || 0) * PX_M,
      };

      this.stadiumLights = this._buildLights(PX_M);

      if (Panda.AssetFactory && def.decals) {
        for (const dc of def.decals) {
          if (dc.key && dc.src) Panda.AssetFactory.loadDecal(dc.key, dc.src);
        }
      }

      this._offCache = new Map();
      this._bandCache = new Map();
    }

    _compilePit(cfg, PX_M) {
      if (!cfg) return null;
      const boxLen = (cfg.boxX1 - cfg.boxX0) / cfg.stalls;
      const stall1X = (cfg.boxX1 - boxLen / 2) * PX_M;
      const stall1Y = cfg.stallY * PX_M;
      const heading = cfg.heading != null ? cfg.heading : Math.PI / 2;
      const rot = cfg.rot != null ? cfg.rot : 0;
      const sideSign = cfg.sideSign != null ? cfg.sideSign : -1;
      return {
        cfg, boxLen,
        speedLimitMph: cfg.speedLimitMph || 55,
        entrySlowX0: cfg.entrySlowX0 != null ? cfg.entrySlowX0 : (cfg.x0 - 220),
        entrySlowMinY: cfg.entrySlowMinY != null ? cfg.entrySlowMinY : (cfg.boxY0 - 125),
        laneTargetY: (cfg.laneY - 3) * PX_M,
        heading, rot, sideSign,
        playerStall: { num: 1, x: stall1X, y: stall1Y, heading, rot, sideSign },
      };
    }

    _buildLights(PX_M) {
      const towers = [];
      const add = (px, py, x, y, radius, isPit, zHeight, hidden) => {
        towers.push({ poleX: px, poleY: py, poolX: x, poolY: y, radius, isPit, zHeight: zHeight || (isPit ? 68 : 112), hidden: !!hidden });
      };
      const near = (line, x, y) => {
        let b = null, d = 1e18;
        for (let i = 0; i < line.length; i += 3) {
          const q = (line[i].x - x) ** 2 + (line[i].y - y) ** 2;
          if (q < d) { d = q; b = line[i]; }
        }
        return [b, Math.sqrt(d)];
      };

      const poles = this.scene.poles || [];
      const pitWallY = this.pit ? (this.pit.cfg.wallY + 6.5) * PX_M : Infinity;
      const pitZoneY = this.pit ? (this.pit.cfg.wallY - 25) * PX_M : Infinity;

      for (let i = 0; i < poles.length; i += 2) {
        const x = (poles[i] / 10) * PX_M, y = (poles[i + 1] / 10) * PX_M;
        const [o, od] = near(this.ovalSpline, x, y);
        if (o && od < 25 * PX_M && !(o.y > pitZoneY && y < pitWallY)) {
          add(x, y, o.x, o.y, 34 * PX_M, false, 114, false);
        }
      }
      for (let i = 0; i < this.ovalSpline.length; i += 9) {
        const p = this.ovalSpline[i];
        if (!towers.some((t) => Math.hypot(t.poolX - p.x, t.poolY - p.y) < 24 * PX_M)) {
          add(p.x + p.nx * (p.hw + 40), p.y + p.ny * (p.hw + 40), p.x, p.y, 36 * PX_M, false, 114, false);
        }
      }
      if (this.scene.road) {
        const roadIn = this.scene.road.filter((p) => p[4]);
        for (let i = 0; i < roadIn.length; i += 11) {
          const rx = roadIn[i][0] * PX_M, ry = roadIn[i][1] * PX_M;
          add(rx, ry, rx, ry, 32 * PX_M, false, 96, true);
        }
      }
      if (this.pit) {
        const c = this.pit.cfg;
        for (let x = c.x0; x <= c.x1 + 8; x += 23) {
          add(x * PX_M, (c.wallY - 8.4) * PX_M, x * PX_M, (c.boxY1 + 1.5) * PX_M, 24 * PX_M, true, 68, false);
        }
      }
      return towers;
    }

    surfaceAt(x, y) {
      if (!this.surfMask) return 1;
      const ix = Math.floor(x / this.pxPerMeter + this.hx);
      const iy = Math.floor(y / this.pxPerMeter + this.hy);
      if (ix < 0 || iy < 0 || ix >= this.maskW || iy >= this.maskH) return 0;
      return this.surfMask[iy * this.maskW + ix];
    }

    nearestIndexOn(line, x, y, hint) {
      const n = line.length;
      if (n === 0) return 0;
      let bestIdx = (hint >= 0 && hint < n) ? hint : 0;
      let bestDist = Infinity;
      const span = (hint >= 0 && hint < n) ? 45 : Math.ceil(n / 2);
      for (let off = -span; off <= span; off++) {
        const idx = (bestIdx + off + n) % n;
        const dx = line[idx].x - x, dy = line[idx].y - y;
        const d = dx * dx + dy * dy;
        if (d < bestDist) { bestDist = d; bestIdx = idx; }
      }
      if (span < n / 2 && bestDist > 1200 * 1200) return this.nearestIndexOn(line, x, y, -1);
      return bestIdx;
    }

    nearestSplineIndex(x, y, hint) {
      return this.nearestIndexOn(this.spline, x, y, hint);
    }

    onOvalBandMeters(mx, my) {
      const k = Math.round(mx * 4) + ',' + Math.round(my * 4);
      if (this._bandCache.has(k)) return this._bandCache.get(k);
      let d = 1e9, w = 0;
      const ov = this.scene.oval;
      for (let i = 0; i < ov.length; i++) {
        const p = ov[i];
        const q = (p[0] - mx) * (p[0] - mx) + (p[1] - my) * (p[1] - my);
        if (q < d) { d = q; w = p[2] / 2; }
      }
      const res = Math.sqrt(d) < w + 0.3;
      this._bandCache.set(k, res);
      return res;
    }

    queryPit(x, y) {
      const p = this.pit;
      if (!p) return { inPitLane: false, inApproach: false, speedLimitMph: 55, playerStall: null };
      const c = p.cfg;
      const mx = x / this.pxPerMeter, my = y / this.pxPerMeter;
      const inPitLane = mx > c.x0 && mx < c.x1 && my > c.boxY0 - 1.0 && my < c.edgeY + 0.5;
      const inApproach = mx > p.entrySlowX0 && mx <= c.x0 && my > p.entrySlowMinY;
      return {
        inPitLane, inApproach,
        distToPitEntryPx: Math.max(0, (c.x0 - mx) * this.pxPerMeter),
        speedLimitMph: p.speedLimitMph,
        playerStall: p.playerStall,
        pit: p,
      };
    }

    queryTrack(x, y, hintIdx) {
      const idx = this.nearestSplineIndex(x, y, hintIdx);
      const node = this.spline[idx];
      const latOut = (x - node.x) * node.nx + (y - node.y) * node.ny;
      const onBank = Math.abs(latOut) < node.hw + 30;
      const surfCode = this.surfaceAt(x, y);
      const onGrass = surfCode === 2 && !(Math.abs(latOut) < node.hw + 16);
      const surface = onGrass ? 'grass' : (onBank ? 'asphalt' : 'apron');
      return { splineIdx: idx, node, latOut, onBank, onGrass, surfCode, surface, bankDeg: onBank ? node.bankDeg : 0 };
    }
  }

  Panda.TrackRuntime = {
    compile(trackDef, scene, layoutId) {
      return new CompiledSceneTrack(trackDef, scene, layoutId);
    },
  };
})(window);
