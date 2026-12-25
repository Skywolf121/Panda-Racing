// =========================================================================
    // 9. MAIN 60 FPS GAME LOOP
    // =========================================================================
    let lastTime = performance.now();

    /** One computer driver on an oval: lanes, drafting, cooling, spins and recovery */
    function ovalDriver(ai, dt) {
      if (racePhase === 'standing_hold') {
        ai.speed = 0; ai.vx = 0; ai.vy = 0;
        return;
      }

      // ACTIVE SPINOUT STATE: decoupled velocity + yaw spin + tire smoke & dual skids
      if (ai.spinTimer > 0) {
        ai.spinTimer -= dt;
        const oldX = ai.x, oldY = ai.y;
        ai.x += ai.vx * dt;
        ai.y += ai.vy * dt;
        ai.heading += ai.angVel * dt;

        // Tire scrub friction slows the sliding car down realistically
        const drag = Math.pow(0.24, dt);
        ai.vx *= drag;
        ai.vy *= drag;
        ai.angVel *= Math.pow(0.18, dt);
        ai.speed = Math.hypot(ai.vx, ai.vy);

        // Dual skid marks & tire smoke while sliding
        if (ai.speed > 75) {
          const rx = Math.cos(ai.heading) * 14, ry = Math.sin(ai.heading) * 14;
          skidMarks.push({ x1: oldX - rx, y1: oldY - ry, x2: ai.x - rx, y2: ai.y - ry });
          skidMarks.push({ x1: oldX + rx, y1: oldY + ry, x2: ai.x + rx, y2: ai.y + ry });
          if (skidMarks.length > 260) skidMarks.splice(0, 2);
          if (Math.random() < 0.8) spawnSmoke(ai.x, ai.y, ai.vx, ai.vy, 2);
        }

        // End spin early once car has scrubbed speed and yaw settles
        if (ai.speed < 85 && Math.abs(ai.angVel) < 0.6) {
          ai.spinTimer = 0;
        }
        return;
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
            if (fwd > 0.78) {
              laneNudge = ai.aiLaneOffset > 0 ? -84 : 84;
              break;
            }
          }
        }
        const room = Math.max(8, spline[ai.splineIdx].hw - 34);
        let desiredLane = Math.max(-room, Math.min(room, ai.baseLane + laneNudge));
        desiredLane = coolLane(ai, desiredLane, room);
        const slow = chiefOn ? slowCarAhead(ai, desiredLane) : player, gapAhead = (slow.splineIdx - ai.splineIdx + spline.length) % spline.length;
        if (gapAhead < 60 && slow.speed < ai.speed - 6 * PX_M && Math.abs(desiredLane - slow.lat) < 66) {
          const up = slow.lat + 68, down = slow.lat - 68;
          desiredLane = up > room ? down : down < -room ? up : (ai.aiLaneOffset >= slow.lat ? up : down);
        }
        ai.aiLaneOffset += (desiredLane - ai.aiLaneOffset) * Math.min(1, dt * 1.8);
      }

      const targetIdx = (ai.splineIdx + 2 + Math.round(ai.speed * 0.26 / (3 * PX_M))) % spline.length;
      const tf = spline[targetIdx];
      const goalX = tf.x + tf.nx * ai.aiLaneOffset;
      const goalY = tf.y + tf.ny * ai.aiLaneOffset;

      const desired = Math.atan2(goalX - ai.x, -(goalY - ai.y));
      const diff = angleDiff(desired, ai.heading);
      const maxTurn = ai.recoverTimer > 0 ? 3.4 : 2.6;
      ai.heading += Math.max(-maxTurn * dt, Math.min(maxTurn * dt, diff * 4.4 * dt));

      const aiTargetSpeed = racePhase === 'rolling_pace'
        ? PACE_SPEED
        : Math.min((BASE_TOP_SPEED - 30) * ai.aiSkill * getAeroSpeedMultiplier(ai), spline[(ai.splineIdx + 2) % spline.length].vMax * (0.97 + (ai.aiSkill - 1) * 2)) * heatPace(ai) * chiefPace(ai);
      const accelRate = ai.recoverTimer > 0 ? 1.1 : 2.1;
      ai.speed = approachSpeed(ai.speed, aiTargetSpeed, accelRate + 0.3, dt, pullAccel(ai.speed), 26);
      ai.vx = Math.sin(ai.heading) * ai.speed;
      ai.vy = -Math.cos(ai.heading) * ai.speed;
      ai.x += ai.vx * dt;
      ai.y += ai.vy * dt;
    }

    /** Laps, distance covered and the checkered flag */
    function countLaps(track) {
      // Update Laps & Progress
      for (const c of cars) {
        const prev = c.splineIdx;
        c.splineIdx = nearestSplineIndex(c.x, c.y, c.splineIdx);
        if (c.splineIdx > spline.length * 0.42 && c.splineIdx < spline.length * 0.58) c.halfway = true;
        if (racePhase === 'racing' && prev > spline.length * 0.8 && c.splineIdx < spline.length * 0.2 && (c.lap === 0 || c.halfway || c.lap === 1 && !c.crossed)) {
          const first = c.lap === 1 && !c.crossed && !c.halfway; c.crossed = true; c.halfway = false;
          if (first) continue;   // taking the green is not a completed lap
          c.lap++;
          if (c.isPlayer && timeTrialMode) TimeTrial.onLapComplete(raceElapsed);
          if (c.isPlayer && !timeTrialMode && c.lap > raceLaps) {
            const sortedEnd = [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
            const finalPos = sortedEnd.indexOf(player) + 1;
            raceActive = false;
            sfx.update(false, 0, 0, 0, 'track', 'racing');
            startGantry.style.display = 'none';
            raceHudRoot.style.display = 'none';
            statusBanner.textContent = `CHECKERED FLAG • FINISHED P${finalPos}/${cars.length} AT ${track.name.toUpperCase()}${trackLayout === 'road' ? ' ROAD COURSE' : ''}`;
            statusBanner.style.display = 'block';
            showRaceSetup();
            menuOverlay.style.display = 'flex';
          }
        }
        const adjustedIdx = (c.lap === 1 && !c.halfway && c.splineIdx > spline.length * 0.65)
          ? c.splineIdx - spline.length
          : c.splineIdx;
        c.totalProgress = (c.lap - 1) * spline.length + adjustedIdx;
      }
    }

    function frame(now) {
      requestAnimationFrame(frame);
      realDt = settingsOpen() && raceActive ? 0 : Math.min((now - lastTime) / 1000, 0.05);
      const dt = realDt * (roadRacing() ? ROAD : DRIVE).pace[settings.pace];      // race time
      lastTime = now;

      const track = TRACKS[selectedTrack];
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const inCar = job === 'chief' ? raceActive && initCockpit3D() : cockpitActive();
      if ((cameraMode === 'cockpit' || cameraMode === 'chase3d') && C3.failed) { cameraMode = 'chase'; syncCamUI(); }
      if (!inCar) { setCockpitDom(false); ctx.fillStyle = track.infieldColor; ctx.fillRect(0, 0, w, h); }

      chiefMode(raceActive && player && job === 'chief');
      if (raceActive && player && chiefOn) chiefFrame(track, w, h);
      else if (raceActive && player) {
        let steer = steerInput;
        if (keys.has('a') || keys.has('arrowleft')) steer = -1;
        if (keys.has('d') || keys.has('arrowright')) steer = 1;
        steer = roadRacing() ? roadWheel(steer, realDt) : turnWheel(steer, realDt);

        updateStartSequence(realDt);
        updatePitLogic(track, dt);
        computePackAerodynamics(dt);

        const spNode = spline[player.splineIdx];
        const latOff = (player.x - spNode.x) * spNode.nx + (player.y - spNode.y) * spNode.ny;
        const onBank = Math.abs(latOff) < spNode.hw + 30;       // below the yellow line the apron is flat
        const bankDeg = (pitState === 'track' && onBank) ? spNode.bankDeg : 0;
        const surf = surfaceAt(player.x, player.y);
        const onGrass = surf === 2 && !(Math.abs(latOff) < spNode.hw + 16);
        const bankRad = (bankDeg * Math.PI) / 180;
        const tanBank = Math.tan(bankRad);
        player.currentBankDeg = bankDeg;

        if (resetDamagePending) { resetDamagePending = false; resetDamage(); resetDriving(); }
        updateDriveHud();
        updateDamage(dt);
        tickContact(dt);
        if (racePhase === 'racing' && !roadRacing()) updateFieldWater(dt);
        player.lat = latOff;
        const lostGrip = tractionLost(), tireGrip = tireGripNow();
        const effectiveGripLimit = 0.62 * tireGrip * getActiveSeries().mechGripMult * (1 + tanBank * 1.45);
        const gripLoad = roadRacing() ? player.gripLoad || 0 : Math.abs(steer) / effectiveGripLimit;
        const overGrip = Math.max(0, gripLoad - 1.0);
        player.gripLoad = gripLoad;

        const bankCurveRate = (pitState === 'track' && racePhase === 'racing' && bankDeg > 6)
          ? spNode.curvature * player.speed * Math.min(0.78, tanBank * 1.15) * (1 - 0.3 * lostGrip)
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

          if (racePhase === 'standing_hold') {
            player.speed = 0;
            player.slipAngle = 0;
          } else if (racePhase === 'rolling_pace' && roadRacing()) {
            readyCar(player); player.lat /= PX_M; if (player.baseLane === undefined) player.baseLane = player.lat * PX_M;
            driveAI(player, dt);                       // the car holds its place in line until the green
          } else if (racePhase === 'rolling_pace') {
            player.speed = approachSpeed(player.speed, PACE_SPEED, 4, dt);
            player.heading += steerYaw(steer, spNode, latOff, 1, 0, 0, dt) * dt;
            player.slipAngle = 0;
            player.x += Math.sin(player.heading) * player.speed * dt;
            player.y -= Math.cos(player.heading) * player.speed * dt;
          } else if (pitState === 'exiting_stall') {     // moved along its path in updatePitLogic
            player.slipAngle = 0;
          } else if (pitState === 'pitlane') {
            // Smoothly accelerate/hold 55 MPH pit road speed + full steering!
            player.speed = approachSpeed(player.speed, player.flat ? Math.min(PIT_SPEED, WEAR.limp) : PIT_SPEED, 3.8, dt, 15, 30);
            player.yaw += (steer * 0.6 - player.yaw) * Math.min(1, dt * DRIVE.yawLag); player.heading += player.yaw * dt;
            if (Math.abs(steer) < 0.1 && spNode) player.heading += angleDiff(Math.PI / 2, player.heading) * DRIVE.help[settings.help].align * dt;
            player.slipAngle = 0;
            player.x += Math.sin(player.heading) * player.speed * dt;
            player.y -= Math.cos(player.heading) * player.speed * dt;
          } else if (roadRacing()) {
            roadPlayer(dt, steer);
          } else {
            // Live green-flag banked racing physics
            spinBegin();
            const fuelFactor = player.fuel <= 0 ? 0.45 : 1.0;
            const aeroMult = getAeroSpeedMultiplier(player);
            const baseMax = BASE_TOP_SPEED * fuelFactor * aeroMult;
            const scrubPenalty = Math.min(baseMax * 0.2, overGrip * (292 / (1 + tanBank * 1.6)));   // pushing slows the car, it does not park it
            let targetSpeed = (baseMax - scrubPenalty) * (0.86 + tireGrip * 0.14);
            // Auto throttle also brakes for the road course corners, a touch quicker than the AI line
            if (trackLayout === 'oval' && DAY.id === 'pocono') targetSpeed = Math.min(targetSpeed, spline[(player.splineIdx + 2) % spline.length].vMax * (1 - 0.15 * lostGrip));   // lift for the turns
            if (trackLayout === 'road') targetSpeed = Math.min(targetSpeed, spline[(player.splineIdx + 2) % spline.length].vMax * 0.9 * (1 - 0.3 * lostGrip));
            // Coming to pit road: slow to 55 mph by the first line if the car is down on the pit side
            const pX = player.x / PX_M, pY = player.y / PX_M;
            if (pX > PIT.entryX && pX <= PIT.x0 && pY > PIT.entryY && latOff < -(spNode.hw + PIT.entryLat * PX_M)) {
              targetSpeed = Math.min(targetSpeed, Math.sqrt(PIT_SPEED * PIT_SPEED + 2 * 15 * PX_M * (PIT.x0 - pX) * PX_M));
            }
            // Worn tires cannot hold the corner speed, damage costs top speed, a popped tire means limping
            targetSpeed *= damageSpeed() * (1 - 0.14 * lostGrip * Math.min(1, Math.abs(spNode.curvature) * PX_M * 300));
            if (player.flat) targetSpeed = Math.min(targetSpeed, WEAR.limp);
            if (player.damage >= 100) targetSpeed = Math.min(targetSpeed, WEAR.crawl);
            if (onGrass) targetSpeed = Math.min(targetSpeed, GRASS_SPEED);
            if (keys.has('s') || keys.has('arrowdown')) targetSpeed = 0;
            player.speed = approachSpeed(player.speed, targetSpeed, 2.4, dt, pullAccel(player.speed), onGrass ? 16 : player.flat ? 14 : getActiveSeries().brakeG);
            if (onGrass && player.speed > 200 && Math.random() < 0.6) spawnSmoke(player.x, player.y, player.vx, player.vy, 1, 'dust');

            const yawNow = steerYaw(steer, spNode, latOff, onGrass ? 0.6 : tireGrip, lostGrip, overGrip, dt);
            updateWater(dt);
            player.heading += yawNow * dt;
            updateTires(dt, yawNow);
            player.slipAngle = steer * Math.min(1, overGrip) * 0.8 - Math.max(-0.3, Math.min(0.3, player.slide / (4 * PX_M) * 0.25));

            const oldX = player.x, oldY = player.y;
            player.x += Math.sin(player.heading) * player.speed * dt;
            player.y -= Math.cos(player.heading) * player.speed * dt;

            SurfaceHistory.stampCarMotion(player, oldX, oldY, overGrip, false, onGrass, dt, BASE_TOP_SPEED);
            if (overGrip > 0.10) {
              skidMarks.push({ x1: oldX, y1: oldY, x2: player.x, y2: player.y });
              if (skidMarks.length > 200) skidMarks.shift();
            }

            spinEnd(dt);
            const runRate = 0.15 + 0.85 * Math.min(1, player.speed / BASE_TOP_SPEED);   // slow laps use less
            const bankTireProtection = 1 / (1 + tanBank * 1.35);
            const fuelSave = (player.towStrength > 0.25 || player.pushingTimer > 0) ? 0.7 : 1.0;
            player.tires = Math.max(0, player.tires - (0.28 * runRate + overGrip * (trackLayout === "road" ? 0.65 : 1.1) * bankTireProtection) * dt);
            player.fuel = Math.max(0, player.fuel - 0.55 * runRate * fuelSave * dt);
          }
          if (!(roadRacing() && racePhase !== 'standing_hold' && pitState === 'track')) {
          player.vx = Math.sin(player.heading - player.spinOff) * player.speed;
          player.vy = -Math.cos(player.heading - player.spinOff) * player.speed;
          if (roadRacing()) { player.vLat = 0; player.yaw = 0; }
          }
        } else {
          player.vx = 0;
          player.vy = 0;
        }

        // Update 35-39 AI cars smoothly (including decoupled spinout & recovery physics!)
        if (roadRacing()) roadField(dt);
        else for (const ai of cars) if (!ai.isPlayer) ovalDriver(ai, dt);

        resolveCarCollisions(track);

        countLaps(track);

        sfx.update(raceActive, roadRacing() ? roadGear(player.speed / PX_M * 2.237).rpm / 6400 : Math.min(1.18, player.speed / BASE_TOP_SPEED), roadRacing() ? (player.squeal || 0) * 0.6 : overGrip, packProximity, pitState, racePhase);

        // Camera: Chase Heading Follow vs. North-Facing vs. Full-Complex Map View (M)
        const inPitZoom = (pitState === 'servicing' || pitState === 'entering_stall');
        const portrait = h > w;                    // turn the map sideways on a phone so it fills the screen
        const fitMapZoom = Math.min((portrait ? h : w) * 0.98 / ((DAY.view ? DAY.view[0] : 1720) * PX_M), (portrait ? w : h) * 0.98 / ((DAY.view ? DAY.view[1] : 1000) * PX_M));
        const targetZoom = mapViewMode ? fitMapZoom : (inPitZoom ? 1.8 : (cameraMode === 'north' ? 0.44 : 0.48) * (1 + 0.9 * Math.max(0, 1 - player.speed / (BASE_TOP_SPEED * 0.7))) * viewZoom);
        const targetAngle = mapViewMode && portrait ? Math.PI / 2 : (mapViewMode || inPitZoom || cameraMode === 'north') ? 0 : player.heading;
        const targetScreenY = (mapViewMode || inPitZoom || cameraMode === 'north') ? 0.50 : 0.66;
        const targetCamX = mapViewMode ? (DAY.view ? DAY.view[2] : 0) * PX_M : player.x;
        const targetCamY = mapViewMode ? (DAY.view ? DAY.view[3] : 70) * PX_M : player.y;

        camZoom += (targetZoom - camZoom) * Math.min(1, dt * 5.0);
        camAngle += angleDiff(targetAngle, camAngle) * Math.min(1, dt * 7.5);
        camScreenY += (targetScreenY - camScreenY) * Math.min(1, dt * 5.5);
        camX += (targetCamX - camX) * Math.min(1, dt * (mapViewMode ? 6.5 : 26));
        camY += (targetCamY - camY) * Math.min(1, dt * (mapViewMode ? 6.5 : 26));

        if (inCar) {
          crewSink = C3.crewList = []; drawFluidPitCrew(track); crewSink = null;   // same crew, shown in 3D
          renderCockpit(realDt, steer);
          ctx.clearRect(0, 0, w, h);
        } else {
        ctx.save();
        ctx.translate(w * 0.5, h * camScreenY);
        ctx.scale(camZoom, camZoom);
        ctx.rotate(-camAngle);
        ctx.translate(-camX, -camY);

        drawTrack(track);
        if (!mapViewMode) drawTurnAndGripLine(steer, bankCurveRate, gripLoad);

        // Viewport culling for 36-40 cars -> locked 60 FPS!
        const carCull = Math.hypot(w, h) / camZoom + 180;
        for (const c of cars) {
          if (c.isPlayer) continue;
          if (Math.hypot(c.x - camX, c.y - camY) > carCull) continue;
          drawCar(c);
        }
        drawCar(player);
        drawFluidPitCrew(track);
        ctx.restore();

        applyDynamicLighting(w, h);
        drawSmokePuffs(w, h, dt);
        drawSparks(w, h, dt);
        }
        drawMiniMap(w, h);

        // Broadcast Telemetry Updates
        const sorted = [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
        if (timeTrialMode) {
          hudPos.textContent = 'TT SOLO';
          hudLap.textContent = `LAP ${player.lap}`;
          TimeTrial.updateHud(dt);
        } else {
          hudPos.textContent = `P${sorted.indexOf(player) + 1}/${cars.length}`;
          hudLap.textContent = `${Math.min(player.lap, raceLaps)}/${raceLaps}`;
        }
        hudMph.textContent = `${Math.round((player.speed / BASE_TOP_SPEED) * track.topSpeedMph * getActiveSeries().topSpeedMult)}`;
        const tPct = Math.round(player.tires);
        const fPct = Math.round(player.fuel);
        barTires.style.width = `${tPct}%`;
        txtTires.textContent = `${tPct}%`;
        barTires.style.background = tPct > 50 ? '#22c55e' : tPct > 25 ? '#f59e0b' : '#ef4444';
        barFuel.style.width = `${fPct}%`;
        txtFuel.textContent = `${fPct}%`;

        bankPill.textContent = `BANK ${Math.round(player.currentBankDeg)}°`;
        draftBar.style.width = `${Math.round(player.slingshotCharge * 100)}%`;
        if (roadRacing()) roadBadge();
        else if (aeroBadge.className = '', player.aeroMode === 'bumpdraft') {
          aeroBadge.classList.add('bumpdraft');
          aeroBadge.textContent = 'BUMP DRAFT';
        } else if (player.aeroMode === 'draft') {
          aeroBadge.classList.add('draft');
          aeroBadge.textContent = 'SLIPSTREAM';
        } else if (player.aeroMode === 'slingshot') {
          aeroBadge.classList.add('slingshot');
          aeroBadge.textContent = 'MOMENTUM';
        } else if (player.aeroMode === 'sidedraft') {
          aeroBadge.classList.add('sidedraft');
          aeroBadge.textContent = 'SIDE DRAFT';
        } else if (player.aeroMode === 'tandem') {
          aeroBadge.classList.add('tandem');
          aeroBadge.textContent = 'TANDEM PUSH';
        } else {
          aeroBadge.textContent = 'CLEAN AIR';
        }
      }

    }

    // Boot
    buildStylizedPatterns();
    makeWorldSprites();
    MenuUI.init();
    renderPreviewCar();
    syncSeriesUI();
    syncTodUI();
    syncCamUI();
    requestAnimationFrame(frame);
  