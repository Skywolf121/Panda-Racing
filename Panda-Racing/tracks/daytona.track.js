/**
 * tracks/daytona.track.js
 * Pure Declarative Track Configuration — Daytona International Speedway (True Scale)
 *
 * Pairs with `tracks/daytona.scene.js` (measured lidar/OSM vector geometry).
 * Oval layout is active for Modern Stock Cars, while the full 3.56-mi Rolex 24
 * infield road course & Bus-Stop chicane are visually built in (and its spline
 * is pre-wired in TrackRuntime) ready for future GT3 / Endurance classes.
 */
(function (global) {
  'use strict';

  const defs = (global.TRACK_DEFINITIONS = global.TRACK_DEFINITIONS || {});

  defs.daytona = {
    meta: {
      id: 'daytona',
      sceneId: 'daytona',
      name: 'Daytona International Speedway',
      shortName: 'Daytona',
      subtitle: '2.50 mi • True-Scale Oval + Rolex 24 Infield',
      status: 'active',
      defaultLayout: 'oval',
      pxPerMeter: 19.6,
      topSpeedMph: 202,
      topSpeedMps: 90.3,
      infieldColor: '#557f3e',
      miniMapScale: 0.00372,
      mapFitMeters: { w: 1720, h: 1000, centerX: 0, centerY: 70 },
    },

    palette: {
      grass: '#557f3e',
      grass2: '#5a8642',
      light: '#777c82',
      dark: '#585d64',
      run: '#4f545b',
      track: '#3b3f46',
      hwy: '#4a4e55',
      edge: '#46642f',
    },

    // Measured 44-stall pit road (metres)
    pitRoad: {
      x0: -201,
      x1: 262,
      boxX0: -144,
      boxX1: 256,
      wallY: 405.4,
      boxY0: 406,
      boxY1: 411.5,
      laneY: 421.7,
      edgeY: 424.9,
      stallY: 408.8,
      stalls: 44,
      speedLimitMph: 55,
      entrySlowX0: -420,
      entrySlowMinY: 280,
      heading: Math.PI / 2,
      rot: 0,
      sideSign: -1,
      timing: [-201, -156, -110, -64.5, -19, 27, 72.5, 118, 164, 209.5, 255, 260, 283],
    },

    // Gaps in double yellow line at backstretch Bus Stop crossovers (metres)
    yellowLineGaps: [
      { maxY: -300, x0: -135, x1: -78 },
      { maxY: -300, x0: -385, x1: -322 },
    ],

    // External PNG decals placed in metre-space
    decals: [
      {
        key: 'daytonaEmblem',
        src: 'assets/decals/daytona_emblem.png',
        x: 21.8,
        y: 451.35,
        w: 92,
        h: 34.7,
        alpha: 0.96,
      },
    ],

    // 2.5D overhead gantries rendered above the cars
    gantries: [
      {
        splineIdx: 0,
        zHeight: 82,
        label: 'DAYTONA • START/FINISH',
        accent: '#38bdf8',
      },
    ],

    // Rotated landmark labels shown in full-complex MAP view (metres)
    mapLabels: [
      ['TURN 1', 640, 325],
      ['TURN 2', 700, -330],
      ['TURN 3', -690, -330],
      ['TURN 4', -640, 345],
      ['LAKE LLOYD', 0, -140],
      ['PIT ROAD', 30, 388],
      ['START / FINISH', 22, 520],
      ['BACKSTRETCH', 180, -335],
      ['BUS STOP', -190, -235],
      ['INTL HORSESHOE', 40, 152],
      ['WEST HORSESHOE', 590, -5],
      ['GARAGES', 60, 275],
    ],
  };
})(window);
