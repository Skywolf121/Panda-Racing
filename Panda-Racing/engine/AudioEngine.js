// =========================================================================
    // 2. PROCEDURAL V8 AUDIO ENGINE
    // =========================================================================
    class SoundEngine {
      constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.engineGain = null;
        this.oscMain = null;
        this.oscSub = null;
        this.oscGrowl = null;
        this.engineFilter = null;
        this.tireGain = null;
        this.packGain = null;
        this.noiseBuffer = null;
        this.muted = false; this.volume = 0.8;
        this.ready = false;
        this.lastBumpTime = 0;
      }

      init() {
        if (this.ready) {
          if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
          return;
        }
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AudioCtx();

          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0 : 0.52 * this.volume;
          this.masterGain.connect(this.ctx.destination);

          const sr = this.ctx.sampleRate;
          this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
          const data = this.noiseBuffer.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

          const shaper = this.ctx.createWaveShaper();
          const curve = new Float32Array(256);
          for (let i = 0; i < 256; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = Math.tanh(x * 2.8);
          }
          shaper.curve = curve;

          this.engineFilter = this.ctx.createBiquadFilter();
          this.engineFilter.type = 'lowpass';
          this.engineFilter.frequency.value = 260;
          this.engineFilter.Q.value = 2.2;

          this.engineGain = this.ctx.createGain();
          this.engineGain.gain.value = 0.0001;

          this.oscMain = this.ctx.createOscillator();
          this.oscMain.type = 'sawtooth';
          this.oscMain.frequency.value = 68;

          this.oscSub = this.ctx.createOscillator();
          this.oscSub.type = 'triangle';
          this.oscSub.frequency.value = 34;

          this.oscGrowl = this.ctx.createOscillator();
          this.oscGrowl.type = 'sawtooth';
          this.oscGrowl.frequency.value = 102.5;

          const growlGain = this.ctx.createGain();
          growlGain.gain.value = 0.35;

          this.oscMain.connect(shaper);
          this.oscSub.connect(shaper);
          this.oscGrowl.connect(growlGain);
          growlGain.connect(shaper);

          shaper.connect(this.engineFilter);
          this.engineFilter.connect(this.engineGain);
          this.engineGain.connect(this.masterGain);

          this.oscMain.start();
          this.oscSub.start();
          this.oscGrowl.start();

          const tireSrc = this.ctx.createBufferSource();
          tireSrc.buffer = this.noiseBuffer;
          tireSrc.loop = true;
          const tireFilter = this.ctx.createBiquadFilter();
          tireFilter.type = 'bandpass';
          tireFilter.frequency.value = 1450;
          tireFilter.Q.value = 3.5;
          this.tireGain = this.ctx.createGain();
          this.tireGain.gain.value = 0.0001;
          tireSrc.connect(tireFilter);
          tireFilter.connect(this.tireGain);
          this.tireGain.connect(this.masterGain);
          tireSrc.start();

          const packSrc = this.ctx.createBufferSource();
          packSrc.buffer = this.noiseBuffer;
          packSrc.loop = true;
          const packFilter = this.ctx.createBiquadFilter();
          packFilter.type = 'lowpass';
          packFilter.frequency.value = 135;
          this.packGain = this.ctx.createGain();
          this.packGain.gain.value = 0.0001;
          packSrc.connect(packFilter);
          packFilter.connect(this.packGain);
          this.packGain.connect(this.masterGain);
          packSrc.start();

          this.ready = true;
        } catch (_) {}
      }

      setVolume(v) { this.volume = v; this.setMuted(!!this.muted); }

      setMuted(m) {
        this.muted = m;
        if (this.masterGain && this.ctx) {
          this.masterGain.gain.setTargetAtTime(m ? 0 : 0.52 * this.volume, this.ctx.currentTime, 0.04);
        }
      }

      update(active, speedNorm, overGrip, packProximity, pitState, racePhase) {
        if (!this.ready || !this.ctx) return;
        const t = this.ctx.currentTime;
        if (!active) {
          this.engineGain.gain.setTargetAtTime(0.0001, t, 0.08);
          this.tireGain.gain.setTargetAtTime(0.0001, t, 0.08);
          this.packGain.gain.setTargetAtTime(0.0001, t, 0.08);
          return;
        }

        let rpmFreq = 42 + speedNorm * 120;
        if (racePhase === 'standing_hold') {
          rpmFreq = 54 + Math.sin(t * 18) * 4.5;
        } else if (racePhase === 'rolling_pace') {
          rpmFreq = 70 + Math.sin(t * 28) * 2.0;
        } else if (pitState === 'servicing') {
          rpmFreq = 38 + Math.sin(t * 24) * 1.5;
        } else if (pitState === 'pitlane' || pitState === 'entering_stall' || pitState === 'exiting_stall') {
          rpmFreq = 58 + speedNorm * 40 + Math.sin(t * 42) * 3.0;
        }

        this.oscMain.frequency.setTargetAtTime(rpmFreq, t, 0.04);
        this.oscSub.frequency.setTargetAtTime(rpmFreq * 0.5, t, 0.04);
        this.oscGrowl.frequency.setTargetAtTime(rpmFreq * 1.505, t, 0.04);

        const cutoff = pitState === 'servicing' ? 180 : 230 + speedNorm * 760;
        this.engineFilter.frequency.setTargetAtTime(cutoff, t, 0.05);
        this.engineGain.gain.setTargetAtTime(pitState === 'servicing' ? 0.14 : 0.22 + speedNorm * 0.12, t, 0.06);

        const scrubVol = (pitState === 'track' && racePhase === 'racing')
          ? Math.min(0.24, Math.max(0, overGrip) * 0.55)
          : 0.0001;
        this.tireGain.gain.setTargetAtTime(scrubVol, t, 0.05);

        this.packGain.gain.setTargetAtTime(Math.min(0.36, packProximity * 0.36), t, 0.08);
      }

      playBeep(isGreen = false) {
        if (!this.ready || this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isGreen ? 980 : 490, now);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (isGreen ? 0.38 : 0.16));
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + (isGreen ? 0.4 : 0.18));
      }

      playBump(intensity = 0.6, isCleanBumpDraft = false) {
        if (!this.ready || this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        if (now - this.lastBumpTime < (isCleanBumpDraft ? 0.26 : 0.13)) return;
        this.lastBumpTime = now;

        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        if (isCleanBumpDraft) {
          osc.frequency.setValueAtTime(88, now);
          osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
          g.gain.setValueAtTime(0.26, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        } else {
          osc.frequency.setValueAtTime(115 + intensity * 40, now);
          osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
          g.gain.setValueAtTime(Math.min(0.45, 0.16 + intensity * 0.25), now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        }
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.16);

        if (!isCleanBumpDraft) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filt = this.ctx.createBiquadFilter();
          filt.type = 'bandpass';
          filt.frequency.value = 850;
          const ng = this.ctx.createGain();
          ng.gain.setValueAtTime(Math.min(0.28, 0.08 + intensity * 0.16), now);
          ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          src.connect(filt);
          filt.connect(ng);
          ng.connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.12);
        }
      }

      /** Filtered noise burst with a low thud under it */
      burst(freq, vol, len, thud) {
        if (!this.ready || this.muted || !this.ctx) return;
        const now = this.ctx.currentTime, src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
        src.buffer = this.noiseBuffer; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, now); f.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.15), now + len);
        g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + len);
        src.connect(f); f.connect(g); g.connect(this.masterGain); src.start(now); src.stop(now + len);
        const o = this.ctx.createOscillator(), og = this.ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(thud, now); o.frequency.exponentialRampToValueAtTime(28, now + len * 0.7);
        og.gain.setValueAtTime(vol, now); og.gain.exponentialRampToValueAtTime(0.001, now + len * 0.8); o.connect(og); og.connect(this.masterGain); o.start(now); o.stop(now + len);
      }
      playPop() { this.burst(6000, 0.8, 0.35, 160); }
      playCrash(k) { this.burst(2600 + k * 2500, 0.45 + k * 0.45, 0.35 + k * 0.45, 110); }
      playFlap() { this.burst(420, 0.22, 0.09, 70); }

      playWheelGun() {
        if (!this.ready || this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1280, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(380, now + 0.23);
        gain.gain.setValueAtTime(0.17, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    }

    const sfx = new SoundEngine();

    