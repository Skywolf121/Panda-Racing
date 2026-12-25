/**
 * engine/SeriesConfig.js
 * Data-Driven Oval Series & Era Physics Specifications
 *
 * - Modern (2026 Next Gen): single-lug wheels, strong aero pack, crisp turn-in
 * - 2010s (Gen 5 COT): mostly mechanical grip, heavier chassis, faster on ovals (~213 mph),
 *   5-lug wheels increasing pit stop times slightly, very durable in wall/car contact
 */
// 2012 car numbers and makes, best first. No. 26 is left out because the player drives it
const GRID_2012 = [
  ['2', 'dodge', 1.0160], ['15', 'toyota', 1.0154], ['48', 'chevy', 1.0148], ['5', 'chevy', 1.0142],
  ['16', 'ford', 1.0136], ['11', 'toyota', 1.0130], ['17', 'ford', 1.0124], ['29', 'chevy', 1.0118],
  ['14', 'chevy', 1.0112], ['24', 'chevy', 1.0106], ['56', 'toyota', 1.0099], ['88', 'chevy', 1.0093],
  ['18', 'toyota', 1.0087], ['39', 'chevy', 1.0081], ['99', 'ford', 1.0075], ['27', 'chevy', 1.0069],
  ['20', 'toyota', 1.0063], ['9', 'ford', 1.0057], ['31', 'chevy', 1.0051], ['43', 'ford', 1.0045],
  ['1', 'chevy', 1.0039], ['42', 'chevy', 1.0033], ['47', 'toyota', 1.0027], ['22', 'dodge', 1.0021],
  ['55', 'toyota', 1.0015], ['78', 'chevy', 1.0009], ['13', 'ford', 1.0003], ['38', 'ford', 0.9997],
  ['34', 'ford', 0.9991], ['83', 'toyota', 0.9984], ['93', 'toyota', 0.9978], ['51', 'chevy', 0.9972],
  ['10', 'chevy', 0.9966], ['36', 'chevy', 0.9960], ['32', 'ford', 0.9954], ['33', 'chevy', 0.9948],
  ['87', 'toyota', 0.9942], ['30', 'toyota', 0.9936], ['98', 'ford', 0.9930],
].map(([number, make, skill]) => ({ number, make, skill }));

const SERIES_CONFIG = {
  modern: {
    id: 'modern',
    label: 'OVAL • MODERN (2026 NEXT GEN)',
    shortName: 'Modern',
    specLine: '670 HP V8 • Single-Lug Wheels • High Aero Pack',
    topSpeedMult: 1.00,
    mechGripMult: 1.00,
    aeroDraftMult: 1.00,
    weightTurnMult: 1.00,
    accelMult: 1.00,
    brakeG: 26,
    lugCount: 1,
    pitTimes: { '4tires': 4.8, '2tires': 2.9, 'fuel': 2.0 },
    durability: { wallHitMult: 1.00, carHitMult: 1.00, damageScale: 1.00, speedLossMult: 1.00 },
    models: {
      chevy:  'Chevy Camaro ZL1',
      ford:   'Ford Mustang Dark Horse',
      toyota: 'Toyota Camry XSE',
      dodge:  'Dodge Charger Concept',
    },
  },
  gen5: {
    id: 'gen5',
    label: 'OVAL • 2010s (GEN 5 COT)',
    shortName: '2010s Gen 5',
    specLine: '850 HP V8 • Heavy Mechanical Grip • 5-Lug • Very Durable',
    carPrefix: 'gen5_',      // CAR_ART entries, see Gen5Cars.js
    carLengthM: 5.23,
    grid: GRID_2012,
    topSpeedMult: 1.055,
    mechGripMult: 1.14,
    aeroDraftMult: 0.82,
    weightTurnMult: 0.90,
    accelMult: 1.08,
    brakeG: 23,
    lugCount: 5,
    pitTimes: { '4tires': 6.3, '2tires': 3.9, 'fuel': 2.2 },
    durability: {
      wallHitMult: 1.38,
      carHitMult: 1.35,
      damageScale: 0.58,
      speedLossMult: 0.68,
    },
    models: {
      chevy:  'Chevy Impala (Gen 5)',
      ford:   'Ford Fusion (Gen 5)',
      toyota: 'Toyota Camry (Gen 5)',
      dodge:  'Dodge Charger (Gen 5)',
    },
  },
};

// Mazda MX-5 Cup: a light, low-power spec car on slicks. Everyone drives the same car, so it is all about the line
SERIES_CONFIG.mx5 = {
  id: 'mx5',
  label: 'ROAD • MAZDA MX-5 CUP',
  shortName: 'MX-5 Cup',
  specLine: '181 HP 2.0L • 6-Speed Sequential • Slicks • Rear-Wheel Drive',
  discipline: 'ROAD',
  oneModel: 'mx5',         // every button is the same car, in another paint scheme
  carLengthM: 3.915,
  carWidthM: 1.735,
  topSpeedMult: 0.66,      // 133 mph on the speedometer scale
  mechGripMult: 1, aeroDraftMult: 0.8, weightTurnMult: 1, accelMult: 1, brakeG: 14,
  lugCount: 5,
  pitTimes: { '4tires': 13.5, '2tires': 8.5, 'fuel': 4.5 },   // no big over-the-wall crew here
  durability: { wallHitMult: 1, carHitMult: 1, damageScale: 1, speedLossMult: 1 },   // road damage has its own rules in RoadRacing.js
  road: {},                // switches on RoadRacing.js; put numbers here to change ROAD for this car only
  gears: [0, 38, 55, 74, 94, 115, 400], redline: 7500,
  models: { chevy: 'Mazda MX-5 Cup', ford: 'Mazda MX-5 Cup', toyota: 'Mazda MX-5 Cup', dodge: 'Mazda MX-5 Cup' },
};

let selectedSeries = 'modern';
function getActiveSeries() { return SERIES_CONFIG[selectedSeries] || SERIES_CONFIG.modern; }
