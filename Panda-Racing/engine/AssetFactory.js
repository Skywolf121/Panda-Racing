/**
 * engine/AssetFactory.js
 * Standalone External Asset Loader (loads real PNG files from ./assets/)
 * Debounces change notifications so baked tiles refresh cleanly once images arrive.
 */
(function (global) {
  'use strict';

  const Panda = (global.PandaEngine = global.PandaEngine || {});

  const AssetFactory = {
    patterns: {},
    images: {},
    decals: {},
    sprites: {
      pitWagons: [],
      treeCanopies: [],
      palmCrown: null,
      grandstandSeats: null,
    },
    loadedCount: 0,
    totalCount: 0,
    version: 0,
    _listeners: [],
    _ctx: null,
    _notifyTimer: null,

    onChange(cb) {
      if (typeof cb === 'function') this._listeners.push(cb);
    },

    _scheduleNotify() {
      if (this._notifyTimer) clearTimeout(this._notifyTimer);
      const allDone = this.loadedCount >= this.totalCount;
      this._notifyTimer = setTimeout(() => {
        this._notifyTimer = null;
        this.version++;
        for (let i = 0; i < this._listeners.length; i++) {
          try { this._listeners[i](this.version); } catch (_) {}
        }
      }, allDone ? 10 : 140);
    },

    loadPattern(key, src, fallbackColor) {
      if (this.images[key]) return;
      this.patterns[key] = fallbackColor;
      this.totalCount++;
      const img = new Image();
      img.onload = () => {
        try {
          if (this._ctx) this.patterns[key] = this._ctx.createPattern(img, 'repeat') || fallbackColor;
        } catch (_) {
          this.patterns[key] = fallbackColor;
        }
        this.images[key] = img;
        this.loadedCount++;
        this._scheduleNotify();
      };
      img.onerror = () => { this.loadedCount++; };
      img.src = src;
    },

    loadImage(src, onReady) {
      this.totalCount++;
      const img = new Image();
      img.onload = () => {
        onReady(img);
        this.loadedCount++;
        this._scheduleNotify();
      };
      img.onerror = () => { this.loadedCount++; };
      img.src = src;
    },

    loadDecal(key, src) {
      if (!key || !src || this.decals[key] !== undefined) return;
      this.decals[key] = null;
      this.loadImage(src, (im) => { this.decals[key] = im; });
    },

    getDecal(key) {
      return this.decals[key] || null;
    },

    loadAll(ctx) {
      this._ctx = ctx;
      this.loadPattern('asphaltTrack', 'assets/textures/asphalt_track.png', '#34383f');
      this.loadPattern('asphaltPit',   'assets/textures/asphalt_pit.png',   '#3b4047');
      this.loadPattern('grassTurf',    'assets/textures/grass_turf.png',    '#557f3e');
      this.loadPattern('waterLake',    'assets/textures/water_lake.png',    '#1f6f8c');

      this.loadImage('assets/textures/grandstand_seats.png', (im) => { this.sprites.grandstandSeats = im; });
      this.loadImage('assets/props/palm_crown.png',          (im) => { this.sprites.palmCrown = im; });

      for (let i = 0; i < 6; i++) {
        this.loadImage(`assets/props/tree_canopy_${i}.png`, (im) => { this.sprites.treeCanopies[i] = im; });
        this.loadImage(`assets/props/pit_wagon_${i}.png`,   (im) => { this.sprites.pitWagons[i] = im; });
      }
    },
  };

  Panda.AssetFactory = AssetFactory;
})(window);
