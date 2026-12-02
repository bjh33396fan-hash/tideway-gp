// TIDEWAY GP — every tuning number, colour and content row in one place.
// ROLE: config — the data tables (tracks, cars, tide, tuning) every other file reads.
// The playfield is a fixed 1280x720 logical area; the whole circuit fits inside it, so one
// screenshot always shows the track's shape. The renderer scales it to the window.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Cars on the grid: the player plus five rivals. */
export const CAR_COUNT = 6;
/** Laps in a race. */
export const LAPS = 3;
/** Track ribbon half-width in pixels (full width 64). */
export const TRACK_HALF = 32;
/** How far off the ribbon a car may run before it is off-track (grass, gravel, sand). */
export const OFFTRACK_HALF = 46;

/**
 * A track is a closed loop of control points (Catmull-Rom smoothed by track.js) plus the
 * places the tide floods. floodZones are [start, end] fractions of the lap; the water is
 * ankle-deep on lap 2 and knee-deep on lap 3, and only the dry line stays fast.
 */
export const TRACKS = [
  {
    id: 'tideway',
    name: 'TIDEWAY COAST',
    tag: 'THE TIDE RISES EVERY LAP — THE DRY LINE SHRINKS',
    weather: 'SEA BREEZE · DRY, THEN WET',
    sky: '#1d3a5f',
    land: '#274b34',
    landAlt: '#2e5a3d',
    sand: '#c9a86a',
    asphalt: '#3a3f4a',
    asphaltAlt: '#343945',
    edge: '#f2ede0',
    curbA: '#e5484d',
    curbB: '#f2ede0',
    water: '#2f7fb8',
    laps: 3,
    // A coastal loop: long start straight (the Causeway), a banked top-right sweeper,
    // a hairpin down the left, and the Dip — the low bend the tide takes first.
    points: [
      [250, 590], [700, 600], [1040, 575], [1135, 460], [1120, 300],
      [1010, 185], [800, 150], [560, 155], [380, 195], [290, 300],
      [305, 420], [420, 470], [560, 520],
    ],
    floodZones: [[0.0, 0.1], [0.62, 0.78]],
    floodNames: ['THE CAUSEWAY', 'THE DIP'],
  },
  {
    id: 'canyon',
    name: 'CANYON SWITCHBACKS',
    tag: 'FOUR HAIRPINS IN A ROW — BRAKE EARLY OR MEET THE WALL',
    weather: 'DUSK · DRY · DUST IN THE AIR',
    sky: '#4a2c2e',
    land: '#6b4a33',
    landAlt: '#7a5539',
    sand: '#b98a5e',
    asphalt: '#403a3f',
    asphaltAlt: '#39343a',
    edge: '#f2e3c8',
    curbA: '#e8a33d',
    curbB: '#f2ede0',
    water: '#7a5a3a',
    laps: 3,
    // A zigzag cut into the rock: short straights, four hairpins, no room to breathe.
    points: [
      [260, 580], [620, 595], [980, 560], [1110, 470], [1000, 380],
      [1120, 300], [1020, 200], [760, 165], [520, 210], [360, 300],
      [300, 430], [430, 500], [600, 540],
    ],
    floodZones: [[0.3, 0.42]],
    floodNames: ['DUST BOWL'],
  },
  {
    id: 'harbour',
    name: 'NEON HARBOUR',
    tag: 'RAIN ON THE DOCKS — THE WET LINE IS THE FAST LINE',
    weather: 'NIGHT · RAIN · NEON',
    sky: '#141230',
    land: '#1d1b3a',
    landAlt: '#232047',
    sand: '#3a3560',
    asphalt: '#2c2c40',
    asphaltAlt: '#272738',
    edge: '#7ef0ff',
    curbA: '#ff4fd8',
    curbB: '#7ef0ff',
    water: '#274b8f',
    laps: 3,
    // A night street circuit round the docks: 90-degree corners, a long harbour straight.
    points: [
      [240, 570], [760, 585], [1080, 555], [1150, 430], [1080, 260],
      [950, 175], [700, 160], [480, 175], [330, 260], [290, 400],
      [380, 490], [560, 520], [760, 540],
    ],
    floodZones: [[0.45, 0.58]],
    floodNames: ['THE DOCKS'],
  },
  {
    id: 'summit',
    name: 'SUMMIT PASS',
    tag: 'THIN AIR UP TOP — LONG SWEEPERS, ONE BRAKING ZONE THAT MATTERS',
    weather: 'ALPINE · CLEAR · COLD GRIP',
    sky: '#2c4a63',
    land: '#33502e',
    landAlt: '#3a5c33',
    sand: '#d8d2c0',
    asphalt: '#3c4048',
    asphaltAlt: '#363a42',
    edge: '#f2ede0',
    curbA: '#2f7fb8',
    curbB: '#f2ede0',
    water: '#8fb8d8',
    laps: 3,
    // Flowing mountain sweepers and one hard hairpin at the top; snow on the verges.
    points: [
      [270, 585], [680, 600], [1020, 570], [1130, 450], [1100, 290],
      [980, 180], [740, 150], [500, 170], [350, 240], [290, 360],
      [340, 470], [470, 520], [620, 545],
    ],
    floodZones: [[0.68, 0.8]],
    floodNames: ['MELT WATER'],
  },
];

/**
 * One row per car. Silhouette is the body style the renderer draws (open-wheel, GT, kart,
 * hauler, coupe, mini); topSpeed is px/s on the straight, accel px/s^2, grip how hard it
 * can corner before it slides, drift how fast drifting charges boost. No two cars share
 * a colour, a shape and a stat line.
 */
export const CARS = [
  { id: 'corsair', name: 'CORSAIR', num: 1, color: '#19c2b8', dark: '#0e7a74', shape: 'open', topSpeed: 322, accel: 205, grip: 1.0, drift: 1.0, blurb: 'BALANCED · YOU' },
  { id: 'marlowe', name: 'MARLOWE', num: 7, color: '#e5484d', dark: '#8f2b2e', shape: 'gt', topSpeed: 338, accel: 188, grip: 0.94, drift: 0.9, blurb: 'TOP SPEED' },
  { id: 'vex', name: 'VEX', num: 3, color: '#f2c94c', dark: '#a8871f', shape: 'kart', topSpeed: 308, accel: 235, grip: 1.08, drift: 1.25, blurb: 'DRIFT KING' },
  { id: 'okonkwo', name: 'OKONKWO', num: 12, color: '#8b5cf6', dark: '#5a34a8', shape: 'hauler', topSpeed: 300, accel: 198, grip: 1.04, drift: 0.85, blurb: 'UNMOVABLE' },
  { id: 'sable', name: 'SABLE', num: 5, color: '#1f2430', dark: '#000000', shape: 'coupe', topSpeed: 330, accel: 202, grip: 0.97, drift: 1.05, blurb: 'CORNER HUNTER' },
  { id: 'pip', name: 'PIP', num: 9, color: '#ff7ab8', dark: '#b84a80', shape: 'mini', topSpeed: 312, accel: 222, grip: 1.12, drift: 1.1, blurb: 'TURNS ON A COIN' },
];

/** Start lights: how long each red light holds before the next, and the green. */
export const START = { lightHold: 0.55, goHold: 0.4 };

/** Speeds: off-track drag, flood drag per lap, boost. Speeds are px/s on the track. */
export const RACE = {
  offTrackGrip: 0.45,
  floodGripLap2: 0.72,
  floodGripLap3: 0.52,
  draftRange: 90,
  draftBonus: 1.06,
  boostSpeed: 1.38,
  boostDrain: 55,
  boostMin: 25,
  driftCharge: 34,
  driftSlow: 0.94,
  scrapeSlow: 0.86,
  jumpStartCut: 0.55,
  rubberBand: 0.05,
  aiNoise: 0.05,
  finishSlow: 0.6,
};

/** km/h shown for a px/s speed (a 322 px/s straight reads about 258 km/h). */
export const KMH_PER_PX = 0.8;

export const PALETTE = {
  backdrop: '#101623',
  text: '#f2ede0',
  muted: '#aab3c0',
  gold: '#f2c94c',
  red: '#e5484d',
  panel: 'rgba(12, 18, 30, 0.82)',
  panelEdge: '#f2ede0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'tideway-gp.best';
