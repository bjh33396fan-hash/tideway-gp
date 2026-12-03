// TIDEWAY GP — every tuning number, colour and content row in one place.
// ROLE: config — the data tables (tracks, tide tables, the 196 races, cars, tuning) every other file reads.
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
    // Daylight on the coast: bright grass and a sea-blue flood, so the water reads at a
    // glance against the road.
    sky: '#2f6fa8',
    land: '#4f9a4c',
    landAlt: '#5eab57',
    sand: '#e8cf8f',
    asphalt: '#454a56',
    asphaltAlt: '#3e434e',
    edge: '#fbf6e9',
    curbA: '#e5484d',
    curbB: '#f2ede0',
    water: '#27a7ee',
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
    // A zigzag cut into the rock: three rows of road stacked up the canyon wall, joined
    // by three hairpins — a Z you can draw from memory — and one long run back down.
    points: [
      [230, 590], [640, 600], [1050, 590], [1150, 525], [1080, 455],
      [780, 452], [640, 400], [770, 340], [1070, 330], [1150, 262],
      [1070, 190], [650, 165], [280, 178], [190, 290], [190, 440],
      [205, 545],
    ],
    floodZones: [[0.3, 0.42]],
    floodNames: ['DUST BOWL'],
  },
  {
    id: 'harbour',
    name: 'NEON HARBOUR',
    tag: 'HIGH TIDE AT THE DOCKS — HUG THE QUAY',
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
    water: '#2f86e0',
    laps: 3,
    // A night street circuit round the docks, shaped like an L: the long harbour straight,
    // four square street corners and the quay where the tide comes over the stones.
    points: [
      [250, 585], [700, 590], [1100, 585], [1150, 540], [1150, 400],
      [1105, 345], [760, 340], [680, 300], [665, 220], [640, 155],
      [440, 145], [270, 150], [222, 205], [220, 400], [228, 540],
    ],
    floodZones: [[0.45, 0.58]],
    floodNames: ['THE DOCKS'],
  },
  {
    id: 'summit',
    name: 'SUMMIT PASS',
    tag: 'A FIGURE OF EIGHT — THE RACE CROSSES ITSELF EVERY LAP',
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
    // A figure of eight over the mountain: two loops that meet at one crossroads in the
    // middle, so the race runs across its own track once a lap.
    points: [
      [830, 555], [1010, 585], [1145, 460], [1125, 250], [970, 160],
      [830, 180], [720, 270], [560, 450], [440, 560], [270, 535],
      [200, 360], [270, 190], [440, 160], [560, 270], [720, 450],
    ],
    floodZones: [[0.68, 0.8]],
    floodNames: ['MELT WATER'],
  },
  {
    id: 'lighthouse',
    name: 'LIGHTHOUSE BAY',
    tag: 'A HORSESHOE ROUND THE BAY — THE TIDE FILLS THE BOTTOM OF THE U',
    weather: 'MORNING · SEA FOG · SPRAY',
    sky: '#5b86a8',
    land: '#6f9e5a',
    landAlt: '#7cad64',
    sand: '#efdca6',
    asphalt: '#4a4e58',
    asphaltAlt: '#434751',
    edge: '#fbf6e9',
    curbA: '#e5484d',
    curbB: '#f2ede0',
    water: '#3fb5e8',
    laps: 3,
    // A horseshoe: out along the sea wall, up the right arm to the lighthouse, back down
    // the inside of the bay — the low road the tide takes — and up and round the left arm.
    points: [
      [300, 600], [700, 605], [1000, 595], [1145, 500], [1160, 260],
      [1095, 150], [985, 145], [930, 235], [930, 390], [860, 455],
      [640, 460], [420, 455], [350, 395], [350, 235], [295, 145],
      [185, 150], [130, 265], [140, 495], [205, 580],
    ],
    floodZones: [[0.0, 0.08], [0.48, 0.62]],
    floodNames: ['THE SEA WALL', 'THE BAY ROAD'],
  },
  {
    id: 'delta',
    name: 'SALT DELTA',
    tag: 'THREE CORNERS ON THE SALT — EACH ONE A HAIRPIN',
    weather: 'NOON · HEAT HAZE · SALT ON THE TYRES',
    sky: '#b98a4a',
    land: '#d8c9a0',
    landAlt: '#e2d4ac',
    sand: '#f4ecd2',
    asphalt: '#4f4a52',
    asphaltAlt: '#48434b',
    edge: '#fffaf0',
    curbA: '#d6363c',
    curbB: '#fffaf0',
    water: '#2f9fd8',
    laps: 3,
    // A big triangle across the salt pan: a flat-out base, a long climb to the apex
    // hairpin and a long run back down — three corners, every one of them tight.
    points: [
      [250, 590], [700, 600], [1110, 590], [1160, 535], [1100, 450],
      [900, 300], [730, 160], [650, 150], [580, 210], [400, 370],
      [210, 520],
    ],
    floodZones: [[0.4, 0.55]],
    floodNames: ['THE CREEK'],
  },
  {
    id: 'serpent',
    name: 'SERPENT RIVER',
    tag: 'THE ROAD SNAKES WITH THE RIVER — FIVE BENDS, LEFT, RIGHT, LEFT',
    weather: 'AFTERNOON · RIVER MIST · SOFT VERGES',
    sky: '#3d6b5a',
    land: '#4f8a46',
    landAlt: '#5c9a50',
    sand: '#d9c98f',
    asphalt: '#474b55',
    asphaltAlt: '#40444e',
    edge: '#f6f1e2',
    curbA: '#e5484d',
    curbB: '#f2ede0',
    water: '#33a0d0',
    laps: 3,
    // A snake laid across the valley: out along the bottom, then the road climbs back
    // through five river bends stacked like an S and runs down the left bank home.
    points: [
      [230, 600], [700, 610], [1080, 600], [1160, 520], [1100, 430],
      [820, 420], [700, 360], [820, 300], [1100, 290], [1160, 200],
      [1080, 130], [700, 120], [420, 130], [330, 210], [430, 290],
      [520, 360], [430, 440], [250, 470], [170, 540],
    ],
    floodZones: [[0.36, 0.48], [0.82, 0.92]],
    floodNames: ['THE OXBOW', 'THE FORD'],
  },
  {
    id: 'keyhole',
    name: 'KEYHOLE QUARRY',
    tag: 'UP THE SHAFT, ROUND THE PIT, BACK DOWN — A KEYHOLE CUT IN STONE',
    weather: 'OVERCAST · STONE DUST · FLOODED PIT',
    sky: '#55606b',
    land: '#7d7a70',
    landAlt: '#88857a',
    sand: '#c9c2ae',
    asphalt: '#3f424a',
    asphaltAlt: '#393c43',
    edge: '#f2ede0',
    curbA: '#e8a33d',
    curbB: '#f2ede0',
    water: '#3b8fc4',
    laps: 3,
    // A keyhole: a long bottom straight, up the narrow shaft on the left, all the way
    // round the round quarry pit at the top, and back down the shaft's other wall.
    points: [
      [300, 610], [700, 615], [1050, 600], [1110, 540], [1020, 490],
      [760, 480], [700, 420], [760, 360], [900, 310], [960, 200],
      [880, 100], [640, 70], [400, 100], [320, 200], [380, 310],
      [520, 360], [580, 420], [520, 480], [260, 490], [190, 560],
    ],
    floodZones: [[0.48, 0.66]],
    floodNames: ['THE PIT'],
  },
  {
    id: 'pier',
    name: 'PIER HEAD',
    tag: 'A T ON THE WATERFRONT — DOWN THE PIER AND BACK, THE TIDE AT THE END',
    weather: 'EVENING · GULLS · WET PLANKS',
    sky: '#6a5a8c',
    land: '#5c8f55',
    landAlt: '#689c5f',
    sand: '#e6d29a',
    asphalt: '#4a4a55',
    asphaltAlt: '#43434e',
    edge: '#fbf6e9',
    curbA: '#e5484d',
    curbB: '#f2ede0',
    water: '#3aa6e0',
    laps: 3,
    // A T: the promenade along the top is the crossbar, the pier runs down the middle
    // into the sea and round its end, then back up to the promenade.
    points: [
      [380, 110], [700, 108], [1100, 120], [1160, 200], [1130, 280],
      [900, 300], [790, 340], [780, 520], [760, 605], [560, 610],
      [520, 520], [510, 340], [400, 300], [180, 280], [140, 200],
      [200, 120],
    ],
    floodZones: [[0.42, 0.6]],
    floodNames: ['THE PIER END'],
  },
  {
    id: 'dunes',
    name: 'DUNE WAVES',
    tag: 'UP AND DOWN THE DUNES — A W OF FOUR CRESTS AND THREE TROUGHS',
    weather: 'WINDY · BLOWN SAND · SALT MARSH',
    sky: '#c7a46a',
    land: '#c9b47e',
    landAlt: '#d3bf8a',
    sand: '#efe1b4',
    asphalt: '#4c4850',
    asphaltAlt: '#454149',
    edge: '#fffaf0',
    curbA: '#d6363c',
    curbB: '#fffaf0',
    water: '#2f9fd8',
    laps: 3,
    // A W along the top of the beach: a long straight under the dunes, then back over
    // them crest by crest — the troughs between are where the marsh water lies.
    points: [
      [250, 600], [700, 605], [1080, 595], [1160, 500], [1150, 150],
      [1060, 110], [960, 160], [880, 330], [800, 350], [720, 330],
      [640, 160], [560, 110], [480, 160], [400, 330], [320, 350],
      [230, 300], [150, 150], [100, 250], [120, 480], [180, 570],
    ],
    floodZones: [[0.5, 0.58], [0.72, 0.8]],
    floodNames: ['THE EAST TROUGH', 'THE WEST TROUGH'],
  },
  {
    id: 'causeway',
    name: 'TIDAL CAUSEWAY',
    tag: 'TWO ISLANDS AND A NARROW WAIST — YOU CROSS THE CAUSEWAY TWICE A LAP',
    weather: 'GREY MORNING · SEA MIST · LOW TIDE MARKS',
    sky: '#8fa3b0',
    land: '#5f9a6a',
    landAlt: '#6aa574',
    sand: '#e2d6a8',
    asphalt: '#474b55',
    asphaltAlt: '#40444e',
    edge: '#f7f4ea',
    curbA: '#1f7ae0',
    curbB: '#f7f4ea',
    water: '#2e9bd6',
    laps: 3,
    // A bow tie: a loop round each island, joined by the causeway at the waist. The
    // road runs over the causeway on the way out and again on the way back; the flood
    // zones sit on the two waist crossings (measured by distance along the road).
    points: [
      [300, 120], [540, 190], [640, 290], [740, 190], [980, 120],
      [1150, 200], [1170, 360], [1150, 520], [980, 600], [740, 530],
      [640, 430], [540, 530], [300, 600], [130, 520], [110, 360],
      [130, 200],
    ],
    floodZones: [[0.09, 0.18], [0.59, 0.68]],
    floodNames: ['THE OUTBOUND CAUSEWAY', 'THE HOMEBOUND CAUSEWAY'],
  },
  {
    id: 'estuary',
    name: 'ESTUARY HOOK',
    tag: 'A J ON THE RIVER MOUTH — A FLAT-OUT RUN, THEN THE HOOK ROUND THE MUDFLATS',
    weather: 'BRIGHT · HERONS · WIDE SKY',
    sky: '#7fc0e8',
    land: '#6a9d4e',
    landAlt: '#76a958',
    sand: '#ddc893',
    asphalt: '#4a4b52',
    asphaltAlt: '#43444b',
    edge: '#fdf8ec',
    curbA: '#f08a24',
    curbB: '#fdf8ec',
    water: '#2aa3dd',
    laps: 3,
    // A J: the long stem runs down the right bank, the hook curls round the mudflats
    // at the bottom left and climbs back up the inside of the bend.
    points: [
      [880, 110], [1120, 120], [1170, 260], [1160, 480], [1060, 600],
      [700, 615], [360, 605], [170, 540], [120, 400], [200, 300],
      [330, 310], [400, 420], [560, 470], [800, 450], [860, 320],
      [820, 190],
    ],
    floodZones: [[0.48, 0.62]],
    floodNames: ['THE MUDFLATS'],
  },
  {
    id: 'crescent',
    name: 'LAGOON CRESCENT',
    tag: 'A C ROUND THE LAGOON — OUT ROUND THE REEF, BACK ALONG THE SHORE',
    weather: 'HOT NOON · GLASSY WATER · PALMS',
    sky: '#5cc6e6',
    land: '#58a35c',
    landAlt: '#63ae66',
    sand: '#f0e2b0',
    asphalt: '#4b4d56',
    asphaltAlt: '#44464f',
    edge: '#fffbf0',
    curbA: '#11a5a0',
    curbB: '#fffbf0',
    water: '#1fb0e0',
    laps: 3,
    // A crescent moon: the outer arc runs round the reef, a hairpin at each horn, and
    // the inner arc comes back along the lagoon shore — that shore is what floods.
    points: [
      [900, 130], [640, 100], [380, 140], [200, 260], [150, 360],
      [200, 470], [380, 590], [640, 620], [900, 590], [1010, 520],
      [880, 470], [640, 500], [440, 450], [340, 360], [440, 270],
      [640, 220], [880, 250], [1010, 200],
    ],
    floodZones: [[0.64, 0.79]],
    floodNames: ['THE LAGOON SHORE'],
  },
  {
    id: 'saltworks',
    name: 'SALTWORKS STEPS',
    tag: 'A STAIRCASE DOWN THE SALT PANS — FOUR SQUARE STEPS, THEN ONE LONG RUN HOME',
    weather: 'WHITE GLARE · SALT HEAPS · STILL AIR',
    sky: '#b9c9d6',
    land: '#8fa86a',
    landAlt: '#99b274',
    sand: '#f3efe2',
    asphalt: '#4d4b52',
    asphaltAlt: '#46444b',
    edge: '#ffffff',
    curbA: '#c2410c',
    curbB: '#ffffff',
    water: '#46b2dc',
    laps: 3,
    // A staircase: the road steps down to the right, right then down, three times, swings
    // round the bottom corner and the long run along the bottom brings you home. That
    // bottom corner sits in the salt pans and floods.
    points: [
      [150, 120], [400, 115], [440, 170], [450, 250], [500, 285],
      [680, 290], [720, 335], [730, 410], [780, 445], [960, 450],
      [1100, 460], [1160, 530], [1110, 605], [900, 615],
      [500, 615], [200, 605], [130, 520], [120, 250],
    ],
    floodZones: [[0.42, 0.52]],
    floodNames: ['THE SALT PANS'],
  },
];

/**
 * The tide tables: how deep the water stands on each of the three laps (0 dry, 1
 * ankle-deep, 2 knee-deep). Rising is the classic race; the ebb runs it backwards, so
 * the dry line starts thin and widens; the surge floods the low corners from the start;
 * the neap tide never gets past the ankles; the king tide is knee-deep all race; the
 * tidal bore leaves the road dry for two laps and floods it all at once on the last;
 * slack water stands ankle-deep and never moves.
 */
export const TIDE_TABLES = [
  { id: 'rising', name: 'RISING TIDE', laps: [0, 1, 2], note: 'DRY, THEN ANKLE-DEEP, THEN KNEE-DEEP' },
  { id: 'ebb', name: 'EBB TIDE', laps: [2, 1, 0], note: 'KNEE-DEEP AT THE START, DRY BY THE FLAG' },
  { id: 'surge', name: 'STORM SURGE', laps: [1, 2, 2], note: 'WET FROM THE LIGHTS, DEEP FROM LAP 2' },
  { id: 'neap', name: 'NEAP TIDE', laps: [0, 1, 1], note: 'A SMALL TIDE — NEVER MORE THAN ANKLE-DEEP' },
  { id: 'king', name: 'KING TIDE', laps: [2, 2, 2], note: 'KNEE-DEEP FROM THE LIGHTS TO THE FLAG' },
  { id: 'bore', name: 'TIDAL BORE', laps: [0, 0, 2], note: 'DRY FOR TWO LAPS, THEN THE WAVE COMES IN' },
  { id: 'slack', name: 'SLACK WATER', laps: [1, 1, 1], note: 'ANKLE-DEEP AND STILL, ALL RACE' },
];

/**
 * Every race in the game: each track run both ways round under each tide table —
 * 14 tracks x 2 directions x 7 tides = 196 races, built from the tables above rather than
 * drawn by hand. Run backwards, a track keeps its start line and its flood zones sit at
 * the same places on the ground. The first six races are the six tracks forwards on a
 * rising tide, so race i < TRACKS.length is track i.
 */
function reverseRow(row) {
  return {
    ...row,
    id: `${row.id}-rev`,
    name: `${row.name} REVERSE`,
    points: [row.points[0], ...row.points.slice(1).reverse()],
    floodZones: row.floodZones.map(([a, b]) => [1 - b, 1 - a]),
  };
}

function raceRow(row, tide) {
  return { ...row, id: `${row.id}-${tide.id}`, tideName: tide.name, tideLaps: tide.laps, tideNote: tide.note, tideId: tide.id };
}

export const RACES = [];
for (const tide of TIDE_TABLES) {
  for (const reverse of [false, true]) {
    for (const row of TRACKS) RACES.push(raceRow(reverse ? reverseRow(row) : row, tide));
  }
}

/**
 * One row per car. Silhouette is the body style the renderer draws (open-wheel, GT, kart,
 * hauler, coupe, mini, van, wedge, buggy, rally, pickup); topSpeed is px/s on the straight,
 * accel px/s^2, grip how hard it can corner before it slides, drift how fast drifting
 * charges boost. No two cars share a colour, a shape and a stat line. Eleven in the
 * paddock; you (CORSAIR) and five rivals line up for each race.
 */
export const CARS = [
  { id: 'corsair', name: 'CORSAIR', num: 1, color: '#19c2b8', dark: '#0e7a74', shape: 'open', topSpeed: 322, accel: 205, grip: 1.0, drift: 1.0, blurb: 'BALANCED · YOU' },
  { id: 'marlowe', name: 'MARLOWE', num: 7, color: '#e5484d', dark: '#8f2b2e', shape: 'gt', topSpeed: 338, accel: 188, grip: 0.94, drift: 0.9, blurb: 'TOP SPEED' },
  { id: 'vex', name: 'VEX', num: 3, color: '#f2c94c', dark: '#a8871f', shape: 'kart', topSpeed: 308, accel: 235, grip: 1.08, drift: 1.25, blurb: 'DRIFT KING' },
  { id: 'okonkwo', name: 'OKONKWO', num: 12, color: '#8b5cf6', dark: '#5a34a8', shape: 'hauler', topSpeed: 300, accel: 198, grip: 1.04, drift: 0.85, blurb: 'UNMOVABLE' },
  { id: 'sable', name: 'SABLE', num: 5, color: '#1f2430', dark: '#000000', shape: 'coupe', topSpeed: 330, accel: 202, grip: 0.97, drift: 1.05, blurb: 'CORNER HUNTER' },
  { id: 'pip', name: 'PIP', num: 9, color: '#ff7ab8', dark: '#b84a80', shape: 'mini', topSpeed: 312, accel: 222, grip: 1.12, drift: 1.1, blurb: 'TURNS ON A COIN' },
  { id: 'rook', name: 'ROOK', num: 2, color: '#e8e2d0', dark: '#8f8a78', shape: 'van', topSpeed: 304, accel: 192, grip: 1.02, drift: 0.88, blurb: 'LONG WHEELBASE' },
  { id: 'gull', name: 'GULL', num: 8, color: '#f6f9fc', dark: '#5f8fb8', shape: 'wedge', topSpeed: 336, accel: 196, grip: 0.95, drift: 0.95, blurb: 'ALL NOSE' },
  { id: 'brine', name: 'BRINE', num: 4, color: '#3fbf6a', dark: '#22753e', shape: 'buggy', topSpeed: 306, accel: 228, grip: 1.06, drift: 1.2, blurb: 'BIG WHEELS' },
  { id: 'kestrel', name: 'KESTREL', num: 13, color: '#ff9a3d', dark: '#b0601d', shape: 'rally', topSpeed: 318, accel: 214, grip: 1.03, drift: 1.15, blurb: 'DRY-LINE HUNTER' },
  { id: 'harrow', name: 'HARROW', num: 11, color: '#7a8796', dark: '#46505c', shape: 'pickup', topSpeed: 310, accel: 200, grip: 1.0, drift: 0.92, blurb: 'OPEN BED' },
];

/** Every tide table brings its own field: the five rivals who line up with you. */
export const FIELDS = {
  rising: ['marlowe', 'vex', 'okonkwo', 'sable', 'pip'],
  ebb: ['marlowe', 'vex', 'rook', 'sable', 'gull'],
  surge: ['okonkwo', 'brine', 'vex', 'kestrel', 'pip'],
  neap: ['gull', 'rook', 'sable', 'harrow', 'pip'],
  king: ['brine', 'kestrel', 'harrow', 'okonkwo', 'gull'],
  bore: ['marlowe', 'kestrel', 'rook', 'vex', 'brine'],
  slack: ['sable', 'harrow', 'pip', 'okonkwo', 'gull'],
};

/** Start lights: how long each red light holds before the next, and the green. */
export const START = { lightHold: 0.55, goHold: 0.4 };

/** Speeds: off-track drag, flood drag per lap, boost. Speeds are px/s on the track. */
export const RACE = {
  offTrackGrip: 0.45,
  floodGripLap2: 0.72,
  floodGripLap3: 0.52,
  /** Share of speed the water drags off per second: ankle-deep, then knee-deep. */
  floodDragLap2: 0.45,
  floodDragLap3: 0.8,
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
