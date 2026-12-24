/**
 * engine/Projection25D.js
 * Dual-Profile 2.5D Perspective Extrusion for Overhead Structures
 */
(function (global) {
  'use strict';

  const Panda = (global.PandaEngine = global.PandaEngine || {});

  const Proj = {
    camX: 0, camY: 0, camZoom: 0.5, enabled: true,
    styleMode: 'tung', altitude: 2200, sunX: 0.36, sunY: 0.46,

    setCamera(camX, camY, camZoom, enabled, isMapView, styleMode) {
      this.camX = camX;
      this.camY = camY;
      this.camZoom = camZoom;
      this.enabled = !!enabled;
      this.styleMode = styleMode || 'tung';

      if (isMapView) {
        this.altitude = 9000;
      } else if (this.styleMode === 'tung') {
        this.altitude = Math.max(1850, 2200 / Math.max(0.45, camZoom));
      } else {
        this.altitude = Math.max(1200, 1500 / Math.max(0.38, camZoom));
      }
    },

    project(x, y, z) {
      if (!this.enabled || z === 0) return { x, y };
      const H = this.altitude;
      const clampedZ = Math.min(z, H * 0.55);
      const scale = H / (H - clampedZ);
      return {
        x: this.camX + (x - this.camX) * scale,
        y: this.camY + (y - this.camY) * scale,
      };
    },

    shadowOffset(z) {
      return { dx: z * this.sunX, dy: z * this.sunY };
    },

    shadeHex(hex, amount) {
      if (!hex || hex[0] !== '#' || hex.length !== 7) return hex;
      const n = parseInt(hex.slice(1), 16);
      const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
      const r = clamp(((n >> 16) & 255) + 255 * amount);
      const g = clamp(((n >> 8) & 255) + 255 * amount);
      const b = clamp((n & 255) + 255 * amount);
      return `rgb(${r},${g},${b})`;
    },

    drawExtrudedBox(ctx, cx, cy, w, h, rot, z0, z1, style) {
      const cos = Math.cos(rot), sin = Math.sin(rot);
      const hw = w * 0.5, hh = h * 0.5;
      const local = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
      const base = local.map(([lx, ly]) => ({
        x: cx + lx * cos - ly * sin,
        y: cy + lx * sin + ly * cos,
      }));
      const p0 = base.map((b) => this.project(b.x, b.y, z0));
      const p1 = base.map((b) => this.project(b.x, b.y, z1));

      if (z0 === 0 && style.shadow !== false) {
        const sh = this.shadowOffset(z1);
        ctx.fillStyle = style.shadowColor || 'rgba(10, 16, 14, 0.28)';
        ctx.beginPath();
        ctx.moveTo(base[0].x + sh.dx, base[0].y + sh.dy);
        ctx.lineTo(base[1].x + sh.dx, base[1].y + sh.dy);
        ctx.lineTo(base[2].x + sh.dx, base[2].y + sh.dy);
        ctx.lineTo(base[3].x + sh.dx, base[3].y + sh.dy);
        ctx.closePath();
        ctx.fill();
      }

      if (this.enabled && z1 > z0) {
        const wallBase = style.wall || '#475569';
        const wallDark = style.wallDark || this.shadeHex(wallBase, -0.14);
        const wallLight = style.wallLight || this.shadeHex(wallBase, 0.08);
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          const bA = base[i], bB = base[j];
          const ex = bB.x - bA.x, ey = bB.y - bA.y;
          const nx = ey, ny = -ex;
          const mx = (bA.x + bB.x) * 0.5, my = (bA.y + bB.y) * 0.5;
          if (nx * (this.camX - mx) + ny * (this.camY - my) > 0) {
            const nLen = Math.hypot(nx, ny) || 1;
            const sunDot = (nx / nLen) * (-this.sunX) + (ny / nLen) * (-this.sunY);
            ctx.fillStyle = sunDot > 0.15 ? wallLight : sunDot < -0.15 ? wallDark : wallBase;
            ctx.beginPath();
            ctx.moveTo(p0[i].x, p0[i].y);
            ctx.lineTo(p0[j].x, p0[j].y);
            ctx.lineTo(p1[j].x, p1[j].y);
            ctx.lineTo(p1[i].x, p1[i].y);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      ctx.fillStyle = style.roof || '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(p1[0].x, p1[0].y);
      ctx.lineTo(p1[1].x, p1[1].y);
      ctx.lineTo(p1[2].x, p1[2].y);
      ctx.lineTo(p1[3].x, p1[3].y);
      ctx.closePath();
      ctx.fill();

      if (style.roofStroke) {
        ctx.strokeStyle = style.roofStroke;
        ctx.lineWidth = style.roofStrokeWidth || 2;
        ctx.stroke();
      }

      if (typeof style.onRoof === 'function') {
        const rc = this.project(cx, cy, z1);
        const H = this.altitude;
        const sc = this.enabled ? (H / (H - Math.min(z1, H * 0.55))) : 1;
        ctx.save();
        ctx.translate(rc.x, rc.y);
        ctx.rotate(rot);
        ctx.scale(sc, sc);
        style.onRoof(ctx, w, h);
        ctx.restore();
      }
    },

    draw3DGantry(ctx, x, y, rot, span, zHeight, label, accent) {
      const cos = Math.cos(rot), sin = Math.sin(rot);
      const halfSpan = span * 0.5;
      const lx = x - halfSpan * cos, ly = y - halfSpan * sin;
      const rx = x + halfSpan * cos, ry = y + halfSpan * sin;
      const accentCol = accent || '#38bdf8';

      const sh = this.shadowOffset(zHeight);
      ctx.save();
      ctx.translate(x + sh.dx, y + sh.dy);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.fillRect(-halfSpan - 12, -14, span + 24, 28);
      ctx.restore();

      this.drawExtrudedBox(ctx, lx, ly, 24, 28, rot, 0, zHeight, {
        shadow: false, wall: '#334155', wallDark: '#1e293b', roof: accentCol,
      });
      this.drawExtrudedBox(ctx, rx, ry, 24, 28, rot, 0, zHeight, {
        shadow: false, wall: '#334155', wallDark: '#1e293b', roof: accentCol,
      });

      this.drawExtrudedBox(ctx, x, y, span + 24, 26, rot, zHeight - 10, zHeight + 14, {
        shadow: false,
        wall: '#1e293b',
        wallDark: '#0f172a',
        roof: '#262f3f',
        roofStroke: accentCol,
        roofStrokeWidth: 2,
        onRoof(g, gw) {
          g.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          g.lineWidth = 2;
          for (let gx = -gw * 0.45; gx < gw * 0.45; gx += 32) {
            g.beginPath();
            g.moveTo(gx, -10); g.lineTo(gx + 16, 10);
            g.moveTo(gx + 16, -10); g.lineTo(gx, 10);
            g.stroke();
          }
          g.fillStyle = accentCol;
          g.fillRect(-gw * 0.5, -13, 14, 26);
          g.fillRect(gw * 0.5 - 14, -13, 14, 26);
          g.fillStyle = '#0f172a';
          g.fillRect(-108, -10, 216, 20);
          g.fillStyle = '#f8fafc';
          g.font = '900 11px system-ui';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(label || 'START / FINISH', 0, 0);
        },
      });
    },

    draw3DLightTower(ctx, poleX, poleY, zHeight, isPit, timeOfDay) {
      const top = this.project(poleX, poleY, zHeight);
      const sh = this.shadowOffset(zHeight);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.20)';
      ctx.lineWidth = isPit ? 2.5 : 4;
      ctx.beginPath(); ctx.moveTo(poleX, poleY); ctx.lineTo(poleX + sh.dx, poleY + sh.dy); ctx.stroke();

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = isPit ? 3 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(poleX, poleY); ctx.lineTo(top.x, top.y); ctx.stroke();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(top.x, top.y, isPit ? 5.5 : 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = timeOfDay === 'day' ? '#e2e8f0' : '#fef08a';
      ctx.beginPath(); ctx.arc(top.x, top.y, isPit ? 3 : 5.5, 0, Math.PI * 2); ctx.fill();
    },
  };

  Panda.Projection25D = Proj;
})(window);
