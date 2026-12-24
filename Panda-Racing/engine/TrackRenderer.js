/**
 * engine/TrackRenderer.js
 * 100% Track-Agnostic True-Scale 2.5D Vector Scene Renderer
 */
(function (global) {
  'use strict';

  const Panda = (global.PandaEngine = global.PandaEngine || {});

  const RAINBOW_PIT_COLORS = [
    { line: '#ef4444', soft: 'rgba(239, 68, 68, 0.16)',  bay: '#dc2626' },
    { line: '#f97316', soft: 'rgba(249, 115, 22, 0.16)', bay: '#ea580c' },
    { line: '#eab308', soft: 'rgba(234, 179, 8, 0.17)',  bay: '#ca8a04' },
    { line: '#22c55e', soft: 'rgba(34, 197, 94, 0.16)',  bay: '#16a34a' },
    { line: '#3b82f6', soft: 'rgba(59, 130, 246, 0.16)', bay: '#2563eb' },
    { line: '#a855f7', soft: 'rgba(168, 85, 247, 0.16)', bay: '#9333ea' },
  ];

  const DEFAULT_PAL = {
    grass: '#557f3e', grass2: '#5a8642', light: '#777c82', dark: '#585d64',
    run: '#4f545b', track: '#3b3f46', hwy: '#4a4e55', edge: '#46642f',
  };

  const RV_COL = [
    ['#f4f6f8', '#b91c1c'], ['#e5e9ee', '#1d4ed8'], ['#f1f5f9', '#c2790c'],
    ['#e9e7e3', '#15803d'], ['#ffffff', '#334155'], ['#eef2f6', '#0369a1'],
  ];
  const HAUL_COL = ['#b91c1c', '#1d4ed8', '#eab308', '#15803d', '#6d28d9', '#0284c7', '#ea580c', '#1f2937', '#e11d48', '#0d9488'];
  const CAR_COL  = ['#e2e8f0', '#cbd5e1', '#94a3b8', '#475569', '#1f2937', '#1e3a8a', '#991b1b', '#f8fafc', '#6b7280', '#b08d2f'];

  function pathOf(g, pts, close) {
    if (!pts || !pts.length) return;
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    if (close) g.closePath();
  }

  function overlaps(o, r, p) {
    return o.x1 + p > r.x0 && o.x0 - p < r.x1 && o.y1 + p > r.y0 && o.y0 - p < r.y1;
  }

  function strokeNear(g, pts, r, pad, closed) {
    if (!pts || pts.length < 2) return;
    let on = false;
    const n = pts.length;
    g.beginPath();
    for (let i = 0; i < n + (closed ? 1 : 0); i++) {
      const p = pts[i % n];
      const inside = p[0] > r.x0 - pad && p[0] < r.x1 + pad && p[1] > r.y0 - pad && p[1] < r.y1 + pad;
      if (inside) {
        if (on) g.lineTo(p[0], p[1]);
        else { g.moveTo(p[0], p[1]); on = true; }
      } else {
        on = false;
      }
    }
    g.stroke();
  }

  function offLine(compiled, c, d) {
    const k = c.x0 + '|' + c.y0 + '|' + d;
    if (compiled._offCache.has(k)) return compiled._offCache.get(k);
    const P = c.pts, n = P.length;
    const out = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
      const tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1;
      return [p[0] - (ty / L) * d, p[1] + (tx / L) * d];
    });
    compiled._offCache.set(k, out);
    return out;
  }

  function fillPaved(g, r, set, col, fine, pat, alpha, patFill, edge, palEdge) {
    if (!set || !set.length) return;
    g.beginPath();
    let any = false;
    for (let i = 0; i < set.length; i++) {
      if (overlaps(set[i], r, 1.5)) { pathOf(g, set[i].pts, true); any = true; }
    }
    if (!any) return;
    if (edge === true) { g.strokeStyle = palEdge; g.lineWidth = 0.7; g.stroke(); return; }
    if (edge && fine) { g.strokeStyle = edge; g.lineWidth = 0.7; g.stroke(); }
    g.fillStyle = col;
    g.fill('evenodd');
    if (pat && fine && typeof pat !== 'string') {
      g.save(); g.clip('evenodd'); patFill(pat, alpha, 0.8); g.restore();
    }
  }

  function drawVehicle(g, x, y, l, w, deg, type, id, fine) {
    g.save();
    g.translate(x, y);
    g.rotate((deg * Math.PI) / 180);
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.fillRect(-l / 2 + 0.35, -w / 2 + 0.4, l, w);
    const box = (X, Y, L, W, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(X, Y, L, W, r); g.fill(); };
    if (type === 3) {
      const c = CAR_COL[id % CAR_COL.length];
      box(-l / 2, -w / 2, l, w, 0.45, c);
      if (fine) {
        box(-l * 0.30, -w * 0.41, l * 0.52, w * 0.82, 0.3, '#141a22');
        box(-l * 0.20, -w * 0.38, l * 0.28, w * 0.76, 0.2, c);
      }
    } else if (type === 1) {
      const pair = RV_COL[id % RV_COL.length];
      box(-l / 2, -w / 2, l, w, 0.25, pair[0]);
      if (fine) {
        g.fillStyle = pair[1];
        g.fillRect(-l / 2 + 0.4, -w / 2 + 0.12, l - 1.8, 0.22);
        g.fillRect(-l / 2 + 0.4, w / 2 - 0.34, l - 1.8, 0.22);
        g.fillStyle = '#18212e'; g.fillRect(l / 2 - 0.8, -w / 2 + 0.25, 0.5, w - 0.5);
        g.fillStyle = '#b8c1cc'; g.fillRect(-l * 0.25, -0.45, 1.1, 0.9); g.fillRect(l * 0.12, -0.45, 1.1, 0.9);
        g.fillStyle = '#23426b'; g.fillRect(-l * 0.44, -0.6, 1.3, 1.2);
      }
    } else {
      const c = HAUL_COL[id % HAUL_COL.length], t = l * 0.74;
      box(-l / 2, -w / 2, t, w, 0.12, c);
      g.fillStyle = 'rgba(248,250,252,0.85)'; g.fillRect(-l / 2 + 0.8, -w * 0.13, t - 1.6, w * 0.26);
      box(-l / 2 + t + 0.6, -w * 0.46, l - t - 0.6, w * 0.92, 0.3, '#eef2f6');
      g.fillStyle = '#111827'; g.fillRect(l / 2 - 1.7, -w * 0.38, 0.7, w * 0.76);
    }
    g.restore();
  }

  function drawBuilding(g, o, fine) {
    const { l, w, st } = o;
    g.save();
    g.translate(o.x, o.y);
    g.rotate((o.a * Math.PI) / 180);
    const R = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
    const wide = l >= w, L = wide ? l : w, W = wide ? w : l;
    if (!wide) g.rotate(Math.PI / 2);

    if (st === 0 || st === 3) {
      R(-L / 2, -W / 2, L, W / 2, st ? '#eef1f4' : '#d9dee3');
      R(-L / 2, 0, L, W / 2, st ? '#d3d9df' : '#bcc4cc');
      if (fine) {
        g.strokeStyle = 'rgba(60,72,88,0.16)'; g.lineWidth = 0.1; g.beginPath();
        for (let x = -L / 2 + 1.5; x < L / 2; x += 1.5) { g.moveTo(x, -W / 2); g.lineTo(x, W / 2); }
        g.stroke();
      }
      R(-L / 2, -0.25, L, 0.5, '#f8fafc');
      if (st === 3) {
        R(-L / 2, -W / 2, L, 0.9, '#1d4f9c');
        R(-L / 2, W / 2 - 0.9, L, 0.9, '#1d4f9c');
        if (fine) {
          for (let x = -L / 2 + 3; x < L / 2 - 2; x += 6) {
            R(x, -W * 0.27, 1.6, 1.0, '#a5aeb8');
            R(x + 2, W * 0.22, 1.6, 1.0, '#97a1ac');
          }
        }
      }
    } else if (st === 1) {
      R(-L / 2, -W / 2, L, W, '#c3c9d0');
      const roofPalette = ['#e4e8ec', '#d6d3cb', '#cfd6dd', '#e4e8ec', '#c9b9a6'];
      R(-L / 2 + 0.7, -W / 2 + 0.7, L - 1.4, W - 1.4, roofPalette[Math.abs(Math.round(o.x * 7 + o.y)) % 5]);
      if (fine) {
        for (let x = -L / 2 + 3; x < L / 2 - 3; x += 7.5) {
          R(x + 0.3, -W * 0.12 + 0.3, 2.2, 1.6, 'rgba(0,0,0,0.2)');
          R(x, -W * 0.12, 2.2, 1.6, '#a7b0ba');
          R(x + 0.4, -W * 0.12 + 0.35, 1.4, 0.9, '#7f8a96');
        }
      }
    } else {
      R(-L / 2, -W / 2, L, W, '#27364a');
      R(-L / 2 + 0.8, -W / 2 + 0.8, L - 1.6, W - 1.6, '#e9edf1');
      R(-L / 2 + 2, -W / 2 + 2, L - 4, W - 4, '#3f5f86');
      if (fine) {
        g.strokeStyle = 'rgba(214,230,246,0.55)'; g.lineWidth = 0.18; g.beginPath();
        for (let x = -L / 2 + 4; x < L / 2 - 2; x += 2.6) { g.moveTo(x, -W / 2 + 2); g.lineTo(x, W / 2 - 2); }
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(30,38,50,0.55)'; g.lineWidth = 0.22; g.strokeRect(-L / 2, -W / 2, L, W);
    g.restore();
  }

  function drawOvalSurface(g, compiled, r, fine, patTrack, patFill) {
    const ov = compiled.scene.oval;
    if (!ov || !ov.length) return;
    const n = ov.length, near = [];
    for (let i = 0; i < n; i++) {
      const p = ov[i];
      if (p[0] > r.x0 - 14 && p[0] < r.x1 + 14 && p[1] > r.y0 - 14 && p[1] < r.y1 + 14) near.push(i);
    }
    if (!near.length) return;

    const OV_WALL = compiled.ovWallLine, OV_YEL = compiled.ovYelLine;
    const runs = []; let cur = null;
    for (let idx = 0; idx < near.length; idx++) {
      const i = near[idx];
      if (cur && i === cur[cur.length - 1] + 1) cur.push(i);
      else runs.push((cur = [i]));
    }

    for (const run of runs) {
      const ids = [run[0] - 1, ...run, run[run.length - 1] + 1].map((i) => (i + n) % n);
      g.save();
      g.beginPath();
      g.moveTo(OV_WALL[ids[0]][0], OV_WALL[ids[0]][1]);
      for (let k = 0; k < ids.length; k++) g.lineTo(OV_WALL[ids[k]][0], OV_WALL[ids[k]][1]);
      for (let k = ids.length - 1; k >= 0; k--) g.lineTo(OV_YEL[ids[k]][0], OV_YEL[ids[k]][1]);
      g.closePath();
      g.clip();

      g.fillStyle = '#34383f';
      g.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      if (patTrack && typeof patTrack !== 'string') patFill(patTrack, 0.72, 0.8);

      for (const [f, w, a] of [[-0.30, 2.2, 0.20], [0.0, 2.2, 0.15], [0.27, 2.0, 0.11]]) {
        g.strokeStyle = `rgba(8,9,12,${a})`; g.lineWidth = w; g.beginPath();
        for (let k = 0; k < ids.length; k++) {
          const i = ids[k], W = OV_WALL[i], Q = OV_YEL[i], u = 0.5 - f;
          const x = W[0] + (Q[0] - W[0]) * u, y = W[1] + (Q[1] - W[1]) * u;
          if (k) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.stroke();
      }

      for (let k = 0; k < ids.length; k++) {
        const i = ids[k], b = ov[i][3];
        if (b < 6) continue;
        const j = (i + 1) % n;
        g.fillStyle = `rgba(255,255,255,${((b / 31) * 0.05).toFixed(3)})`;
        const mA = [(OV_WALL[i][0] + ov[i][0]) / 2, (OV_WALL[i][1] + ov[i][1]) / 2];
        const mB = [(OV_WALL[j][0] + ov[j][0]) / 2, (OV_WALL[j][1] + ov[j][1]) / 2];
        g.beginPath();
        g.moveTo(OV_WALL[i][0], OV_WALL[i][1]); g.lineTo(OV_WALL[j][0], OV_WALL[j][1]);
        g.lineTo(mB[0], mB[1]); g.lineTo(mA[0], mA[1]); g.fill();
      }
      g.restore();
    }

    const nearSet = new Set(near);
    const gaps = compiled.def.yellowLineGaps || [];
    const isGap = (p) => {
      for (let gIdx = 0; gIdx < gaps.length; gIdx++) {
        const gp = gaps[gIdx];
        if (p[1] < gp.maxY && p[0] > gp.x0 && p[0] < gp.x1) return true;
      }
      return false;
    };

    const yel = (off) => {
      g.beginPath(); let on = false;
      const list = near.length ? near.concat([near[near.length - 1] + 1]) : near;
      for (let idx = 0; idx < list.length; idx++) {
        const i0 = list[idx], i = i0 % n, p = ov[i], gap = isGap(p);
        const a = OV_YEL[i], w = OV_WALL[i], d = Math.hypot(a[0] - w[0], a[1] - w[1]) || 1;
        const x = a[0] + ((a[0] - w[0]) / d) * off, y = a[1] + ((a[1] - w[1]) / d) * off;
        if (gap || !on || !nearSet.has(i0 - 1)) g.moveTo(x, y); else g.lineTo(x, y);
        on = !gap;
      }
      g.stroke();
    };
    g.strokeStyle = '#f2c230';
    g.lineWidth = fine ? 0.15 : 0.5;
    if (fine) { yel(-0.17); yel(0.17); } else { yel(0); }

    const sf = ov[0], sfNext = ov[1];
    if (sf[0] > r.x0 - 16 && sf[0] < r.x1 + 16 && sf[1] > r.y0 - 16 && sf[1] < r.y1 + 16) {
      const a = Math.atan2(sfNext[1] - sf[1], sfNext[0] - sf[0]);
      g.save(); g.translate(sf[0], sf[1]); g.rotate(a);
      const hw = sf[2] / 2, c = 0.5;
      for (let row = 0; row < 2; row++) {
        for (let k = 0; k * c < sf[2]; k++) {
          g.fillStyle = (row + k) % 2 ? '#0f141c' : '#f5f7fa';
          g.fillRect(-c + row * c, -hw + k * c, c, Math.min(c, sf[2] - k * c));
        }
      }
      g.fillStyle = '#1b222d'; g.fillRect(-1.6, hw + 0.9, 3.2, 1.8);
      g.fillStyle = '#f5f7fa'; g.fillRect(-1.3, hw + 1.1, 2.6, 0.3);
      g.restore();
    }
  }

  function drawRoadCourseSurface(g, compiled, r, fine) {
    const R = compiled.scene.road;
    if (!R || !R.length) return;
    const PX_M = compiled.pxPerMeter, n = R.length;

    if (fine) {
      g.strokeStyle = 'rgba(240,243,247,0.85)'; g.lineWidth = 0.2;
      for (const side of [-1, 1]) {
        g.beginPath(); let on = false;
        for (let i = 0; i <= n; i++) {
          const p = R[i % n], q = R[(i + 1) % n];
          const vis = p[4] && p[0] > r.x0 - 9 && p[0] < r.x1 + 9 && p[1] > r.y0 - 9 && p[1] < r.y1 + 9;
          if (!vis) { on = false; continue; }
          const tx = q[0] - p[0], ty = q[1] - p[1], d = Math.hypot(tx, ty) || 1;
          const o = side * (p[2] / 2 - 0.45);
          const x = p[0] - (ty / d) * o, y = p[1] + (tx / d) * o;
          if (compiled.onOvalBandMeters(x, y)) { on = false; continue; }
          if (
            compiled.surfaceAt(x * PX_M, y * PX_M) !== 1 &&
            compiled.surfaceAt((x + (ty / d) * side) * PX_M, (y - (tx / d) * side) * PX_M) !== 1
          ) { on = false; continue; }
          if (on) g.lineTo(x, y); else g.moveTo(x, y);
          on = true;
        }
        g.stroke();
      }
    }

    const kerbs = compiled.roadKerbs;
    for (let idx = 0; idx < kerbs.length; idx++) {
      const q = kerbs[idx].q;
      if (q[0][0] < r.x0 - 4 || q[0][0] > r.x1 + 4 || q[0][1] < r.y0 - 4 || q[0][1] > r.y1 + 4) continue;
      const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      for (let h = 0; h < 2; h++) {
        g.fillStyle = h ? '#eef1f5' : '#c9242b';
        g.beginPath();
        const p0 = L(q[0], q[1], h / 2), p1 = L(q[0], q[1], (h + 1) / 2);
        const p2 = L(q[3], q[2], (h + 1) / 2), p3 = L(q[3], q[2], h / 2);
        g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]);
        g.fill();
      }
    }
  }

  function drawPitRoad(g, compiled, r, fine) {
    if (!compiled.pit) return;
    const PIT = compiled.pit.cfg, boxLen = compiled.pit.boxLen;
    if (!overlaps({ x0: PIT.x0 - 5, x1: PIT.x1 + 25, y0: PIT.wallY - 10, y1: PIT.edgeY + 3 }, r, 0)) return;
    const wagons = Panda.AssetFactory ? Panda.AssetFactory.sprites.pitWagons : [];

    g.fillStyle = '#3b4047';
    g.fillRect(PIT.boxX0 - 12, PIT.boxY1, PIT.boxX1 - PIT.boxX0 + 18, PIT.edgeY - PIT.boxY1);
    g.fillStyle = 'rgba(8,9,12,0.16)';
    g.fillRect(PIT.boxX0 - 12, PIT.boxY1 + 1.7, PIT.boxX1 - PIT.boxX0 + 18, 2.4);
    g.fillRect(PIT.boxX0 - 12, PIT.boxY1 + 5.7, PIT.boxX1 - PIT.boxX0 + 18, 2.6);
    g.fillStyle = '#8b8f92';
    g.fillRect(PIT.boxX0, PIT.wallY - 9.4, PIT.boxX1 - PIT.boxX0, PIT.boxY0 - (PIT.wallY - 9.4));
    g.fillStyle = '#a9acae';
    g.fillRect(PIT.boxX0, PIT.boxY0 - 0.6, PIT.boxX1 - PIT.boxX0, PIT.boxY1 - PIT.boxY0 + 0.6);

    g.fillStyle = 'rgba(245,247,250,0.85)';
    if (PIT.timing) {
      for (let i = 0; i < PIT.timing.length; i++) g.fillRect(PIT.timing[i] - 0.15, PIT.boxY1, 0.3, PIT.edgeY - PIT.boxY1);
    }
    g.fillRect(PIT.boxX0 - 12, PIT.boxY1 - 0.07, PIT.boxX1 - PIT.boxX0 + 12, 0.14);
    g.fillRect(PIT.x0, PIT.edgeY - 0.1, PIT.x1 - PIT.x0, 0.2);
    for (let x = PIT.x0; x < PIT.boxX1; x += 12.1) g.fillRect(x, PIT.laneY - 0.1, 7.3, 0.2);

    for (let s = 0; s < PIT.stalls; s++) {
      const x1 = PIT.boxX1 - s * boxLen, x0 = x1 - boxLen, cx = (x0 + x1) / 2;
      if (x1 < r.x0 - 3 || x0 > r.x1 + 3) continue;
      const rb = RAINBOW_PIT_COLORS[s % 6], mine = s === 0;
      g.fillStyle = mine ? 'rgba(250,204,21,0.35)' : rb.soft;
      g.fillRect(x0 + 0.15, PIT.boxY0, boxLen - 0.3, PIT.boxY1 - PIT.boxY0);
      g.strokeStyle = mine ? '#facc15' : rb.line;
      g.lineWidth = mine ? 0.26 : 0.15;
      g.strokeRect(x0 + 0.2, PIT.boxY0 + 0.1, boxLen - 0.4, PIT.boxY1 - PIT.boxY0 - 0.25);

      g.fillStyle = 'rgba(20,24,30,0.22)';
      g.fillRect(cx - 2.2, PIT.boxY0 + 1.6, 4.4, 0.5);
      g.fillRect(cx - 2.2, PIT.boxY0 + 3.3, 4.4, 0.5);

      const spr = wagons[s % 6];
      if (spr) g.drawImage(spr, cx - 2.9, PIT.wallY - 4.8, 5.8, 3.45);

      if (fine) {
        g.fillStyle = '#111827'; g.font = '900 1.3px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(s + 1), x0 + 1.3, PIT.boxY1 - 1.1);
        if (mine) { g.fillStyle = '#facc15'; g.font = '900 1.1px system-ui'; g.fillText('YOUR BOX', cx, PIT.boxY1 + 1.2); }
      }
    }

    g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(PIT.boxX0, PIT.wallY + 0.1, PIT.boxX1 - PIT.boxX0, 0.6);
    g.fillStyle = '#e3e8ee'; g.fillRect(PIT.boxX0, PIT.wallY - 0.55, PIT.boxX1 - PIT.boxX0, 0.6);

    if (fine) {
      g.fillStyle = 'rgba(245,247,250,0.85)'; g.font = '900 2.6px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`PIT ROAD ${PIT.speedLimitMph || 55} MPH`, PIT.x0 + 23, PIT.laneY - 3.7);
      g.fillText('PIT EXIT', PIT.x1 + 10, PIT.laneY - 5.7);
    }
  }

  function drawGrandstand(g, compiled, r, fine) {
    const S = compiled.scene.stand;
    if (!S || S.length < 2) return;
    const n = S.length, at = (p, d) => [p[0] + p[2] * d, p[1] + p[3] * d];

    let a = n, b = -1;
    for (let i = 0; i < n; i++) {
      const p = S[i];
      if (p[0] > r.x0 - 90 && p[0] < r.x1 + 90 && p[1] > r.y0 - 90 && p[1] < r.y1 + 20) {
        if (i < a) a = i;
        if (i > b) b = i;
      }
    }
    if (b < 0) return;
    a = Math.max(0, a - 1); b = Math.min(n - 1, b + 1);

    const band = (d0, d1, i0 = a, i1 = b) => {
      i0 = Math.max(a, i0); i1 = Math.min(b, i1); g.beginPath(); if (i1 <= i0) return;
      for (let i = i0; i <= i1; i++) { const pt = at(S[i], d0); if (i === i0) g.moveTo(pt[0], pt[1]); else g.lineTo(pt[0], pt[1]); }
      for (let i = i1; i >= i0; i--) { const pt = at(S[i], d1); g.lineTo(pt[0], pt[1]); }
      g.closePath();
    };

    const mid = n / 2, c0 = Math.floor(mid - 9), c1 = Math.ceil(mid + 9);
    const seatsImg = Panda.AssetFactory ? Panda.AssetFactory.sprites.grandstandSeats : null;

    g.save(); g.translate(5, 7); g.fillStyle = 'rgba(6,10,16,0.28)'; band(30, 74); g.fill(); g.restore();
    g.fillStyle = '#aab1ba'; band(6.5, 74.5); g.fill();
    g.fillStyle = '#c6ccd3'; band(6.5, 8.6); g.fill();
    g.fillStyle = '#8d959f'; band(34.6, 39.4); g.fill();

    const block = (i, d0, d1) => {
      const p = at(S[i], d0), q = at(S[i + 1], d0), u = at(S[i], d1), v = at(S[i + 1], d1), gap = 0.09;
      const m = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      const P = m(p, q, gap), Q = m(p, q, 1 - gap), V = m(u, v, 1 - gap), U = m(u, v, gap);
      g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(Q[0], Q[1]); g.lineTo(V[0], V[1]); g.lineTo(U[0], U[1]); g.closePath();
      g.fillStyle = '#7f8996'; g.fill();
      if (!fine || !seatsImg) return;
      g.save(); g.clip();
      const w = Math.max(Math.hypot(Q[0] - P[0], Q[1] - P[1]), Math.hypot(V[0] - U[0], V[1] - U[1])) + 0.1;
      const c = m(P, Q, 0.5), e = m(U, V, 0.5), h = Math.hypot(e[0] - c[0], e[1] - c[1]);
      g.translate(c[0], c[1]); g.rotate(Math.atan2(e[1] - c[1], e[0] - c[0]) - Math.PI / 2);
      g.drawImage(seatsImg, -w / 2, 0, w, h); g.restore();
    };

    for (let i = a; i < b; i++) {
      block(i, 9, 34);
      if (i < c0 || i >= c1) block(i, 40, 69);
    }

    g.fillStyle = '#e9edf1'; band(70, 74.5, 0, c0); g.fill(); band(70, 74.5, c1, n - 1); g.fill();
    g.fillStyle = '#1d4f9c'; band(73.4, 74.5, 0, c0); g.fill(); band(73.4, 74.5, c1, n - 1); g.fill();
    g.fillStyle = '#27364a'; band(38, 74.5, c0, c1); g.fill();
    g.fillStyle = '#e9edf1'; band(39.4, 73, c0, c1); g.fill();
    g.fillStyle = '#3f5f86'; band(43, 69, c0, c1); g.fill();
    if (fine) {
      g.strokeStyle = 'rgba(214,230,246,0.55)'; g.lineWidth = 0.25; g.beginPath();
      for (let i = Math.max(a, c0); i <= Math.min(b, c1); i++) {
        const p0 = at(S[i], 43), p1 = at(S[i], 69);
        g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]);
      }
      g.stroke();
    }
  }

  function drawOuterWall(g, compiled, r, fine) {
    if (!compiled.wallMidLine.length) return;
    const L = compiled.wallMidLine, F = compiled.fenceLine, face = compiled.faceLine;
    g.save();
    g.save(); g.translate(0.5, 0.7); g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 1.3; strokeNear(g, F, r, 8, true); g.restore();
    g.strokeStyle = '#e8ecf1'; g.lineWidth = fine ? 0.9 : 1.3; strokeNear(g, L, r, 8, true);
    if (fine) {
      g.strokeStyle = '#8fa0b5'; g.lineWidth = 0.16; strokeNear(g, face, r, 8, true);
      g.strokeStyle = 'rgba(160,172,188,0.6)'; g.lineWidth = 0.22; strokeNear(g, F, r, 8, true);
      g.fillStyle = '#3c4858';
      for (let i = 0; i < F.length; i += 2) {
        const p = F[i];
        if (p[0] > r.x0 - 1 && p[0] < r.x1 + 1 && p[1] > r.y0 - 1 && p[1] < r.y1 + 1) {
          g.fillRect(p[0] - 0.16, p[1] - 0.16, 0.32, 0.32);
        }
      }
    }
    g.restore();
  }

  const TrackRenderer = {
    RAINBOW_PIT_COLORS,

    renderWorldRect(g, compiled, r, res) {
      const fine = res > 3.5;
      const assets = Panda.AssetFactory;
      const pats = assets ? assets.patterns : {};
      const PX_M = compiled.pxPerMeter;
      const PAL = compiled.def.palette || DEFAULT_PAL;
      const layers = compiled.layers;
      const sc = compiled.scene;

      const patFill = (p, alpha, k = 1) => {
        if (!fine || !p || typeof p === 'string') return;
        g.save();
        g.globalAlpha = alpha;
        g.scale(k / PX_M, k / PX_M);
        g.fillStyle = p;
        g.fillRect((r.x0 * PX_M) / k, (r.y0 * PX_M) / k, ((r.x1 - r.x0) * PX_M) / k, ((r.y1 - r.y0) * PX_M) / k);
        g.restore();
      };

      g.lineJoin = 'round'; g.lineCap = 'butt'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';

      g.fillStyle = PAL.grass;
      g.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      if (compiled.ovWallLine.length) {
        g.save();
        g.beginPath(); pathOf(g, compiled.ovWallLine, true); g.clip();
        g.fillStyle = PAL.grass2;
        for (let x = Math.floor(r.x0 / 24) * 24; x < r.x1; x += 24) g.fillRect(x, r.y0, 12, r.y1 - r.y0);
        g.restore();
      }
      patFill(pats.grassTurf, 0.18);

      fillPaved(g, r, layers.hwy, PAL.hwy, fine, pats.asphaltTrack, 0.12, patFill, '#c9cdd2', PAL.edge);
      if (res > 1.6 && layers.hwyc.length) {
        for (let k = 0; k < layers.hwyc.length; k++) {
          const c = layers.hwyc[k];
          if (!overlaps(c, r, 20)) continue;
          const half = k ? 15 : 11.5;
          g.strokeStyle = '#6d9150'; g.lineWidth = 3.6; g.beginPath(); pathOf(g, c.pts); g.stroke();
          g.strokeStyle = 'rgba(243,205,80,0.9)'; g.lineWidth = 0.2;
          for (const s of [-1, 1]) { g.beginPath(); pathOf(g, offLine(compiled, c, s * 2.2)); g.stroke(); }
          g.strokeStyle = 'rgba(240,243,247,0.8)'; g.lineWidth = 0.18; g.setLineDash([3, 9]);
          for (const s of [-1, 1]) {
            for (let d = 5.8; d < half - 2; d += 3.6) { g.beginPath(); pathOf(g, offLine(compiled, c, s * d)); g.stroke(); }
          }
          g.setLineDash([]);
        }
      }

      if (fine) {
        for (const set of [layers.light, layers.dark, layers.run, layers.track]) {
          fillPaved(g, r, set, '', fine, null, 0, patFill, true, PAL.edge);
        }
      }
      fillPaved(g, r, layers.light, PAL.light, fine, pats.asphaltTrack, 0.10, patFill, null, PAL.edge);
      fillPaved(g, r, layers.dark,  PAL.dark,  fine, pats.asphaltTrack, 0.12, patFill, null, PAL.edge);
      fillPaved(g, r, layers.beds,  PAL.grass2, fine, null, 0, patFill, '#b9bfc6', PAL.edge);

      if (res > 1.6 && sc.st && sc.st.length) {
        g.strokeStyle = 'rgba(236,240,244,0.62)'; g.lineWidth = 0.14; g.beginPath();
        for (let i = 0; i < sc.st.length; i += 4) {
          const x = sc.st[i] / 10, y = sc.st[i + 1] / 10;
          if (x < r.x0 - 24 || x > r.x1 + 24 || y < r.y0 - 24 || y > r.y1 + 24) continue;
          g.moveTo(x, y); g.lineTo(sc.st[i + 2] / 10, sc.st[i + 3] / 10);
        }
        g.stroke();
      }

      fillPaved(g, r, layers.run,   PAL.run,   fine, pats.asphaltTrack, 0.22, patFill, null, PAL.edge);
      fillPaved(g, r, layers.track, PAL.track, fine, pats.asphaltTrack, 0.35, patFill, null, PAL.edge);

      if (compiled.def.decals && assets) {
        for (const dc of compiled.def.decals) {
          const hw = dc.w * 0.5, hh = dc.h * 0.5;
          if (!overlaps({ x0: dc.x - hw, x1: dc.x + hw, y0: dc.y - hh, y1: dc.y + hh }, r, 1)) continue;
          const img = assets.getDecal(dc.key);
          if (!img) continue;
          g.save();
          g.translate(dc.x, dc.y);
          if (dc.rot) g.rotate(dc.rot);
          g.globalAlpha = dc.alpha != null ? dc.alpha : 0.96;
          g.drawImage(img, -hw, -hh, dc.w, dc.h);
          g.restore();
        }
      }

      for (let i = 0; i < layers.water.length; i++) {
        const o = layers.water[i];
        if (!overlaps(o, r, 3)) continue;
        g.beginPath(); pathOf(g, o.pts, true);
        g.strokeStyle = '#a89c72'; g.lineWidth = 3.4; g.stroke();
        g.fillStyle = '#1f6f8c'; g.fill();
        g.save(); g.clip();
        if (fine) patFill(pats.waterLake, 0.55, 1.4);
        g.strokeStyle = 'rgba(126,205,214,0.11)';
        for (const lw of [16, 12, 8, 4]) { g.lineWidth = lw; g.stroke(); }
        g.restore();
      }

      drawOvalSurface(g, compiled, r, fine, pats.asphaltTrack, patFill);
      drawRoadCourseSurface(g, compiled, r, fine);
      drawPitRoad(g, compiled, r, fine);

      g.fillStyle = 'rgba(6,10,16,0.30)';
      for (let i = 0; i < layers.buildings.length; i++) {
        const o = layers.buildings[i], s = Math.min(4.5, o.h * 0.42);
        if (!overlaps(o, r, s + 1)) continue;
        g.save(); g.translate(o.x + s * 0.8, o.y + s); g.rotate((o.a * Math.PI) / 180);
        g.fillRect(-o.l / 2, -o.w / 2, o.l, o.w); g.restore();
      }

      if (sc.veh && sc.veh.length) {
        for (let i = 0; i < sc.veh.length; i += 6) {
          const x = sc.veh[i] / 10, y = sc.veh[i + 1] / 10;
          if (x < r.x0 - 13 || x > r.x1 + 13 || y < r.y0 - 13 || y > r.y1 + 13) continue;
          const vid = (((i / 6) * 37 + ((i / 6) >> 3)) % 101) | 0;
          drawVehicle(g, x, y, sc.veh[i + 2] / 10, sc.veh[i + 3] / 10, sc.veh[i + 4], sc.veh[i + 5], vid, fine);
        }
      }

      for (let i = 0; i < layers.buildings.length; i++) {
        if (overlaps(layers.buildings[i], r, 1)) drawBuilding(g, layers.buildings[i], fine);
      }
      drawGrandstand(g, compiled, r, fine);

      for (let i = 0; i < layers.walls.length; i++) {
        const o = layers.walls[i];
        if (!overlaps(o, r, 2)) continue;
        if (o.kind === 0) {
          if (!fine) continue;
          g.strokeStyle = 'rgba(214,221,230,0.7)'; g.lineWidth = 0.14; g.beginPath(); pathOf(g, o.pts); g.stroke();
          continue;
        }
        g.save(); g.translate(0.4, 0.5); g.strokeStyle = 'rgba(0,0,0,0.30)'; g.lineWidth = o.kind === 2 ? 1.6 : 0.7;
        g.beginPath(); pathOf(g, o.pts); g.stroke(); g.restore();
        if (o.kind === 2) {
          g.strokeStyle = '#1b1f26'; g.lineWidth = 1.5; g.beginPath(); pathOf(g, o.pts); g.stroke();
          g.strokeStyle = '#e8ecf1'; g.lineWidth = 0.55; g.setLineDash([1.6, 1.6]); g.beginPath(); pathOf(g, o.pts); g.stroke(); g.setLineDash([]);
        } else {
          g.strokeStyle = '#e3e7ec'; g.lineWidth = 0.65; g.beginPath(); pathOf(g, o.pts); g.stroke();
        }
      }
      drawOuterWall(g, compiled, r, fine);

      if (sc.trees && sc.trees.length && assets) {
        const palmSpr = assets.sprites.palmCrown, canopies = assets.sprites.treeCanopies;
        for (let i = 0; i < sc.trees.length; i += 4) {
          const x = sc.trees[i] / 10, y = sc.trees[i + 1] / 10, rad = sc.trees[i + 2] / 10, h = sc.trees[i + 3];
          if (x < r.x0 - 12 || x > r.x1 + 12 || y < r.y0 - 12 || y > r.y1 + 12) continue;
          const s = Math.min(4, h * 0.22);
          g.fillStyle = 'rgba(6,14,8,0.26)';
          g.beginPath(); g.ellipse(x + s * 0.8, y + s, rad, rad * 0.9, 0, 0, Math.PI * 2); g.fill();
          const isPalm = rad < 2.7 && h > 4;
          const spr = isPalm ? palmSpr : canopies[(i / 4) % 6];
          if (spr) {
            const d = rad * (isPalm ? 3.1 : 2.35);
            g.save(); g.translate(x, y); g.rotate(i * 1.7); g.drawImage(spr, -d / 2, -d / 2, d, d); g.restore();
          } else {
            g.fillStyle = '#2d5225'; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
          }
        }
      }

      if (sc.poles && sc.poles.length) {
        for (let i = 0; i < sc.poles.length; i += 2) {
          const x = sc.poles[i] / 10, y = sc.poles[i + 1] / 10;
          if (x < r.x0 - 2 || x > r.x1 + 2 || y < r.y0 - 2 || y > r.y1 + 2) continue;
          g.fillStyle = '#4b5563'; g.beginPath(); g.arc(x, y, 0.55, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(x, y, 0.30, 0, Math.PI * 2); g.fill();
        }
      }
    },

    renderOverheadPass(ctx, compiled, view, timeOfDay) {
      if (view.mapViewMode) return;
      const proj = Panda.Projection25D;
      if (!proj || !proj.enabled) return;

      const cull = (Math.hypot(view.w, view.h) / Math.max(0.3, view.camZoom)) * 0.72 + 240;
      const gantries = compiled.def.gantries || [];
      for (const gt of gantries) {
        const sp = compiled.ovalSpline[gt.splineIdx || 0];
        if (!sp) continue;
        if (Math.hypot(sp.x - view.camX, sp.y - view.camY) > cull + sp.hw) continue;
        proj.draw3DGantry(ctx, sp.x, sp.y, sp.heading, sp.hw * 2 + 56, gt.zHeight || 82, gt.label, gt.accent);
      }

      const lights = compiled.stadiumLights;
      for (let i = 0; i < lights.length; i++) {
        const lt = lights[i];
        if (lt.hidden) continue;
        if (Math.hypot(lt.poleX - view.camX, lt.poleY - view.camY) > cull) continue;
        proj.draw3DLightTower(ctx, lt.poleX, lt.poleY, lt.zHeight || 105, lt.isPit, timeOfDay);
      }
    },

    renderMapLabels(ctx, compiled, view) {
      if (!view.mapViewMode) return;
      const labels = compiled.def.mapLabels;
      if (!labels || !labels.length) return;
      const PX_M = compiled.pxPerMeter;
      if (view.camZoom * PX_M > 1.65) return;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      const big = Math.min(1, (view.camZoom * PX_M) / 0.75);
      const fs = Math.max(8, 12 * big) / view.camZoom;
      for (let i = 0; i < labels.length; i++) {
        const [txt, mx, my] = labels[i];
        ctx.save();
        ctx.translate(mx * PX_M, my * PX_M);
        ctx.rotate(view.camAngle);
        ctx.font = `800 ${fs}px system-ui`;
        ctx.lineWidth = fs * 0.28;
        ctx.strokeStyle = 'rgba(8,12,20,0.85)';
        ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    },
  };

  Panda.TrackRenderer = TrackRenderer;
})(window);
