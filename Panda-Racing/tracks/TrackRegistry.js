/**
 * tracks/TrackRegistry.js
 * Central Track Registry (v0.2.0 — True-Scale Track Framework v2)
 *
 * Adding any future track requires ZERO edits to engine/ files:
 *   1. Drop `tracks/<id>.scene.js` + `tracks/<id>.track.js`
 *   2. Add both <script> tags to index.html
 *   3. Register `<id>` below with status: 'active'
 */
(function (global) {
  'use strict';

  const Panda = (global.PandaEngine = global.PandaEngine || {});

  Panda.TrackRegistry = {
    order: ['daytona', 'talladega', 'pocono'],
    tracks: {
      daytona: {
        id: 'daytona',
        name: 'Daytona International Speedway',
        shortName: 'Daytona',
        subtitle: '2.50 mi • True-Scale Oval',
        status: 'active',
        getDefinition() { return (global.TRACK_DEFINITIONS && global.TRACK_DEFINITIONS.daytona) || null; },
        getScene() { return (global.TRACK_SCENES && global.TRACK_SCENES.daytona) || null; },
      },
      talladega: {
        id: 'talladega',
        name: 'Talladega Superspeedway',
        shortName: 'Talladega',
        subtitle: 'COMING NEXT',
        status: 'maintenance',
        getDefinition() { return null; },
        getScene() { return null; },
      },
      pocono: {
        id: 'pocono',
        name: 'Pocono Raceway',
        shortName: 'Pocono',
        subtitle: 'COMING NEXT',
        status: 'maintenance',
        getDefinition() { return null; },
        getScene() { return null; },
      },
    },

    getActive(id) {
      const entry = this.tracks[id];
      if (!entry || entry.status !== 'active') return this.tracks.daytona;
      return entry;
    },
  };
})(window);
