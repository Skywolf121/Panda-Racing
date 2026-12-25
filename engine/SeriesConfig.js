/**
 * engine/SeriesConfig.js
 * Data-Driven Catalog for Disciplines, Tracks, and Motorsport Series (v0.7.0)
 *
 * Adding a new discipline, series, or track is pure data here — MenuUI.js renders
 * all cards, buttons, layouts, and Time Trial options automatically.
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

// ---- Modular Discipline Registry ----
const DISCIPLINES = [
  {
    id: 'oval',
    name: 'Oval',
    status: 'active',
    lead: 'Choose an Oval racing era. High-banked drafting, strategy, and live pit stops.',
    desc: 'High-banked superspeedways across 4 eras: Modern, Gen 5, Late 90s Gen 4 & Classic 70s',
    upcoming: [],
  },
  {
    id: 'road',
    name: 'Road',
    status: 'active',
    lead: 'Choose a road racing class. Brake before the corner, hit the apex and manage front/rear tires.',
    desc: 'MX-5 Cup, Porsche Cup, GT4 & Touring Car sprints with real front/rear tire physics',
    upcoming: [
      { name: 'GT3', desc: 'High-downforce GT3 endurance & sprint cars' },
    ],
  },
  {
    id: 'openwheel',
    name: 'Open Wheel',
    status: 'soon',
    desc: 'High-downforce formula & Indy-style circuits',
  },
  {
    id: 'endurance',
    name: 'Endurance',
    status: 'soon',
    desc: 'Multi-class prototypes & day-to-night stints',
  },
  {
    id: 'rally',
    name: 'Rally',
    status: 'soon',
    desc: 'Point-to-point gravel, tarmac & snow stages',
  },
];

// ---- Modular Track Catalog (drives Track + Layout buttons in both Race Setup & Time Trial) ----
const TRACK_CATALOG = [
  {
    id: 'daytona',
    name: 'Daytona',
    fullName: 'Daytona International Speedway',
    subtitle: 'True to measured layout',
    status: 'active',
    layouts: {
      oval: { name: 'Tri-Oval', desc: '2.50 mi • 31° banking' },
      road: { name: 'Road Course', desc: '3.56 mi • infield + bus stop' },
    },
  },
  {
    id: 'pocono',
    name: 'Pocono',
    fullName: 'Pocono Raceway',
    subtitle: 'True to measured layout',
    status: 'active',
    layouts: {
      oval: { name: 'Tricky Triangle', desc: '2.50 mi • 3 turns: 14°, 8°, 6°' },
      road: { name: 'Road Course', desc: '2.50 mi • Turns 1 + 2, then infield' },
    },
  },
  {
    id: 'talladega',
    name: 'Talladega',
    fullName: 'Talladega Superspeedway',
    subtitle: 'UNDER MAINTENANCE',
    status: 'maintenance',
    layouts: {
      oval: { name: 'Superspeedway', desc: '2.66 mi • 33° banking' },
    },
  },
];

// Helper to build road paint liveries cleanly
const roadLv = (primary, secondary, accent, pattern, sponsor, o = {}) => ({
  primary, secondary, accent, pattern, sponsor, numColor: '#ffffff', roofBg: primary, ...o,
});

// ---- Series Registry ----
const SERIES_CONFIG = {
  modern: {
    id: 'modern',
    discipline: 'oval',
    name: 'Modern',
    cardDesc: '2026 Next Gen Stock Cars • Full 36-Car Grid',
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
    discipline: 'oval',
    name: '2010s (Gen 5)',
    cardDesc: 'Heavy mechanical grip, faster on ovals, 5-lug pit stops & high durability',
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


// Late 90s (Gen 4) grid: classic 1998-99 numbers & makes (No. 26 reserved for player)
const GRID_1998 = [
  ['24', 'chevy', 1.0160], ['6', 'ford', 1.0154], ['88', 'ford', 1.0148], ['3', 'chevy', 1.0142],
  ['18', 'toyota', 1.0136], ['2', 'ford', 1.0130], ['5', 'chevy', 1.0124], ['20', 'toyota', 1.0118],
  ['99', 'ford', 1.0112], ['12', 'ford', 1.0106], ['21', 'ford', 1.0099], ['43', 'toyota', 1.0093],
  ['28', 'ford', 1.0087], ['31', 'chevy', 1.0081], ['44', 'toyota', 1.0075], ['4', 'chevy', 1.0069],
  ['33', 'chevy', 1.0063], ['10', 'ford', 1.0057], ['22', 'toyota', 1.0051], ['94', 'ford', 1.0045],
  ['1', 'chevy', 1.0039], ['16', 'ford', 1.0033], ['36', 'toyota', 1.0027], ['40', 'chevy', 1.0021],
  ['42', 'chevy', 1.0015], ['7', 'chevy', 1.0009], ['23', 'ford', 1.0003], ['9', 'ford', 0.9997],
  ['11', 'ford', 0.9991], ['25', 'chevy', 0.9984], ['30', 'toyota', 0.9978], ['41', 'chevy', 0.9972],
  ['50', 'chevy', 0.9966], ['75', 'ford', 0.9960], ['77', 'ford', 0.9954], ['90', 'ford', 0.9948],
  ['91', 'chevy', 0.9942], ['97', 'ford', 0.9936], ['98', 'ford', 0.9930],
].map(([number, make, skill]) => ({ number, make, skill }));

// Classic 70s (Gen 2) grid: iconic 1970s muscle-car numbers & makes (No. 26 reserved for player)
const GRID_1975 = [
  ['43', 'dodge', 1.0160], ['21', 'toyota', 1.0154], ['11', 'chevy', 1.0148], ['12', 'dodge', 1.0142],
  ['71', 'dodge', 1.0136], ['2', 'chevy', 1.0130], ['15', 'ford', 1.0124], ['88', 'chevy', 1.0118],
  ['72', 'chevy', 1.0112], ['90', 'ford', 1.0106], ['17', 'chevy', 1.0099], ['28', 'ford', 1.0093],
  ['54', 'chevy', 1.0087], ['14', 'chevy', 1.0081], ['48', 'chevy', 1.0075], ['96', 'ford', 1.0069],
  ['30', 'chevy', 1.0063], ['24', 'chevy', 1.0057], ['70', 'chevy', 1.0051], ['05', 'chevy', 1.0045],
  ['67', 'chevy', 1.0039], ['79', 'dodge', 1.0033], ['8', 'chevy', 1.0027], ['40', 'chevy', 1.0021],
  ['47', 'chevy', 1.0015], ['52', 'chevy', 1.0009], ['64', 'dodge', 1.0003], ['3', 'chevy', 0.9997],
  ['25', 'chevy', 0.9991], ['19', 'chevy', 0.9984], ['98', 'chevy', 0.9978], ['4', 'dodge', 0.9972],
  ['7', 'ford', 0.9966], ['33', 'chevy', 0.9960], ['45', 'dodge', 0.9954], ['60', 'dodge', 0.9948],
  ['83', 'chevy', 0.9942], ['92', 'ford', 0.9936], ['99', 'ford', 0.9930],
].map(([number, make, skill]) => ({ number, make, skill }));

// Late 90s (Gen 4): golden-era unrestricted V8s, sleek low-drag bodies, fast on ovals, 5-lug pits
SERIES_CONFIG.gen4 = {
  id: 'gen4',
  discipline: 'oval',
  name: 'Late 90s (Gen 4)',
  cardDesc: 'Golden-era unrestricted V8s. Sleek low-drag bodies, fast on ovals & 5-lug pits',
  label: 'OVAL • LATE 90s (GEN 4)',
  shortName: 'Late 90s Gen 4',
  specLine: '820 HP Unrestricted V8 • Low-Drag Aero • 5-Lug • Durable Tube Chassis',
  carPrefix: 'gen4_',      // CAR_ART entries, 3D bodies and dash, see Gen4Cars.js
  carLengthM: 5.18,
  grid: GRID_1998,
  topSpeedMult: 1.07,      // ~216 mph on superspeedways
  mechGripMult: 1.05,
  aeroDraftMult: 0.90,
  weightTurnMult: 0.96,
  accelMult: 1.06,
  brakeG: 24,
  lugCount: 5,
  pitTimes: { '4tires': 6.6, '2tires': 4.1, 'fuel': 2.3 },
  durability: {
    wallHitMult: 1.25,
    carHitMult: 1.22,
    damageScale: 0.72,
    speedLossMult: 0.78,
  },
  buttons: {
    chevy:  ['Chevy', 'Monte Carlo'],
    ford:   ['Ford', 'Taurus'],
    toyota: ['Pontiac', 'Grand Prix'],
    dodge:  ['Ford', 'Thunderbird'],
  },
  models: {
    chevy:  'Chevy Monte Carlo (Gen 4)',
    ford:   'Ford Taurus (Gen 4)',
    toyota: 'Pontiac Grand Prix (Gen 4)',
    dodge:  'Ford Thunderbird (Gen 4)',
  },
};

// Classic 70s (Gen 2): heavy steel muscle cars, bias-ply tires, big-block torque & tank durability
SERIES_CONFIG.classic70s = {
  id: 'classic70s',
  discipline: 'oval',
  name: 'Classic 70s',
  cardDesc: 'Heavy steel muscle cars & bias-ply tires. Loose handling, slower pits & tank tough',
  label: 'OVAL • CLASSIC 70s (GEN 2)',
  shortName: 'Classic 70s',
  specLine: '600+ HP Big-Block V8 • Heavy Steel Body • Bias-Ply Tires • 5-Lug',
  carPrefix: 'c70_',       // CAR_ART entries, 3D bodies, interior and dash, see Classic70sCars.js
  carLengthM: 5.36,
  grid: GRID_1975,
  topSpeedMult: 0.98,      // ~198 mph
  mechGripMult: 0.88,      // bias-ply tires: looser in turns, demands smooth wheel work
  aeroDraftMult: 0.76,     // boxy 70s aero, less slingshot tow
  weightTurnMult: 0.82,    // heavy steel inertia
  accelMult: 0.96,
  brakeG: 19,              // 1970s brakes take longer to slow down
  lugCount: 5,
  pitTimes: { '4tires': 7.8, '2tires': 4.9, 'fuel': 2.8 }, // classic 70s pit crew pace
  durability: {
    wallHitMult: 1.48,
    carHitMult: 1.45,
    damageScale: 0.50,
    speedLossMult: 0.65,
  },
  buttons: {
    chevy:  ['Chevy', 'Chevelle'],
    ford:   ['Ford', 'Torino'],
    toyota: ['Mercury', 'Montego'],
    dodge:  ['Dodge', 'Charger'],
  },
  models: {
    chevy:  'Chevy Chevelle Laguna (70s)',
    ford:   'Ford Gran Torino (70s)',
    toyota: 'Mercury Montego (70s)',
    dodge:  'Dodge Charger (70s)',
  },
};

// Mazda MX-5 Cup: light, low-power spec roadster on slicks (body & cockpit in engine/MX5Cup.js)
SERIES_CONFIG.mx5 = {
  id: 'mx5',
  discipline: 'road',
  name: 'Mazda MX-5 Cup',
  cardDesc: '181 HP, rear-wheel drive, open cockpit. Identical cars, so the driver decides',
  label: 'ROAD • MAZDA MX-5 CUP',
  shortName: 'MX-5 Cup',
  specLine: '181 HP 2.0L • 6-Speed Sequential • Slicks • Rear-Wheel Drive',
  oneModel: 'mx5',
  carLengthM: 3.915,
  carWidthM: 1.735,
  topSpeedMult: 0.66,
  mechGripMult: 1, aeroDraftMult: 0.8, weightTurnMult: 1, accelMult: 1, brakeG: 14,
  lugCount: 5,
  pitTimes: { '4tires': 13.5, '2tires': 8.5, 'fuel': 4.5 },
  durability: { wallHitMult: 1, carHitMult: 1, damageScale: 1, speedLossMult: 1 },
  road: {},
  gears: [0, 38, 55, 74, 94, 115, 400], topGearMph: 136, redline: 7500,
  models: { chevy: 'Mazda MX-5 Cup', ford: 'Mazda MX-5 Cup', toyota: 'Mazda MX-5 Cup', dodge: 'Mazda MX-5 Cup' },
};

// Porsche 911 GT3 Cup (992): 510 HP rear-engine spec monster, high grip, lively rear under trail-braking
SERIES_CONFIG.porsche_cup = {
  id: 'porsche_cup',
  discipline: 'road',
  name: 'Porsche Cup',
  cardDesc: '510 HP 4.0L Flat-6, rear-engine traction & razor-sharp braking. One-make sprint',
  label: 'ROAD • PORSCHE 911 GT3 CUP',
  shortName: 'Porsche Cup',
  specLine: '510 HP 4.0L Flat-6 • 6-Speed Sequential • Rear-Engine • Center-Lock',
  carTitle: 'Paint Scheme',
  carLengthM: 4.585,
  carWidthM: 1.902,
  topSpeedMult: 0.88,       // ~178 mph
  mechGripMult: 1.08, aeroDraftMult: 0.88, weightTurnMult: 1.04, accelMult: 1.15, brakeG: 20,
  lugCount: 1,
  pitTimes: { '4tires': 9.5, '2tires': 6.0, 'fuel': 4.0 },
  durability: { wallHitMult: 0.92, carHitMult: 0.95, damageScale: 1.15, speedLossMult: 1.05 },
  road: {
    mass: 1260, inertia: 1880, a: 1.48, b: 0.98, cg: 0.43,   // rear-engine weight bias (40/60)
    power: 350000, drag: 0.56, roll: 210, engineBrake: 1450,
    mu: 1.72, muFront: 0.975, tireB: 17.5, tireC: 1.48,
    brakeBias: 0.74, brakeMax: 0.94,
    wearRoll: 0.017, wearSlide: 0.044, fuel: 0.095,
    vCap: 86,
  },
  gears: [0, 52, 76, 102, 128, 154, 400], topGearMph: 182, redline: 8750,
  buttons: {
    chevy:  ['Motorsport', 'White'],
    ford:   ['Guards', 'Red'],
    toyota: ['Racing', 'Yellow'],
    dodge:  ['Shark', 'Blue'],
  },
  playerLiveries: {
    chevy:  roadLv('#f8fafc', '#dc2626', '#111827', 'stripes', 'PANDA', { numColor: '#111827', roofBg: '#f8fafc' }),
    ford:   roadLv('#dc2626', '#18181b', '#f8fafc', 'wedge',   'PANDA'),
    toyota: roadLv('#eab308', '#18181b', '#ef4444', 'stripes', 'PANDA', { numColor: '#111827', roofBg: '#eab308' }),
    dodge:  roadLv('#0284c7', '#f8fafc', '#facc15', 'wedge',   'PANDA'),
  },
  liveries: [
    roadLv('#f8fafc', '#18181b', '#dc2626', 'stripes', 'CUP'),
    roadLv('#dc2626', '#f8fafc', '#18181b', 'wedge',   'MOBIL'),
    roadLv('#eab308', '#18181b', '#f8fafc', 'stripes', 'WEISS'),
    roadLv('#0284c7', '#f8fafc', '#f97316', 'wedge',   'GULF'),
    roadLv('#16a34a', '#f8fafc', '#facc15', 'stripes', 'MANT'),
    roadLv('#18181b', '#facc15', '#f8fafc', 'wedge',   'GT3'),
    roadLv('#f97316', '#18181b', '#f8fafc', 'stripes', 'JAGER'),
    roadLv('#7c3aed', '#f8fafc', '#22d3ee', 'wedge',   'APEX'),
    roadLv('#e2e8f0', '#0284c7', '#dc2626', 'stripes', 'MART'),
    roadLv('#be123c', '#18181b', '#facc15', 'wedge',   'STUTT'),
  ],
  grid: ['99', '11', '3', '24', '7', '88', '17', '42', '5', '64', '21', '33', '8', '55', '12', '77', '19', '44', '6', '91', '14', '38', '2', '67', '28', '50', '16', '73', '4', '82'].map((number, i) => ({ number, make: 'chevy', skill: 1.015 - i * 0.0008 })),
  models: {
    chevy:  'Porsche 911 GT3 Cup (992)',
    ford:   'Porsche 911 GT3 Cup (992)',
    toyota: 'Porsche 911 GT3 Cup (992)',
    dodge:  'Porsche 911 GT3 Cup (992)',
  },
};

// GT4 Class (2025/2026 SRO & IMSA Global Grid — featuring the new 992.2 Porsche 911 GT4 R)
SERIES_CONFIG.gt4 = {
  id: 'gt4',
  discipline: 'road',
  name: 'GT4',
  cardDesc: 'Full 2025/2026 global GT4 grid (10 makes) including the new Porsche 911 GT4 R',
  label: 'ROAD • GT4 CHAMPIONSHIP (2025/2026)',
  shortName: 'GT4',
  specLine: '430–470 HP BoP • 6-Speed Sequential • 10 Homologated GT4 Makes',
  carTitle: 'GT4 Car (2025 / 2026 Grid)',
  carPrefix: 'gt4_',       // Hook for Claude's future engine/GT4Cars.js (falls back to CAR_ART cleanly)
  carLengthM: 4.62,
  carWidthM: 1.92,
  topSpeedMult: 0.84,      // ~170 mph
  mechGripMult: 1.05, aeroDraftMult: 0.86, weightTurnMult: 0.99, accelMult: 1.06, brakeG: 18,
  lugCount: 5,
  pitTimes: { '4tires': 12.0, '2tires': 7.5, 'fuel': 4.2 },
  durability: { wallHitMult: 1.08, carHitMult: 1.10, damageScale: 0.92, speedLossMult: 0.95 },
  road: {
    mass: 1380, inertia: 2120, a: 1.24, b: 1.28, cg: 0.46,
    power: 312000, drag: 0.54, roll: 220, engineBrake: 1260,
    mu: 1.66, muFront: 0.985, tireB: 16.8, tireC: 1.45,
    brakeBias: 0.78, brakeMax: 0.92,
    wearRoll: 0.015, wearSlide: 0.038, fuel: 0.082,
    vCap: 82,
  },
  // Per-car chassis balance (front-engine vs mid-engine vs rear-engine 911 GT4 R!)
  carPhysics: {
    aston:   { mass: 1410, a: 1.22, b: 1.32, power: 318000, mu: 1.65 },
    audi:    { mass: 1390, a: 1.36, b: 1.16, power: 315000, mu: 1.67 }, // mid-engine V10
    bmw:     { mass: 1430, a: 1.20, b: 1.35, power: 320000, mu: 1.66 }, // G82 EVO turbo I6
    ford:    { mass: 1445, a: 1.18, b: 1.38, power: 322000, mu: 1.64 }, // S650 Coyote V8
    mclaren: { mass: 1310, a: 1.38, b: 1.14, power: 306000, mu: 1.69 }, // light mid-engine V6
    merc:    { mass: 1425, a: 1.22, b: 1.34, power: 318000, mu: 1.66 }, // front-mid V8
    porsche: { mass: 1320, a: 1.46, b: 1.00, power: 316000, mu: 1.69, brakeBias: 0.75 }, // 911 GT4 R (40/60 rear-engine!)
    toyota:  { mass: 1355, a: 1.21, b: 1.26, power: 310000, mu: 1.67 }, // GR Supra EVO2
    alpine:  { mass: 1120, a: 1.34, b: 1.08, power: 268000, mu: 1.70 }, // featherweight mid-engine A110 GT4+
    nissan:  { mass: 1395, a: 1.21, b: 1.30, power: 314000, mu: 1.65 }, // Z NISMO GT4 twin-turbo V6
  },
  gears: [0, 46, 68, 92, 118, 144, 400], topGearMph: 172, redline: 7800,
  carsList: ['aston', 'audi', 'bmw', 'ford', 'mclaren', 'merc', 'porsche', 'toyota', 'alpine', 'nissan'],
  buttons: {
    aston:   ['Aston Martin', 'Vantage EVO'],
    audi:    ['Audi', 'R8 LMS GT4'],
    bmw:     ['BMW', 'M4 GT4 EVO'],
    ford:    ['Ford', 'Mustang GT4'],
    mclaren: ['McLaren', 'Artura GT4'],
    merc:    ['Mercedes-AMG', 'GT4'],
    porsche: ['Porsche', '911 GT4 R'],
    toyota:  ['Toyota', 'Supra EVO2'],
    alpine:  ['Alpine', 'A110 GT4+'],
    nissan:  ['Nissan', 'Z NISMO GT4'],
  },
  playerLiveries: {
    aston:   roadLv('#0f5132', '#d9f99d', '#f8fafc', 'stripes', 'PANDA'),
    audi:    roadLv('#e2e8f0', '#dc2626', '#18181b', 'wedge',   'PANDA', { numColor: '#111827', roofBg: '#e2e8f0' }),
    bmw:     roadLv('#f8fafc', '#1d4ed8', '#dc2626', 'stripes', 'PANDA', { numColor: '#111827', roofBg: '#f8fafc' }),
    ford:    roadLv('#0f172a', '#38bdf8', '#ef4444', 'wedge',   'PANDA'),
    mclaren: roadLv('#f97316', '#18181b', '#f8fafc', 'wedge',   'PANDA'),
    merc:    roadLv('#cbd5e1', '#0d9488', '#18181b', 'stripes', 'PANDA', { numColor: '#111827', roofBg: '#cbd5e1' }),
    porsche: roadLv('#f8fafc', '#dc2626', '#111827', 'stripes', 'PANDA', { numColor: '#111827', roofBg: '#f8fafc' }),
    toyota:  roadLv('#f8fafc', '#dc2626', '#18181b', 'wedge',   'PANDA', { numColor: '#111827', roofBg: '#f8fafc' }),
    alpine:  roadLv('#1d4ed8', '#f8fafc', '#ef4444', 'stripes', 'PANDA'),
    nissan:  roadLv('#dc2626', '#18181b', '#f8fafc', 'wedge',   'PANDA'),
  },
  liveries: [
    roadLv('#0f5132', '#d9f99d', '#f8fafc', 'stripes', 'AMR'),
    roadLv('#e2e8f0', '#dc2626', '#18181b', 'wedge',   'AUDI'),
    roadLv('#f8fafc', '#1d4ed8', '#dc2626', 'stripes', 'BMWM'),
    roadLv('#0f172a', '#38bdf8', '#ef4444', 'wedge',   'FORD'),
    roadLv('#f97316', '#18181b', '#f8fafc', 'wedge',   'MCL'),
    roadLv('#cbd5e1', '#0d9488', '#18181b', 'stripes', 'AMG'),
    roadLv('#f8fafc', '#dc2626', '#111827', 'stripes', 'GT4R'),
    roadLv('#f8fafc', '#dc2626', '#18181b', 'wedge',   'GR'),
    roadLv('#1d4ed8', '#f8fafc', '#ef4444', 'stripes', 'ALPN'),
    roadLv('#dc2626', '#18181b', '#f8fafc', 'wedge',   'NISM'),
  ],
  grid: [
    ['82', 'bmw'],     ['7',  'porsche'], ['23', 'toyota'],  ['59', 'ford'],    ['44', 'merc'],
    ['51', 'aston'],   ['12', 'mclaren'], ['34', 'audi'],    ['110', 'alpine'], ['22', 'nissan'],
    ['97', 'bmw'],     ['91', 'porsche'], ['68', 'toyota'],  ['60', 'ford'],    ['71', 'merc'],
    ['19', 'aston'],   ['28', 'mclaren'], ['14', 'audi'],    ['36', 'alpine'],  ['5',  'nissan'],
    ['43', 'bmw'],     ['17', 'porsche'], ['88', 'toyota'],  ['9',  'ford'],    ['33', 'merc'],
    ['4',  'aston'],   ['66', 'mclaren'], ['21', 'audi'],    ['77', 'alpine'],  ['15', 'nissan'],
  ].map(([number, make], i) => ({ number, make, skill: 1.015 - i * 0.0008 })),
  models: {
    aston:   'Aston Martin Vantage AMR GT4 Evo',
    audi:    'Audi R8 LMS GT4',
    bmw:     'BMW M4 GT4 (G82) EVO',
    ford:    'Ford Mustang GT4 (S650)',
    mclaren: 'McLaren Artura GT4',
    merc:    'Mercedes-AMG GT4',
    porsche: 'Porsche 911 GT4 R (992.2)',
    toyota:  'Toyota GR Supra GT4 EVO2',
    alpine:  'Alpine A110 GT4+',
    nissan:  'Nissan Z NISMO GT4',
  },
};

// Touring Car (TCR): 340 HP 2.0L Turbo, front-heavy FWD-style handling, ultra-close door-to-door racing
SERIES_CONFIG.touring = {
  id: 'touring',
  discipline: 'road',
  name: 'Touring Car',
  cardDesc: '340 HP 2.0L Turbo TCR machines. Front-heavy grip, tough fenders & pack sprints',
  label: 'ROAD • TOURING CAR (TCR)',
  shortName: 'Touring Car',
  specLine: '340 HP 2.0L Turbo • 6-Speed Sequential • Front-Heavy TCR • Door-to-Door',
  carTitle: 'Manufacturer',
  carLengthM: 4.52,
  carWidthM: 1.95,
  topSpeedMult: 0.77,       // ~155 mph
  mechGripMult: 1.05, aeroDraftMult: 0.90, weightTurnMult: 1.02, accelMult: 0.96, brakeG: 16,
  lugCount: 5,
  pitTimes: { '4tires': 12.5, '2tires': 7.8, 'fuel': 4.0 },
  durability: { wallHitMult: 1.22, carHitMult: 1.28, damageScale: 0.72, speedLossMult: 0.80 },
  road: {
    mass: 1265, inertia: 1820, a: 1.02, b: 1.56, cg: 0.48,   // front-heavy TCR balance (60/40)
    power: 235000, drag: 0.52, roll: 205, engineBrake: 1100,
    mu: 1.60, muFront: 1.025, tireB: 16.0, tireC: 1.42,
    brakeBias: 0.84, brakeMax: 0.90,
    wearRoll: 0.016, wearSlide: 0.040, fuel: 0.068,
    scuff: 4.5, break: 9.5,                                  // rubbing is racing in TCR!
    vCap: 76,
  },
  gears: [0, 42, 62, 84, 106, 130, 400], topGearMph: 158, redline: 7000,
  buttons: {
    chevy:  ['Civic', 'Type R TCR'],
    ford:   ['Elantra', 'N TCR'],
    toyota: ['RS3', 'LMS TCR'],
    dodge:  ['Leon', 'VZ TCR'],
  },
  playerLiveries: {
    chevy:  roadLv('#dc2626', '#f8fafc', '#18181b', 'stripes', 'PANDA'),
    ford:   roadLv('#38bdf8', '#1e3a8a', '#ef4444', 'wedge',   'PANDA'),
    toyota: roadLv('#e2e8f0', '#18181b', '#dc2626', 'stripes', 'PANDA', { numColor: '#111827', roofBg: '#e2e8f0' }),
    dodge:  roadLv('#1e293b', '#f97316', '#f8fafc', 'wedge',   'PANDA'),
  },
  liveries: [
    roadLv('#dc2626', '#f8fafc', '#18181b', 'stripes', 'TCR'),
    roadLv('#38bdf8', '#1e3a8a', '#ef4444', 'wedge',   'BHA'),
    roadLv('#f8fafc', '#16a34a', '#facc15', 'stripes', 'WTCR'),
    roadLv('#18181b', '#f97316', '#f8fafc', 'wedge',   'CUPR'),
    roadLv('#eab308', '#1e3a8a', '#f8fafc', 'stripes', 'LYNK'),
    roadLv('#6d28d9', '#facc15', '#f8fafc', 'tiger',   'FAST'),
    roadLv('#0f766e', '#f8fafc', '#ef4444', 'wedge',   'APEX'),
    roadLv('#be123c', '#f8fafc', '#18181b', 'stripes', 'EURO'),
  ],
  grid: [
    ['98', 'ford'], ['33', 'ford'], ['77', 'chevy'], ['17', 'toyota'],
    ['54', 'dodge'], ['99', 'chevy'], ['1',  'ford'], ['61', 'toyota'],
    ['10', 'dodge'], ['73', 'chevy'], ['5',  'ford'], ['37', 'toyota'],
    ['89', 'chevy'], ['21', 'dodge'], ['15', 'ford'], ['46', 'toyota'],
    ['6',  'chevy'], ['81', 'dodge'], ['29', 'ford'], ['70', 'toyota'],
    ['12', 'chevy'], ['52', 'dodge'], ['3',  'ford'], ['64', 'toyota'],
    ['19', 'chevy'], ['40', 'dodge'], ['85', 'ford'], ['91', 'toyota'],
    ['24', 'chevy'], ['58', 'dodge'],
  ].map(([number, make], i) => ({ number, make, skill: 1.014 - i * 0.0008 })),
  models: {
    chevy:  'Honda Civic Type R TCR',
    ford:   'Hyundai Elantra N TCR',
    toyota: 'Audi RS3 LMS TCR',
    dodge:  'Cupra Leon VZ TCR',
  },
};

let selectedSeries = 'modern';
function getActiveSeries() { return SERIES_CONFIG[selectedSeries] || SERIES_CONFIG.modern; }
