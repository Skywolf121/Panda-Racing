// =========================================================================
    // 8. DRAWING: TRACK, FLUID PIT CREW, CARS, TURN+GRIP LINE & MINI-MAP
    // =========================================================================
    function traceSpline(c) {
      c.beginPath();
      c.moveTo(spline[0].x, spline[0].y);
      for (let i = 1; i < spline.length; i++) c.lineTo(spline[i].x, spline[i].y);
      c.closePath();
    }

    function drawTrack(track) {
      drawWorldTiles(window.innerWidth, window.innerHeight);
      SurfaceHistory.renderVisible(ctx, window.innerWidth, window.innerHeight, camX, camY, camZoom, camAngle, camScreenY, mapViewMode);
      if (mapViewMode && camZoom * PX_M < 1.6) {
        // Highlight the layout being raced
        ctx.save(); ctx.lineJoin = 'round'; traceSpline(ctx);
        ctx.strokeStyle = 'rgba(8,12,20,0.55)'; ctx.lineWidth = 6 / camZoom; ctx.stroke();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.4 / camZoom; ctx.stroke(); ctx.restore();
        drawMapLabels();
        for (const c of cars) {
          ctx.fillStyle = c.isPlayer ? '#38bdf8' : '#ffffff'; ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 1 / camZoom;
          ctx.beginPath(); ctx.arc(c.x, c.y, (c.isPlayer ? 6 : 3) / camZoom, 0, 7); ctx.fill(); ctx.stroke();
        }
      }
      if (skidMarks.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.lineWidth = 6;
        for (const m of skidMarks) { ctx.beginPath(); ctx.moveTo(m.x1, m.y1); ctx.lineTo(m.x2, m.y2); ctx.stroke(); }
        ctx.restore();
      }
    }

    /** Tung-Style Pit Crew Member */
    let crewSink = null;
    function drawCrewMember(x, y, facingAngle, suitColor, toolType) {
      if (crewSink) { crewSink.push({ x, y, a: facingAngle, c: suitColor, t: toolType }); return; }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(facingAngle);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath(); ctx.ellipse(2, 3, 8.5, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = suitColor;
      ctx.beginPath(); ctx.roundRect(-8, -5, 16, 10, 4.5); ctx.fill();
      if (toolType === 'fuel') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-3.5, -13, 7, 9);
      } else if (toolType === 'jack') {
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, -15); ctx.stroke();
      } else if (toolType === 'tire') {
        ctx.fillStyle = '#18181b';
        ctx.beginPath(); ctx.arc(0, -10, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, -10, 3.2, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-3.0, -4.3, 6.0, 2.0);
      ctx.restore();
    }

    /** Tung-Style Choreographed Pit Stop: Overhead Gantry Boom + Tethered Hoses + 4-Wheel Service Rings! */
    function drawFluidPitCrew(track) {
      if (pitState !== 'entering_stall' && pitState !== 'servicing' && pitState !== 'exiting_stall') return;

      const cx = track.pitStallX;
      const cy = track.pitLaneY - 44;
      let p = 0;
      if (pitState === 'entering_stall') p = 0.03;
      else if (pitState === 'servicing') p = Math.min(1, pitTimer / pitDuration);
      else if (pitState === 'exiting_stall') p = 1.0;

      const wallY = -68;
      let members = [];

      if (pitStrategy === '4tires') {
        members = [
          {
            suit: '#f97316', tool: 'gun', hose: '#facc15',
            path: [
              [0.00, 32, wallY], [0.08, 60, -24], [0.16, 26, 30], [0.43, 26, 30],
              [0.50, 60, 0], [0.56, 26, -30], [0.84, 26, -30], [0.96, 32, wallY],
            ],
          },
          {
            suit: '#f97316', tool: 'gun', hose: '#facc15',
            path: [
              [0.00, -32, wallY], [0.08, -60, -24], [0.16, -26, 30], [0.43, -26, 30],
              [0.50, -60, 0], [0.56, -26, -30], [0.84, -26, -30], [0.96, -32, wallY],
            ],
          },
          {
            suit: '#ef4444', tool: 'jack', hose: null,
            path: [
              [0.00, 4, wallY], [0.08, 56, -10], [0.15, 0, 32], [0.44, 0, 32],
              [0.51, 56, 12], [0.56, 0, -32], [0.85, 0, -32], [0.97, 4, wallY],
            ],
          },
          {
            suit: '#eab308', tool: 'tire', hose: null,
            path: [
              [0.00, 48, wallY], [0.15, 38, 40], [0.42, 38, 40],
              [0.52, 64, -12], [0.58, 38, -40], [0.82, 38, -40], [0.95, 48, wallY],
            ],
          },
          {
            suit: '#0ea5e9', tool: 'fuel', hose: '#ef4444',
            path: [
              [0.00, -48, wallY], [0.14, -34, -30], [0.85, -34, -30], [0.96, -48, wallY],
            ],
          },
        ];
      } else if (pitStrategy === '2tires') {
        members = [
          {
            suit: '#f97316', tool: 'gun', hose: '#facc15',
            path: [[0.00, 32, wallY], [0.10, 60, -20], [0.18, 26, 30], [0.78, 26, 30], [0.88, 60, -18], [0.98, 32, wallY]],
          },
          {
            suit: '#f97316', tool: 'gun', hose: '#facc15',
            path: [[0.00, -32, wallY], [0.10, -60, -20], [0.18, -26, 30], [0.78, -26, 30], [0.88, -60, -18], [0.98, -32, wallY]],
          },
          {
            suit: '#ef4444', tool: 'jack', hose: null,
            path: [[0.00, 4, wallY], [0.10, 56, -8], [0.18, 0, 32], [0.79, 0, 32], [0.89, 56, -12], [0.98, 4, wallY]],
          },
          {
            suit: '#0ea5e9', tool: 'fuel', hose: '#ef4444',
            path: [[0.00, -48, wallY], [0.16, -34, -30], [0.82, -34, -30], [0.96, -48, wallY]],
          },
        ];
      } else {
        members = [
          {
            suit: '#0ea5e9', tool: 'fuel', hose: '#ef4444',
            path: [[0.00, -48, wallY], [0.18, -34, -30], [0.82, -34, -30], [0.97, -48, wallY]],
          },
        ];
      }

      // 1. Tung-style 4-corner Tire Service Progress Rings around the car during service!
      if (pitState === 'servicing' && pitStrategy !== 'fuel') {
        const wheelRings = pitStrategy === '4tires'
          ? [
              { dx: 26, dy: 26, t0: 0.16, t1: 0.43 },
              { dx: -26, dy: 26, t0: 0.16, t1: 0.43 },
              { dx: 26, dy: -26, t0: 0.56, t1: 0.84 },
              { dx: -26, dy: -26, t0: 0.56, t1: 0.84 },
            ]
          : [
              { dx: 26, dy: 26, t0: 0.18, t1: 0.78 },
              { dx: -26, dy: 26, t0: 0.18, t1: 0.78 },
            ];
        ctx.save();
        for (const wr of wheelRings) {
          const prog = Math.max(0, Math.min(1, (p - wr.t0) / (wr.t1 - wr.t0)));
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(cx + wr.dx, cy + wr.dy, 11, 0, Math.PI * 2); ctx.stroke();
          if (prog > 0) {
            ctx.strokeStyle = prog >= 1 ? '#22c55e' : '#facc15';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx + wr.dx, cy + wr.dy, 11, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 2. Overhead Swinging Gantry Boom + Tethered Hoses (Tung Y_LuWrQASW0!)
      const boomExtend = pitState === 'servicing' ? Math.min(1, Math.min(p * 6, (1 - p) * 6)) : 0;
      const boomTipX = cx;
      const boomTipY = cy - 68 + boomExtend * 68;

      ctx.save();
      // Draw crew + their curved hoses to the overhead gantry
      for (const m of members) {
        const pos = evalPath(p, m.path);
        const nextPos = evalPath(Math.min(1, p + 0.015), m.path);
        const vx = nextPos.x - pos.x, vy = nextPos.y - pos.y;
        let face = Math.atan2(-pos.x, pos.y);
        if (Math.hypot(vx, vy) > 0.6) face = Math.atan2(vx, -vy);
        else face = pos.y > 0 ? 0 : Math.PI;

        drawCrewMember(cx + pos.x, cy + pos.y, face, m.suit, m.tool);

        if (m.hose && boomExtend > 0.05) {
          ctx.strokeStyle = m.hose;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(boomTipX, boomTipY);
          ctx.quadraticCurveTo(cx + pos.x * 0.5, cy - 28, cx + pos.x, cy + pos.y);
          ctx.stroke();
        }
      }

      // Overhead yellow/charcoal pit gantry boom arm over the car!
      if (boomExtend > 0.05) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(cx + 4, cy - 72); ctx.lineTo(boomTipX + 4, boomTipY + 6); ctx.stroke();

        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(cx, cy - 74); ctx.lineTo(boomTipX, boomTipY); ctx.stroke();

        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx, cy - 74); ctx.lineTo(boomTipX, boomTipY); ctx.stroke();

        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(boomTipX, boomTipY, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // =========================================================================
    // 8B. HIGH-DPI HAND-ILLUSTRATED "TUNG STYLE" STOCK CAR SPRITE GENERATOR
    // =========================================================================
    function renderTungStockCarToContext(g, make, livery, numberText, scale = 1, showRoofNum = true) {
      const hw = 21.0 * scale;
      const hl = 48.0 * scale;
      const pri = livery.primary;
      const sec = livery.secondary;
      const acc = livery.accent;
      const pat = livery.pattern || 'wedge';

      // 1. Subtle recessed racing tires + wheel wells
      g.fillStyle = '#14161a';
      const wheels = [
        [-hw - 0.6 * scale, -hl * 0.57], [hw - 4.0 * scale, -hl * 0.57],
        [-hw - 0.6 * scale, hl * 0.30],  [hw - 4.0 * scale, hl * 0.30],
      ];
      for (const [wx, wy] of wheels) {
        g.beginPath(); g.roundRect(wx, wy, 4.6 * scale, 16 * scale, 2 * scale); g.fill();
      }

      // 2. Aerodynamic Side Mirrors (hand-illustrated stalks + housings)
      g.fillStyle = pri;
      g.strokeStyle = 'rgba(10, 14, 22, 0.85)';
      g.lineWidth = 1.0 * scale;
      for (const sgn of [-1, 1]) {
        g.beginPath();
        g.moveTo(sgn * hw * 0.86, -hl * 0.25);
        g.lineTo(sgn * (hw + 4.2 * scale), -hl * 0.20);
        g.lineTo(sgn * (hw + 3.6 * scale), -hl * 0.12);
        g.lineTo(sgn * hw * 0.88, -hl * 0.16);
        g.closePath();
        g.fill();
        g.stroke();
      }

      // 3. Sculpted Wide-Body Next Gen Stock Car Silhouette (flared arches, tapered nose, wide hips)
      g.beginPath();
      g.moveTo(-hw * 0.78, -hl * 0.99);
      g.quadraticCurveTo(0, -hl * 1.05, hw * 0.78, -hl * 0.99);
      g.quadraticCurveTo(hw * 1.03, -hl * 0.80, hw * 1.04, -hl * 0.48); // Front fender flare
      g.quadraticCurveTo(hw * 0.98, -hl * 0.10, hw * 0.98, hl * 0.18);  // Waistline
      g.quadraticCurveTo(hw * 1.05, hl * 0.50, hw * 1.01, hl * 0.78);   // Rear haunch flare
      g.quadraticCurveTo(hw * 0.96, hl * 0.98, hw * 0.76, hl);
      g.lineTo(-hw * 0.76, hl);
      g.quadraticCurveTo(-hw * 0.96, hl * 0.98, -hw * 1.01, hl * 0.78);
      g.quadraticCurveTo(-hw * 1.05, hl * 0.50, -hw * 0.98, hl * 0.18);
      g.quadraticCurveTo(-hw * 0.98, -hl * 0.10, -hw * 1.04, -hl * 0.48);
      g.quadraticCurveTo(-hw * 1.03, -hl * 0.80, -hw * 0.78, -hl * 0.99);
      g.closePath();

      g.fillStyle = pri;
      g.fill();

      // Clip hand-illustrated livery artwork, panel lines, and 3D sculpted shading inside silhouette
      g.save();
      g.clip();

      // --- 4 Distinct Hand-Illustrated Motorsport Livery Patterns (like Tung's Blue Tiger / DTM) ---
      if (pat === 'tiger') {
        // Bold side color blocks + sharp dynamic tiger/slash stripes across fenders & hood!
        g.fillStyle = sec;
        g.fillRect(-hw * 1.1, -hl * 0.92, hw * 0.44, hl * 1.85);
        g.fillRect(hw * 0.66, -hl * 0.92, hw * 0.44, hl * 1.85);
        // Radiating tiger slashes on hood & fenders
        g.fillStyle = pri;
        for (let k = -4; k <= 4; k++) {
          const y0 = k * 14 * scale;
          g.beginPath();
          g.moveTo(-hw * 1.05, y0);
          g.lineTo(-hw * 0.52, y0 - 8 * scale);
          g.lineTo(-hw * 0.52, y0 - 2 * scale);
          g.lineTo(-hw * 1.05, y0 + 5 * scale);
          g.closePath();
          g.fill();
          g.beginPath();
          g.moveTo(hw * 1.05, y0);
          g.lineTo(hw * 0.52, y0 - 8 * scale);
          g.lineTo(hw * 0.52, y0 - 2 * scale);
          g.lineTo(hw * 1.05, y0 + 5 * scale);
          g.closePath();
          g.fill();
        }
        // Center accent rays on hood
        g.strokeStyle = sec;
        g.lineWidth = 2.0 * scale;
        for (let r = -2; r <= 2; r++) {
          g.beginPath();
          g.moveTo(r * 3.5 * scale, -hl * 0.42);
          g.lineTo(r * 8.5 * scale, -hl * 0.95);
          g.stroke();
        }
      } else if (pat === 'wedge') {
        g.fillStyle = sec;
        g.beginPath();
        g.moveTo(-hw * 1.1, -hl * 0.18);
        g.lineTo(0, -hl * 0.80);
        g.lineTo(hw * 1.1, -hl * 0.18);
        g.lineTo(hw * 1.1, hl * 0.78);
        g.lineTo(-hw * 1.1, hl * 0.78);
        g.closePath();
        g.fill();
        g.fillStyle = acc;
        g.beginPath();
        g.moveTo(-hw * 1.1, -hl * 0.12);
        g.lineTo(0, -hl * 0.72);
        g.lineTo(hw * 1.1, -hl * 0.12);
        g.lineTo(hw * 1.1, -hl * 0.04);
        g.lineTo(0, -hl * 0.64);
        g.lineTo(-hw * 1.1, -hl * 0.04);
        g.closePath();
        g.fill();
      } else if (pat === 'stripes') {
        g.fillStyle = sec;
        g.fillRect(-hw * 0.34, -hl * 1.06, hw * 0.24, hl * 2.12);
        g.fillRect(hw * 0.10, -hl * 1.06, hw * 0.24, hl * 2.12);
        g.fillStyle = acc;
        g.fillRect(-hw * 0.42, -hl * 1.06, hw * 0.05, hl * 2.12);
        g.fillRect(hw * 0.37, -hl * 1.06, hw * 0.05, hl * 2.12);
      } else {
        // Factory diagonal split
        g.fillStyle = sec;
        g.beginPath();
        g.moveTo(-hw * 1.1, -hl * 0.55);
        g.lineTo(hw * 1.1, -hl * 0.95);
        g.lineTo(hw * 1.1, hl * 0.45);
        g.lineTo(-hw * 1.1, hl * 0.88);
        g.closePath();
        g.fill();
        g.fillStyle = acc;
        g.beginPath();
        g.moveTo(-hw * 1.1, -hl * 0.55);
        g.lineTo(hw * 1.1, -hl * 0.95);
        g.lineTo(hw * 1.1, -hl * 0.87);
        g.lineTo(-hw * 1.1, -hl * 0.47);
        g.closePath();
        g.fill();
      }

      // Hood sponsor badge (subtle illustrated lettering)
      if (livery.sponsor) {
        g.save();
        g.fillStyle = 'rgba(255, 255, 255, 0.85)';
        g.font = `900 ${Math.round(5.6 * scale)}px system-ui`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(livery.sponsor, 0, -hl * 0.62);
        g.restore();
      }

      // Front carbon splitter + side rocker skirts + rear diffuser
      g.fillStyle = '#14171d';
      g.fillRect(-hw * 0.96, -hl * 1.06, hw * 1.92, 5.2 * scale);
      g.fillRect(-hw * 1.05, -hl * 0.22, 2.6 * scale, hl * 0.58);
      g.fillRect(hw * 1.05 - 2.6 * scale, -hl * 0.22, 2.6 * scale, hl * 0.58);
      g.fillRect(-hw * 0.82, hl * 0.96, hw * 1.64, 4.5 * scale);

      // Sculpted 3D Cylindrical Metallic Body Shading (Tung hand-illustrated airbrush feel!)
      const bodyCyl = g.createLinearGradient(-hw, 0, hw, 0);
      bodyCyl.addColorStop(0.00, 'rgba(0, 0, 0, 0.38)');
      bodyCyl.addColorStop(0.14, 'rgba(255, 255, 255, 0.22)');
      bodyCyl.addColorStop(0.28, 'rgba(255, 255, 255, 0.05)');
      bodyCyl.addColorStop(0.50, 'rgba(255, 255, 255, 0.14)');
      bodyCyl.addColorStop(0.75, 'rgba(0, 0, 0, 0.05)');
      bodyCyl.addColorStop(0.88, 'rgba(0, 0, 0, 0.18)');
      bodyCyl.addColorStop(1.00, 'rgba(0, 0, 0, 0.42)');
      g.fillStyle = bodyCyl;
      g.fillRect(-hw * 1.15, -hl * 1.1, hw * 2.3, hl * 2.2);

      // Sculpted Fender Arch Specular Ridges (gives authentic top-down 3D muscle!)
      for (const sgn of [-1, 1]) {
        const fg = g.createRadialGradient(sgn * hw * 0.78, -hl * 0.58, 1 * scale, sgn * hw * 0.78, -hl * 0.58, 14 * scale);
        fg.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
        fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        g.fillStyle = fg;
        g.fillRect(-hw * 1.1, -hl * 1.0, hw * 2.2, hl * 0.8);

        const rg = g.createRadialGradient(sgn * hw * 0.78, hl * 0.56, 1 * scale, sgn * hw * 0.78, hl * 0.56, 14 * scale);
        rg.addColorStop(0, 'rgba(255, 255, 255, 0.20)');
        rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        g.fillStyle = rg;
        g.fillRect(-hw * 1.1, hl * 0.2, hw * 2.2, hl * 0.8);
      }

      // Fine Hand-Drawn Structural Panel Lines (hood shutlines, door lines, quarter seams, fender vents!)
      g.strokeStyle = 'rgba(10, 14, 22, 0.58)';
      g.lineWidth = 1.05 * scale;
      g.beginPath();
      // Hood shutlines
      g.moveTo(-hw * 0.70, -hl * 0.94); g.quadraticCurveTo(-hw * 0.68, -hl * 0.64, -hw * 0.66, -hl * 0.36);
      g.moveTo(hw * 0.70, -hl * 0.94);  g.quadraticCurveTo(hw * 0.68, -hl * 0.64, hw * 0.66, -hl * 0.36);
      // Front bumper seam
      g.moveTo(-hw * 0.96, -hl * 0.86); g.quadraticCurveTo(0, -hl * 0.92, hw * 0.96, -hl * 0.86);
      // Door / fender cutlines
      g.moveTo(-hw * 0.98, -hl * 0.32); g.lineTo(-hw * 0.74, -hl * 0.32);
      g.moveTo(hw * 0.98, -hl * 0.32);  g.lineTo(hw * 0.74, -hl * 0.32);
      g.moveTo(-hw * 0.98, hl * 0.36);  g.lineTo(-hw * 0.72, hl * 0.36);
      g.moveTo(hw * 0.98, hl * 0.36);   g.lineTo(hw * 0.72, hl * 0.36);
      // Trunk decklid seam
      g.moveTo(-hw * 0.64, hl * 0.66); g.lineTo(-hw * 0.62, hl * 0.94);
      g.moveTo(hw * 0.64, hl * 0.66);  g.lineTo(hw * 0.62, hl * 0.94);
      g.stroke();

      // Side Exhaust Tips
      g.fillStyle = '#94a3b8';
      g.fillRect(-hw * 1.03, hl * 0.08, 2.2 * scale, 5 * scale);
      g.fillRect(hw * 1.03 - 2.2 * scale, hl * 0.08, 2.2 * scale, 5 * scale);

      g.restore();

      // Fine Architectural Pen Outer Edge
      g.strokeStyle = 'rgba(10, 14, 22, 0.78)';
      g.lineWidth = 1.25 * scale;
      g.stroke();

      // 4. Manufacturer-Specific Sculpted Hood Louvers, Headlights & Grill Details
      g.save();
      if (make === 'chevy') {
        // Camaro ZL1 power-dome center hood extractor + louvered slats
        g.fillStyle = '#0f172a';
        g.beginPath(); g.roundRect(-5.8 * scale, -hl * 0.80, 11.6 * scale, 11.5 * scale, 1.5 * scale); g.fill();
        g.strokeStyle = 'rgba(148, 163, 184, 0.45)'; g.lineWidth = 0.9 * scale;
        for (let ly = -hl * 0.78; ly <= -hl * 0.69; ly += 2.6 * scale) {
          g.beginPath(); g.moveTo(-4.8 * scale, ly); g.lineTo(4.8 * scale, ly); g.stroke();
        }
        // Sharp angular Camaro DRL headlights
        g.fillStyle = '#f8fafc';
        g.beginPath(); g.moveTo(-hw * 0.84, -hl * 0.95); g.lineTo(-hw * 0.38, -hl * 0.90); g.lineTo(-hw * 0.43, -hl * 0.84); g.lineTo(-hw * 0.86, -hl * 0.87); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(hw * 0.84, -hl * 0.95); g.lineTo(hw * 0.38, -hl * 0.90); g.lineTo(hw * 0.43, -hl * 0.84); g.lineTo(hw * 0.86, -hl * 0.87); g.closePath(); g.fill();
      } else if (make === 'ford') {
        // Mustang Dark Horse twin recessed hood heat extractors
        g.fillStyle = '#0f172a';
        g.fillRect(-9.2 * scale, -hl * 0.79, 5.8 * scale, 11.5 * scale);
        g.fillRect(3.4 * scale, -hl * 0.79, 5.8 * scale, 11.5 * scale);
        g.strokeStyle = 'rgba(148, 163, 184, 0.4)'; g.lineWidth = 0.8 * scale;
        for (let ly = -hl * 0.76; ly <= -hl * 0.69; ly += 2.6 * scale) {
          g.beginPath(); g.moveTo(-8.5 * scale, ly); g.lineTo(-4.0 * scale, ly); g.moveTo(4.0 * scale, ly); g.lineTo(8.5 * scale, ly); g.stroke();
        }
        // Mustang tri-bar LED headlights
        g.fillStyle = '#e0f2fe';
        g.fillRect(-hw * 0.84, -hl * 0.95, 9 * scale, 3.2 * scale);
        g.fillRect(hw * 0.84 - 9 * scale, -hl * 0.95, 9 * scale, 3.2 * scale);
      } else if (make === 'toyota') {
        // Camry XSE sculpted V-hood ridges + center vent + hammerhead C-DRLs
        g.strokeStyle = 'rgba(15, 23, 42, 0.45)'; g.lineWidth = 1.4 * scale;
        g.beginPath(); g.moveTo(-7.5 * scale, -hl * 0.85); g.lineTo(-4.2 * scale, -hl * 0.48); g.moveTo(7.5 * scale, -hl * 0.85); g.lineTo(4.2 * scale, -hl * 0.48); g.stroke();
        g.fillStyle = '#0f172a';
        g.fillRect(-4.2 * scale, -hl * 0.78, 8.4 * scale, 6 * scale);
        g.fillStyle = '#ffffff';
        g.fillRect(-hw * 0.85, -hl * 0.95, 10 * scale, 3.0 * scale);
        g.fillRect(hw * 0.85 - 10 * scale, -hl * 0.95, 10 * scale, 3.0 * scale);
      } else {
        // Dodge Charger full-width dark brow + LED bar + wide hood scoop
        g.fillStyle = '#111827';
        g.fillRect(-hw * 0.85, -hl * 0.96, hw * 1.70, 4.8 * scale);
        g.fillStyle = '#fef08a';
        g.fillRect(-hw * 0.78, -hl * 0.95, hw * 1.56, 2.0 * scale);
        g.fillStyle = '#0f172a';
        g.beginPath(); g.roundRect(-6.5 * scale, -hl * 0.76, 13 * scale, 7.5 * scale, 1.5 * scale); g.fill();
      }
      g.restore();

      // 5. Detailed Tinted Greenhouse (Windshield + Visible Roll Cage + Sunstrip + Wiper + Rear Glass)
      const wGrad = g.createLinearGradient(-hw * 0.72, -hl * 0.42, hw * 0.72, -hl * 0.14);
      wGrad.addColorStop(0.0, '#0a0e17');
      wGrad.addColorStop(0.35, '#1e293b');
      wGrad.addColorStop(0.50, '#334155');
      wGrad.addColorStop(0.70, '#141c2c');
      wGrad.addColorStop(1.0, '#070a12');

      // Windshield shape
      g.fillStyle = wGrad;
      g.beginPath();
      g.moveTo(-hw * 0.76, -hl * 0.37);
      g.quadraticCurveTo(0, -hl * 0.45, hw * 0.76, -hl * 0.37);
      g.lineTo(hw * 0.62, -hl * 0.13);
      g.lineTo(-hw * 0.62, -hl * 0.13);
      g.closePath();
      g.fill();

      // Subtle tubular roll-cage bars + sunstrip banner inside windshield!
      g.save();
      g.clip();
      g.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      g.lineWidth = 1.6 * scale;
      g.beginPath();
      g.moveTo(-hw * 0.56, -hl * 0.14); g.lineTo(-hw * 0.48, -hl * 0.38);
      g.moveTo(hw * 0.56, -hl * 0.14);  g.lineTo(hw * 0.48, -hl * 0.38);
      g.moveTo(0, -hl * 0.14);          g.lineTo(0, -hl * 0.42);
      g.stroke();

      // Diagonal glass reflection
      g.fillStyle = 'rgba(226, 232, 240, 0.16)';
      g.beginPath();
      g.moveTo(-hw * 0.52, -hl * 0.36); g.lineTo(-hw * 0.16, -hl * 0.40);
      g.lineTo(-hw * 0.36, -hl * 0.14); g.lineTo(-hw * 0.58, -hl * 0.14);
      g.closePath(); g.fill();

      // Top windshield sunstrip banner
      g.fillStyle = 'rgba(15, 23, 42, 0.85)';
      g.fillRect(-hw * 0.7, -hl * 0.20, hw * 1.4, 3.6 * scale);
      g.restore();

      g.strokeStyle = 'rgba(10, 14, 22, 0.8)';
      g.lineWidth = 1.1 * scale;
      g.stroke();

      // Single racing windshield wiper
      g.strokeStyle = '#090d16';
      g.lineWidth = 1.1 * scale;
      g.beginPath(); g.moveTo(2 * scale, -hl * 0.39); g.lineTo(-8 * scale, -hl * 0.29); g.stroke();

      // Side windows + driver window net mesh
      g.fillStyle = '#0e131d';
      g.fillRect(-hw * 0.82, -hl * 0.13, 3.6 * scale, hl * 0.52);
      g.fillRect(hw * 0.82 - 3.6 * scale, -hl * 0.13, 3.6 * scale, hl * 0.52);
      // Driver-side safety net lines
      g.strokeStyle = 'rgba(248, 250, 252, 0.25)';
      g.lineWidth = 0.7 * scale;
      for (let ny = -hl * 0.10; ny < hl * 0.14; ny += 3.5 * scale) {
        g.beginPath(); g.moveTo(-hw * 0.82, ny); g.lineTo(-hw * 0.82 + 3.6 * scale, ny); g.stroke();
      }

      // Rear fastback glass with NACA cooling ducts & roll-cage bars
      g.fillStyle = wGrad;
      g.beginPath();
      g.moveTo(-hw * 0.62, hl * 0.34);
      g.lineTo(hw * 0.62, hl * 0.34);
      g.lineTo(hw * 0.72, hl * 0.68);
      g.lineTo(-hw * 0.72, hl * 0.68);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(10, 14, 22, 0.8)';
      g.lineWidth = 1.0 * scale;
      g.stroke();

      // Rear glass interior truss bars
      g.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      g.lineWidth = 1.4 * scale;
      g.beginPath();
      g.moveTo(-hw * 0.45, hl * 0.36); g.lineTo(-hw * 0.52, hl * 0.66);
      g.moveTo(hw * 0.45, hl * 0.36);  g.lineTo(hw * 0.52, hl * 0.66);
      g.stroke();

      // 6. Sculpted Roof Panel + Roof Camera Pod + Roof Flaps + Painted Number Box
      g.fillStyle = livery.roofBg || pri;
      g.beginPath();
      g.roundRect(-hw * 0.61, -hl * 0.13, hw * 1.22, hl * 0.48, 3.5 * scale);
      g.fill();

      // Roof specular sheen
      const rSheen = g.createLinearGradient(-hw * 0.6, 0, hw * 0.6, 0);
      rSheen.addColorStop(0.0, 'rgba(0,0,0,0.16)');
      rSheen.addColorStop(0.25, 'rgba(255,255,255,0.22)');
      rSheen.addColorStop(0.75, 'rgba(0,0,0,0.04)');
      rSheen.addColorStop(1.0, 'rgba(0,0,0,0.22)');
      g.fillStyle = rSheen;
      g.fill();

      g.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      g.lineWidth = 1.0 * scale;
      g.stroke();

      // Roof aero rails + Next Gen roof flaps + broadcast camera pod
      g.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      g.lineWidth = 1.0 * scale;
      g.strokeRect(-hw * 0.46, hl * 0.21, hw * 0.40, 4.5 * scale);
      g.strokeRect(hw * 0.06, hl * 0.21, hw * 0.40, 4.5 * scale);
      g.fillStyle = '#0f172a';
      g.beginPath(); g.roundRect(-2.4 * scale, -hl * 0.09, 4.8 * scale, 6 * scale, 1.5 * scale); g.fill();

      // Crisp Tung-style Roof Number Plate (like the #77 plate in Tung Racing!)
      if (showRoofNum && numberText) {
        g.save();
        g.translate(0, hl * 0.08);
        g.rotate(-Math.PI / 2);
        g.font = `900 ${Math.round(13.5 * scale)}px system-ui`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = livery.numColor || '#ffffff';
        g.fillText(numberText, 0, 0);
        g.restore();
      }

      // 7. Rear Decklid Spoiler Blade with Support Braces & Translucent Lip
      g.fillStyle = '#181c24';
      g.beginPath();
      g.roundRect(-hw * 0.88, hl * 0.86, hw * 1.76, 5.8 * scale, 1.5 * scale);
      g.fill();
      g.strokeStyle = 'rgba(10, 14, 22, 0.85)';
      g.lineWidth = 1.0 * scale;
      g.stroke();
      // Spoiler metal support struts
      g.fillStyle = '#94a3b8';
      for (const sx of [-hw * 0.55, 0, hw * 0.55]) {
        g.fillRect(sx - 1.0 * scale, hl * 0.81, 2.0 * scale, 5.5 * scale);
      }
      // Top edge specular lip
      g.fillStyle = 'rgba(248, 250, 252, 0.35)';
      g.fillRect(-hw * 0.84, hl * 0.87, hw * 1.68, 1.4 * scale);
    }

    // =========================================================================
    // 7B. TOP-DOWN CAR ARTWORK (comic style: flat colour, ink outlines, blue glass)
    // Car units: nose at y = -48, tail at y = +47, half width about 21. One entry per model in CAR_ART.
    // Path strings are the right-hand half; everything is mirrored so both sides always match.
    // =========================================================================
    const DECAL_RED = '#a8262e';   // taillight stickers
    const INK = '#0a0c11', CARBON = '#1c2027', CARBON_HI = '#2d333d';
    const GLASS = ['#1f3a50', '#2f5670', '#477892'];
    /** Mix a #rrggbb colour toward white (k > 0) or black (k < 0) */
    function tint(hex, k) {
      const n = parseInt(hex.slice(1), 16), t = k > 0 ? 255 : 0, a = Math.abs(k);
      return '#' + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * (1 - a) + t * a).toString(16).padStart(2, '0')).join('');
    }
    function luma(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; }

    const CAR_ART = {
      // Pinched waist, big rear hips, slit headlights, carbon power dome, four square taillights
      chevy: {
        name: 'CAMARO', roof: null,
        body: 'M0,-48 L9,-47.4 L16.5,-44.6 C19.6,-41 20.9,-36 21,-30 C21,-23 19.4,-18 18.5,-12 C17.8,-6 17.8,2 18.4,8 C19,13 21.2,16 21.6,24 C21.9,33 20.6,40 18.4,45 L0,46.4 Z',
        shield: 'M0,-18.6 C7,-18.4 12,-16.6 15.4,-13.4 L12.2,-2.6 C8,-4.2 4,-4.8 0,-4.8 Z',
        roofPath: 'M0,-4.8 C4,-4.8 8,-4.2 12.2,-2.6 L11.6,17.6 C8,19 4,19.4 0,19.4 Z',
        back: 'M0,19.4 C4,19.4 8,19 11.6,17.6 L13.6,29.6 C9,31.6 4,32 0,32 Z',
        sides: ['M13.2,-2 L16.2,-11.6 L17,-2 L16.9,10 L12.9,13.4 Z', 'M12.9,15.4 L16.8,12 L17.2,17.4 L14,26 Z'],
        doors: ['M18.4,-11 L16.4,-11.8', 'M18.5,9.4 L16.9,10.8'],
        hood(g, c) {
          line(g, 'M14.6,-15.6 C15.4,-26 14.6,-36 11.4,-43.6 M18.6,-40.4 C16,-41.6 13.6,-42.6 11.4,-43.6');
          shape(g, 'M0,-20.6 L8.4,-20 L6.2,-40.4 L0,-41.4 Z', CARBON); shape(g, 'M0,-23 L5.4,-22.6 L4.2,-31 L0,-31.4 Z', CARBON_HI, 0.45);
          shape(g, 'M1.2,-33 L5,-32.6 L4.6,-38.4 L1.2,-39 Z', '#05070a', 0.45); for (const y of [-34.4, -36, -37.6]) line(g, `M1.4,${y - 0.2} L4.8,${y}`, CARBON_HI, 0.5);
          line(g, 'M8.4,-20 L10.6,-19.2 M6.2,-40.4 L8,-43.4', INK, 0.5);
          louvers(g, 17, -29, 3, 7, 0.07);
        },
        nose(g) {
          shape(g, 'M0,-47.8 L10.6,-46.8 L12,-44.4 L0,-45.2 Z', '#07090c'); shape(g, 'M0,-47 L1.4,-46.9 L1.4,-46.5 L3.4,-46.3 L3.2,-45.5 L1.4,-45.6 L1.4,-45.2 L0,-45.1 Z', '#e8b923', 0.35);
          shape(g, 'M12.4,-46 L18.2,-42.4 L17.9,-40.9 L12.8,-44 Z', '#0b0e13', 0.5); lamp(g, 'M13,-45 L17.7,-42 L17.5,-41.3 L13.1,-44.1 Z');
        },
        tail(g) { line(g, 'M14.2,31 L15.6,41.4'); for (const x of [6.4, 12.4]) shape(g, `M${x},42.4 L${x + 4.8},42 L${x + 4.6},44.8 L${x},45.4 Z`, DECAL_RED, 0.5); },
        wing: { y: 38.4, w: 18.6, d: 4.2 },
      },
      // Long square hood, three-bar lights front and back, side nostrils, fastback with window louvers
      ford: {
        name: 'MUSTANG', roof: null,
        body: 'M0,-48 L13.6,-47.6 L18.4,-46 C20,-42 20.7,-37 20.6,-30 C20.5,-20 19.8,-12 19.6,-4 C19.4,6 19.8,12 20.4,20 C20.9,30 20.4,40 19,45.6 L0,46.4 Z',
        shield: 'M0,-13.6 C6,-13.6 11.4,-12.2 14.8,-9.8 L11.8,0.4 C8,-0.8 4,-1.2 0,-1.2 Z',
        roofPath: 'M0,-1.2 C4,-1.2 8,-0.8 11.8,0.4 L10.8,16.6 C8,17.4 4,17.8 0,17.8 Z',
        back: 'M0,17.8 C4,17.8 8,17.4 10.8,16.6 L13.8,36 C9,37 4,37.2 0,37.2 Z',
        sides: ['M12.8,1 L15.8,-8 L16.8,1 L16.4,12 L12,15 Z', 'M12.1,17 L16.2,14 L15.4,25 L13.6,27 Z'],
        doors: ['M19.6,-7.6 L16.2,-8.6', 'M19.8,11.6 L16.6,12.8'],
        hood(g, c) {
          line(g, 'M14.8,-11.6 C15.6,-24 15.4,-36 14.4,-44'); line(g, 'M0.01,-17 L6,-16.6 M0.01,-41 L8,-40.8', INK, 0.5); line(g, 'M4,-15 L8.4,-43.8', INK, 0.7); shape(g, 'M4,-15 L8.4,-43.8 L7,-43.8 L2.8,-15 Z', tint(c.primary, -0.28), 0);
          shape(g, 'M8.2,-27 L12.6,-26 L12.9,-36.4 L9.6,-37.6 Z', '#06080b'); shape(g, 'M8.4,-28.4 L12.6,-27.4 L12.7,-30.4 L8.9,-31.4 Z', CARBON_HI, 0.45); line(g, 'M9.2,-33 L12.8,-32 M9.5,-35 L12.8,-34.2', CARBON_HI, 0.5);
          louvers(g, 17.4, -30, 2.6, 5, 0);
        },
        nose(g) {
          shape(g, 'M0,-47.8 L10.4,-47.4 L9.4,-43.2 L0,-43.6 Z', '#07090c'); line(g, 'M0,-45.6 L10,-45.2', '#3a424e', 0.45); shape(g, 'M0,-46.6 L2.6,-46.3 L2.9,-45 L1.6,-44.7 L0,-45 Z', '#cbd5e1', 0.3);
          shape(g, 'M11.6,-47 L18,-45.6 L19,-41.6 L12,-43 Z', '#0b0e13', 0.5); for (let i = 0; i < 3; i++) lamp(g, `M${12.6 + i * 2},${-46.2 + i * 0.4} l1.1,.2 l.3,2.6 l-1.1,-.2 Z`);
        },
        tail(g) { for (let i = 0; i < 6; i++) { const y = 20.4 + i * 2.7, w = 11 + i * 0.42; shape(g, `M0,${y} L${w},${y - 0.5} L${w + 0.2},${y + 0.8} L0,${y + 1.4} Z`, CARBON, 0.4); }
          for (let i = 0; i < 3; i++) shape(g, `M${8.4 + i * 3.1},42.6 l2.1,-.1 l0,3 l-2.1,.1 Z`, DECAL_RED, 0.45); },
        wing: { y: 38.8, w: 18, d: 4 },
      },
      // Four-door cabin set forward, round nose, hammerhead lights round the corners, black roof
      toyota: {
        name: 'CAMRY', roof: '#15181d',
        body: 'M0,-48 C8,-47.8 14,-45.8 17.4,-41.6 C19.9,-38 20.5,-33 20.4,-27 C20.3,-18 20,-8 20,2 C20,12 20.2,22 20.3,30 C20.2,38 18.6,43 15.4,45.4 C10,46.4 5,46.6 0,46.6 Z',
        shield: 'M0,-22.6 C7,-22.4 12.4,-20.4 15.8,-17 L12.8,-6.4 C8.6,-8.2 4,-8.8 0,-8.8 Z',
        roofPath: 'M0,-8.8 C4,-8.8 8.6,-8.2 12.8,-6.4 L12.6,20.4 C9,22 4,22.6 0,22.6 Z',
        back: 'M0,22.6 C4,22.6 9,22 12.6,20.4 L14.6,31 C10,33.4 5,34 0,34 Z',
        sides: ['M13.8,-5.6 L16.6,-15 L17.5,-5 L17.5,3 L13.8,3 Z', 'M13.8,4.6 L17.5,4.6 L17.4,15.4 L13.7,15.4 Z', 'M13.7,17 L17.3,17 L16.4,24.6 L14.6,28 Z'],
        doors: ['M20.2,-13.6 L17,-14.6', 'M20,3.8 L17.5,3.8', 'M20.1,18.4 L17.4,17.4'],
        hood(g, c) {
          line(g, 'M15.4,-19.6 C16,-28 14.8,-36 11,-42.4'); shape(g, 'M9.6,-21.6 L4.6,-42.6 L5.8,-42.4 L11,-21.2 Z', tint(c.primary, -0.22), 0); line(g, 'M9.6,-21.6 L4.6,-42.6', INK, 0.65);
          shape(g, 'M0,-30.4 L4.6,-30 L3.4,-36.8 L0,-37.6 Z', '#06080b'); shape(g, 'M0,-31 L4.2,-30.7 L3.8,-33 L0,-33.4 Z', CARBON_HI, 0.4);
          louvers(g, 17.6, -28, 2.4, 5, 0);
        },
        nose(g) {
          shape(g, 'M0,-47.7 L6.6,-47 L5.8,-45.6 L0,-46.2 Z', '#07090c', 0.5); oval(g, 0, -43.6, 1.8, 1.05, '#d7dee8');
          shape(g, 'M8.4,-46.6 C13,-45.4 17.4,-42 19.6,-34.6 L18,-34.8 C16.6,-39.6 13.6,-42.6 8.8,-44.2 Z', '#0b0e13', 0.5);
          lamp(g, 'M9.4,-45.7 C13.4,-44.4 16.8,-41.4 18.7,-35.6 L18.1,-35.6 C16.2,-40.6 13.4,-43.2 9.4,-44.7 Z');
        },
        tail(g) { line(g, 'M14.8,32.4 C15.6,36 15.6,39 15,42'); shape(g, 'M8,43.6 L17.2,40 L18.6,36 L19.6,36.4 L18,42 L15,45.2 L8,45.9 Z', DECAL_RED, 0.5); },
        wing: { y: 38.6, w: 17.4, d: 3.8 },
      },
      // Widest and squarest, open R-Wing across the nose, one light bar, twin scoops, ring taillight
      dodge: {
        name: 'CHARGER', roof: null,
        body: 'M0,-48 L16.6,-47.8 C19.6,-47.2 21,-45 21.4,-41 C21.8,-34 21.5,-26 20.8,-19 C20.3,-10 20.3,0 20.6,8 C21.4,14 22,20 22,28 C22,36 21.6,41 20.6,45.4 L0,46.6 Z',
        shield: 'M0,-15.6 C7,-15.6 12.6,-14.4 16.4,-12 L13,-1.4 C9,-2.6 4,-3 0,-3 Z',
        roofPath: 'M0,-3 C4,-3 9,-2.6 13,-1.4 L12.4,20.4 C9,21.4 4,21.8 0,21.8 Z',
        back: 'M0,21.8 C4,21.8 9,21.4 12.4,20.4 L15,33 C10,34.4 5,34.6 0,34.6 Z',
        sides: ['M14,-0.6 L17.2,-10.2 L18.2,0 L18,15 L13.6,18.6 Z'],
        doors: ['M20.6,-9.4 L17.6,-10.6', 'M20.7,15.6 L18.2,16.2'],
        hood(g, c) {
          line(g, 'M16.4,-13.8 L17,-38.6 M0,-38.8 L17,-38.6');
          shape(g, 'M3.4,-19 L9.8,-18.6 L9.4,-33.6 L3.4,-34 Z', tint(c.primary, -0.3)); shape(g, 'M4.2,-29.4 L8.9,-29.2 L8.8,-32.8 L4.2,-33 Z', '#06080b', 0.45); line(g, 'M4.2,-31.2 L8.8,-31', CARBON_HI, 0.5);
          line(g, 'M3.4,-19 L3.4,-16 M9.8,-18.6 L10,-15.4', INK, 0.5); louvers(g, 18.4, -31, 2.8, 6, 0);
        },
        nose(g, c) {
          shape(g, 'M0,-44.6 L17.4,-44.2 L16.6,-40.2 L0,-40.6 Z', '#07090c'); for (const x of [5.6, 11.4]) line(g, `M${x},-44.4 L${x},-40.4`, tint(c.primary, -0.2), 0.9);
          shape(g, 'M0,-47.6 L18.6,-47 L19.6,-45 L0,-45.4 Z', '#0b0e13', 0.5); lamp(g, 'M2,-46.8 L18.2,-46.3 L18.6,-45.7 L2,-46.2 Z'); shape(g, 'M0,-47.2 L1.2,-46.5 L0,-45.8 Z', '#ef4444', 0.25);
        },
        tail(g) { line(g, 'M15.6,34 L16.8,42'); shape(g, 'M0,42.6 L18.8,42 L18.6,45.2 L0,46 Z', '#0b0e13', 0.5); shape(g, 'M0,43 L18.2,42.4 L18.1,44.8 L0,45.6 L0,44.9 L17.2,44.2 L17.2,43.2 L0,43.7 Z', DECAL_RED, 0); },
        wing: { y: 38.4, w: 19.6, d: 3.8 },
      },
    };

    /** The CAR_ART entry for a make in the series being raced: 'chevy' is the Camaro, or the Impala in Gen 5 */
    function carModel(make) { if (getActiveSeries().oneModel) return getActiveSeries().oneModel; const k = (getActiveSeries().carPrefix || '') + make; return CAR_ART[k] ? k : CAR_ART[make] ? make : 'chevy'; }

    // ---- Pen strokes. Each one draws the right half and its mirror image ----
    function both(g, fn) { for (const s of [1, -1]) { g.save(); g.scale(s, 1); fn(); g.restore(); } }
    let noTailDecals = false;
    function shape(g, d, fill, ink = 0.6) {
      if (noTailDecals && fill === DECAL_RED) return;
      const p = new Path2D(d), mid = /^M0,/.test(d), edge = mid ? new Path2D(d.replace(/ ?Z$/, '')) : p;   // no ink down the centre line
      if (mid) { g.fillStyle = fill; g.fill(whole(d)); }
      both(g, () => { if (!mid) { g.fillStyle = fill; g.fill(p); } if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(edge); } });
    }
    function line(g, d, col = INK, w = 0.6) { const p = new Path2D(d); both(g, () => { g.strokeStyle = col; g.lineWidth = w; g.stroke(p); }); }
    /** Headlights are printed stickers, as on the real cars: flat colour, no glow */
    function lamp(g, d) { shape(g, d, '#cdd4dc', 0); }
    function oval(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.4; g.stroke(); }
    function louvers(g, x, y, w, n, slant) { both(g, () => { g.save(); g.translate(x, y); g.rotate(slant); g.fillStyle = '#0a0d12'; g.beginPath(); g.roundRect(-w / 2, 0, w, n * 1.15 + 0.3, 0.5); g.fill(); g.fillStyle = CARBON_HI; for (let i = 0; i < n; i++) g.fillRect(-w / 2 + 0.35, 0.35 + i * 1.15, w - 0.7, 0.45); g.restore(); }); }
    /** Both halves of a path as one outline (no seam down the middle) */
    function whole(d) { const p = new Path2D(d); p.addPath(new Path2D(d), new DOMMatrix([-1, 0, 0, 1, 0, 0])); return p; }
    function inked(g, d, w) { // outline without a line on the centre: ink the open half path
      const p = new Path2D(d.replace(/ ?Z$/, '')); both(g, () => { g.strokeStyle = INK; g.lineWidth = w; g.stroke(p); });
    }
    function glass(g, d, bands) {
      const p = whole(d); g.save(); g.clip(p); g.fillStyle = GLASS[1]; g.fillRect(-24, -50, 48, 100);
      g.fillStyle = GLASS[0]; g.fillRect(-24, bands[0], 48, bands[1] - bands[0]);
      g.fillStyle = GLASS[2]; for (const [x, w] of [[-13, 4.5], [-6.5, 1.8], [7, 5.5]]) { g.beginPath(); g.moveTo(x, bands[0] + 14); g.lineTo(x + w, bands[0] + 14); g.lineTo(x + w + 9, bands[0] - 14); g.lineTo(x + 9, bands[0] - 14); g.fill(); }
      g.restore(); inked(g, d, 0.8);
    }
    function lettering(g, s, x, y, size, col, maxW, angle = 0, ink = 0) {
      g.save(); g.translate(x, y); g.rotate(angle); g.font = `italic 900 ${size}px "Arial Black", Impact, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(s).width; if (w > maxW) g.scale(maxW / w, 1); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.lineJoin = 'round'; g.strokeText(s, 0, 0); } g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
    }

    /** Paint scheme, clipped to the body. Bold flat bands like a printed wrap */
    function paintScheme(g, lv) {
      const a = lv.secondary, b = lv.accent, poly = (col, d) => shape(g, d, col, 0);
      if (kitPaint(g, lv)) return;   // patterns of the older cars, StockCarKit.js
      if (lv.pattern === 'tiger') {
        poly(a, 'M24,-6 L15.6,4 L13,46 L24,48 Z'); for (let i = 0; i < 5; i++) poly(lv.primary, `M24,${4 + i * 9} L14,${12 + i * 9} L16.5,${14 + i * 9} L24,${8.6 + i * 9} Z`);
        for (let i = 0; i < 3; i++) poly(a, `M24,${-42 + i * 7} L${13 + i * 0.8},${-31 + i * 6} L24,${-37.6 + i * 7} Z`); poly(b, 'M24,-9 L15.2,2.4 L14.6,6 L24,-5.4 Z');
      } else if (lv.pattern === 'wedge') {
        poly(b, 'M24,-14 L17.4,2 L12,48 L24,48 Z'); poly(a, 'M24,-7 L18,8 L14.6,48 L24,48 Z'); poly(tint(a, -0.35), 'M24,8 L20,22 L18.4,48 L24,48 Z');
        poly(a, 'M8.6,-50 L10.8,-50 L13.4,-12 L11,-12 Z'); poly(b, 'M11.6,-50 L12.6,-50 L15,-12 L14.2,-12 Z');
      } else if (lv.pattern === 'stripes') {
        poly(a, 'M2,-50 L7.6,-50 L7.6,50 L2,50 Z'); poly(b, 'M8.6,-50 L9.8,-50 L9.8,50 L8.6,50 Z'); poly(a, 'M24,10 L19.6,18 L18,48 L24,48 Z');
      } else {
        poly(a, 'M0,-50 L24,-50 L24,-31 L12,-36 L0,-33 Z'); poly(b, 'M0,-33 L12,-36 L24,-31 L24,-28.6 L12,-33.6 L0,-30.6 Z');
        poly(a, 'M24,0 L16.8,12 L13,48 L24,48 Z'); poly(b, 'M24,-4.6 L16.4,8.4 L15.8,13 L24,0 Z');
      }
    }

    /** One car, nose up, centred on 0,0. scale 1 = 1 world px per unit.
     *  skin = true paints the wrap for the 3D car: paint runs past the edges, no wing, mirrors or outline */
    function drawCarArt(g, make, lv, number, scale = 1, skin = false) {
      if (CAR_ART[carModel(make)].custom) { g.save(); g.scale(scale, scale); g.lineJoin = g.lineCap = 'round'; CAR_ART[carModel(make)].custom(g, lv, number, skin); g.restore(); return; }   // draws itself (MX5Cup.js)
      const A = CAR_ART[carModel(make)], body = whole(A.body), long = (A.halfL || 48) / 48, roofCol = A.roof || (lv.pattern === 'stripes' || !lv.roofBg ? lv.primary : lv.roofBg);
      g.save(); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round';
      if (skin) { g.fillStyle = lv.primary; g.fillRect(-24, -52, 48, 104); g.save(); g.scale(1, long); paintScheme(g, lv); g.restore(); }
      else {
      // tires, splitter, skirts, diffuser, mirrors: everything that pokes out from under the body
      both(g, () => { g.fillStyle = '#101216'; for (const y of A.tires || [-37, 20]) { g.beginPath(); g.roundRect(17.4, y, 4.7, 13.6, 1.6); g.fill(); } });
      if (A.under) A.under(g, lv); else {
      shape(g, 'M0,-49.8 C8,-49.7 13,-49.2 16.4,-47.6 L20.6,-43 L20,-39.6 L0,-42 Z', CARBON, 0.6); shape(g, 'M18,-14 L21.3,-15.4 L21.3,17 L18,16 Z', CARBON, 0.5); shape(g, 'M0,44 L17,44 L16,48 L0,48.4 Z', CARBON, 0.5);
      const my = +A.sides[0].match(/L[\d.]+,(-?[\d.]+)/)[1];
      shape(g, `M17.6,${my + 0.4} L21.6,${my - 1.4} L25.2,${my - 0.2} L24.8,${my + 2.6} L21.4,${my + 2} L17.8,${my + 2.4} Z`, tint(lv.primary, -0.12), 0.75);
      }
      // body, paint, flat shading
      g.fillStyle = lv.primary; g.fill(body); g.save(); g.clip(body); g.save(); g.scale(1, long); paintScheme(g, lv); g.restore();
      both(g, () => { g.fillStyle = 'rgba(8,10,18,0.26)'; g.fill(new Path2D('M24,-50 L19.4,-44 C18.6,-30 18.8,-18 18.6,-8 C18.6,8 18.8,24 19,36 L17,50 L24,50 Z')); g.fillStyle = 'rgba(255,255,255,0.17)'; g.fill(new Path2D('M15.6,-42 C18.2,-34 18.4,-26 17.4,-17 L16,-17 C17,-26 16.8,-34 14.6,-42 Z M18,17 C19.4,24 19.4,32 18,39 L16.4,39 C17.8,32 17.8,24 16.8,17 Z')); });
      g.fillStyle = 'rgba(8,10,18,0.2)'; g.fillRect(-24, 33, 48, 3.4);
      g.restore();
      }
      // hood, nose, tail
      A.hood(g, lv); A.nose(g, lv);
      if (!skin) { for (const d of A.doors) line(g, d); inked(g, A.body, 1.25); }
      // cabin: a dark band under the glass, then windows, windshield, rear glass, roof
      const cab = `M0,${A.shield.match(/-[\d.]+/)[0]} ` + A.shield.replace(/^M0,-[\d.]+ /, '').replace(/ L.*$/, '') + ' L' + A.sides[0].match(/L([\d.]+,-?[\d.]+)/)[1] + ' L18,2 L17.6,16 L' + A.back.match(/L([\d.]+,[\d.]+)/)[1] + ' ' + A.back.match(/ C[^C]*Z$/)[0].trim();
      shape(g, cab, tint(roofCol, luma(roofCol) > 0.3 ? -0.22 : 0.08), 0); inked(g, cab, 0.8);
      for (const d of A.sides) { const p = new Path2D(d); both(g, () => { g.save(); g.clip(p); g.fillStyle = GLASS[1]; g.fillRect(10, -30, 12, 70); g.fillStyle = GLASS[2]; for (const y of [-9, 7, 21]) { g.beginPath(); g.moveTo(10, y + 5); g.lineTo(20, y); g.lineTo(20, y + 3); g.lineTo(10, y + 8); g.fill(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 0.7; g.stroke(p); }); }
      const top = +A.roofPath.match(/M0,(-?[\d.]+)/)[1], end = +A.back.match(/M0,([\d.]+)/)[1], base = +A.shield.match(/M0,(-[\d.]+)/)[1];
      glass(g, A.shield, [base + 6.4, top]); glass(g, A.back, [end, end + 5]); noTailDecals = skin; A.tail(g, lv); noTailDecals = false;   // the 3D car wears them on its tail panel instead
      // windshield banner
      if (!A.noBanner) {
      g.save(); g.clip(whole(A.shield)); g.fillStyle = '#12151b'; g.beginPath(); g.moveTo(-18, top + 4); g.lineTo(18, top + 4); g.lineTo(18, top - 3.2); g.quadraticCurveTo(0, top - 6.6, -18, top - 3.2); g.fill(); g.restore(); inked(g, A.shield, 0.8);
      lettering(g, lv.sponsor || 'APEX', 0, top - 2.5, 4.1, '#ffffff', 17);
      }
      g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.moveTo(1.5, base + 0.6); g.lineTo(-5.6, base + 5.4); g.stroke();
      // roof with its stripes, number plate, antenna and flaps
      const roof = whole(A.roofPath); g.fillStyle = roofCol; g.fill(roof); g.save(); g.clip(roof);
      if (!A.roof && lv.pattern === 'stripes') { shape(g, 'M2,-50 L7.6,-50 L7.6,50 L2,50 Z', lv.secondary, 0); shape(g, 'M8.6,-50 L9.8,-50 L9.8,50 L8.6,50 Z', lv.accent, 0); }
      else { shape(g, 'M8.2,-50 L9.6,-50 L9.6,50 L8.2,50 Z', lv.secondary, 0); shape(g, 'M9.6,-50 L10.7,-50 L10.7,50 L9.6,50 Z', lv.accent === roofCol ? lv.primary : lv.accent, 0); }
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(-7.6, -50, 3, 100); g.restore(); inked(g, A.roofPath, 0.8);
      const mid = (top + end) / 2 - 0.6;
      if (A.bigNumber) lettering(g, String(number), 0, mid - 0.6, 16.5, lv.numColor && Math.abs(luma(lv.numColor) - luma(roofCol)) > 0.3 ? lv.numColor : luma(roofCol) > 0.55 ? '#14161b' : '#ffffff', 15.6, 0, luma(roofCol) > 0.55 ? 0 : 1.3);
      else {
      g.fillStyle = '#f7edd2'; g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.roundRect(-7, mid - 6.4, 14, 12.8, 1.8); g.fill(); g.stroke();
      g.fillStyle = lv.secondary; g.fillRect(-6.7, mid + 5, 6.7, 1.1); g.fillStyle = lv.accent; g.fillRect(0, mid + 5, 6.7, 1.1);
      lettering(g, String(number), 0, mid - 0.4, 10.6, '#14161b', 11.6);
      line(g, `M3,${end - 2.6} L9.4,${end - 3.4}`, 'rgba(8,10,14,0.7)', 0.5);
      }
      if (A.extra) A.extra(g, lv, number, skin);
      if (skin) { g.restore(); return; }
      if (A.spoiler) { A.spoiler(g, lv); g.restore(); return; }
      // wing
      const W = A.wing; shape(g, `M${W.w * 0.55},${W.y - 1.6} L${W.w * 0.55 + 1.2},${W.y - 1.6} L${W.w * 0.55 + 1.2},${W.y + 2} L${W.w * 0.55},${W.y + 2} Z`, '#8b95a3', 0.4);
      shape(g, `M0,${W.y} L${W.w},${W.y - 0.5} L${W.w + 0.4},${W.y + W.d} L0,${W.y + W.d + 0.3} Z`, CARBON, 0); inked(g, `M0,${W.y} L${W.w},${W.y - 0.5} L${W.w + 0.4},${W.y + W.d} L0,${W.y + W.d + 0.3} Z`, 0.9);
      shape(g, `M${W.w - 0.3},${W.y - 1.5} L${W.w + 1},${W.y - 1.5} L${W.w + 1.2},${W.y + W.d + 1} L${W.w},${W.y + W.d + 1} Z`, lv.secondary, 0.6);
      lettering(g, A.name, 0, W.y + W.d / 2 + 0.2, 3.7, '#ffffff', W.w * 1.7);
      g.restore();
    }

    /** Cached art in three sizes, so cars stay crisp up close and do not shimmer from far away */
    const CAR_ART_CACHE = new Map(), CAR_ART_SIZES = [6, 2.5, 1.1];
    function carArtSprite(make, lv, number, pxPerUnit) {
      const size = CAR_ART_SIZES.reduce((best, s) => (s >= pxPerUnit * 0.85 ? s : best), CAR_ART_SIZES[0]), key = [carModel(make), lv.primary, lv.secondary, lv.pattern, lv.sponsor, number, size].join('_');
      let c = CAR_ART_CACHE.get(key); if (c) return c;
      c = document.createElement('canvas'); c.width = Math.ceil(56 * size); c.height = Math.ceil((CAR_ART[carModel(make)].halfL ? 112 : 104) * size); const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); drawCarArt(g, make, lv, number, size);
      c.unitW = c.width / size; c.unitH = c.height / size; CAR_ART_CACHE.set(key, c); return c;
    }

    const CAR_SHADOWS = {};
    function carShadow(make) { const k = carModel(make); return CAR_SHADOWS[k] || (CAR_SHADOWS[k] = whole(CAR_ART[k].body)); }

    /** Menu: the chosen car large, and a small one on every button */
    function paintMenuCar(cv, make, unit) {
      const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.translate(cv.width / 2, cv.height / 2); g.rotate(Math.PI / 2); drawCarArt(g, make, playerLivery(make), '26', unit * (CAR_ART[carModel(make)].halfL ? 48 / CAR_ART[carModel(make)].halfL * 0.99 : 1));
    }
    function renderPreviewCar() {
      if (!pctx) return;
      paintMenuCar(previewCanvas, selectedCar, 6);
      for (const b of document.querySelectorAll('[data-car]')) {
        const model = carModel(b.dataset.car); if (b.dataset.model === model) continue;   // redraw only when the series changes the car
        let cv = b.querySelector('canvas'); if (!cv) { cv = document.createElement('canvas'); cv.width = 312; cv.height = 162; cv.className = 'car-thumb'; b.prepend(cv); }
        b.dataset.model = model; paintMenuCar(cv, b.dataset.car, 3); const small = b.querySelector('small'), nm = CAR_ART[model].name; if (small && !getActiveSeries().buttons) small.textContent = nm[0] + nm.slice(1).toLowerCase();
      }
    }

    function drawCar(car) {
      const liftScale = car.isPlayer ? (1 + carJackLift * 0.012) : 1;
      const view = ctx.getTransform();
      const spr = carArtSprite(car.make, car.livery || playerLivery(car.make), car.number, Math.hypot(view.a, view.b));
      const drawW = spr.unitW * liftScale, drawH = spr.unitH * liftScale;

      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.heading + car.slipAngle * 0.32);

      // Subtle aerodynamic air wisps
      if (car.towStrength > 0.35 || car.pushingTimer > 0) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-16, -48); ctx.lineTo(-18, -78);
        ctx.moveTo(16, -48);  ctx.lineTo(18, -78);
        ctx.stroke();
      }
      if (car.sideDraftGain > 0.35) {
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.24)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-23, -18); ctx.lineTo(-25, 22);
        ctx.moveTo(23, -18);  ctx.lineTo(25, 22);
        ctx.stroke();
      }

      // Soft ambient-occlusion ground shadow
      const liftOff = car.isPlayer ? carJackLift * 5 : 0;
      shadeCarGround(car, liftOff, liftScale);

      // Blit High-DPI Hand-Illustrated Stock Car Sprite!
      if (car.isPlayer && carJackLift > 0.02) drawJackedCar(spr, drawW, drawH, carJackLift, carJackSide); else ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);
      shadeCarBody(car, liftScale);
      if (car.isPlayer) drawDents(ctx, liftScale * Math.min(1, (CAR_ART[carModel(car.make)].halfL || 48) / 47));

      if (!car.isPlayer) {
        ctx.rotate(-(car.heading + car.slipAngle * 0.32) + camAngle);
        const fs = Math.min(26, 9.5 / camZoom);
        ctx.font = `800 ${fs}px system-ui`;
        ctx.textAlign = 'center';
        ctx.lineWidth = fs * 0.27;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeText('#' + car.number, 0, -56);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('#' + car.number, 0, -56);
      }
      ctx.restore();
    }

    function drawTurnAndGripLine(steer, bankAssistSteer, gripLoad) {
      if (pitState === 'servicing' || pitState === 'entering_stall') return;

      const steps = 18;
      const segLen = 26;
      const pts = [];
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

      // Sleek color transition by grip load (cool cyan -> warm amber -> crimson)
      const rgb =
        gripLoad > 1.0  ? '239, 68, 68' :
        gripLoad > 0.78 ? '245, 158, 11' :
                          '56, 189, 248';

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft outer glow + tapered fading core ribbon (fades seamlessly to 0 at the tip)
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const fade = Math.pow(1 - t, 1.55);
        const p0 = pts[i], p1 = pts[i + 1];

        // Subtle halo glow
        ctx.strokeStyle = `rgba(${rgb}, ${(fade * (gripLoad > 1.0 ? 0.28 : 0.16)).toFixed(3)})`;
        ctx.lineWidth = Math.max(2.5, (1 - t) * 16);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Crisp inner ribbon
        ctx.strokeStyle = `rgba(${rgb}, ${(fade * 0.72).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.4, (1 - t) * 7);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    function applyDynamicLighting(w, h) {
      if (timeOfDay === 'day' || mapViewMode) return;
      const lw = lightCanvas.width, lh = lightCanvas.height;

      lctx.save();
      lctx.globalCompositeOperation = 'source-over';
      lctx.fillStyle = timeOfDay === 'night' ? (trackLayout === 'road' ? 'rgb(92, 106, 142)' : 'rgb(36, 44, 64)') : 'rgb(232, 162, 122)';
      lctx.fillRect(0, 0, lw, lh);

      lctx.translate(lw * 0.5, lh * camScreenY);
      lctx.scale(camZoom * LIGHT_SCALE, camZoom * LIGHT_SCALE);
      lctx.rotate(-camAngle);
      lctx.translate(-camX, -camY);

      lctx.globalCompositeOperation = 'screen';
      const cullDist = Math.hypot(w, h) / camZoom + 750, night = timeOfDay === 'night';
      for (const lt of stadiumLights) if (Math.hypot(lt.poolX - camX, lt.poolY - camY) < cullDist) lightPool(lctx, lt, 1, lt.isPit ? '255,246,220' : '240,246,255', night ? 0.94 : 0.38);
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
      drawLamps(cullDist);
      ctx.restore();
    }

    function drawSmokePuffs(w, h, dt) {
      if (smokePuffs.length === 0) return;
      ctx.save();
      ctx.translate(w * 0.5, h * camScreenY);
      ctx.scale(camZoom, camZoom);
      ctx.rotate(-camAngle);
      ctx.translate(-camX, -camY);

      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const s = smokePuffs[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.radius += 26 * dt;
        s.life -= dt;
        if (s.life <= 0) { smokePuffs.splice(i, 1); continue; }
        drawSmokeSprite(s);
      }
      ctx.restore();
    }

    function drawSparks(w, h, dt) {
      if (sparks.length === 0) return;
      ctx.save();
      ctx.translate(w * 0.5, h * camScreenY);
      ctx.scale(camZoom, camZoom);
      ctx.rotate(-camAngle);
      ctx.translate(-camX, -camY);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.strokeStyle = `rgba(255, 195, 70, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawMiniMap(w, h) {
      if (spline.length === 0) return;
      const mapW = 132, mapH = 74;
      const mx = 12, my = h - 202 - mapH;
      const scale = TRACKS[selectedTrack].miniMapScale || 0.0074;

      ctx.save();
      ctx.fillStyle = 'rgba(12, 18, 30, 0.85)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx, my, mapW, mapH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.translate(mx + mapW * 0.5, my + mapH * 0.5);

      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(spline[0].x * scale, spline[0].y * scale);
      for (let i = 4; i < spline.length; i += 4) ctx.lineTo(spline[i].x * scale, spline[i].y * scale);
      ctx.closePath();
      ctx.lineWidth = 3;
      ctx.stroke();

      for (const c of cars) {
        if (c.isPlayer) continue;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.beginPath();
        ctx.arc(c.x * scale, c.y * scale, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(player.x * scale, player.y * scale, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    