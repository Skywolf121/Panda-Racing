/**
 * engine/DamageSystem.js
 * Modular Tire Wear, Blowouts, Crash Damage, Pit Repairs & Live Spotter/Crew Radio
 *
 * Ported cleanly from the v19 damage spec into the track-agnostic 2.5D engine:
 *  - Under 35% tires: progressive grip fade & outward slide in turns
 *  - At 0% tires: chance/sec of tire blowout (~3x higher in corners) -> 67 mph limp mode,
 *    pull toward the blown right-side tire, sparks, tire flap SFX & screen shake
 *  - Hard impacts only (>13 m/s into wall, >15 m/s into car, >30 m/s from behind):
 *    progressive damage lowers top speed up to 45% + crumpled nose/scrape decals
 *  - Any pit stop repairs damage (up to +7s) and forces 2-tire swap if flat on Fuel Only
 *  - Live Spotter bar (CAR INSIDE / CAR OUTSIDE / THREE WIDE / CLEAR) + crew callouts
 */
(function (global) {
  'use strict';

  const Panda = (global.PandaEngine = global.PandaEngine || {});

  const WEAR = {
    worn: 35,          // tire % where grip starts falling away
    popPerSec: 0.045,  // blowout chance/sec at 0% on straight (~3x in corners)
    limpMps: 30,       // top speed on a popped tire (30 m/s = 67 mph)
    wallHit: 13,       // m/s straight into wall before breaking
    carHit: 15,        // m/s straight into car before breaking
    perMs: 2.0,        // damage % per m/s over impact threshold
    maxHit: 60,        // max damage from a single hit
    slow: 0.45,        // top speed lost at 100% damage
    repairPerPct: 0.07,// extra pit stop seconds per 1% damage
  };

  const DamageSystem = {
    WEAR,
    crewMsg: '',
    crewMsgT: 0,
    hitCooldown: 0,
    warnedTires: 100,
    stratBefore: null,
    spotClearT: 0,
    shake: 0,

    _els: null,
    _getEls() {
      if (!this._els) {
        this._els = {
          tirePill: document.getElementById('tire-pill'),
          dmgPill: document.getElementById('dmg-pill'),
          pillFix: document.getElementById('pill-fix'),
          spotEl: document.getElementById('spotter'),
          spotL: document.getElementById('spot-l'),
          spotR: document.getElementById('spot-r'),
          spotM: document.getElementById('spot-m'),
        };
      }
      return this._els;
    },

    crewSay(text, sec = 3) {
      this.crewMsg = text;
      this.crewMsgT = sec;
    },

    reset(player) {
      this.crewMsg = '';
      this.crewMsgT = 0;
      this.hitCooldown = 0;
      this.warnedTires = 100;
      this.stratBefore = null;
      this.spotClearT = 0;
      this.shake = 0;
      if (player) {
        player.damage = 0;
        player.flat = null;
        player.slide = 0;
        player.popKick = 0;
        player.flap = 0;
      }
      const els = this._getEls();
      if (els.pillFix) els.pillFix.style.display = 'none';
      if (els.spotEl) els.spotEl.style.display = 'flex';
      this.updatePills(player);
    },

    /** 0 = tires healthy, 1 = no traction left */
    tractionLost(player) {
      if (!player) return 0;
      return player.flat ? 0.3 : Math.max(0, (WEAR.worn - player.tires) / WEAR.worn);
    },

    tireGripNow(player) {
      if (!player) return 1;
      return (0.76 + (player.tires / 100) * 0.24) * (1 - 0.45 * this.tractionLost(player));
    },

    damageSpeed(player) {
      if (!player) return 1;
      return 1 - (WEAR.slow * (player.damage || 0)) / 100;
    },

    limpSpeedPx(pxPerMeter) {
      return WEAR.limpMps * (pxPerMeter || 19.6);
    },

    popTire(player, fx) {
      player.flat = Math.random() < 0.7 ? 'RF' : 'RR';
      player.tires = 0;
      this.warnedTires = 0;
      player.popKick = 0.9;
      if (Panda.sfx) Panda.sfx.playPop();
      if (fx && fx.spawnSmoke) fx.spawnSmoke(player.x, player.y, player.vx, player.vy, 8);
      if (fx && fx.spawnSparks) fx.spawnSparks(player.x, player.y, 14);
      this.crewSay('TIRE BLEW! PIT NOW', 5);
      this.shake = 1.0;
    },

    /** Apply crash damage from a direct impact velocity (m/s). Light rubbing does nothing. */
    takeHit(player, ms, limit, scale, racePhase, raceElapsed, fx) {
      if (!player || racePhase !== 'racing' || raceElapsed < 4.5 || this.hitCooldown > 0 || ms <= limit) return;
      const d = Math.min(WEAR.maxHit, (4 + (ms - limit) * WEAR.perMs) * (scale || 1));
      this.hitCooldown = 1.2;
      player.damage = Math.min(100, (player.damage || 0) + d);
      player.speed *= 1 - Math.min(0.45, ms / 70);
      if (Panda.sfx) Panda.sfx.playCrash(Math.min(1, d / 45));
      if (fx && fx.spawnSparks) fx.spawnSparks(player.x, player.y, 24);
      if (fx && fx.spawnSmoke) fx.spawnSmoke(player.x, player.y, player.vx, player.vy, 5);
      this.shake = 1.0;
      this.crewSay(
        player.damage > 60 ? 'HEAVY DAMAGE — PIT NOW' :
        player.damage > 25 ? 'DAMAGE — PIT FOR REPAIRS' :
                             'LIGHT DAMAGE — KEEP GOING',
        3.5
      );
    },

    takeWallHit(player, impactMs, racePhase, raceElapsed, fx) {
      this.takeHit(player, impactMs, WEAR.wallHit, 1.0, racePhase, raceElapsed, fx);
    },

    takeCarHit(player, other, closingMs, racePhase, raceElapsed, fx) {
      if (!player || player.flat) return;
      const fxDir = Math.sin(player.heading), fyDir = -Math.cos(player.heading);
      const behind = (other.x - player.x) * fxDir + (other.y - player.y) * fyDir < -30;
      this.takeHit(
        player,
        closingMs,
        behind ? WEAR.carHit * 2 : WEAR.carHit,
        behind ? 0.4 : 1.0,
        racePhase,
        raceElapsed,
        fx
      );
    },

    /** Per-frame tire degradation slide, blowout check, limp pull & heavy-damage engine smoke */
    updateTires(player, dt, yaw, pxPerMeter, fx) {
      if (!player) return;
      const PX_M = pxPerMeter || 19.6;
      const lost = this.tractionLost(player);
      const ms = player.speed / PX_M;

      // Worn tires slide outward toward the wall in corners
      const want = Math.max(-5, Math.min(5, -yaw * ms * 0.24 * lost)) * PX_M;
      player.slide = (player.slide || 0) + (want - (player.slide || 0)) * Math.min(1, dt * 3.5);
      player.x += Math.cos(player.heading) * player.slide * dt;
      player.y += Math.sin(player.heading) * player.slide * dt;

      if (lost > 0.25 && Math.abs(player.slide) > PX_M && Math.random() < 0.25) {
        if (fx && fx.spawnSmoke) fx.spawnSmoke(player.x, player.y, player.vx, player.vy, 1);
      }

      if (player.flat) {
        if (player.popKick > 0) player.popKick -= dt;
        player.heading += (player.popKick > 0 ? 0.05 : 0.03) * Math.min(1, ms / 15) * dt;
        const fl = player.flat === 'RF' ? 30 : -30;
        const s = Math.sin(player.heading), k = Math.cos(player.heading);
        if (ms > 6 && Math.random() < 0.3 && fx && fx.spawnSparks) {
          fx.spawnSparks(player.x + s * fl + k * 18, player.y - k * fl + s * 18, 2);
        }
        player.flap = (player.flap || 0) + ms * dt;
        if (player.flap > 6.6) {
          player.flap = 0;
          if (Panda.sfx) Panda.sfx.playFlap();
          this.shake = Math.max(this.shake, 0.22);
        }
      } else if (player.tires <= 0 && ms > 25) {
        const mult = Math.abs(yaw) > 0.12 ? 3 : 1;
        if (Math.random() < WEAR.popPerSec * mult * dt) {
          this.popTire(player, fx);
        }
      }

      if ((player.damage || 0) > 45 && Math.random() < (player.damage / 100) * 0.35) {
        if (fx && fx.spawnSmoke) {
          fx.spawnSmoke(
            player.x + Math.sin(player.heading) * 40,
            player.y - Math.cos(player.heading) * 40,
            player.vx,
            player.vy,
            1
          );
        }
      }
    },

    updatePills(player) {
      const els = this._getEls();
      if (!els.tirePill || !els.dmgPill) return;
      const t = !player ? '' :
        player.flat ? ('FLAT ' + player.flat) :
        player.tires <= 0 ? 'NO GRIP' :
        player.tires < WEAR.worn ? 'TIRES WORN' : '';
      if (els.tirePill.textContent !== t) {
        els.tirePill.textContent = t;
        els.tirePill.style.display = t ? 'inline-block' : 'none';
        els.tirePill.classList.toggle('bad', t !== 'TIRES WORN');
      }
      const d = (player && player.damage >= 1) ? `DAMAGE ${Math.round(player.damage)}%` : '';
      if (els.dmgPill.textContent !== d) {
        els.dmgPill.textContent = d;
        els.dmgPill.style.display = d ? 'inline-block' : 'none';
        els.dmgPill.classList.toggle('bad', !!(player && player.damage > 25));
      }
    },

    /** Updates cooldowns, crew warnings, screen-shake decay, pills & live spotter */
    update(dt, player, cars, pxPerMeter, pitState, racePhase, mapViewMode) {
      if (this.hitCooldown > 0) this.hitCooldown -= dt;
      if (this.crewMsgT > 0) this.crewMsgT -= dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.8);

      if (player) {
        for (const [at, text] of [
          [WEAR.worn, 'TIRES ARE WORN'],
          [15, 'TIRES ALMOST GONE'],
          [0.01, 'NO GRIP — TIRE MAY BLOW'],
        ]) {
          if (player.tires < at && this.warnedTires >= at) this.crewSay(text, 3.5);
        }
        this.warnedTires = player.tires;
      }

      this.updatePills(player);
      this._updateSpotter(dt, player, cars, pxPerMeter, pitState, racePhase, mapViewMode);
    },

    _updateSpotter(dt, player, cars, pxPerMeter, pitState, racePhase, mapViewMode) {
      const els = this._getEls();
      if (!els.spotEl || !els.spotM || !els.spotL || !els.spotR) return;
      if (!player || mapViewMode || pitState !== 'track' || racePhase !== 'racing') {
        els.spotL.classList.remove('on');
        els.spotR.classList.remove('on');
        const showCrew = this.crewMsgT > 0 && !mapViewMode;
        els.spotM.textContent = showCrew ? this.crewMsg : '';
        els.spotM.classList.toggle('crew', showCrew);
        els.spotM.style.opacity = showCrew ? '1' : '0';
        return;
      }

      const PX_M = pxPerMeter || 19.6;
      const s = Math.sin(player.heading), k = Math.cos(player.heading);
      let l = false, r = false;
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        if (c === player) continue;
        const dx = (c.x - player.x) / PX_M;
        const dy = (c.y - player.y) / PX_M;
        if (dx * dx + dy * dy > 90) continue;
        const fwd = dx * s - dy * k;
        const side = dx * k + dy * s;
        if (Math.abs(fwd) < 5.6 && Math.abs(side) < 5.5 && Math.abs(side) > 0.9) {
          if (side < 0) l = true;
          else r = true;
        }
      }

      els.spotL.classList.toggle('on', l);
      els.spotR.classList.toggle('on', r);
      if (l || r) this.spotClearT = 1.1;
      else if (this.spotClearT > 0) this.spotClearT -= dt;

      let msg = l && r ? 'THREE WIDE' : l ? 'CAR INSIDE' : r ? 'CAR OUTSIDE' : this.spotClearT > 0 ? 'CLEAR' : '';
      const isCrew = this.crewMsgT > 0;
      if (isCrew) msg = this.crewMsg;
      els.spotM.textContent = msg;
      els.spotM.classList.toggle('crew', isCrew);
      els.spotM.style.opacity = msg ? '1' : '0';
    },

    /** Called when pit service begins; returns { extraTime, effectiveStrategy } */
    pitServiceStart(player, currentStrategy) {
      let strat = currentStrategy;
      if (player.flat && strat === 'fuel') {
        this.stratBefore = 'fuel';
        strat = '2tires';
      } else {
        this.stratBefore = null;
      }
      const els = this._getEls();
      if (els.pillFix) {
        const needsFix = (player.damage || 0) >= 1;
        els.pillFix.style.display = needsFix ? '' : 'none';
        els.pillFix.className = 'crew-pill active';
      }
      return {
        extraTime: (player.damage || 0) * WEAR.repairPerPct,
        effectiveStrategy: strat,
      };
    },

    /** Mark REPAIR pill done as pit service completes */
    pitServiceProgress(p) {
      const els = this._getEls();
      if (els.pillFix && els.pillFix.style.display !== 'none') {
        els.pillFix.className = p >= 0.90 ? 'crew-pill done' : 'crew-pill active';
      }
    },

    /** Called when pit service finishes; returns restored strategy */
    pitServiceDone(player, currentStrategy) {
      const restored = this.stratBefore || currentStrategy;
      this.stratBefore = null;
      if (player.tires > 0) player.flat = null;
      player.damage = 0;
      player.slide = 0;
      player.flap = 0;
      const els = this._getEls();
      if (els.pillFix) els.pillFix.style.display = 'none';
      this.updatePills(player);
      return restored;
    },

    /** Crumpled nose & side scrapes drawn on top-down damaged car */
    drawDents(ctx, car, liftScale) {
      if (!car || !car.isPlayer) return;
      const d = (car.damage || 0) / 100;
      if (d < 0.08) return;
      const k = liftScale || 1;
      ctx.save();
      ctx.scale(k, k);
      ctx.fillStyle = `rgba(20,22,26,${(0.45 + d * 0.45).toFixed(2)})`;
      const n = 3 + d * 11;
      ctx.beginPath();
      ctx.moveTo(-19, -46);
      for (let i = 0; i <= 6; i++) {
        ctx.lineTo(-19 + i * 6.3, -46 + n * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.3 + 0.6))));
      }
      ctx.lineTo(19, -46);
      ctx.fill();
      ctx.strokeStyle = `rgba(210,214,220,${(0.35 + d * 0.4).toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < 2 + d * 6; i++) {
        const y = -34 + i * 11;
        ctx.moveTo(19.5, y);
        ctx.lineTo(18.2 - (i % 2), y + 7);
      }
      ctx.stroke();
      ctx.restore();
    },
  };

  Panda.DamageSystem = DamageSystem;
})(window);
