/**
 * engine/CarRenderer.js
 * High-DPI Tung-Style Hand-Illustrated Stock Car Sprite Generator & Arbitrary-Angle Pit Crew
 */
(function (global) {
  'use strict';
  const Panda = (global.PandaEngine = global.PandaEngine || {});

  const CAR_NAMES = {
    chevy: "Chevy Camaro ZL1",
    ford: "Ford Mustang Dark Horse",
    toyota: "Toyota Camry XSE",
    dodge: "Dodge Charger Concept",
  };

  const PLAYER_LIVERIES = {
    chevy:  { primary: '#0b5ed7', secondary: '#f59e0b', accent: '#f8fafc', numColor: '#0f172a', roofBg: '#f8fafc', pattern: 'tiger', sponsor: 'PANDA' },
    ford:   { primary: '#c81e1e', secondary: '#18181b', accent: '#38bdf8', numColor: '#ffffff', roofBg: '#c81e1e', pattern: 'wedge', sponsor: 'PANDA' },
    toyota: { primary: '#f1f5f9', secondary: '#e11d48', accent: '#18181b', numColor: '#e11d48', roofBg: '#f8fafc', pattern: 'factory', sponsor: 'PANDA' },
    dodge:  { primary: '#ea580c', secondary: '#18181b', accent: '#facc15', numColor: '#facc15', roofBg: '#18181b', pattern: 'stripes', sponsor: 'PANDA' },
  };

  const AI_LIVERIES = [
    { primary: '#f8fafc', secondary: '#6d28d9', accent: '#f97316', pattern: 'wedge',   sponsor: 'FED' },
    { primary: '#1d4ed8', secondary: '#f8fafc', accent: '#ef4444', pattern: 'factory', sponsor: 'HEND' },
    { primary: '#eab308', secondary: '#dc2626', accent: '#18181b', pattern: 'stripes', sponsor: 'MEN' },
    { primary: '#dc2626', secondary: '#facc15', accent: '#18181b', pattern: 'tiger',   sponsor: 'DEW' },
    { primary: '#18181b', secondary: '#22c55e', accent: '#f8fafc', pattern: 'tiger',   sponsor: 'MNST' },
    { primary: '#f8fafc', secondary: '#0284c7', accent: '#ef4444', pattern: 'wedge',   sponsor: 'AXAL' },
    { primary: '#facc15', secondary: '#b91c1c', accent: '#f8fafc', pattern: 'factory', sponsor: 'PENZ' },
    { primary: '#ea580c', secondary: '#18181b', accent: '#f8fafc', pattern: 'wedge',   sponsor: 'BASS' },
    { primary: '#1d4ed8', secondary: '#facc15', accent: '#f8fafc', pattern: 'stripes', sponsor: 'NAPA' },
    { primary: '#0f172a', secondary: '#06b6d4', accent: '#f8fafc', pattern: 'tiger',   sponsor: 'TRK' },
    { primary: '#15803d', secondary: '#f8fafc', accent: '#facc15', pattern: 'factory', sponsor: 'INT' },
    { primary: '#be123c', secondary: '#f8fafc', accent: '#18181b', pattern: 'wedge',   sponsor: '23XI' },
    { primary: '#0369a1', secondary: '#f8fafc', accent: '#f97316', pattern: 'stripes', sponsor: 'RFK' },
    { primary: '#f8fafc', secondary: '#16a34a', accent: '#eab308', pattern: 'tiger',   sponsor: 'FAST' },
    { primary: '#312e81', secondary: '#38bdf8', accent: '#f8fafc', pattern: 'wedge',   sponsor: 'ALLY' },
    { primary: '#27272a', secondary: '#ef4444', accent: '#facc15', pattern: 'factory', sponsor: 'RCR' },
  ];

  const CAR_SPRITE_CACHE = new Map();

  function evalPath(p, keys) {
    const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
    if (p <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
    for (let i = 0; i < keys.length - 1; i++) {
      const k0 = keys[i], k1 = keys[i + 1];
      if (p <= k1[0]) {
        const u = smooth((p - k0[0]) / Math.max(0.0001, k1[0] - k0[0]));
        return { x: k0[1] + (k1[1] - k0[1]) * u, y: k0[2] + (k1[2] - k0[2]) * u };
      }
    }
    const last = keys[keys.length - 1];
    return { x: last[1], y: last[2] };
  }

  function drawCrewMember(ctx, x, y, facingAngle, suitColor, toolType) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(facingAngle);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath(); ctx.ellipse(2, 3, 8.5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = suitColor;
    ctx.beginPath(); ctx.roundRect(-8, -5, 16, 10, 4.5); ctx.fill();
    if (toolType === 'fuel') {
      ctx.fillStyle = '#dc2626'; ctx.fillRect(-3.5, -13, 7, 9);
    } else if (toolType === 'jack') {
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, -15); ctx.stroke();
    } else if (toolType === 'tire') {
      ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(0, -10, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -10, 3.2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(-3.0, -4.3, 6.0, 2.0);
    ctx.restore();
  }

  function drawFluidPitCrew(ctx, stallPose, pitState, pitTimer, pitDuration, pitStrategy) {
    if (!stallPose) return;
    if (pitState !== 'entering_stall' && pitState !== 'servicing' && pitState !== 'exiting_stall') return;

    let p = 0;
    if (pitState === 'entering_stall') p = 0.03;
    else if (pitState === 'servicing') p = Math.min(1, pitTimer / pitDuration);
    else if (pitState === 'exiting_stall') p = 1.0;

    const wallY = -68;
    let members = [];

    if (pitStrategy === '4tires') {
      members = [
        { suit: '#f97316', tool: 'gun', hose: '#facc15', path: [[0.00, 32, wallY], [0.08, 60, -24], [0.16, 26, 30], [0.43, 26, 30], [0.50, 60, 0], [0.56, 26, -30], [0.84, 26, -30], [0.96, 32, wallY]] },
        { suit: '#f97316', tool: 'gun', hose: '#facc15', path: [[0.00, -32, wallY], [0.08, -60, -24], [0.16, -26, 30], [0.43, -26, 30], [0.50, -60, 0], [0.56, -26, -30], [0.84, -26, -30], [0.96, -32, wallY]] },
        { suit: '#ef4444', tool: 'jack', hose: null, path: [[0.00, 4, wallY], [0.08, 56, -10], [0.15, 0, 32], [0.44, 0, 32], [0.51, 56, 12], [0.56, 0, -32], [0.85, 0, -32], [0.97, 4, wallY]] },
        { suit: '#eab308', tool: 'tire', hose: null, path: [[0.00, 48, wallY], [0.15, 38, 40], [0.42, 38, 40], [0.52, 64, -12], [0.58, 38, -40], [0.82, 38, -40], [0.95, 48, wallY]] },
        { suit: '#0ea5e9', tool: 'fuel', hose: '#ef4444', path: [[0.00, -48, wallY], [0.14, -34, -30], [0.85, -34, -30], [0.96, -48, wallY]] },
      ];
    } else if (pitStrategy === '2tires') {
      members = [
        { suit: '#f97316', tool: 'gun', hose: '#facc15', path: [[0.00, 32, wallY], [0.10, 60, -20], [0.18, 26, 30], [0.78, 26, 30], [0.88, 60, -18], [0.98, 32, wallY]] },
        { suit: '#f97316', tool: 'gun', hose: '#facc15', path: [[0.00, -32, wallY], [0.10, -60, -20], [0.18, -26, 30], [0.78, -26, 30], [0.88, -60, -18], [0.98, -32, wallY]] },
        { suit: '#ef4444', tool: 'jack', hose: null, path: [[0.00, 4, wallY], [0.10, 56, -8], [0.18, 0, 32], [0.79, 0, 32], [0.89, 56, -12], [0.98, 4, wallY]] },
        { suit: '#0ea5e9', tool: 'fuel', hose: '#ef4444', path: [[0.00, -48, wallY], [0.16, -34, -30], [0.82, -34, -30], [0.96, -48, wallY]] },
      ];
    } else {
      members = [{ suit: '#0ea5e9', tool: 'fuel', hose: '#ef4444', path: [[0.00, -48, wallY], [0.18, -34, -30], [0.82, -34, -30], [0.97, -48, wallY]] }];
    }

    ctx.save();
    ctx.translate(stallPose.x, stallPose.y);
    ctx.rotate(stallPose.rot || 0);
    if (stallPose.sideSign === 1) ctx.scale(1, -1);

    if (pitState === 'servicing' && pitStrategy !== 'fuel') {
      const wheelRings = pitStrategy === '4tires'
        ? [{ dx: 26, dy: 26, t0: 0.16, t1: 0.43 }, { dx: -26, dy: 26, t0: 0.16, t1: 0.43 }, { dx: 26, dy: -26, t0: 0.56, t1: 0.84 }, { dx: -26, dy: -26, t0: 0.56, t1: 0.84 }]
        : [{ dx: 26, dy: 26, t0: 0.18, t1: 0.78 }, { dx: -26, dy: 26, t0: 0.18, t1: 0.78 }];
      for (const wr of wheelRings) {
        const prog = Math.max(0, Math.min(1, (p - wr.t0) / (wr.t1 - wr.t0)));
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(wr.dx, wr.dy, 11, 0, Math.PI * 2); ctx.stroke();
        if (prog > 0) {
          ctx.strokeStyle = prog >= 1 ? '#22c55e' : '#facc15'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(wr.dx, wr.dy, 11, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); ctx.stroke();
        }
      }
    }

    const boomExtend = pitState === 'servicing' ? Math.min(1, Math.min(p * 6, (1 - p) * 6)) : 0;
    const boomTipX = 0, boomTipY = -68 + boomExtend * 68;

    for (const m of members) {
      const pos = evalPath(p, m.path);
      const nextPos = evalPath(Math.min(1, p + 0.015), m.path);
      const vx = nextPos.x - pos.x, vy = nextPos.y - pos.y;
      const face = Math.hypot(vx, vy) > 0.6 ? Math.atan2(vx, -vy) : (pos.y > 0 ? 0 : Math.PI);
      drawCrewMember(ctx, pos.x, pos.y, face, m.suit, m.tool);
      if (m.hose && boomExtend > 0.05) {
        ctx.strokeStyle = m.hose; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(boomTipX, boomTipY); ctx.quadraticCurveTo(pos.x * 0.5, -28, pos.x, pos.y); ctx.stroke();
      }
    }

    if (boomExtend > 0.05) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(4, -72); ctx.lineTo(boomTipX + 4, boomTipY + 6); ctx.stroke();
      ctx.strokeStyle = '#18181b'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(boomTipX, boomTipY); ctx.stroke();
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(boomTipX, boomTipY); ctx.stroke();
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(boomTipX, boomTipY, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function renderTungStockCarToContext(g, make, livery, numberText, scale = 1, showRoofNum = true) {
    const hw = 21.0 * scale, hl = 48.0 * scale;
    const pri = livery.primary, sec = livery.secondary, acc = livery.accent, pat = livery.pattern || 'wedge';

    g.fillStyle = '#14161a';
    for (const [wx, wy] of [[-hw - 0.6 * scale, -hl * 0.57], [hw - 4.0 * scale, -hl * 0.57], [-hw - 0.6 * scale, hl * 0.30], [hw - 4.0 * scale, hl * 0.30]]) {
      g.beginPath(); g.roundRect(wx, wy, 4.6 * scale, 16 * scale, 2 * scale); g.fill();
    }

    g.fillStyle = pri; g.strokeStyle = 'rgba(10, 14, 22, 0.85)'; g.lineWidth = 1.0 * scale;
    for (const sgn of [-1, 1]) {
      g.beginPath();
      g.moveTo(sgn * hw * 0.86, -hl * 0.25); g.lineTo(sgn * (hw + 4.2 * scale), -hl * 0.20);
      g.lineTo(sgn * (hw + 3.6 * scale), -hl * 0.12); g.lineTo(sgn * hw * 0.88, -hl * 0.16);
      g.closePath(); g.fill(); g.stroke();
    }

    g.beginPath();
    g.moveTo(-hw * 0.78, -hl * 0.99);
    g.quadraticCurveTo(0, -hl * 1.05, hw * 0.78, -hl * 0.99);
    g.quadraticCurveTo(hw * 1.03, -hl * 0.80, hw * 1.04, -hl * 0.48);
    g.quadraticCurveTo(hw * 0.98, -hl * 0.10, hw * 0.98, hl * 0.18);
    g.quadraticCurveTo(hw * 1.05, hl * 0.50, hw * 1.01, hl * 0.78);
    g.quadraticCurveTo(hw * 0.96, hl * 0.98, hw * 0.76, hl);
    g.lineTo(-hw * 0.76, hl);
    g.quadraticCurveTo(-hw * 0.96, hl * 0.98, -hw * 1.01, hl * 0.78);
    g.quadraticCurveTo(-hw * 1.05, hl * 0.50, -hw * 0.98, hl * 0.18);
    g.quadraticCurveTo(-hw * 0.98, -hl * 0.10, -hw * 1.04, -hl * 0.48);
    g.quadraticCurveTo(-hw * 1.03, -hl * 0.80, -hw * 0.78, -hl * 0.99);
    g.closePath();
    g.fillStyle = pri; g.fill();

    g.save(); g.clip();
    if (pat === 'tiger') {
      g.fillStyle = sec;
      g.fillRect(-hw * 1.1, -hl * 0.92, hw * 0.44, hl * 1.85);
      g.fillRect(hw * 0.66, -hl * 0.92, hw * 0.44, hl * 1.85);
      g.fillStyle = pri;
      for (let k = -4; k <= 4; k++) {
        const y0 = k * 14 * scale;
        g.beginPath(); g.moveTo(-hw * 1.05, y0); g.lineTo(-hw * 0.52, y0 - 8 * scale); g.lineTo(-hw * 0.52, y0 - 2 * scale); g.lineTo(-hw * 1.05, y0 + 5 * scale); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(hw * 1.05, y0); g.lineTo(hw * 0.52, y0 - 8 * scale); g.lineTo(hw * 0.52, y0 - 2 * scale); g.lineTo(hw * 1.05, y0 + 5 * scale); g.closePath(); g.fill();
      }
      g.strokeStyle = sec; g.lineWidth = 2.0 * scale;
      for (let r = -2; r <= 2; r++) { g.beginPath(); g.moveTo(r * 3.5 * scale, -hl * 0.42); g.lineTo(r * 8.5 * scale, -hl * 0.95); g.stroke(); }
    } else if (pat === 'wedge') {
      g.fillStyle = sec;
      g.beginPath(); g.moveTo(-hw * 1.1, -hl * 0.18); g.lineTo(0, -hl * 0.80); g.lineTo(hw * 1.1, -hl * 0.18); g.lineTo(hw * 1.1, hl * 0.78); g.lineTo(-hw * 1.1, hl * 0.78); g.closePath(); g.fill();
      g.fillStyle = acc;
      g.beginPath(); g.moveTo(-hw * 1.1, -hl * 0.12); g.lineTo(0, -hl * 0.72); g.lineTo(hw * 1.1, -hl * 0.12); g.lineTo(hw * 1.1, -hl * 0.04); g.lineTo(0, -hl * 0.64); g.lineTo(-hw * 1.1, -hl * 0.04); g.closePath(); g.fill();
    } else if (pat === 'stripes') {
      g.fillStyle = sec; g.fillRect(-hw * 0.34, -hl * 1.06, hw * 0.24, hl * 2.12); g.fillRect(hw * 0.10, -hl * 1.06, hw * 0.24, hl * 2.12);
      g.fillStyle = acc; g.fillRect(-hw * 0.42, -hl * 1.06, hw * 0.05, hl * 2.12); g.fillRect(hw * 0.37, -hl * 1.06, hw * 0.05, hl * 2.12);
    } else {
      g.fillStyle = sec;
      g.beginPath(); g.moveTo(-hw * 1.1, -hl * 0.55); g.lineTo(hw * 1.1, -hl * 0.95); g.lineTo(hw * 1.1, hl * 0.45); g.lineTo(-hw * 1.1, hl * 0.88); g.closePath(); g.fill();
      g.fillStyle = acc;
      g.beginPath(); g.moveTo(-hw * 1.1, -hl * 0.55); g.lineTo(hw * 1.1, -hl * 0.95); g.lineTo(hw * 1.1, -hl * 0.87); g.lineTo(-hw * 1.1, -hl * 0.47); g.closePath(); g.fill();
    }

    if (livery.sponsor) {
      g.save(); g.fillStyle = 'rgba(255, 255, 255, 0.85)'; g.font = `900 ${Math.round(5.6 * scale)}px system-ui`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(livery.sponsor, 0, -hl * 0.62); g.restore();
    }

    g.fillStyle = '#14171d';
    g.fillRect(-hw * 0.96, -hl * 1.06, hw * 1.92, 5.2 * scale);
    g.fillRect(-hw * 1.05, -hl * 0.22, 2.6 * scale, hl * 0.58);
    g.fillRect(hw * 1.05 - 2.6 * scale, -hl * 0.22, 2.6 * scale, hl * 0.58);
    g.fillRect(-hw * 0.82, hl * 0.96, hw * 1.64, 4.5 * scale);

    const bodyCyl = g.createLinearGradient(-hw, 0, hw, 0);
    bodyCyl.addColorStop(0.00, 'rgba(0, 0, 0, 0.38)'); bodyCyl.addColorStop(0.14, 'rgba(255, 255, 255, 0.22)');
    bodyCyl.addColorStop(0.28, 'rgba(255, 255, 255, 0.05)'); bodyCyl.addColorStop(0.50, 'rgba(255, 255, 255, 0.14)');
    bodyCyl.addColorStop(0.75, 'rgba(0, 0, 0, 0.05)'); bodyCyl.addColorStop(0.88, 'rgba(0, 0, 0, 0.18)');
    bodyCyl.addColorStop(1.00, 'rgba(0, 0, 0, 0.42)');
    g.fillStyle = bodyCyl; g.fillRect(-hw * 1.15, -hl * 1.1, hw * 2.3, hl * 2.2);

    for (const sgn of [-1, 1]) {
      const fg = g.createRadialGradient(sgn * hw * 0.78, -hl * 0.58, 1 * scale, sgn * hw * 0.78, -hl * 0.58, 14 * scale);
      fg.addColorStop(0, 'rgba(255, 255, 255, 0.24)'); fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = fg; g.fillRect(-hw * 1.1, -hl * 1.0, hw * 2.2, hl * 0.8);
      const rg = g.createRadialGradient(sgn * hw * 0.78, hl * 0.56, 1 * scale, sgn * hw * 0.78, hl * 0.56, 14 * scale);
      rg.addColorStop(0, 'rgba(255, 255, 255, 0.20)'); rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = rg; g.fillRect(-hw * 1.1, hl * 0.2, hw * 2.2, hl * 0.8);
    }

    g.strokeStyle = 'rgba(10, 14, 22, 0.58)'; g.lineWidth = 1.05 * scale;
    g.beginPath();
    g.moveTo(-hw * 0.70, -hl * 0.94); g.quadraticCurveTo(-hw * 0.68, -hl * 0.64, -hw * 0.66, -hl * 0.36);
    g.moveTo(hw * 0.70, -hl * 0.94);  g.quadraticCurveTo(hw * 0.68, -hl * 0.64, hw * 0.66, -hl * 0.36);
    g.moveTo(-hw * 0.96, -hl * 0.86); g.quadraticCurveTo(0, -hl * 0.92, hw * 0.96, -hl * 0.86);
    g.moveTo(-hw * 0.98, -hl * 0.32); g.lineTo(-hw * 0.74, -hl * 0.32);
    g.moveTo(hw * 0.98, -hl * 0.32);  g.lineTo(hw * 0.74, -hl * 0.32);
    g.moveTo(-hw * 0.98, hl * 0.36);  g.lineTo(-hw * 0.72, hl * 0.36);
    g.moveTo(hw * 0.98, hl * 0.36);   g.lineTo(hw * 0.72, hl * 0.36);
    g.moveTo(-hw * 0.64, hl * 0.66); g.lineTo(-hw * 0.62, hl * 0.94);
    g.moveTo(hw * 0.64, hl * 0.66);  g.lineTo(hw * 0.62, hl * 0.94);
    g.stroke();

    g.fillStyle = '#94a3b8';
    g.fillRect(-hw * 1.03, hl * 0.08, 2.2 * scale, 5 * scale);
    g.fillRect(hw * 1.03 - 2.2 * scale, hl * 0.08, 2.2 * scale, 5 * scale);
    g.restore();

    g.strokeStyle = 'rgba(10, 14, 22, 0.78)'; g.lineWidth = 1.25 * scale; g.stroke();

    g.save();
    if (make === 'chevy') {
      g.fillStyle = '#0f172a'; g.beginPath(); g.roundRect(-5.8 * scale, -hl * 0.80, 11.6 * scale, 11.5 * scale, 1.5 * scale); g.fill();
      g.strokeStyle = 'rgba(148, 163, 184, 0.45)'; g.lineWidth = 0.9 * scale;
      for (let ly = -hl * 0.78; ly <= -hl * 0.69; ly += 2.6 * scale) { g.beginPath(); g.moveTo(-4.8 * scale, ly); g.lineTo(4.8 * scale, ly); g.stroke(); }
      g.fillStyle = '#f8fafc';
      g.beginPath(); g.moveTo(-hw * 0.84, -hl * 0.95); g.lineTo(-hw * 0.38, -hl * 0.90); g.lineTo(-hw * 0.43, -hl * 0.84); g.lineTo(-hw * 0.86, -hl * 0.87); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(hw * 0.84, -hl * 0.95); g.lineTo(hw * 0.38, -hl * 0.90); g.lineTo(hw * 0.43, -hl * 0.84); g.lineTo(hw * 0.86, -hl * 0.87); g.closePath(); g.fill();
    } else if (make === 'ford') {
      g.fillStyle = '#0f172a'; g.fillRect(-9.2 * scale, -hl * 0.79, 5.8 * scale, 11.5 * scale); g.fillRect(3.4 * scale, -hl * 0.79, 5.8 * scale, 11.5 * scale);
      g.strokeStyle = 'rgba(148, 163, 184, 0.4)'; g.lineWidth = 0.8 * scale;
      for (let ly = -hl * 0.76; ly <= -hl * 0.69; ly += 2.6 * scale) { g.beginPath(); g.moveTo(-8.5 * scale, ly); g.lineTo(-4.0 * scale, ly); g.moveTo(4.0 * scale, ly); g.lineTo(8.5 * scale, ly); g.stroke(); }
      g.fillStyle = '#e0f2fe'; g.fillRect(-hw * 0.84, -hl * 0.95, 9 * scale, 3.2 * scale); g.fillRect(hw * 0.84 - 9 * scale, -hl * 0.95, 9 * scale, 3.2 * scale);
    } else if (make === 'toyota') {
      g.strokeStyle = 'rgba(15, 23, 42, 0.45)'; g.lineWidth = 1.4 * scale;
      g.beginPath(); g.moveTo(-7.5 * scale, -hl * 0.85); g.lineTo(-4.2 * scale, -hl * 0.48); g.moveTo(7.5 * scale, -hl * 0.85); g.lineTo(4.2 * scale, -hl * 0.48); g.stroke();
      g.fillStyle = '#0f172a'; g.fillRect(-4.2 * scale, -hl * 0.78, 8.4 * scale, 6 * scale);
      g.fillStyle = '#ffffff'; g.fillRect(-hw * 0.85, -hl * 0.95, 10 * scale, 3.0 * scale); g.fillRect(hw * 0.85 - 10 * scale, -hl * 0.95, 10 * scale, 3.0 * scale);
    } else {
      g.fillStyle = '#111827'; g.fillRect(-hw * 0.85, -hl * 0.96, hw * 1.70, 4.8 * scale);
      g.fillStyle = '#fef08a'; g.fillRect(-hw * 0.78, -hl * 0.95, hw * 1.56, 2.0 * scale);
      g.fillStyle = '#0f172a'; g.beginPath(); g.roundRect(-6.5 * scale, -hl * 0.76, 13 * scale, 7.5 * scale, 1.5 * scale); g.fill();
    }
    g.restore();

    const wGrad = g.createLinearGradient(-hw * 0.72, -hl * 0.42, hw * 0.72, -hl * 0.14);
    wGrad.addColorStop(0.0, '#0a0e17'); wGrad.addColorStop(0.35, '#1e293b');
    wGrad.addColorStop(0.50, '#334155'); wGrad.addColorStop(0.70, '#141c2c'); wGrad.addColorStop(1.0, '#070a12');

    g.fillStyle = wGrad;
    g.beginPath(); g.moveTo(-hw * 0.76, -hl * 0.37); g.quadraticCurveTo(0, -hl * 0.45, hw * 0.76, -hl * 0.37);
    g.lineTo(hw * 0.62, -hl * 0.13); g.lineTo(-hw * 0.62, -hl * 0.13); g.closePath(); g.fill();

    g.save(); g.clip();
    g.strokeStyle = 'rgba(148, 163, 184, 0.22)'; g.lineWidth = 1.6 * scale;
    g.beginPath(); g.moveTo(-hw * 0.56, -hl * 0.14); g.lineTo(-hw * 0.48, -hl * 0.38); g.moveTo(hw * 0.56, -hl * 0.14); g.lineTo(hw * 0.48, -hl * 0.38); g.moveTo(0, -hl * 0.14); g.lineTo(0, -hl * 0.42); g.stroke();
    g.fillStyle = 'rgba(226, 232, 240, 0.20)';
    g.beginPath(); g.moveTo(-hw * 0.52, -hl * 0.36); g.lineTo(-hw * 0.14, -hl * 0.40); g.lineTo(-hw * 0.34, -hl * 0.14); g.lineTo(-hw * 0.58, -hl * 0.14); g.closePath(); g.fill();
    g.fillStyle = 'rgba(15, 23, 42, 0.85)'; g.fillRect(-hw * 0.7, -hl * 0.20, hw * 1.4, 3.6 * scale);
    g.restore();

    g.strokeStyle = 'rgba(10, 14, 22, 0.8)'; g.lineWidth = 1.1 * scale; g.stroke();
    g.strokeStyle = '#090d16'; g.lineWidth = 1.1 * scale; g.beginPath(); g.moveTo(2 * scale, -hl * 0.39); g.lineTo(-8 * scale, -hl * 0.29); g.stroke();

    g.fillStyle = '#0e131d'; g.fillRect(-hw * 0.82, -hl * 0.13, 3.6 * scale, hl * 0.52); g.fillRect(hw * 0.82 - 3.6 * scale, -hl * 0.13, 3.6 * scale, hl * 0.52);
    g.strokeStyle = 'rgba(248, 250, 252, 0.25)'; g.lineWidth = 0.7 * scale;
    for (let ny = -hl * 0.10; ny < hl * 0.14; ny += 3.5 * scale) { g.beginPath(); g.moveTo(-hw * 0.82, ny); g.lineTo(-hw * 0.82 + 3.6 * scale, ny); g.stroke(); }

    g.fillStyle = wGrad;
    g.beginPath(); g.moveTo(-hw * 0.62, hl * 0.34); g.lineTo(hw * 0.62, hl * 0.34); g.lineTo(hw * 0.72, hl * 0.68); g.lineTo(-hw * 0.72, hl * 0.68); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(10, 14, 22, 0.8)'; g.lineWidth = 1.0 * scale; g.stroke();
    g.strokeStyle = 'rgba(148, 163, 184, 0.18)'; g.lineWidth = 1.4 * scale;
    g.beginPath(); g.moveTo(-hw * 0.45, hl * 0.36); g.lineTo(-hw * 0.52, hl * 0.66); g.moveTo(hw * 0.45, hl * 0.36); g.lineTo(hw * 0.52, hl * 0.66); g.stroke();

    g.fillStyle = livery.roofBg || pri;
    g.beginPath(); g.roundRect(-hw * 0.61, -hl * 0.13, hw * 1.22, hl * 0.48, 3.5 * scale); g.fill();
    const rSheen = g.createLinearGradient(-hw * 0.6, 0, hw * 0.6, 0);
    rSheen.addColorStop(0.0, 'rgba(0,0,0,0.16)'); rSheen.addColorStop(0.25, 'rgba(255,255,255,0.22)');
    rSheen.addColorStop(0.75, 'rgba(0,0,0,0.04)'); rSheen.addColorStop(1.0, 'rgba(0,0,0,0.22)');
    g.fillStyle = rSheen; g.fill();
    g.strokeStyle = 'rgba(15, 23, 42, 0.55)'; g.lineWidth = 1.0 * scale; g.stroke();

    g.strokeStyle = 'rgba(15, 23, 42, 0.42)'; g.lineWidth = 1.0 * scale;
    g.strokeRect(-hw * 0.46, hl * 0.21, hw * 0.40, 4.5 * scale); g.strokeRect(hw * 0.06, hl * 0.21, hw * 0.40, 4.5 * scale);
    g.fillStyle = '#0f172a'; g.beginPath(); g.roundRect(-2.4 * scale, -hl * 0.09, 4.8 * scale, 6 * scale, 1.5 * scale); g.fill();

    if (showRoofNum && numberText) {
      g.save(); g.translate(0, hl * 0.08); g.rotate(-Math.PI / 2);
      g.font = `900 ${Math.round(13.5 * scale)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = livery.numColor || '#ffffff'; g.fillText(numberText, 0, 0); g.restore();
    }

    g.fillStyle = '#181c24';
    g.beginPath(); g.roundRect(-hw * 0.88, hl * 0.86, hw * 1.76, 5.8 * scale, 1.5 * scale); g.fill();
    g.strokeStyle = 'rgba(10, 14, 22, 0.85)'; g.lineWidth = 1.0 * scale; g.stroke();
    g.fillStyle = '#94a3b8';
    for (const sx of [-hw * 0.55, 0, hw * 0.55]) g.fillRect(sx - 1.0 * scale, hl * 0.81, 2.0 * scale, 5.5 * scale);
    g.fillStyle = 'rgba(248, 250, 252, 0.35)'; g.fillRect(-hw * 0.84, hl * 0.87, hw * 1.68, 1.4 * scale);
  }

  function getTungCarSprite(make, livery, numberText) {
    const key = `${make}_${livery.primary}_${livery.secondary}_${livery.pattern}_${numberText}`;
    if (CAR_SPRITE_CACHE.has(key)) return CAR_SPRITE_CACHE.get(key);
    const spr = document.createElement('canvas'); spr.width = 140; spr.height = 240;
    const sg = spr.getContext('2d');
    sg.save(); sg.translate(spr.width / 2, spr.height / 2);
    renderTungStockCarToContext(sg, make, livery, numberText, 2.2, true);
    sg.restore();
    CAR_SPRITE_CACHE.set(key, spr);
    return spr;
  }

  function renderPreviewCar(pctx, previewCanvas, selectedCar) {
    if (!pctx) return;
    pctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    pctx.save(); pctx.translate(120, 60); pctx.rotate(Math.PI / 2);
    renderTungStockCarToContext(pctx, selectedCar, PLAYER_LIVERIES[selectedCar], '26', 1.80, true);
    pctx.restore();
  }

  function drawCar(ctx, car, state) {
    const { carJackLift, timeOfDay, pitState, camAngle } = state;
    const liftScale = car.isPlayer ? (1 + carJackLift * 0.045) : 1;
    const spr = getTungCarSprite(car.make, car.livery || PLAYER_LIVERIES[car.make], car.number);
    const drawW = (spr.width / 2.2) * liftScale, drawH = (spr.height / 2.2) * liftScale;

    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.heading + car.slipAngle * 0.32);

    if (car.towStrength > 0.35 || car.pushingTimer > 0) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-16, -48); ctx.lineTo(-18, -78); ctx.moveTo(16, -48); ctx.lineTo(18, -78); ctx.stroke();
    }
    if (car.sideDraftGain > 0.35) {
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.24)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-23, -18); ctx.lineTo(-25, 22); ctx.moveTo(23, -18); ctx.lineTo(25, 22); ctx.stroke();
    }

    const liftOff = car.isPlayer ? carJackLift * 5 : 0;
    const sx = (timeOfDay === 'sunset' ? 9 : timeOfDay === 'night' ? 3 : 5) + liftOff;
    const sy = (timeOfDay === 'sunset' ? 11 : timeOfDay === 'night' ? 4 : 6) + liftOff;
    ctx.fillStyle = timeOfDay === 'night' ? 'rgba(0, 0, 0, 0.52)' : 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath(); ctx.roundRect(-22 * liftScale + sx, -49 * liftScale + sy, 44 * liftScale, 98 * liftScale, 11); ctx.fill();

    ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);
    if (car.isPlayer && Panda.DamageSystem) Panda.DamageSystem.drawDents(ctx, car, liftScale);

    const isBraking = (car.isPlayer && (pitState === 'entering_stall' || pitState === 'servicing' || pitState === 'pitlane')) || (car.gripLoad > 1.05);
    const brakeGlow = isBraking ? 1.0 : 0.52;
    const hl = 48.0 * liftScale, hw = 21.0 * liftScale;
    for (const tx of [-hw * 0.55, hw * 0.55]) {
      const tg = ctx.createRadialGradient(tx, hl * 0.96, 1, tx, hl * 1.02, 18 * liftScale);
      tg.addColorStop(0, `rgba(239, 68, 68, ${(0.82 * brakeGlow).toFixed(2)})`);
      tg.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(tx, hl * 1.02, 18 * liftScale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff4d4d'; ctx.fillRect(tx - 4.4 * liftScale, hl * 0.93, 8.8 * liftScale, 3.0 * liftScale);
    }

    const headAlpha = timeOfDay === 'night' ? 0.26 : timeOfDay === 'sunset' ? 0.14 : 0.06;
    const hg = ctx.createLinearGradient(0, -hl * 0.96, 0, -hl * (timeOfDay === 'day' ? 1.65 : 2.45));
    hg.addColorStop(0, `rgba(248, 250, 252, ${headAlpha})`); hg.addColorStop(1, 'rgba(248, 250, 252, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.78, -hl * 0.96); ctx.lineTo(hw * 0.78, -hl * 0.96);
    ctx.lineTo(hw * 1.55, -hl * (timeOfDay === 'day' ? 1.65 : 2.45)); ctx.lineTo(-hw * 1.55, -hl * (timeOfDay === 'day' ? 1.65 : 2.45));
    ctx.closePath(); ctx.fill();

    if (!car.isPlayer) {
      ctx.rotate(-(car.heading + car.slipAngle * 0.32) + camAngle);
      ctx.font = '800 11px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)'; ctx.strokeText('#' + car.number, 0, -56);
      ctx.fillStyle = '#f8fafc'; ctx.fillText('#' + car.number, 0, -56);
    }
    ctx.restore();
  }

  Panda.CarRenderer = { CAR_NAMES, PLAYER_LIVERIES, AI_LIVERIES, renderPreviewCar, drawCar, drawFluidPitCrew };
})(window);
